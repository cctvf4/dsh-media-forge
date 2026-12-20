import fs from 'node:fs';
import path from 'node:path';
import { resolveKey } from './credentials.js';
import { providerFor } from './config.js';
import { MediaError, downloadToFile, requestJson, extensionFor, sleep } from './http.js';
import { outputPlan, uniqueFile, relativeTo, mediaUrl } from './output.js';
import { toMediaReference } from './refs.js';

const SUCCESS = new Set(['succeeded', 'success', 'completed', 'complete', 'done', 'finished', 'ready']);
const FAILURE = new Set(['failed', 'failure', 'error', 'cancelled', 'canceled', 'rejected', 'expired']);
const URL_KEYS = ['url', 'video_url', 'videoUrl', 'output_url', 'outputUrl', 'download_url', 'downloadUrl', 'result_url', 'resultUrl', 'file_url', 'fileUrl'];

function extractTaskId(json) {
  if (!json || typeof json !== 'object') return '';
  const direct = json.task_id || json.taskId || json.id || json.video_id || json.videoId;
  if (direct) return String(direct);
  for (const key of ['data', 'result', 'output']) {
    const v = json[key];
    if (v && typeof v === 'object') {
      const id = v.task_id || v.taskId || v.id || v.video_id || v.videoId;
      if (id) return String(id);
    }
  }
  return '';
}

function extractStatus(json) {
  if (!json || typeof json !== 'object') return '';
  const direct = json.status || json.state || json.task_status || json.taskStatus;
  if (typeof direct === 'string') return direct.toLowerCase();
  for (const key of ['data', 'result', 'output']) {
    const v = json[key];
    if (v && typeof v === 'object') {
      const s = v.status || v.state || v.task_status || v.taskStatus;
      if (typeof s === 'string') return s.toLowerCase();
    }
  }
  return '';
}

function extractVideoUrl(json) {
  if (!json || typeof json !== 'object') return '';
  const seen = new Set();
  const walk = (node, depth) => {
    if (!node || depth > 5) return '';
    if (typeof node === 'string') return /^https?:\/\//i.test(node) ? node : '';
    if (Array.isArray(node)) {
      for (const item of node) {
        const found = walk(item, depth + 1);
        if (found) return found;
      }
      return '';
    }
    if (typeof node !== 'object') return '';
    if (seen.has(node)) return '';
    seen.add(node);
    for (const key of URL_KEYS) {
      const v = node[key];
      if (typeof v === 'string' && /^https?:\/\//i.test(v)) return v;
    }
    for (const key of ['data', 'output', 'result', 'video', 'videos', 'content']) {
      if (node[key]) {
        const found = walk(node[key], depth + 1);
        if (found) return found;
      }
    }
    return '';
  };
  return walk(json, 0);
}

function validateVideoArgs(model, args) {
  const limits = model.limits || {};
  const prompt = String(args.prompt || '');
  if (!prompt.trim()) throw new MediaError('prompt 不能为空。', { code: 'EMPTY_PROMPT', retryable: false });
  if (limits.maxPromptChars && prompt.length > limits.maxPromptChars) {
    throw new MediaError(`「${model.name}」提示词上限 ${limits.maxPromptChars} 字符，本次 ${prompt.length} 字符。`, { code: 'PROMPT_TOO_LONG', retryable: false });
  }
  const duration = Number(args.duration ?? model.defaultDuration ?? 5);
  const min = Number(limits.minDuration ?? 1);
  const max = Number(limits.maxDuration ?? 60);
  if (!Number.isFinite(duration) || duration < min || duration > max) {
    throw new MediaError(`「${model.name}」时长范围 ${min}–${max} 秒，本次 ${args.duration}。`, { code: 'BAD_DURATION', retryable: false });
  }
  const resolution = String(args.resolution || model.defaultResolution || model.pricing?.defaultTier || '').toLowerCase();
  const resolutions = (limits.resolutions || []).map((r) => String(r).toLowerCase());
  if (resolutions.length && !resolutions.includes(resolution)) {
    throw new MediaError(`「${model.name}」分辨率只支持 ${limits.resolutions.join(' / ')}，本次 ${args.resolution || resolution}。`, { code: 'BAD_RESOLUTION', retryable: false });
  }
  if (model.id === 'minimax-h3-30s' && duration > 15 && resolution === '2k') {
    throw new MediaError('MiniMax-H3-30s 在 16–30 秒档不支持 2K，请改用 1080p 或把时长拆到 15 秒内。', { code: 'BAD_COMBINATION', retryable: false });
  }
  const ratio = String(args.ratio || args.aspectRatio || '').trim();
  if (ratio && limits.ratios?.length && !limits.ratios.includes(ratio)) {
    throw new MediaError(`「${model.name}」画幅只支持 ${limits.ratios.join(' / ')}，本次 ${ratio}。`, { code: 'BAD_RATIO', retryable: false });
  }
  const counts = [
    ['referenceImages', '图片', limits.maxReferenceImages],
    ['referenceVideos', '视频', limits.maxReferenceVideos],
    ['referenceAudios', '音频', limits.maxReferenceAudios],
  ];
  for (const [key, label, maxCount] of counts) {
    const list = Array.isArray(args[key]) ? args[key].filter(Boolean) : [];
    if (list.length && (!maxCount || maxCount <= 0)) {
      throw new MediaError(`「${model.name}」不支持参考${label}。`, { code: 'REFERENCE_NOT_SUPPORTED', retryable: false });
    }
    if (maxCount > 0 && list.length > maxCount) {
      throw new MediaError(`「${model.name}」最多 ${maxCount} 个参考${label}，本次 ${list.length} 个。`, { code: 'TOO_MANY_REFERENCES', retryable: false });
    }
  }
  return { prompt, duration, resolution, ratio };
}

function buildBody(model, args, validated, config) {
  const { prompt, duration, resolution, ratio } = validated;
  const body = { model: model.modelId, prompt };
  if (model.id === 'kling-video-4.5-preview') body.seconds = duration;
  else body.duration = duration;
  body.resolution = resolution;
  const effectiveRatio = ratio || (model.limits?.requireRatio ? '16:9' : '');
  if (effectiveRatio) body.ratio = effectiveRatio;

  const firstFrameRaw = args.firstFrame || args.firstFrameUrl || '';
  const lastFrameRaw = args.lastFrame || args.lastFrameUrl || '';
  const firstFrame = firstFrameRaw ? toMediaReference(firstFrameRaw, config, { kind: 'image', maxMb: 25 }) : '';
  const lastFrame = lastFrameRaw ? toMediaReference(lastFrameRaw, config, { kind: 'image', maxMb: 25 }) : '';
  if (lastFrame && !firstFrame) throw new MediaError('给了尾帧就必须同时给首帧。', { code: 'LAST_FRAME_WITHOUT_FIRST', retryable: false });
  if (lastFrame && model.limits?.requiresFirstFrameForLast === false) {
    // fine
  }

  const images = (Array.isArray(args.referenceImages) ? args.referenceImages : []).filter(Boolean).map((v) => toMediaReference(v, config, { kind: 'image', maxMb: 25 }));
  const videos = (Array.isArray(args.referenceVideos) ? args.referenceVideos : []).filter(Boolean).map((v) => toMediaReference(v, config, { kind: 'video', maxMb: 50 }));
  const audios = (Array.isArray(args.referenceAudios) ? args.referenceAudios : []).filter(Boolean).map((v) => toMediaReference(v, config, { kind: 'audio', maxMb: 25 }));
  const hasRefs = images.length + videos.length + audios.length > 0;

  if ((firstFrame || lastFrame) && hasRefs) {
    throw new MediaError('首尾帧与参考素材二选一，不能同时传。', { code: 'FRAMES_AND_REFS', retryable: false });
  }
  if (hasRefs && model.limits?.supportsReference === false) {
    throw new MediaError(`「${model.name}」不支持全能参考，只支持文生/首帧/首尾帧。`, { code: 'REFERENCE_NOT_SUPPORTED', retryable: false });
  }
  if (firstFrame || lastFrame) {
    body.mode = 'frames';
    body.first_frame_url = firstFrame;
    if (lastFrame) body.last_frame_url = lastFrame;
  } else if (hasRefs) {
    body.mode = 'reference';
    if (images.length) body.reference_images = images;
    if (videos.length) body.video_urls = videos;
    if (audios.length) body.audio_urls = audios;
  }

  const supportsAudio = ['happywan', 'minimax-h3-30s', 'magi-2', 'kling-video-4.5-preview'].includes(model.id);
  if (supportsAudio) {
    if (args.generateAudio !== undefined) body.generate_audio = Boolean(args.generateAudio);
    else if (model.id !== 'kling-video-4.5-preview') body.generate_audio = true;
  }
  if (model.id === 'minimax-h3-30s') {
    if (args.fastMode) body.fast_mode = true;
    if (args.contextIr) body.context_ir_enabled = true;
  }
  if (args.seed !== undefined && args.seed !== null && args.seed !== '') body.seed = Number(args.seed);
  if (model.api?.extraParams && typeof model.api.extraParams === 'object') Object.assign(body, model.api.extraParams);
  if (args.extraParams && typeof args.extraParams === 'object') Object.assign(body, args.extraParams);
  return body;
}

async function saveVideoFromUrl(url, plan, baseName, timeoutMs, signal) {
  const part = uniqueFile(plan.dir, baseName, '.part');
  const result = await downloadToFile(url, part, { timeoutMs: Math.max(120000, timeoutMs), signal });
  const ext = extensionFor(result.contentType, url, '.mp4');
  const final = uniqueFile(plan.dir, baseName, ext === '.bin' ? '.mp4' : ext);
  fs.renameSync(part, final);
  return { path: final, bytes: result.bytes, contentType: result.contentType };
}

export async function callVideoModel({ ctx, config, model, args, signal }) {
  const validated = validateVideoArgs(model, args);
  const provider = providerFor(config, model);
  const api = model.api || {};
  const keyInfo = await resolveKey(ctx, config, model);
  const baseUrl = String(provider.baseUrl || '').replace(/\/+$/, '');
  const body = buildBody(model, args, validated, config);
  const submitPath = String(api.path || '/video/generations');
  const submitUrl = `${baseUrl}${submitPath.startsWith('/') ? submitPath : `/${submitPath}`}`;
  const headers = { authorization: `Bearer ${keyInfo.value}`, 'content-type': 'application/json' };
  const timeoutMs = Number(args.timeoutMs) || Number(model.timeoutMs) || 1500000;
  const json = await requestJson(submitUrl, { method: 'POST', headers, body, timeoutMs: 120000, signal });

  const taskId = extractTaskId(json);
  const immediateUrl = extractVideoUrl(json);
  const immediateStatus = extractStatus(json);
  const plan = outputPlan(config, 'video', model, validated.prompt, '.mp4');
  if (immediateUrl && (SUCCESS.has(immediateStatus) || !taskId)) {
    const saved = await saveVideoFromUrl(immediateUrl, plan, plan.baseName, timeoutMs, signal);
    const rel = relativeTo(config.outputDir, saved.path);
    return {
      outputs: [{ path: path.resolve(saved.path), bytes: saved.bytes, mediaUrl: rel ? mediaUrl(rel) : '', kind: 'video' }],
      taskId,
      status: immediateStatus || 'succeeded',
      keySource: keyInfo.source,
      raw: { taskId, status: immediateStatus || 'succeeded' },
    };
  }
  if (!taskId) {
    throw new MediaError(`「${model.name}」提交后没有返回 task_id。响应：${JSON.stringify(json).slice(0, 300)}`, { code: 'NO_TASK_ID', retryable: true, details: json });
  }
  const statusPath = String(api.statusPath || '/video/generations/{task_id}');
  const statusUrl = `${baseUrl}${(statusPath.startsWith('/') ? statusPath : `/${statusPath}`).replace('{task_id}', encodeURIComponent(taskId))}`;
  const deadline = Date.now() + timeoutMs;
  let interval = 5000;
  let lastStatus = '';
  let lastError = null;
  while (Date.now() < deadline) {
    if (signal?.aborted) throw new MediaError('已取消', { code: 'ABORTED' });
    await sleep(interval, signal);
    let poll;
    try {
      poll = await requestJson(statusUrl, { method: 'GET', headers, timeoutMs: 60000, signal });
    } catch (error) {
      lastError = error;
      if (error?.retryable && Date.now() < deadline) {
        interval = 10000;
        continue;
      }
      throw error;
    }
    lastStatus = extractStatus(poll);
    const url = extractVideoUrl(poll);
    if (SUCCESS.has(lastStatus) || (url && !FAILURE.has(lastStatus))) {
      if (!url) throw new MediaError(`「${model.name}」任务成功但没有返回视频地址。`, { code: 'NO_VIDEO_URL', retryable: true, details: poll });
      const saved = await saveVideoFromUrl(url, plan, plan.baseName, timeoutMs, signal);
      const rel = relativeTo(config.outputDir, saved.path);
      return {
        outputs: [{ path: path.resolve(saved.path), bytes: saved.bytes, mediaUrl: rel ? mediaUrl(rel) : '', kind: 'video' }],
        taskId,
        status: lastStatus || 'succeeded',
        keySource: keyInfo.source,
        raw: { taskId, status: lastStatus || 'succeeded' },
      };
    }
    if (FAILURE.has(lastStatus)) {
      const detail = poll?.error?.message || poll?.error || poll?.message || JSON.stringify(poll).slice(0, 300);
      throw new MediaError(`「${model.name}」视频任务失败：${typeof detail === 'string' ? detail : JSON.stringify(detail)}`, {
        code: 'TASK_FAILED',
        retryable: true,
        details: poll,
      });
    }
    const elapsed = timeoutMs - (deadline - Date.now());
    interval = elapsed < 30000 ? 5000 : elapsed < 120000 ? 10000 : 30000;
  }
  throw new MediaError(`等待「${model.name}」视频任务超时（${Math.round(timeoutMs / 1000)} 秒，task_id=${taskId}${lastStatus ? `，最后状态=${lastStatus}` : ''}${lastError ? `，最后错误=${lastError.message}` : ''}）`, {
    code: 'VIDEO_TIMEOUT',
    retryable: true,
    details: { taskId, lastStatus },
  });
}
