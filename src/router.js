import { findModel } from './config.js';
import { estimate, money } from './pricing.js';

const DEFAULT_WEIGHTS = {
  capability: 1,
  quality: 3,
  speed: 1.5,
  cost: 2.5,
  priority: 0.25,
  reliability: 2,
};

const TEXT_RE = /文字|标题|海报|排版|小字|logo|字幕|书法|文案|slogan|手写|汉字|中文排版|中文海报|国风/i;
const EDIT_RE = /编辑|改图|修改|修图|重绘|局部修改|改稿|多轮|替换|保持|基于|参考图|\bimage\s*to\s*image\b/i;
const LAYER_RE = /图层|分层|拆层|分层素材|\blayer\b/i;
const TRANSPARENT_RE = /透明背景|背景透明|透明底|透明图|抠图|透明png|透明素材/i;
const OBJECT_EDIT_RE = /对象编辑|物体替换|局部替换|物体级|换物|object\s*edit/i;
const EIGHT_K_RE = /8k|超高清/i;
const LONG_VIDEO_RE = /长视频|长片|长镜头|分钟/i;
const AUDIO_RE = /音频|声音|配音|对白|台词|说话|音乐|音效/i;
const DIALOGUE_RE = /对白|台词|说话|角色说话|口型|对口型|对嘴/i;
const MULTILINGUAL_RE = /多语种|外语|英文对白|日语|韩语|方言/i;
const CAMERA_RE = /运镜|镜头运动|推拉|摇移|跟拍|环绕|转场|镜头调度/i;
const ANIMATION_RE = /动画|二次元|动漫|卡通|国漫/i;
const ACTION_RE = /打斗|战斗|武打|打架|战争|action/i;
const PERFORMANCE_RE = /表演|表情|演技|情绪|人物动作/i;
const REALISTIC_RE = /写实|真实|实拍|摄影|照片感|逼真/i;
const QUALITY_RE = /高质量|最好|精品|精细|高精|顶级|质量优先|电影级|高清/i;
const FAST_RE = /快速|快一点|快点|快些|要快|尽快|马上|速度|急|快速出|快速模式/i;
const BUDGET_RE = /便宜|省钱|低成本|性价比|预算|批量|大量|划算|省钱/i;
const BATCH_RE = /批量|大量|多张|一组|系列|套图|分镜/i;
const GIF_RE = /\bgif\b|动图|序列帧|帧动画/i;
const SVG_RE = /\bsvg\b|矢量/i;

const CJK_RE = /[\u3400-\u9fff]/;

function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function hasText(args) {
  return [args.prompt, args.description, args.task, ...(Array.isArray(args.tags) ? args.tags : [])]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

function addNeed(list, id, label, tags, weight, options = {}) {
  if (!tags?.length || list.some((n) => n.id === id)) return;
  list.push({
    id,
    label,
    tags: [...new Set(tags)],
    weight,
    hard: options.hard === true,
  });
}

function listLength(value) {
  return Array.isArray(value) ? value.length : 0;
}

function detectNeeds(kind, args, text) {
  const needs = [];
  const prompt = String(args.prompt || '');
  const hasCjk = CJK_RE.test(prompt);
  const refs = listLength(args.referenceImages);

  if (kind === 'image') {
    if (TEXT_RE.test(text)) {
      if (hasCjk || /中文|汉字|中文排版|中文海报|国风|书法/.test(prompt)) {
        addNeed(needs, 'chinese', '中文排版/汉字', ['中文'], 22);
      }
      addNeed(needs, 'text', '文字/小字渲染', hasCjk ? ['小字', '文字渲染'] : ['文字渲染'], hasCjk ? 18 : 16);
    }
    if (refs > 0 || EDIT_RE.test(text)) addNeed(needs, 'edit', '参考图编辑/多轮改稿', ['编辑'], 18);
    if (refs >= 2) addNeed(needs, 'multiRef', '多图参考', ['多图'], 10);
    if (args.layer === true || args.layerDecomposition === true || LAYER_RE.test(text)) {
      addNeed(needs, 'layer', '图层拆分', ['图层'], 30, { hard: true });
    }
    if (args.background === 'transparent' || TRANSPARENT_RE.test(text)) {
      addNeed(needs, 'transparent', '透明背景', ['透明背景'], 16, { hard: true });
    }
    if (args.size && String(args.size).toUpperCase() === '8K' || EIGHT_K_RE.test(text)) {
      addNeed(needs, '8k', '8K 超高清', ['8K'], 20, { hard: true });
    }
    if (OBJECT_EDIT_RE.test(text)) addNeed(needs, 'objectEdit', '对象级编辑', ['对象编辑'], 16);
    if (GIF_RE.test(text)) addNeed(needs, 'gif', 'GIF/序列帧', ['GIF'], 18, { hard: true });
    if (SVG_RE.test(text)) addNeed(needs, 'svg', 'SVG/矢量', ['SVG'], 18, { hard: true });
  } else {
    const duration = num(args.duration, num(args.durationSeconds, 0));
    if (duration > 15 || LONG_VIDEO_RE.test(text)) addNeed(needs, 'longVideo', '长视频/长镜头', ['长视频'], 14);
    if (refs > 0 || listLength(args.referenceVideos) > 0 || listLength(args.referenceAudios) > 0) {
      addNeed(needs, 'reference', '参考素材/全能参考', ['参考素材', '全能参考'], 18);
    }
    if (args.firstFrame || args.lastFrame) addNeed(needs, 'frames', '首帧/尾帧', ['首尾帧'], 12);
    if (args.generateAudio !== false && (args.generateAudio === true || listLength(args.referenceAudios) > 0 || AUDIO_RE.test(text))) {
      addNeed(needs, 'audio', '音频/音画同步', ['音频', '音画同步'], 14);
    }
    if (DIALOGUE_RE.test(text)) addNeed(needs, 'dialogue', '对白/口型', ['对白', '多语种对白'], 14);
    if (MULTILINGUAL_RE.test(text)) addNeed(needs, 'multilingual', '多语种对白', ['多语种对白'], 16);
    if (ANIMATION_RE.test(text)) addNeed(needs, 'animation', '动画/二次元', ['动画'], 14);
    if (ACTION_RE.test(text)) addNeed(needs, 'action', '打斗/动作', ['打斗'], 14);
    if (PERFORMANCE_RE.test(text)) addNeed(needs, 'performance', '角色表演', ['角色表演'], 12);
    if (CAMERA_RE.test(text)) addNeed(needs, 'camera', '运镜/镜头调度', ['运镜'], 10);
    if (REALISTIC_RE.test(text)) addNeed(needs, 'realistic', '写实/实拍', ['写实'], 8);
    if (String(args.resolution || '').toLowerCase() === '1080p') addNeed(needs, '1080p', '1080p 高清', ['1080p'], 4);
  }

  // 两类模型共有的需求
  if (args.fastMode === true || args.fast === true || FAST_RE.test(text)) addNeed(needs, 'fast', '快速出片', ['快速'], 10);
  if (String(args.quality || '').toLowerCase() === 'high' || QUALITY_RE.test(text)) addNeed(needs, 'quality', '高质量/精细', ['高质量', '高精度'], 14);
  if (REALISTIC_RE.test(text)) addNeed(needs, 'realistic', '写实/实拍', ['写实'], 8);
  if (BUDGET_RE.test(text)) addNeed(needs, 'budget', '预算优先', ['便宜', '性价比'], 12);
  if (num(args.n, 1) > 1 || BATCH_RE.test(text)) addNeed(needs, 'batch', '批量出片', ['性价比', '批量'], 8);

  // 调用方显式传入的标签，也作为路由需求参与评分
  for (const raw of (Array.isArray(args.tags) ? args.tags : [])) {
    const tag = String(raw || '').trim();
    if (tag) addNeed(needs, `tag:${tag}`, `标签：${tag}`, [tag], 10);
  }
  return needs;
}

function sizeSupported(size, sizes = []) {
  if (!size) return true;
  const s = String(size).trim();
  if (!s || s.toLowerCase() === 'auto') return true;
  const list = sizes.map((v) => String(v).toLowerCase());
  if (/^\d+\s*[xX×]\s*\d+$/.test(s)) return list.includes('wxh') || list.includes('auto');
  return list.includes(s.toLowerCase());
}

function hardFailures(model, kind, args, needs) {
  const failures = [];
  const limits = model.limits || {};
  const tags = new Set((model.tags || []).map((t) => String(t).toLowerCase()));
  const prompt = String(args.prompt || '');

  if (limits.maxPromptChars && prompt.length > limits.maxPromptChars) {
    failures.push(`提示词超过 ${limits.maxPromptChars} 字符`);
  }

  if (kind === 'image') {
    const n = Math.max(1, num(args.n, 1));
    if (limits.maxN && n > limits.maxN) failures.push(`最多生成 ${limits.maxN} 张`);
    const refs = listLength(args.referenceImages);
    if (limits.maxReferenceImages !== undefined && refs > limits.maxReferenceImages) {
      failures.push(`参考图最多 ${limits.maxReferenceImages} 张`);
    }
    if (needs.some((n2) => n2.id === 'layer') && limits.supportsLayer !== true) failures.push('不支持图层拆分');
    if (needs.some((n2) => n2.id === 'transparent') && !tags.has('透明背景')) failures.push('不支持透明背景');
    if (needs.some((n2) => n2.id === '8k') && !(limits.sizes || []).map((v) => String(v).toUpperCase()).includes('8K')) {
      failures.push('不支持 8K');
    }
    if (args.size && !sizeSupported(args.size, limits.sizes || [])) failures.push(`不支持尺寸 ${args.size}`);
    if (needs.some((n2) => n2.id === 'gif') && !tags.has('gif')) failures.push('不支持 GIF');
    if (needs.some((n2) => n2.id === 'svg') && !tags.has('svg')) failures.push('不支持 SVG');
  }

  if (kind === 'video') {
    const duration = num(args.duration, num(model.defaultDuration, 5));
    if (limits.minDuration !== undefined && duration < limits.minDuration) failures.push(`时长低于 ${limits.minDuration}s`);
    if (limits.maxDuration !== undefined && duration > limits.maxDuration) failures.push(`时长超过 ${limits.maxDuration}s`);
    if (args.resolution) {
      const r = String(args.resolution).toLowerCase();
      const resolutions = (limits.resolutions || []).map((v) => String(v).toLowerCase());
      if (resolutions.length && !resolutions.includes(r)) failures.push(`不支持 ${args.resolution}`);
      if (model.id === 'minimax-h3-30s' && duration > 15 && r === '2k') failures.push('MiniMax 16–30 秒不支持 2K');
    }
    if (args.ratio && Array.isArray(limits.ratios) && limits.ratios.length && !limits.ratios.includes(String(args.ratio))) {
      failures.push(`不支持画幅 ${args.ratio}`);
    }
    const refImages = listLength(args.referenceImages);
    const refVideos = listLength(args.referenceVideos);
    const refAudios = listLength(args.referenceAudios);
    if (refImages > num(limits.maxReferenceImages, 0)) failures.push(`参考图最多 ${num(limits.maxReferenceImages, 0)} 张`);
    if (refVideos > num(limits.maxReferenceVideos, 0)) failures.push(`参考视频最多 ${num(limits.maxReferenceVideos, 0)} 段`);
    if (refAudios > num(limits.maxReferenceAudios, 0)) failures.push(`参考音频最多 ${num(limits.maxReferenceAudios, 0)} 个`);
    if ((refImages || refVideos || refAudios) && limits.supportsReference === false) failures.push('不支持全能参考');
    if ((args.firstFrame || args.lastFrame) && limits.supportsFrames === false) failures.push('不支持首帧/尾帧');
  }
  return failures;
}

function scoreBreakdown(model, needs, args, { defaultModelId, routing, minCost, weights }) {
  const tags = new Set((model.tags || []).map((t) => String(t).toLowerCase()));
  const matched = [];
  let capability = 0;
  for (const need of needs) {
    const hit = need.tags.find((tag) => tags.has(String(tag).toLowerCase()));
    if (hit) {
      capability += need.weight;
      matched.push({ id: need.id, label: need.label, weight: need.weight, via: hit });
    }
  }
  const perf = model.performance || {};
  const quality = num(perf.quality, 3);
  const speed = num(perf.speed, 3);
  const reliability = num(perf.reliability, 3);
  const estimateInfo = estimate(model, args);
  const amount = num(estimateInfo.amount, 0);
  const costScore = amount <= 0 ? 10 : (minCost <= 0 ? 0 : Math.min(10, (10 * minCost) / amount));
  const priority = num(model.priority, 50);
  const defaultBoost = model.id === defaultModelId ? num(routing.defaultBoost, 8) : 0;
  const contributions = {
    capability: capability * weights.capability,
    quality: quality * weights.quality,
    speed: speed * weights.speed,
    cost: costScore * weights.cost,
    reliability: reliability * weights.reliability,
    priority: priority * weights.priority,
    default: defaultBoost,
  };
  const total = Object.values(contributions).reduce((a, b) => a + b, 0);
  const breakdown = {
    capability: { score: capability, weight: weights.capability, contribution: round(contributions.capability), matched },
    quality: { score: quality, weight: weights.quality, contribution: round(contributions.quality) },
    speed: { score: speed, weight: weights.speed, contribution: round(contributions.speed) },
    cost: { score: round(costScore), weight: weights.cost, contribution: round(contributions.cost), amount: round(amount, 4) },
    reliability: { score: round(reliability), weight: weights.reliability, contribution: round(contributions.reliability) },
    priority: { score: priority, weight: weights.priority, contribution: round(contributions.priority) },
    default: { score: defaultBoost, contribution: round(contributions.default) },
    total: round(total),
  };
  return {
    score: round(total),
    matched: matched.map((m) => m.label),
    matchedTags: [...new Set(matched.map((m) => m.via))],
    breakdown,
    estimate: estimateInfo,
  };
}

function round(value, decimals = 1) {
  const base = 10 ** decimals;
  return Math.round((Number(value) || 0) * base) / base;
}

function reasonFor(model, scored) {
  const parts = [];
  if (scored.matched.length) parts.push(`命中能力 [${scored.matched.join('、')}]`);
  else parts.push('无标签命中');
  parts.push(`质量 ${num(model.performance?.quality, 3)}/5`);
  parts.push(`速度 ${num(model.performance?.speed, 3)}/5`);
  parts.push(`性价比 ${scored.breakdown.cost.score}/10`);
  parts.push(`可靠性 ${num(model.performance?.reliability, 3)}/5`);
  if (scored.breakdown.default.score) parts.push('默认模型加分');
  parts.push(`总分 ${scored.score}`);
  return parts.join('；');
}

function adjustedWeights(routing, needs) {
  const weights = { ...DEFAULT_WEIGHTS, ...(routing.weights || {}) };
  if (needs.some((n) => n.id === 'budget')) weights.cost = round(weights.cost * 1.5, 2);
  if (needs.some((n) => n.id === 'quality')) weights.quality = round(weights.quality * 1.35, 2);
  if (needs.some((n) => n.id === 'fast')) weights.speed = round(weights.speed * 1.35, 2);
  return weights;
}

function publicCandidate(model, scored, extra = {}) {
  return {
    ...extra,
    id: model.id,
    name: model.name,
    kind: model.kind,
    modelId: model.modelId,
    provider: model.provider,
    group: model.group,
    pricingGroup: model.pricingGroup || '',
    priority: model.priority,
    score: scored.score,
    matchedTags: scored.matchedTags,
    matched: scored.matched,
    reason: extra.reason || reasonFor(model, scored),
    breakdown: scored.breakdown,
    estimate: scored.estimate,
    notes: model.notes || '',
    limits: model.limits || {},
    performance: model.performance || {},
  };
}

/**
 * Build a transparent, deterministic auto-routing plan.
 *
 * Steps: detect task needs from prompt/args -> remove models that cannot
 * satisfy hard constraints -> score every remaining model on capability,
 * quality, speed, cost-performance, reliability, priority and default bonus.
 * The chosen model and the full score breakdown are returned for the panel.
 */
export function buildRoutingPlan(config, kind, args = {}) {
  const routing = config.routing || {};
  const defaultModelId = kind === 'video' ? routing.defaultVideoModel : routing.defaultImageModel;
  const text = hasText(args);
  const needs = detectNeeds(kind, args, text);
  const weights = adjustedWeights(routing, needs);
  const enabled = config.models.filter((m) => m.kind === kind && m.enabled !== false);
  const requested = args.model && args.model !== 'auto' ? String(args.model).trim() : '';
  let explicit = null;
  if (requested) {
    explicit = findModel(config, requested);
    if (!explicit || explicit.kind !== kind) {
      const known = enabled.map((m) => m.id).join(', ');
      const error = new Error(`找不到${kind === 'video' ? '视频' : '图片'}模型「${requested}」。可用模型：${known}`);
      error.code = 'MODEL_NOT_FOUND';
      throw error;
    }
    if (explicit.enabled === false) {
      const error = new Error(`模型「${explicit.id}」已在设置面板停用，请先启用或改用其他模型。`);
      error.code = 'MODEL_DISABLED';
      throw error;
    }
  }

  const excluded = [];
  const feasible = enabled.filter((model) => {
    const failures = hardFailures(model, kind, args, needs);
    if (failures.length) {
      excluded.push({ id: model.id, name: model.name, reasons: failures });
      return false;
    }
    return true;
  });

  if (explicit) {
    const excludedExplicit = excluded.find((e) => e.id === explicit.id);
    if (excludedExplicit) {
      const error = new Error(`模型「${explicit.id}」不满足本次任务：${excludedExplicit.reasons.join('；')}`);
      error.code = 'MODEL_INCOMPATIBLE';
      throw error;
    }
  }

  const pre = feasible.map((model) => ({ model, estimate: estimate(model, args) }));
  const amounts = pre.map((p) => num(p.estimate.amount, 0)).filter((v) => v > 0);
  const minCost = amounts.length ? Math.min(...amounts) : 0;

  const scored = pre.map(({ model }) => {
    const score = scoreBreakdown(model, needs, args, { defaultModelId, routing, minCost, weights });
    return { model, scored: score };
  }).sort((a, b) => b.scored.score - a.scored.score
    || (num(b.model.priority, 0) - num(a.model.priority, 0))
    || (num(a.scored.estimate.amount, 0) - num(b.scored.estimate.amount, 0))
    || a.model.id.localeCompare(b.model.id));

  let ordered;
  if (explicit) {
    const first = scored.find((s) => s.model.id === explicit.id);
    first.reason = `用户指定模型；${reasonFor(first.model, first.scored)}`;
    const rest = scored.filter((s) => s.model.id !== explicit.id);
    ordered = routing.fallbackOnExplicit === false ? [first] : [first, ...rest];
  } else {
    ordered = scored;
  }

  const candidates = ordered.map((entry) => publicCandidate(entry.model, entry.scored, { reason: entry.reason }));
  const maxAttempts = Math.max(1, Math.min(Number(routing.maxAttempts) || 3, candidates.length || 1));
  const chosen = candidates[0] || null;
  const reason = chosen
    ? (explicit ? `用户指定模型；${reasonFor(chosen, ordered[0].scored)}` : reasonFor(chosen, ordered[0].scored))
    : (enabled.length ? '没有满足硬条件的模型' : '没有可用模型');

  return {
    kind,
    requestedModel: requested || 'auto',
    explicit: Boolean(explicit),
    retryOnFailure: routing.retryOnFailure !== false,
    maxAttempts,
    candidates,
    chosen,
    reason,
    analysis: {
      method: '确定性规则：需求识别 → 硬条件过滤 → 多因子评分 → 按分排序；失败时按此顺序重试。',
      needs,
      weights,
      minCost: round(minCost, 4),
      excluded,
      enabledModels: enabled.map((m) => m.id),
    },
  };
}

/**
 * Separate image/video cost-performance rankings for the settings panel.
 * Value = (quality * 0.75 + speed * 0.25) / default-tier price; normalized to
 * 100 against the best model of the same kind. Prices are estimates.
 */
export function buildRankings(config) {
  const result = { image: [], video: [] };
  for (const kind of ['image', 'video']) {
    const models = config.models.filter((m) => m.kind === kind && m.enabled !== false);
    const items = models.map((model) => {
      const pricing = model.pricing || {};
      const official = pricing.official || {};
      const tier = kind === 'image'
        ? (model.defaultSize || pricing.defaultTier || Object.keys(official)[0] || '')
        : (model.defaultResolution || pricing.defaultTier || Object.keys(official)[0] || '');
      const estimateArgs = kind === 'image'
        ? { size: tier, n: 1 }
        : { resolution: tier, duration: 1 };
      const cost = num(estimate(model, estimateArgs).amount, 0);
      const perf = model.performance || {};
      const quality = num(perf.quality, 3);
      const speed = num(perf.speed, 3);
      const rawValue = cost > 0 ? (quality * 0.75 + speed * 0.25) / cost : 0;
      const officialAmount = num(official[String(tier).toLowerCase()], num(official[tier], 0));
      return {
        id: model.id,
        name: model.name,
        kind,
        tags: model.tags || [],
        performance: perf,
        group: model.group,
        pricingGroup: model.pricingGroup || '',
        groupRatio: num(pricing.groupRatio, 1),
        officialTier: tier,
        officialAmount: round(officialAmount, 4),
        officialText: `${money(officialAmount)}/${kind === 'image' ? '张' : '秒'}`,
        currentAmount: round(cost, 4),
        currentText: `${money(cost)}/${kind === 'image' ? '张' : '秒'}`,
        rawValue,
        valueScore: 0,
        rank: 0,
      };
    }).sort((a, b) => (b.rawValue - a.rawValue) || (a.currentAmount - b.currentAmount) || a.id.localeCompare(b.id));
    const max = items.length ? Math.max(...items.map((item) => item.rawValue)) : 0;
    items.forEach((item, index) => {
      item.rank = index + 1;
      item.valueScore = max > 0 ? Math.round((100 * item.rawValue) / max) : 0;
    });
    result[kind] = items;
  }
  return result;
}
