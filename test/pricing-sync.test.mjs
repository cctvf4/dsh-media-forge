import test from 'node:test';
import assert from 'node:assert/strict';
import { parseNewApiPricing, parseGenericJsonPricing } from '../src/pricing-sync.js';
import { estimateImage, money } from '../src/pricing.js';

function imageModel() {
  return {
    id: 'img-a', modelId: 'img-a', kind: 'image', provider: 'relay',
    pricingGroup: 'grp-a',
    pricing: { unit: 'per_image', currency: 'CNY', defaultTier: '2K', official: { '2K': 0.1 }, groupRatio: 1 },
  };
}

function videoModel() {
  return {
    id: 'vid-a', modelId: 'vid-a', kind: 'video', provider: 'relay',
    pricingGroup: 'grp-v',
    pricing: { unit: 'per_second', currency: 'CNY', defaultTier: '1080p', official: { '1080p': 1 }, groupRatio: 1 },
  };
}

test('money keeps four decimals and Seedream 2K uses the synced group price', () => {
  const model = imageModel();
  model.defaultSize = '2K';
  model.pricing.official = { '1K': 0.198, '2K': 0.22, '4K': 0.22 };
  model.pricing.groupRatio = 0.455;
  assert.equal(money(0.1001), '¥0.1001');
  assert.equal(money(0.01952), '¥0.0195');
  assert.equal(money(0.05), '¥0.05');
  assert.ok(Math.abs(estimateImage(model, { size: '2K', n: 1 }).amount - 0.1001) < 1e-9);
});

test('New API pricing parser picks the configured group and group-specific video tiers', () => {
  const models = [imageModel(), videoModel()];
  const payload = {
    group_ratio: { 'grp-a': 0.5, 'grp-v': 0.25 },
    data: [{
      model_name: 'img-a', model_price: 0.2, enable_groups: ['grp-a'],
      group_notes: { 'grp-a': ['该分组不支持图层拆分'] },
    }],
    video_pricing: {
      'vid-a': {
        enable_groups: ['grp-v'],
        tiers: [
          { resolution: '480p', price: 0.3, group_prices: { 'grp-v': 0.4 } },
          { resolution: '1080p', price: 0.8, group_prices: { 'grp-v': 1.2 } },
          { resolution: '4K', price: 2, excluded_groups: ['grp-v'] },
        ],
        group_input_prices: { 'grp-v': { input_video_price: 0.1, free_input_images: 2 } },
        video_duration_price_rules: { short_max_seconds: 15, long_multiplier: 2, fast_multiplier: 2, context_ir_price_cny: 0.05 },
      },
    },
  };
  const result = parseNewApiPricing(payload, { providerId: 'relay', url: 'https://relay.example/api/pricing', models, now: '2026-12-20T00:00:00.000Z' });
  assert.equal(result.updated, 2);
  assert.equal(result.skipped, 0);

  const image = models[0];
  assert.deepEqual(image.pricing.official, { '2K': 0.2 });
  assert.equal(image.pricing.groupRatio, 0.5);
  assert.deepEqual(image.pricing.groupNotes, ['该分组不支持图层拆分']);
  assert.equal(image.pricing.source.type, 'newapi');
  assert.equal(image.pricing.source.group, 'grp-a');
  assert.equal(image.pricing.syncedAt, '2026-12-20T00:00:00.000Z');

  const video = models[1];
  assert.deepEqual(video.pricing.official, { '480p': 0.4, '1080p': 1.2 });
  assert.equal(video.pricing.groupRatio, 0.25);
  assert.equal(video.pricing.inputVideoPrice, 0.025);
  assert.equal(video.pricing.longDurationThreshold, 15);
  assert.equal(video.pricing.longDurationMultiplier, 2);
  assert.equal(video.pricing.fastModeMultiplier, 2);
  assert.equal(video.pricing.promptEnhancementPrice, 0.05);
});

test('New API pricing parser skips a model whose pricingGroup is not enabled', () => {
  const models = [imageModel()];
  models[0].pricingGroup = 'wrong-group';
  const result = parseNewApiPricing({
    group_ratio: { 'wrong-group': 0.5 },
    data: [{ model_name: 'img-a', model_price: 0.2, enable_groups: ['grp-a'] }],
  }, { providerId: 'relay', url: 'https://relay.example/api/pricing', models, now: '2026-12-20T00:00:00.000Z' });
  assert.equal(result.updated, 0);
  assert.equal(result.skipped, 1);
  assert.match(result.warnings[0], /不在可用分组中/);
  assert.deepEqual(models[0].pricing.official, { '2K': 0.1 });
});

test('generic JSON parser applies per-group prices and keeps failed models unchanged', () => {
  const models = [imageModel(), videoModel()];
  const payload = {
    models: {
      'img-a': {
        groups: {
          'grp-a': { official: { '1K': 0.3, '2K': 0.6 }, groupRatio: 0.5, notes: ['自定义价格源'] },
        },
      },
    },
  };
  const result = parseGenericJsonPricing(payload, { providerId: 'relay', url: 'https://relay.example/prices.json', models, now: '2026-12-20T00:00:00.000Z' });
  assert.equal(result.updated, 1);
  assert.equal(result.skipped, 1);
  assert.deepEqual(models[0].pricing.official, { '1K': 0.3, '2K': 0.6 });
  assert.equal(models[0].pricing.groupRatio, 0.5);
  assert.deepEqual(models[0].pricing.groupNotes, ['自定义价格源']);
  assert.equal(models[0].pricing.source.type, 'json');
  assert.deepEqual(models[1].pricing.official, { '1080p': 1 });
  assert.match(result.warnings[0], /没有对应条目/);
});
