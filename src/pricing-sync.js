/**
 * Price synchronisation for relays.
 *
 * Two remote formats are understood:
 *   1. New API / One API public pricing: GET /api/pricing (no auth).
 *      Used by token01.net and most New-API-compatible relays.
 *   2. A generic JSON document, documented in README.zh-CN.md.
 *
 * Only `pricing` and `pricingGroup`-related metadata are changed.  A failed
 * sync never wipes an existing price: the old numbers stay usable.
 */
import { saveConfig, normalizePricingSource } from './config.js';
import { requestJson, MediaError } from './http.js';

const inflight = new Map();

function nowIso(value) {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'string' && value) return value;
  return new Date().toISOString();
}

function num(value, fallback = NaN) {
  if (value === null || value === undefined || value === '') return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function canonicalTier(value) {
  const s = String(value ?? '').trim();
  if (!s) return '';
  const k = /^(\d+(?:\.\d+)?)\s*k$/i.exec(s);
  if (k) return `${k[1]}K`;
  if (/^\d+p$/i.test(s)) return s.toLowerCase();
  if (s.toLowerCase() === 'auto') return 'auto';
  return s;
}

function lower(value) {
  return String(value ?? '').trim().toLowerCase();
}

function getGroupValue(obj, groupKey) {
  if (!obj || typeof obj !== 'object') return undefined;
  if (obj[groupKey] !== undefined) return obj[groupKey];
  const wanted = lower(groupKey);
  for (const [key, value] of Object.entries(obj)) {
    if (lower(key) === wanted) return value;
  }
  return undefined;
}

function groupRatioFor(groupRatio, groupKey) {
  if (!groupRatio || typeof groupRatio !== 'object') return { ratio: NaN, found: false };
  const raw = getGroupValue(groupRatio, groupKey);
  if (raw === undefined) return { ratio: NaN, found: false };
  const ratio = num(raw);
  return { ratio, found: Number.isFinite(ratio) };
}

function asStringArray(value) {
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  if (typeof value === 'string' && value.trim()) return [value.trim()];
  return [];
}

function lookupEntry(map, keys) {
  for (const key of keys) {
    if (!key) continue;
    const found = map.get(lower(key));
    if (found) return found;
  }
  return null;
}

function buildNewApiIndex(payload) {
  const data = new Map();
  for (const entry of Array.isArray(payload?.data) ? payload.data : []) {
    if (!entry || typeof entry !== 'object') continue;
    for (const key of [entry.model_name, entry.model_id, entry.id, entry.name]) {
      if (key) data.set(lower(key), entry);
    }
  }
  const video = new Map();
  if (payload?.video_pricing && typeof payload.video_pricing === 'object') {
    for (const [key, value] of Object.entries(payload.video_pricing)) {
      if (value && typeof value === 'object') video.set(lower(key), value);
    }
  }
  return { data, video };
}

function tierKeyOf(tier, fallback = '') {
  return canonicalTier(tier?.resolution ?? tier?.size ?? tier?.quality ?? tier?.name ?? tier?.label ?? fallback);
}

function chooseDefaultTier(model, pricing, official) {
  const keys = Object.keys(official);
  if (!keys.length) return pricing.defaultTier || '';
  const current = canonicalTier(pricing.defaultTier);
  if (current && official[current] !== undefined) return current;
  const preferred = canonicalTier(model.defaultSize || model.defaultResolution || pricing.defaultTier);
  if (preferred && official[preferred] !== undefined) return preferred;
  return keys[0];
}

function normalizeOfficial(raw) {
  const official = {};
  if (!raw || typeof raw !== 'object') return official;
  for (const [key, value] of Object.entries(raw)) {
    const tier = canonicalTier(key);
    const price = num(value);
    if (tier && Number.isFinite(price) && price >= 0) official[tier] = price;
  }
  return official;
}

function applyDurationRules(pricing, rules) {
  if (!rules || typeof rules !== 'object') return;
  const threshold = num(rules.short_max_seconds);
  if (Number.isFinite(threshold)) pricing.longDurationThreshold = threshold;
  const longMultiplier = num(rules.long_multiplier);
  if (Number.isFinite(longMultiplier)) pricing.longDurationMultiplier = longMultiplier;
  const fastMultiplier = num(rules.fast_multiplier);
  if (Number.isFinite(fastMultiplier)) pricing.fastModeMultiplier = fastMultiplier;
  const promptPrice = num(rules.context_ir_price_cny);
  if (Number.isFinite(promptPrice)) pricing.promptEnhancementPrice = promptPrice;
  const ultraHd = num(rules.ultra_hd_max_seconds);
  if (Number.isFinite(ultraHd)) pricing.ultraHdMaxSeconds = ultraHd;
}

function finishInputPrices(pricing, model) {
  if (Number.isFinite(pricing.inputImagePrice) && pricing.longDurationThreshold && num(pricing.longDurationMultiplier, 1) > 1) {
    pricing.inputImagePriceLong = pricing.inputImagePrice * num(pricing.longDurationMultiplier, 2);
  }
  if (pricing.inputImagePrice === undefined) delete pricing.inputImagePrice;
  if (pricing.inputImagePriceLong === undefined) delete pricing.inputImagePriceLong;
  if (pricing.inputVideoPrice === undefined) delete pricing.inputVideoPrice;
  if (model.kind === 'image') {
    delete pricing.longDurationThreshold;
    delete pricing.longDurationMultiplier;
    delete pricing.fastModeMultiplier;
    delete pricing.promptEnhancementPrice;
    delete pricing.inputImagePriceLong;
    delete pricing.inputVideoPrice;
    delete pricing.inputImageFree;
  }
}

function setCommonPricing(model, pricing, providerId, type, url, groupKey, at) {
  pricing.currency = 'CNY';
  pricing.groupRatio = Number.isFinite(Number(pricing.groupRatio)) ? Number(pricing.groupRatio) : 1;
  pricing.source = { provider: providerId, type, url, group: groupKey };
  pricing.syncedAt = at;
  model.pricing = pricing;
}

/**
 * Parse New API's public /api/pricing response into existing models.
 * Returns { updated, skipped, warnings }.
 */
export function parseNewApiPricing(payload, { providerId, url, models, now } = {}) {
  const at = nowIso(now);
  const warnings = [];
  let updated = 0;
  let skipped = 0;
  const index = buildNewApiIndex(payload);
  const groupRatios = payload?.group_ratio && typeof payload.group_ratio === 'object' ? payload.group_ratio : {};

  for (const model of Array.isArray(models) ? models : []) {
    if (!model || model.provider !== providerId) continue;
    const groupKey = String(model.pricingGroup || model.group || '').trim();
    if (!groupKey) {
      skipped += 1;
      warnings.push(`${model.id}: 未设置 pricingGroup（中转站内部 group 名），跳过。`);
      continue;
    }
    const entry = lookupEntry(index.data, [model.modelId, model.id]);
    const videoEntry = lookupEntry(index.video, [model.modelId, model.id]);
    const enableGroups = asStringArray(entry?.enable_groups || videoEntry?.enable_groups);
    if (enableGroups.length && !enableGroups.some((g) => lower(g) === lower(groupKey))) {
      skipped += 1;
      warnings.push(`${model.id}: 分组 ${groupKey} 不在可用分组中（${enableGroups.join(', ')}），跳过。`);
      continue;
    }
    const { ratio, found: ratioFound } = groupRatioFor(groupRatios, groupKey);
    const effectiveRatio = ratioFound ? ratio : 1;
    if (!ratioFound) warnings.push(`${model.id}: 未找到分组 ${groupKey} 的倍率，按 ×1 估算。`);

    const official = {};
    let defaultBase = NaN;
    const tiers = Array.isArray(videoEntry?.tiers) ? videoEntry.tiers : [];
    if (tiers.length) {
      const resolvedTiers = tiers.filter((t) => t && tierKeyOf(t));
      const useTiers = resolvedTiers.length ? resolvedTiers : tiers;
      for (const tier of useTiers) {
        const excluded = asStringArray(tier?.excluded_groups);
        if (excluded.some((g) => lower(g) === lower(groupKey))) continue;
        const groupPrices = tier?.group_prices;
        const base = num(getGroupValue(groupPrices, groupKey) ?? tier?.price);
        if (!Number.isFinite(base) || base < 0) continue;
        const key = tierKeyOf(tier, model.pricing?.defaultTier || 'default');
        if (!key) continue;
        official[key] = base;
        if (key === canonicalTier(model.pricing?.defaultTier)) defaultBase = base;
      }
      if (defaultBase !== defaultBase) {
        const preferredKey = canonicalTier(model.pricing?.defaultTier || model.defaultResolution);
        if (preferredKey && official[preferredKey] !== undefined) defaultBase = official[preferredKey];
        else if (Object.keys(official).length) defaultBase = official[Object.keys(official)[0]];
      }
    } else if (entry) {
      const base = num(entry.model_price);
      if (Number.isFinite(base) && base >= 0) {
        const tier = canonicalTier(model.pricing?.defaultTier || (model.kind === 'image' ? model.defaultSize : model.defaultResolution) || 'default');
        official[tier || 'default'] = base;
        defaultBase = base;
      }
    }

    if (!Object.keys(official).length) {
      skipped += 1;
      warnings.push(`${model.id}: 价格源中没有找到可用价格，跳过。`);
      continue;
    }

    const pricing = { ...(model.pricing || {}) };
    pricing.official = official;
    pricing.groupRatio = effectiveRatio;
    pricing.defaultTier = chooseDefaultTier(model, pricing, official);
    pricing.availableGroups = enableGroups;
    const groupNotes = asStringArray(getGroupValue(entry?.group_notes, groupKey) || getGroupValue(videoEntry?.group_notes, groupKey));
    if (groupNotes.length) pricing.groupNotes = groupNotes;

    const groupInput = getGroupValue(videoEntry?.group_input_prices, groupKey);
    const inputImageBase = num(
      getGroupValue(groupInput, 'input_image_price')
      ?? videoEntry?.input_image_price
      ?? entry?.input_image_price,
    );
    if (Number.isFinite(inputImageBase)) pricing.inputImagePrice = inputImageBase * effectiveRatio;
    const freeImages = num(getGroupValue(groupInput, 'free_input_images') ?? videoEntry?.free_input_images);
    if (Number.isFinite(freeImages)) pricing.inputImageFree = freeImages;

    const sameAsOutput = getGroupValue(groupInput, 'input_video_same_as_output')
      ?? videoEntry?.input_video_same_as_output
      ?? entry?.input_video_same_as_output;
    if (sameAsOutput === true || sameAsOutput === 1 || lower(sameAsOutput) === 'true') {
      if (Number.isFinite(defaultBase)) pricing.inputVideoPrice = defaultBase * effectiveRatio;
    } else {
      const inputVideoBase = num(
        getGroupValue(groupInput, 'input_video_price')
        ?? videoEntry?.input_video_price
        ?? entry?.input_video_price,
      );
      if (Number.isFinite(inputVideoBase)) pricing.inputVideoPrice = inputVideoBase * effectiveRatio;
    }

    applyDurationRules(pricing, entry?.video_duration_price_rules || videoEntry?.video_duration_price_rules);
    finishInputPrices(pricing, model);
    setCommonPricing(model, pricing, providerId, 'newapi', url, groupKey, at);
    updated += 1;
  }
  return { updated, skipped, warnings };
}

function findGenericEntry(payload, model) {
  const container = payload?.models ?? payload?.prices ?? payload;
  if (Array.isArray(container)) {
    return container.find((entry) => {
      if (!entry || typeof entry !== 'object') return false;
      return [entry.id, entry.modelId, entry.model_id, entry.name].some((v) => lower(v) === lower(model.id) || lower(v) === lower(model.modelId));
    }) || null;
  }
  if (container && typeof container === 'object') {
    for (const key of [model.modelId, model.id]) {
      if (!key) continue;
      if (container[key] !== undefined) return container[key];
      const foundKey = Object.keys(container).find((k) => lower(k) === lower(key));
      if (foundKey) return container[foundKey];
    }
  }
  return null;
}

function genericGroups(entry) {
  if (!entry || typeof entry !== 'object') return null;
  for (const key of ['groups', 'groupPrices', 'group_prices']) {
    if (entry[key] && typeof entry[key] === 'object' && !Array.isArray(entry[key])) return entry[key];
  }
  return null;
}

/**
 * Parse a generic JSON document.  Prices are base list prices; groupRatio is
 * applied by pricing.js.  Optional input*Price fields are actual unit prices.
 */
export function parseGenericJsonPricing(payload, { providerId, url, models, now } = {}) {
  const at = nowIso(now);
  const warnings = [];
  let updated = 0;
  let skipped = 0;

  for (const model of Array.isArray(models) ? models : []) {
    if (!model || model.provider !== providerId) continue;
    const found = findGenericEntry(payload, model);
    if (found === null || found === undefined) {
      skipped += 1;
      warnings.push(`${model.id}: JSON 中没有对应条目，跳过。`);
      continue;
    }
    const entry = typeof found === 'number' ? { official: { [canonicalTier(model.pricing?.defaultTier || 'default')]: found } } : found;
    if (!entry || typeof entry !== 'object') {
      skipped += 1;
      warnings.push(`${model.id}: JSON 条目格式不支持，跳过。`);
      continue;
    }
    const groups = genericGroups(entry);
    let groupKey = String(model.pricingGroup || model.group || '').trim();
    let groupEntry = entry;
    let availableGroups = Array.isArray(entry.enable_groups) ? entry.enable_groups.map(String) : [];
    if (groups) {
      availableGroups = Object.keys(groups);
      if (!groupKey) {
        skipped += 1;
        warnings.push(`${model.id}: JSON 使用 groups，请为模型设置 pricingGroup。`);
        continue;
      }
      groupEntry = getGroupValue(groups, groupKey);
      if (!groupEntry || typeof groupEntry !== 'object') {
        skipped += 1;
        warnings.push(`${model.id}: 分组 ${groupKey} 不在 JSON 的 groups 中（${availableGroups.join(', ')}）。`);
        continue;
      }
    }
    const official = normalizeOfficial(groupEntry.official ?? groupEntry.prices ?? groupEntry.price ?? entry.official ?? entry.prices);
    if (!Object.keys(official).length) {
      skipped += 1;
      warnings.push(`${model.id}: JSON 条目缺少 official 价格表，跳过。`);
      continue;
    }
    const pricing = { ...(model.pricing || {}) };
    pricing.official = official;
    pricing.groupRatio = num(groupEntry.groupRatio ?? entry.groupRatio, 1);
    pricing.defaultTier = chooseDefaultTier(model, pricing, official);
    pricing.availableGroups = availableGroups;
    const notes = asStringArray(groupEntry.notes ?? groupEntry.groupNotes ?? entry.groupNotes);
    if (notes.length) pricing.groupNotes = notes;
    for (const key of ['inputImagePrice', 'inputImagePriceLong', 'inputImageFree', 'inputVideoPrice', 'longDurationThreshold', 'longDurationMultiplier', 'fastModeMultiplier', 'promptEnhancementPrice']) {
      const value = num(groupEntry[key] ?? entry[key]);
      if (Number.isFinite(value)) pricing[key] = value;
    }
    finishInputPrices(pricing, model);
    setCommonPricing(model, pricing, providerId, 'json', url, groupKey, at);
    updated += 1;
  }
  return { updated, skipped, warnings };
}

function sourceOf(provider) {
  const ps = normalizePricingSource(provider?.pricingSource);
  let url = ps.url;
  if (!url && ps.type !== 'manual') {
    try {
      const parsed = new URL(String(provider?.baseUrl || ''));
      url = `${parsed.origin}/api/pricing`;
    } catch {
      // leave empty
    }
  }
  return { ...ps, url };
}

function isFresh(ps, now) {
  if (!ps.lastSyncAt) return false;
  const last = Date.parse(ps.lastSyncAt);
  if (!Number.isFinite(last)) return false;
  const minutes = Number(ps.refreshMinutes);
  if (!Number.isFinite(minutes) || minutes <= 0) return false;
  return Date.parse(now) - last < minutes * 60_000;
}

function replaceConfig(config, next) {
  for (const key of Object.keys(config)) delete config[key];
  Object.assign(config, next);
}

function markAttempt(config, configPath, providerId, ps, result) {
  const next = JSON.parse(JSON.stringify(config));
  const provider = next.providers?.[providerId];
  if (!provider) return;
  provider.pricingSource = { ...normalizePricingSource(provider.pricingSource), ...ps, lastResult: result };
  if (result.ok) provider.pricingSource.lastSyncAt = result.at;
  else provider.pricingSource.lastAttemptAt = result.at;
  saveConfig(configPath, next);
  replaceConfig(config, next);
}

/**
 * Synchronise one provider.  `force=false` honours refreshMinutes and is used
 * by the background refresher; the panel button and POST endpoint use force.
 */
export async function syncProviderPrices({
  config,
  configPath,
  providerId,
  force = true,
  fetchJson = requestJson,
  now = new Date(),
} = {}) {
  const id = String(providerId || '').trim();
  const provider = config?.providers?.[id];
  if (!provider) {
    throw new MediaError(`找不到供应商：${id || '(空)'}`, { code: 'PROVIDER_NOT_FOUND', status: 404 });
  }
  const ps = sourceOf(provider);
  if (ps.type === 'manual') {
    return { providerId: id, ok: true, skipped: true, reason: 'manual', updated: 0, skippedModels: 0, warnings: [], message: '价格源为 manual，跳过同步。' };
  }
  if (!ps.url) {
    const message = `供应商 ${id} 的价格源为 ${ps.type}，但没有配置 URL。`;
    throw new MediaError(message, { code: 'PRICING_URL_MISSING', status: 400 });
  }
  if (!force && isFresh(ps, now)) {
    return { providerId: id, ok: true, skipped: true, reason: 'fresh', updated: 0, skippedModels: 0, warnings: [], message: '价格仍在刷新周期内。' };
  }
  if (inflight.has(id)) return inflight.get(id);

  const task = (async () => {
    const at = nowIso(now);
    try {
      const payload = await fetchJson(ps.url, { method: 'GET', timeoutMs: 30000 });
      const next = JSON.parse(JSON.stringify(config));
      const models = Array.isArray(next.models) ? next.models : [];
      const parsed = ps.type === 'newapi'
        ? parseNewApiPricing(payload, { providerId: id, url: ps.url, models, now: at })
        : parseGenericJsonPricing(payload, { providerId: id, url: ps.url, models, now: at });
      const result = {
        providerId: id,
        ok: true,
        skipped: false,
        updated: parsed.updated,
        skippedModels: parsed.skipped,
        warnings: parsed.warnings,
        at,
        message: `已同步 ${parsed.updated} 个模型${parsed.skipped ? `，跳过 ${parsed.skipped} 个` : ''}${parsed.warnings.length ? `，${parsed.warnings.length} 条提醒` : ''}。`,
      };
      const providerNext = next.providers?.[id];
      if (providerNext) {
        providerNext.pricingSource = {
          ...normalizePricingSource(providerNext.pricingSource),
          ...ps,
          lastSyncAt: at,
          lastResult: { ok: true, at, updated: result.updated, skippedModels: result.skippedModels, warnings: result.warnings },
        };
      }
      saveConfig(configPath, next);
      replaceConfig(config, next);
      return result;
    } catch (error) {
      const at = nowIso(now);
      try {
        markAttempt(config, configPath, id, ps, { ok: false, at, error: String(error?.message || error) });
      } catch {
        // keep the original error
      }
      throw error;
    }
  })();
  inflight.set(id, task);
  try {
    return await task;
  } finally {
    inflight.delete(id);
  }
}

/**
 * Refresh every stale provider.  Never throws for one provider's failure.
 */
export async function syncStaleProviders({ config, configPath, fetchJson = requestJson, now = new Date() } = {}) {
  const results = [];
  for (const [id, provider] of Object.entries(config?.providers || {})) {
    const ps = sourceOf(provider);
    if (ps.type === 'manual') continue;
    try {
      const result = await syncProviderPrices({ config, configPath, providerId: id, force: false, fetchJson, now });
      results.push(result);
    } catch (error) {
      results.push({ providerId: id, ok: false, skipped: false, updated: 0, skippedModels: 0, warnings: [], error: String(error?.message || error) });
    }
  }
  return results;
}

export function pricingSyncStatus(config) {
  const out = {};
  for (const [id, provider] of Object.entries(config?.providers || {})) {
    const ps = sourceOf(provider);
    out[id] = {
      type: ps.type,
      url: ps.url,
      refreshMinutes: ps.refreshMinutes,
      lastSyncAt: ps.lastSyncAt || '',
      lastAttemptAt: ps.lastAttemptAt || '',
      lastResult: ps.lastResult || null,
    };
  }
  return out;
}
