import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultConfig } from '../src/defaults.js';
import { buildRoutingPlan, buildRankings } from '../src/router.js';
import { summarizeUsage } from '../src/usage.js';
import { normalizePerformance, normalizeRouting } from '../src/config.js';

const cfg = defaultConfig('D:/tmp/dsh-media-forge-test');

test('auto image routing explains needs, hard exclusions and ranks by capability', () => {
  const plan = buildRoutingPlan(cfg, 'image', {
    prompt: '做一张中文海报，标题大字，小字清楚，背景透明',
  });
  const needIds = plan.analysis.needs.map((n) => n.id);
  assert.ok(needIds.includes('chinese'));
  assert.ok(needIds.includes('text'));
  assert.ok(needIds.includes('transparent'));
  assert.equal(plan.chosen.id, 'seedream-5.5');
  // Models without a transparent-background tag are hard-excluded.
  const excluded = plan.analysis.excluded.map((e) => e.id);
  assert.ok(excluded.includes('gpt-image-2.6-flare'));
  assert.ok(excluded.includes('gpt-image-2.6-sunburst'));
  for (const c of plan.candidates) {
    assert.ok(c.breakdown.capability.contribution !== undefined);
    assert.equal(typeof c.reason, 'string');
  }
  assert.equal(plan.candidates[0].id, plan.chosen.id);
});

test('auto video routing picks the model matching animation/action/dialogue needs', () => {
  const plan = buildRoutingPlan(cfg, 'video', {
    prompt: '30秒 打斗动画，多语种对白，需要音频，镜头要有运镜',
    duration: 30,
    generateAudio: true,
  });
  assert.equal(plan.chosen.id, 'kling-video-4.5-preview');
  const labels = plan.candidates[0].matched.join('、');
  assert.ok(labels.includes('动画'));
  assert.ok(labels.includes('打斗'));
  assert.ok(labels.includes('多语种对白'));
  assert.ok(plan.candidates[0].score > plan.candidates[1].score);
});

test('low-end hard constraints remove incompatible models', () => {
  const layerPlan = buildRoutingPlan(cfg, 'image', { prompt: '拆成图层，透明背景，8K', layer: true, size: '8K' });
  assert.deepEqual(layerPlan.candidates.map((c) => c.id), ['nano-banana-3']);
  assert.ok(layerPlan.analysis.excluded.some((e) => e.reasons.includes('不支持图层拆分')));

  const longPlan = buildRoutingPlan(cfg, 'video', {
    prompt: '45秒 写实长镜头，参考素材',
    duration: 45,
    resolution: '1080p',
    referenceImages: ['a'],
  });
  assert.equal(longPlan.chosen.id, 'happywan');
  assert.ok(longPlan.analysis.excluded.some((e) => e.id === 'minimax-h3-30s'));
});

test('task tone adjusts weights without mutating config', () => {
  const before = JSON.stringify(cfg.routing.weights);
  const plan = buildRoutingPlan(cfg, 'image', {
    prompt: '便宜点，批量出图，要快，高质量',
  });
  assert.equal(plan.analysis.weights.cost, 3.75); // 2.5 * 1.5
  assert.equal(plan.analysis.weights.quality, 4.05); // 3 * 1.35
  assert.equal(plan.analysis.weights.speed, 2.03); // 1.5 * 1.35 rounded
  assert.equal(JSON.stringify(cfg.routing.weights), before);
});

test('explicit model can be pinned without fallback', () => {
  const pinned = {
    ...cfg,
    routing: { ...cfg.routing, fallbackOnExplicit: false },
  };
  const plan = buildRoutingPlan(pinned, 'image', { model: 'gpt-image-2.6-flare', prompt: '中文海报' });
  assert.equal(plan.candidates.length, 1);
  assert.equal(plan.candidates[0].id, 'gpt-image-2.6-flare');
  assert.match(plan.reason, /用户指定模型/);
  assert.throws(
    () => buildRoutingPlan(cfg, 'image', { model: 'no-such-model', prompt: 'x' }),
    (error) => error.code === 'MODEL_NOT_FOUND',
  );
});

test('cost-performance rankings are split by kind and normalized', () => {
  const rankings = buildRankings(cfg);
  assert.equal(rankings.image.length, 4);
  assert.equal(rankings.video.length, 4);
  for (const list of [rankings.image, rankings.video]) {
    assert.equal(list[0].valueScore, 100);
    for (let i = 1; i < list.length; i += 1) {
      assert.ok(list[i - 1].valueScore >= list[i].valueScore);
      assert.ok(list[i].rank === i + 1);
    }
    for (const item of list) {
      assert.ok(item.currentText.startsWith('¥'));
      assert.ok(item.officialText.startsWith('¥'));
      assert.ok(item.tags.length > 0);
      assert.ok(item.performance.quality >= 0 && item.performance.quality <= 5);
    }
  }
});

test('usage summary exposes success rate, average latency and per-kind breakdown', () => {
  const summary = summarizeUsage([
    { kind: 'image', modelId: 'm1', modelName: 'M1', status: 'success', estimatedCost: 0.1, elapsedMs: 1000, count: 2, ts: '2026-12-20T01:00:00.000Z' },
    { kind: 'image', modelId: 'm1', modelName: 'M1', status: 'failed', potentialCost: 0.05, elapsedMs: 3000, count: 1, ts: '2026-12-20T02:00:00.000Z' },
    { kind: 'video', modelId: 'm2', modelName: 'M2', status: 'success', estimatedCost: 0.2, elapsedMs: 5000, duration: 5, ts: '2026-12-21T00:00:00.000Z' },
  ]);
  assert.equal(summary.calls, 3);
  assert.equal(summary.success, 2);
  assert.equal(summary.failed, 1);
  assert.equal(summary.successRate, 66.7);
  assert.equal(summary.avgLatencyMs, 3000);
  assert.equal(summary.potentialCost, 0.05);
  assert.equal(summary.byKind.image.calls, 2);
  assert.equal(summary.byKind.image.successRate, 50);
  assert.equal(summary.byKind.image.avgLatencyMs, 2000);
  assert.equal(summary.byKind.video.videoSeconds, 5);
  assert.equal(summary.byModel.m1.successRate, 50);
  assert.equal(summary.byModel.m2.calls, 1);
  assert.equal(Object.keys(summary.byDay).length, 2);
  assert.equal(summary.byKind.image.latencySum, undefined);
});

test('normalizers clamp performance and routing values', () => {
  const perf = normalizePerformance({ quality: 99, speed: -3, reliability: 'x', evidence: 'ok' });
  assert.equal(perf.quality, 5);
  assert.equal(perf.speed, 0);
  assert.equal(perf.reliability, 3);
  assert.equal(perf.evidence, 'ok');
  const routing = normalizeRouting({
    weights: { capability: '2', quality: -1, speed: 1, cost: 2, priority: 0, reliability: 2 },
    maxAttempts: 99,
    retryOnFailure: false,
  });
  assert.equal(routing.weights.capability, 2);
  assert.equal(routing.weights.quality, 3);
  assert.equal(routing.weights.priority, 0);
  assert.equal(routing.maxAttempts, 5);
  assert.equal(routing.retryOnFailure, false);
});
