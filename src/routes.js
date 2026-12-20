import fs from 'node:fs';
import path from 'node:path';
import { normalizeModel, normalizeRouting, normalizePricingSource, findModel, providerFor, saveConfig, maskSecret } from './config.js';
import { resolveKey, setKey, unsetKey, keyStatus } from './credentials.js';
import { readUsage, summarizeUsage, usagePath } from './usage.js';
import { estimate } from './pricing.js';
import { buildRoutingPlan, buildRankings } from './router.js';
import { requestJson } from './http.js';
import { syncProviderPrices, pricingSyncStatus } from './pricing-sync.js';

const API_PREFIX = '/dsh-media-forge/api';

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
  });
  res.end(body);
}

function sendText(res, status, text) {
  res.writeHead(status, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' });
  res.end(text);
}

function readBody(req, limit = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        const error = new Error('请求体过大。');
        error.code = 'BODY_TOO_LARGE';
        error.status = 413;
        reject(error);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8').trim();
      if (!text) return resolve({});
      try {
        resolve(JSON.parse(text));
      } catch {
        const error = new Error('请求体不是合法 JSON。');
        error.code = 'BAD_JSON';
        error.status = 400;
        reject(error);
      }
    });
    req.on('error', reject);
  });
}

function publicConfig(config) {
  const out = JSON.parse(JSON.stringify(config));
  for (const provider of Object.values(out.providers || {})) {
    if (provider.apiKey) provider.apiKey = maskSecret(provider.apiKey);
  }
  return out;
}

function replaceConfig(config, next) {
  for (const key of Object.keys(config)) delete config[key];
  Object.assign(config, next);
}

async function handleApi(req, res, url, { ctx, config, configPath, pluginDir }) {
  const sub = url.pathname.slice(API_PREFIX.length) || '/';
  const method = req.method || 'GET';

  if (method === 'GET' && (sub === '/' || sub === '/config')) {
    return sendJson(res, 200, {
      ok: true,
      config: publicConfig(config),
      rankings: buildRankings(config),
      pricingSync: pricingSyncStatus(config),
      pluginDir,
      usageFile: usagePath(pluginDir),
    });
  }

  if (method === 'GET' && sub === '/rankings') {
    return sendJson(res, 200, { ok: true, rankings: buildRankings(config), pricingSync: pricingSyncStatus(config) });
  }

  if (method === 'POST' && sub === '/pricing/sync') {
    const body = await readBody(req);
    const providerId = String(body.providerId || '').trim();
    const force = body.force !== false;
    if (providerId) {
      const result = await syncProviderPrices({ config, configPath, providerId, force });
      return sendJson(res, 200, {
        ok: true,
        results: [result],
        pricingSync: pricingSyncStatus(config),
        rankings: buildRankings(config),
      });
    }
    const results = [];
    for (const id of Object.keys(config.providers || {})) {
      try {
        results.push(await syncProviderPrices({ config, configPath, providerId: id, force }));
      } catch (error) {
        results.push({
          providerId: id,
          ok: false,
          skipped: false,
          updated: 0,
          skippedModels: 0,
          warnings: [],
          error: String(error?.message || error),
        });
      }
    }
    return sendJson(res, 200, {
      ok: results.every((item) => item.ok || item.skipped),
      results,
      pricingSync: pricingSyncStatus(config),
      rankings: buildRankings(config),
    });
  }

  if (method === 'POST' && sub === '/route') {
    const body = await readBody(req);
    const kind = body.kind === 'video' ? 'video' : 'image';
    const args = body.args && typeof body.args === 'object' && !Array.isArray(body.args) ? body.args : {};
    try {
      const plan = buildRoutingPlan(config, kind, args);
      return sendJson(res, 200, { ok: true, kind, plan });
    } catch (error) {
      const status = error?.code === 'MODEL_NOT_FOUND' ? 404 : 400;
      return sendJson(res, status, {
        ok: false,
        error: { code: error?.code || 'ROUTING_ERROR', message: error?.message || String(error) },
      });
    }
  }

  if (method === 'POST' && sub === '/config') {
    const body = await readBody(req);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return sendJson(res, 400, { ok: false, error: { code: 'BAD_CONFIG', message: '配置必须是对象。' } });
    }
    const next = JSON.parse(JSON.stringify(config));
    if (Array.isArray(body.models)) {
      const ids = new Set();
      const models = [];
      for (const raw of body.models) {
        if (!raw || typeof raw !== 'object') continue;
        const id = String(raw.id || '').trim();
        if (!id) {
          return sendJson(res, 400, { ok: false, error: { code: 'BAD_MODEL', message: '模型 id 不能为空。' } });
        }
        if (ids.has(id)) {
          return sendJson(res, 400, { ok: false, error: { code: 'DUPLICATE_MODEL', message: `模型 id 重复：${id}` } });
        }
        ids.add(id);
        models.push(normalizeModel(raw, findModel(config, id)));
      }
      next.models = models;
    }
    if (body.routing && typeof body.routing === 'object' && !Array.isArray(body.routing)) {
      next.routing = normalizeRouting({ ...(next.routing || {}), ...body.routing });
    }
    if (body.providers && typeof body.providers === 'object' && !Array.isArray(body.providers)) {
      next.providers = { ...(next.providers || {}) };
      for (const [id, provider] of Object.entries(body.providers)) {
        if (!provider || typeof provider !== 'object') continue;
        const previous = next.providers[id] || {};
        const merged = { ...previous, ...provider };
        if (provider.pricingSource && typeof provider.pricingSource === 'object') {
          merged.pricingSource = normalizePricingSource({ ...(previous.pricingSource || {}), ...provider.pricingSource });
        } else if (merged.pricingSource) {
          merged.pricingSource = normalizePricingSource(merged.pricingSource);
        }
        next.providers[id] = merged;
      }
    }
    if (typeof body.outputDir === 'string' && body.outputDir.trim()) {
      next.outputDir = body.outputDir.trim();
    }
    next.version = 1;
    try {
      fs.mkdirSync(next.outputDir, { recursive: true });
    } catch {
      // The output directory can be created later by the generation path.
    }
    saveConfig(configPath, next);
    replaceConfig(config, next);
    return sendJson(res, 200, { ok: true, config: publicConfig(config), rankings: buildRankings(config), pricingSync: pricingSyncStatus(config) });
  }

  if (method === 'GET' && sub === '/keys') {
    const refs = new Map();
    for (const model of config.models || []) {
      if (!model.keyRef) continue;
      if (!refs.has(model.keyRef)) refs.set(model.keyRef, { ref: model.keyRef, models: [], provider: model.provider });
      refs.get(model.keyRef).models.push(model.id);
    }
    for (const [id, provider] of Object.entries(config.providers || {})) {
      if (!provider.defaultKeyRef) continue;
      if (!refs.has(provider.defaultKeyRef)) refs.set(provider.defaultKeyRef, { ref: provider.defaultKeyRef, models: [], provider: id });
    }
    const keys = [];
    for (const entry of refs.values()) {
      const status = await keyStatus(ctx, entry.ref);
      keys.push({ ...entry, ...status });
    }
    return sendJson(res, 200, { ok: true, keys });
  }

  if (method === 'POST' && sub === '/key') {
    const body = await readBody(req);
    const ref = String(body.ref || '').trim();
    if (!ref) return sendJson(res, 400, { ok: false, error: { code: 'BAD_REF', message: '缺少凭据引用名。' } });
    const result = await setKey(ctx, ref, body.value);
    return sendJson(res, 200, { ok: true, ...result });
  }

  if (method === 'POST' && sub === '/key/delete') {
    const body = await readBody(req);
    const ref = String(body.ref || '').trim();
    if (!ref) return sendJson(res, 400, { ok: false, error: { code: 'BAD_REF', message: '缺少凭据引用名。' } });
    const result = await unsetKey(ctx, ref);
    return sendJson(res, 200, { ok: true, ...result });
  }

  if (method === 'POST' && sub === '/key/test') {
    const body = await readBody(req);
    const model = findModel(config, String(body.modelId || ''));
    if (!model) return sendJson(res, 404, { ok: false, error: { code: 'MODEL_NOT_FOUND', message: '找不到模型。' } });
    const key = await resolveKey(ctx, config, model);
    const provider = providerFor(config, model);
    const baseUrl = String(provider.baseUrl || 'https://www.token01.net/v1').replace(/\/+$/, '');
    const payload = await requestJson(`${baseUrl}/models`, {
      method: 'GET',
      headers: { authorization: `Bearer ${key.value}` },
      timeoutMs: 30000,
    });
    const list = Array.isArray(payload?.data) ? payload.data : [];
    const ids = list.map((item) => String(item?.id || '')).filter(Boolean);
    const matched = ids.includes(model.modelId) || ids.includes(model.id) || ids.length === 0;
    return sendJson(res, 200, {
      ok: true,
      modelId: model.id,
      upstreamModel: model.modelId,
      keySource: key.source,
      keyRef: key.ref,
      reachable: true,
      modelListed: matched,
      models: ids.slice(0, 50),
    });
  }

  if (method === 'GET' && sub === '/usage') {
    const limit = Math.max(1, Math.min(Number(url.searchParams.get('limit')) || 2000, 10000));
    const records = readUsage(usagePath(pluginDir), limit);
    const summary = summarizeUsage(records);
    return sendJson(res, 200, { ok: true, summary, records: records.slice().reverse() });
  }

  if (method === 'POST' && sub === '/usage/clear') {
    const body = await readBody(req);
    if (body.confirm !== 'CLEAR') {
      return sendJson(res, 400, { ok: false, error: { code: 'CONFIRM_REQUIRED', message: '清空统计需要确认：请传 confirm: "CLEAR"。' } });
    }
    const file = usagePath(pluginDir);
    if (!fs.existsSync(file)) return sendJson(res, 200, { ok: true, backup: null });
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..+$/, '');
    const backup = path.join(pluginDir, `usage-backup-${stamp}.jsonl`);
    fs.renameSync(file, backup);
    return sendJson(res, 200, { ok: true, backup });
  }

  if (method === 'POST' && sub === '/estimate') {
    const body = await readBody(req);
    const kind = body.kind === 'video' ? 'video' : 'image';
    const args = body.args && typeof body.args === 'object' ? body.args : {};
    const modelId = String(body.model || 'auto');
    if (modelId === 'auto') {
      const plan = buildRoutingPlan(config, kind, args);
      if (!plan.chosen) {
        return sendJson(res, 400, {
          ok: false,
          error: { code: 'NO_FEASIBLE_MODEL', message: plan.reason },
          plan,
        });
      }
      return sendJson(res, 200, {
        ok: true,
        kind,
        model: plan.chosen.id,
        modelName: plan.chosen.name,
        estimate: plan.chosen.estimate,
        reason: plan.reason,
        analysis: plan.analysis,
        chosen: plan.chosen,
        candidates: plan.candidates.slice(0, 5),
      });
    }
    const model = findModel(config, modelId);
    if (!model) return sendJson(res, 404, { ok: false, error: { code: 'MODEL_NOT_FOUND', message: '找不到模型。' } });
    if (model.kind !== kind) {
      return sendJson(res, 400, { ok: false, error: { code: 'KIND_MISMATCH', message: `「${model.name}」是${model.kind === 'video' ? '视频' : '图片'}模型。` } });
    }
    return sendJson(res, 200, {
      ok: true,
      kind,
      model: model.id,
      modelName: model.name,
      estimate: estimate(model, args),
      reason: '指定模型',
      candidates: [],
    });
  }

  return sendJson(res, 404, { ok: false, error: { code: 'NOT_FOUND', message: `未知接口：${method} ${sub}` } });
}

export function createApiHandler({ ctx, config, configPath, pluginDir }) {
  return async (req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://localhost');
      await handleApi(req, res, url, { ctx, config, configPath, pluginDir });
    } catch (error) {
      const status = Number(error?.status) || (error?.code === 'MISSING_API_KEY' ? 400 : 500);
      const payload = {
        ok: false,
        error: {
          code: error?.code || 'ERROR',
          message: error?.message || String(error),
          details: error?.details,
        },
      };
      if (!res.headersSent) sendJson(res, status, payload);
      else try { res.end(); } catch { /* ignore */ }
    }
  };
}

const MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.bmp': 'image/bmp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.mkv': 'video/x-matroska',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
};

export function createMediaHandler({ config }) {
  return (req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://localhost');
      const rel = url.searchParams.get('path') || '';
      if (!rel) return sendText(res, 400, 'missing path');
      const root = path.resolve(config.outputDir);
      const file = path.resolve(root, rel);
      if (!(file === root || file.startsWith(root + path.sep))) return sendText(res, 403, 'forbidden');
      let stat;
      try {
        stat = fs.statSync(file);
      } catch {
        return sendText(res, 404, 'not found');
      }
      if (!stat.isFile()) return sendText(res, 404, 'not found');
      const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
      const range = req.headers.range;
      if (range) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(String(range));
        if (!match) return sendText(res, 416, 'bad range');
        let start;
        let end;
        if (match[1] === '' && match[2] !== '') {
          start = Math.max(0, stat.size - Number(match[2]));
          end = stat.size - 1;
        } else {
          start = Number(match[1] || 0);
          end = match[2] ? Number(match[2]) : stat.size - 1;
        }
        if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start > end || start >= stat.size) {
          res.writeHead(416, { 'content-range': `bytes */${stat.size}`, 'cache-control': 'no-store' });
          res.end();
          return;
        }
        end = Math.min(end, stat.size - 1);
        res.writeHead(206, {
          'content-type': type,
          'content-length': end - start + 1,
          'content-range': `bytes ${start}-${end}/${stat.size}`,
          'accept-ranges': 'bytes',
          'cache-control': 'no-store',
        });
        if (req.method === 'HEAD') return res.end();
        fs.createReadStream(file, { start, end }).pipe(res);
        return;
      }
      res.writeHead(200, {
        'content-type': type,
        'content-length': stat.size,
        'accept-ranges': 'bytes',
        'cache-control': 'no-store',
      });
      if (req.method === 'HEAD') return res.end();
      fs.createReadStream(file).pipe(res);
    } catch {
      if (!res.headersSent) sendText(res, 500, 'internal error');
      else try { res.end(); } catch { /* ignore */ }
    }
  };
}
