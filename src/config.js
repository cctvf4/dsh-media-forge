import fs from 'node:fs';
import path from 'node:path';
import { defaultConfig } from './defaults.js';

export function defaultOutputDir(dataDir) {
  return path.join(dataDir, 'outputs');
}

function mergeDeep(base, patch) {
  if (Array.isArray(base) || Array.isArray(patch)) return patch === undefined ? base : patch;
  if (!base || typeof base !== 'object' || !patch || typeof patch !== 'object') {
    return patch === undefined ? base : patch;
  }
  const out = { ...base };
  for (const [key, value] of Object.entries(patch)) {
    out[key] = mergeDeep(base[key], value);
  }
  return out;
}

export function normalizeModel(model, template) {
  const base = template ? JSON.parse(JSON.stringify(template)) : {};
  const merged = mergeDeep(base, model);
  merged.id = String(merged.id || '').trim();
  merged.name = String(merged.name || merged.id || '未命名模型');
  merged.kind = merged.kind === 'video' ? 'video' : 'image';
  merged.provider = String(merged.provider || 'token01');
  merged.modelId = String(merged.modelId || merged.id);
  merged.group = String(merged.group || '');
  merged.pricingGroup = String(merged.pricingGroup || merged.pricing?.group || '').trim();
  merged.keyRef = String(merged.keyRef || '');
  merged.enabled = merged.enabled !== false;
  merged.tags = Array.isArray(merged.tags) ? merged.tags.map(String).filter(Boolean) : [];
  merged.priority = Number.isFinite(Number(merged.priority)) ? Number(merged.priority) : 50;
  merged.timeoutMs = Number.isFinite(Number(merged.timeoutMs)) ? Number(merged.timeoutMs) : (merged.kind === 'video' ? 1500000 : 600000);
  merged.pricing = merged.pricing && typeof merged.pricing === 'object' ? merged.pricing : { unit: merged.kind === 'video' ? 'per_second' : 'per_image', currency: 'CNY', official: {}, groupRatio: 1, defaultTier: '' };
  merged.limits = merged.limits && typeof merged.limits === 'object' ? merged.limits : {};
  merged.api = merged.api && typeof merged.api === 'object' ? merged.api : {};
  merged.performance = normalizePerformance(merged.performance);
  merged.notes = String(merged.notes || '');
  return merged;
}

export function normalizePricingSource(value) {
  const raw = value && typeof value === 'object' ? value : {};
  const requested = String(raw.type || '').trim().toLowerCase();
  const type = ['newapi', 'json', 'manual'].includes(requested) ? requested : 'manual';
  const refresh = Number(raw.refreshMinutes);
  return {
    ...raw,
    type,
    url: String(raw.url || '').trim(),
    refreshMinutes: Number.isFinite(refresh) && refresh >= 0 ? refresh : 720,
  };
}

export function normalizeProvider(provider) {
  const raw = provider && typeof provider === 'object' ? provider : {};
  return {
    ...raw,
    id: String(raw.id || 'token01'),
    name: String(raw.name || raw.id || 'token01.net'),
    pricingSource: normalizePricingSource(raw.pricingSource),
  };
}

export function normalizePerformance(value) {
  const raw = value && typeof value === 'object' ? value : {};
  const clamp = (input) => {
    const n = Number(input);
    return Number.isFinite(n) ? Math.max(0, Math.min(5, n)) : 3;
  };
  return {
    quality: clamp(raw.quality),
    speed: clamp(raw.speed),
    reliability: clamp(raw.reliability),
    evidence: String(raw.evidence || ''),
  };
}

export function normalizeRouting(routing) {
  const raw = routing && typeof routing === 'object' ? routing : {};
  const defaults = { capability: 1, quality: 3, speed: 1.5, cost: 2.5, priority: 0.25, reliability: 2 };
  const weights = {};
  for (const key of Object.keys(defaults)) {
    const n = Number(raw.weights?.[key]);
    weights[key] = Number.isFinite(n) && n >= 0 ? n : defaults[key];
  }
  return {
    ...raw,
    maxAttempts: Math.max(1, Math.min(5, Number(raw.maxAttempts) || 3)),
    retryOnFailure: raw.retryOnFailure !== false,
    fallbackOnExplicit: raw.fallbackOnExplicit !== false,
    defaultBoost: Number.isFinite(Number(raw.defaultBoost)) ? Number(raw.defaultBoost) : 8,
    weights,
  };
}

export function loadConfig(dataDir) {
  const configPath = path.join(dataDir, 'config.json');
  const defaults = defaultConfig(defaultOutputDir(dataDir));
  let config;
  if (fs.existsSync(configPath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      config = mergeDeep(defaults, raw);
      // If the user removed a model, keep it removed: only use the stored array.
      if (Array.isArray(raw.models)) {
        const templates = new Map(defaults.models.map((m) => [m.id, m]));
        config.models = raw.models.map((m) => normalizeModel(m, templates.get(m.id) || null));
      } else {
        config.models = defaults.models.map((m) => normalizeModel(m, m));
      }
      config.providers = mergeDeep(defaults.providers, raw.providers || {});
      config.providers = Object.fromEntries(
        Object.entries(config.providers).map(([id, provider]) => [id, normalizeProvider({ ...provider, id })]),
      );
      config.routing = normalizeRouting(mergeDeep(defaults.routing, raw.routing || {}));
    } catch (error) {
      console.error(`[dsh-media-forge] config.json 读取失败，使用默认配置: ${error.message}`);
      config = defaults;
    }
  } else {
    config = defaults;
  }
  config.version = 1;
  config.outputDir = String(config.outputDir || defaults.outputDir);
  config.models = config.models.map((m) => normalizeModel(m, null));
  config.providers = Object.fromEntries(
    Object.entries(config.providers || {}).map(([id, provider]) => [id, normalizeProvider({ ...provider, id })]),
  );
  config.routing = normalizeRouting(config.routing);
  saveConfig(configPath, config);
  return { config, configPath, dataDir };
}

export function saveConfig(configPath, config) {
  const dir = path.dirname(configPath);
  fs.mkdirSync(dir, { recursive: true });
  const text = JSON.stringify(config, null, 2);
  const tmp = `${configPath}.tmp-${process.pid}`;
  try {
    fs.writeFileSync(tmp, text, 'utf8');
    fs.renameSync(tmp, configPath);
  } catch {
    try { fs.unlinkSync(tmp); } catch { /* ignore */ }
    fs.writeFileSync(configPath, text, 'utf8');
  }
}

export function findModel(config, id) {
  return config.models.find((m) => m.id === id) || config.models.find((m) => m.modelId === id) || null;
}

export function providerFor(config, model) {
  return config.providers[model.provider] || config.providers.token01 || { id: 'token01', name: 'token01.net', type: 'openai-compatible', baseUrl: 'https://www.token01.net/v1', defaultKeyRef: '', timeoutMs: 900000 };
}

export function maskSecret(value) {
  if (!value) return '';
  const s = String(value);
  if (s.length <= 8) return '••••';
  return `${s.slice(0, 3)}…${s.slice(-3)}`;
}
