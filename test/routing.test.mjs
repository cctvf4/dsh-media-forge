import assert from 'node:assert/strict';
import { defaultConfig } from '../src/defaults.js';
import { buildRoutingPlan } from '../src/router.js';

const config = defaultConfig('D:/tmp/dsh-media-forge-test-output');

const imagePlan = buildRoutingPlan(config, 'image', { prompt: '一张中文海报，小字要清晰，写实风格' });
assert.equal(imagePlan.chosen.id, 'seedream-5.5', `unexpected image model: ${imagePlan.chosen.id}`);

const videoPlan = buildRoutingPlan(config, 'video', { prompt: '45秒动画打斗，多语种对白' });
assert.equal(videoPlan.chosen.id, 'kling-video-4.5-preview', `unexpected video model: ${videoPlan.chosen.id}`);

console.log('routing test ok:', imagePlan.chosen.id, '/', videoPlan.chosen.id);
