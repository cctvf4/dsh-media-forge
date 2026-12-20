import fs from 'node:fs';
import path from 'node:path';
import { resolveKey } from './credentials.js';
import { providerFor } from './config.js';
import { MediaError, downloadToFile, requestJson, saveBase64, extensionFor } from './http.js';
import { outputPlan, uniqueFile, relativeTo, mediaUrl } from './output.js';

const MIME = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.bmp': 'image/bmp', '.tif': 'image/tiff', '.tiff': 'image/tiff',
};

function sniffImageExt(buffer, fallback = '.png') {
  if (!buffer || buffer.length < 4) return fallback;
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return '.png';
  if (buffer[0] === 0xff && buffer[1] === 0xd8) return '.jpg';
  if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46) return '.gif';
  if (buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP') return '.webp';
  if (buffer[0] === 0x42 && buffer[1] === 0x4d) return '.bmp';
  return fallback;
}

function toReference(value, config) {
  const s = String(value || '').trim();
  if (!s) return null;
  if (/^data:/i.test(s) || /^https?:\/\//i.test(s)) return s;
  let p = s;
  if (!path.isAbsolute(p)) {
    const cwdPath = path.resolve(process.cwd(), p);
    const outPath = path.resolve(config.outputDir || '.', p);
    p = fs.existsSync(cwdPath) ? cwdPath : outPath;
  }
  if (!fs.existsSync(p) || !fs.statSync(p).isFile()) {
    throw new MediaError(`参考图不存在：${s}`, { code: 'REFERENCE_NOT_FOUND', retryable: false });
  }
  const stat = fs.statSync(p);
  if (stat.size > 25 * 1024 * 1024) {
    throw new MediaError(`参考图过大（${(stat.size / 1024 / 1024).toFixed(1)} MB）：${s}`, { code: 'REFERENCE_TOO_LARGE', retryable: false });
  }
  const ext = path.extname(p).toLowerCase();
  const mime = MIME[ext] || 'application/octet-stream';
  const b64 = fs.readFileSync(p).toString('base64');
  return `data:${mime};base64,${b64}`;
}

function clampCount(model, args) {
  const max = Math.max(1, Number(model.limits?.maxN) || 1);
  const n = Math.max(1, Math.min(Number(args.n) || 1, max));
  return n;
}

function normalizeSize(model, args) {
  const sizes = Array.isArray(model.limits?.sizes) ? model.limits.sizes : [];
  const size = args.size || model.defaultSize || model.pricing?.defaultTier || '1K';
  if (String(size) === 'auto' && sizes.length && !sizes.includes('auto')) return model.defaultSize || model.pricing?.defaultTier || '1K';
  return size;
}

function pickImages(json) {
  const data = Array.isArray(json?.data) ? json.data : Array.isArray(json?.images) ? json.images : Array.isArray(json?.result?.data) ? json.result.data : null;
  if (!data) return [];
  return data.map((item) => {
    if (typeof item === 'string') return { url: item };
    if (item && typeof item === 'object') return item;
    return null;
  }).filter(Boolean);
}

export async function callImageModel({ ctx, config, model, args, signal }) {
  const provider = providerFor(config, model);
  const api = model.api || {};
  const keyInfo = await resolveKey(ctx, config, model);
  const baseUrl = String(provider.baseUrl || '').replace(/\/+$/, '');
  const apiPath = String(api.path || '/images/generations');
  const refs = Array.isArray(args.referenceImages) ? args.referenceImages.filter(Boolean) : [];
  if (refs.length > (Number(model.limits?.maxReferenceImages) || 0) && Number(model.limits?.maxReferenceImages) > 0) {
    throw new MediaError(`「${model.name}」最多支持 ${model.limits.maxReferenceImages} 张参考图，本次给了 ${refs.length} 张。`, { code: 'TOO_MANY_REFERENCES', retryable: false });
  }
  const wantsLayer = Boolean(args.layer || args.layerDecomposition);
  if (wantsLayer && !model.limits?.supportsLayer) {
    throw new MediaError(`「${model.name}」当前分组不支持图层拆分。`, { code: 'LAYER_NOT_SUPPORTED', retryable: false });
  }
  const converted = refs.map((r) => toReference(r, config)).filter(Boolean);
  const body = {
    model: model.modelId,
    prompt: String(args.prompt || ''),
    n: clampCount(model, args),
    size: normalizeSize(model, args),
  };
  const responseFormat = args.responseFormat || api.responseFormat;
  if (responseFormat) body.response_format = responseFormat;
  if (converted.length) {
    const useArray = /^gpt-image/i.test(model.modelId) || converted.length > 1;
    body.image = useArray ? converted : converted[0];
  }
  if (model.modelId === 'Doubao-Seedream-5.5') body.watermark = false;
  if (args.background) body.background = args.background;
  if (args.outputFormat) body.output_format = args.outputFormat;
  if (args.aspectRatio) body.aspect_ratio = args.aspectRatio;
  if (args.seed !== undefined && args.seed !== null && args.seed !== '') body.seed = Number(args.seed);
  if (args.quality) body.quality = args.quality;
  if (wantsLayer) {
    if (model.modelId === 'Doubao-Seedream-5.5') {
      body.layer_decomposition = true;
    } else {
      body.task = 'layer';
      if (api.layerGroup) body.group = api.layerGroup;
    }
  }
  if (api.extraParams && typeof api.extraParams === 'object') Object.assign(body, api.extraParams);
  if (args.extraParams && typeof args.extraParams === 'object') Object.assign(body, args.extraParams);

  let url = `${baseUrl}${apiPath.startsWith('/') ? apiPath : `/${apiPath}`}`;
  if (wantsLayer && model.modelId !== 'Doubao-Seedream-5.5' && api.layerGroup) {
    url += `${url.includes('?') ? '&' : '?'}group=${encodeURIComponent(api.layerGroup)}`;
  }
  const timeoutMs = Number(args.timeoutMs) || Number(model.timeoutMs) || 600000;
  const json = await requestJson(url, {
    method: 'POST',
    headers: { authorization: `Bearer ${keyInfo.value}`, 'content-type': 'application/json' },
    body,
    timeoutMs,
    signal,
  });
  const items = pickImages(json);
  if (!items.length) {
    throw new MediaError(`「${model.name}」没有返回图片。响应：${JSON.stringify(json).slice(0, 300)}`, { code: 'NO_IMAGE', retryable: true, details: json });
  }
  const outputs = [];
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const suffix = items.length > 1 ? `-${i + 1}` : '';
    const plan = outputPlan(config, 'image', model, args.prompt, '.png');
    const baseName = plan.baseName + suffix;
    let saved;
    if (item.b64_json) {
      const buffer = Buffer.from(String(item.b64_json).replace(/^data:[^,]+,/, ''), 'base64');
      if (!buffer.length) throw new MediaError('接口返回了空的 b64_json', { code: 'EMPTY_B64', retryable: true });
      const ext = sniffImageExt(buffer, '.png');
      const file = uniqueFile(plan.dir, baseName, ext);
      fs.writeFileSync(file, buffer);
      saved = { path: file, bytes: buffer.length };
    } else if (item.url) {
      const part = uniqueFile(plan.dir, baseName, '.part');
      const result = await downloadToFile(item.url, part, { timeoutMs: Math.max(60000, timeoutMs), signal });
      const head = Buffer.alloc(12);
      const fd = fs.openSync(part, 'r');
      try { fs.readSync(fd, head, 0, 12, 0); } finally { fs.closeSync(fd); }
      let ext = sniffImageExt(head, '.png');
      if (ext === '.png') {
        // Keep a real content-type extension if the bytes were inconclusive.
        const ctExt = extensionFor(result.contentType, item.url, '.png');
        if (ctExt && ctExt !== '.bin') ext = ctExt;
      }
      const final = uniqueFile(plan.dir, baseName, ext);
      fs.renameSync(part, final);
      saved = { path: final, bytes: result.bytes };
    } else {
      throw new MediaError(`「${model.name}」返回的图片项没有 url/b64_json。`, { code: 'BAD_IMAGE_ITEM', retryable: true, details: item });
    }
    const rel = relativeTo(config.outputDir, saved.path);
    outputs.push({
      path: path.resolve(saved.path),
      bytes: saved.bytes,
      mediaUrl: rel ? mediaUrl(rel) : '',
      revisedPrompt: item.revised_prompt || item.revisedPrompt || '',
      kind: 'image',
    });
  }
  return { outputs, raw: json, keySource: keyInfo.source };
}
