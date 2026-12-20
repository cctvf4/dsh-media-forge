import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { callImageModel } from '../src/image.js';
import { defaultConfig } from '../src/defaults.js';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-media-forge-layer-'));
const config = defaultConfig(path.join(tmp, 'outputs'));
const ctx = { get: (name) => (name === 'credentials' ? { resolve: async () => 'sk-test' } : undefined) };
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).toString('base64');
let captured = null;
const originalFetch = globalThis.fetch;

globalThis.fetch = async (url, options) => {
  captured = { url: String(url), body: JSON.parse(options.body) };
  return new Response(JSON.stringify({ data: [{ b64_json: png }] }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
};

try {
  const seedream = config.models.find((m) => m.id === 'seedream-5.5');
  seedream.limits = { ...seedream.limits, supportsLayer: true };
  await callImageModel({ ctx, config, model: seedream, args: { prompt: 'layer test', layer: true, size: '2K' } });
  assert.equal(captured.body.layer_decomposition, true);
  assert.equal(captured.body.task, undefined);
  assert.ok(!captured.url.includes('group='));

  const nano = config.models.find((m) => m.id === 'nano-banana-3');
  await callImageModel({ ctx, config, model: nano, args: { prompt: 'layer test', layer: true, size: '2K' } });
  assert.equal(captured.body.task, 'layer');
  assert.equal(captured.body.group, 'nanob3-dm');
  assert.ok(captured.url.includes('group=nanob3-dm'));

  console.log('layer test ok');
} finally {
  globalThis.fetch = originalFetch;
}
