import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { run } from '../src/tools.js';

function imageModel(id, priority) {
  return {
    id,
    name: id,
    kind: 'image',
    provider: 'token01',
    modelId: 'bad-model',
    group: '',
    keyRef: 'TEST_KEY',
    enabled: true,
    tags: ['测试'],
    priority,
    defaultSize: '1K',
    timeoutMs: 5000,
    pricing: { unit: 'per_image', currency: 'CNY', official: { '1K': 0.1 }, groupRatio: 1, defaultTier: '1K' },
    limits: { sizes: ['1K'], maxN: 1, maxReferenceImages: 0, supportsLayer: false },
    api: { type: 'openai-image', path: '/images/generations', responseFormat: 'b64_json' },
    notes: '',
  };
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-media-forge-test-'));
const config = {
  outputDir: path.join(tmp, 'outputs'),
  models: [imageModel('bad-a', 100), imageModel('bad-b', 90)],
  providers: {
    token01: {
      id: 'token01',
      name: 'test',
      type: 'openai-compatible',
      baseUrl: 'http://127.0.0.1:9/v1',
    },
  },
  routing: {
    defaultImageModel: 'bad-a',
    maxAttempts: 2,
    retryOnFailure: true,
    defaultBoost: 5,
    fallbackOnExplicit: true,
  },
};

const ctx = {
  get(name) {
    if (name === 'credentials') {
      return { resolve: async () => 'sk-test' };
    }
    return undefined;
  },
};

const result = await run({ kind: 'image', args: { prompt: 'test' }, ctx, config, pluginDir: tmp });
assert.equal(result.ok, false, 'all models should fail');
assert.equal(result.attempts.length, 2, 'should try two models');
assert.equal(result.attempts[0].model, 'bad-a');
assert.equal(result.attempts[1].model, 'bad-b');

const usage = fs.readFileSync(path.join(tmp, 'usage.jsonl'), 'utf8').trim().split(/\r?\n/).map((line) => JSON.parse(line));
assert.equal(usage.length, 2);
assert.ok(usage.every((r) => r.status === 'failed'));
assert.ok(usage.every((r) => r.potentialCost > 0));
assert.equal(usage[0].attempt, 1);
assert.equal(usage[1].attempt, 2);

console.log('retry test ok:', result.attempts.map((a) => `${a.model}:${a.code}`).join(', '));
