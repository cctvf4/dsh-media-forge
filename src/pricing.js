/**
 * Cost estimates.  These are estimates, not invoices: the relay is the source
 * of truth.  All numbers are CNY.
 */

function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function pixelCount(size) {
  const s = String(size || '').trim();
  if (/^\d+\s*[xX×]\s*\d+$/.test(s)) {
    const [w, h] = s.split(/[xX×]/).map((v) => Number(v.trim()));
    return w * h;
  }
  const map = { '1K': 1_200_000, '1.5K': 2_500_000, '2K': 4_200_000, '4K': 16_000_000, '8K': 64_000_000 };
  return map[s.toUpperCase()] || null;
}

function findOfficialKey(official, requested) {
  const keys = Object.keys(official || {});
  const wanted = String(requested || '').trim();
  if (!wanted) return '';
  if (official[wanted] !== undefined) return wanted;
  const lower = wanted.toLowerCase();
  return keys.find((key) => key.toLowerCase() === lower) || '';
}

export function tierForSize(size, official) {
  const keys = Object.keys(official || {});
  if (!keys.length) return '';
  const s = String(size || '').trim();
  if (!s || s === 'auto') return keys[0];
  const exact = findOfficialKey(official, s);
  if (exact) return exact;
  const px = pixelCount(s);
  if (!px) return keys[0];
  const candidates = keys
    .map((k) => [k, pixelCount(k) || 0])
    .filter(([, p]) => p > 0)
    .sort((a, b) => a[1] - b[1]);
  for (const [k, p] of candidates) if (px <= p) return k;
  return candidates[candidates.length - 1]?.[0] || keys[0];
}

export function money(amount) {
  const n = Number(amount) || 0;
  // Keep up to four decimals: relay prices are often 0.0195/0.1001 per unit,
  // and rounding those to two decimals makes the price table look wrong.
  return `¥${n.toFixed(4).replace(/\.?0+$/, '')}`;
}

export function estimateImage(model, args = {}) {
  const pricing = model.pricing || {};
  const official = pricing.official || {};
  const ratio = num(pricing.groupRatio, 1);
  const count = Math.max(1, Math.min(Number(args.n) || 1, model.limits?.maxN || 10));
  const size = args.size || model.defaultSize || pricing.defaultTier || '1K';
  const tier = tierForSize(size, official);
  const unit = num(official[tier], num(official[pricing.defaultTier], num(Object.values(official)[0], 0)));
  const refs = Array.isArray(args.referenceImages) ? args.referenceImages.length : 0;
  const inputPer = num(pricing.inputImagePrice, 0);
  const base = unit * ratio * count;
  const input = inputPer * refs;
  const amount = base + input;
  const breakdown = [
    { label: `${tier || size} × ${count} 张`, amount: base },
  ];
  if (input > 0) breakdown.push({ label: `输入图 ${refs} 张 × ${money(inputPer)}`, amount: input });
  return {
    amount,
    currency: 'CNY',
    breakdown,
    formula: `${unit} × ${ratio} × ${count}${input > 0 ? ` + ${inputPer} × ${refs}` : ''}`,
    confidence: 'estimate',
    notes: pricing.notes || '',
  };
}

export function estimateVideo(model, args = {}) {
  const pricing = model.pricing || {};
  const official = pricing.official || {};
  const ratio = num(pricing.groupRatio, 1);
  const resolution = String(args.resolution || args.size || model.defaultResolution || pricing.defaultTier || '').toLowerCase();
  const exact = findOfficialKey(official, resolution);
  const tier = exact || findOfficialKey(official, pricing.defaultTier) || Object.keys(official)[0] || '';
  const perSecond = num(official[tier], num(Object.values(official)[0], 0));
  const duration = Math.max(1, Number(args.duration) || Number(model.defaultDuration) || 5);
  let multiplier = 1;
  const breakdown = [];
  if (pricing.longDurationThreshold && duration > num(pricing.longDurationThreshold)) {
    multiplier *= num(pricing.longDurationMultiplier, 2);
    breakdown.push({ label: `超过 ${pricing.longDurationThreshold}s，成片/输入 ×${pricing.longDurationMultiplier || 2}`, amount: 0 });
  }
  if (args.fastMode) {
    multiplier *= num(pricing.fastModeMultiplier, 2);
    breakdown.push({ label: '快速模式 ×2', amount: 0 });
  }
  if (args.priority) {
    multiplier *= 2;
    breakdown.push({ label: '优先通道 ×2', amount: 0 });
  }
  const video = perSecond * ratio * duration * multiplier;
  breakdown.unshift({ label: `${tier || resolution} × ${duration}s${multiplier !== 1 ? ` × ${multiplier}` : ''}`, amount: video });
  let extra = 0;
  if (pricing.promptEnhancementPrice && args.contextIr) {
    extra += num(pricing.promptEnhancementPrice);
    breakdown.push({ label: '提示词增强/Context IR', amount: num(pricing.promptEnhancementPrice) });
  }
  const refs = Array.isArray(args.referenceImages) ? args.referenceImages.length : 0;
  const free = num(pricing.inputImageFree, 0);
  const inputImagePrice = num(duration > 15 ? pricing.inputImagePriceLong : pricing.inputImagePrice, 0);
  if (refs > free && inputImagePrice > 0) {
    const n = refs - free;
    const cost = n * inputImagePrice;
    extra += cost;
    breakdown.push({ label: `输入图 ${n} 张 × ${money(inputImagePrice)}`, amount: cost });
  }
  const inputVideos = Array.isArray(args.referenceVideos) ? args.referenceVideos.length : 0;
  const inputVideoPrice = num(pricing.inputVideoPrice, 0);
  if (inputVideos > 0 && inputVideoPrice > 0) {
    // Conservative: assume the input video is as long as the output.
    const cost = inputVideoPrice * duration;
    extra += cost;
    breakdown.push({ label: `输入视频 ${inputVideos} 段（按 ${duration}s 估算）× ${money(inputVideoPrice)}/s`, amount: cost });
  }
  const amount = video + extra;
  return {
    amount,
    currency: 'CNY',
    breakdown,
    formula: `${perSecond} × ${ratio} × ${duration}s${multiplier !== 1 ? ` × ${multiplier}` : ''}${extra > 0 ? ' + 附加' : ''}`,
    confidence: 'estimate',
    notes: pricing.notes || '',
  };
}

export function estimate(model, args = {}) {
  return model.kind === 'video' ? estimateVideo(model, args) : estimateImage(model, args);
}
