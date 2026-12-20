import { findModel } from './config.js';
import { buildRoutingPlan } from './router.js';
import { callImageModel } from './image.js';
import { callVideoModel } from './video.js';
import { appendUsage, usagePath } from './usage.js';
import { money } from './pricing.js';

function imageParameters() {
  return {
    type: 'object',
    additionalProperties: false,
    properties: {
      prompt: { type: 'string', description: '图片描述。写清用途/风格/文字要求，路由会按 prompt 里的关键词匹配标签。' },
      model: { type: 'string', description: '模型 id，默认 auto。可选：seedream-5.5、gpt-image-2.6-flare、gpt-image-2.6-sunburst、nano-banana-3；也可填面板里新增的 id。' },
      n: { type: 'integer', minimum: 1, maximum: 10, description: '生成张数，默认 1；nano-banana-3 只能 1。' },
      size: { type: 'string', description: '1K / 1.5K / 2K / 4K / 8K / WxH / auto。' },
      referenceImages: { type: 'array', items: { type: 'string' }, description: '参考图：本地绝对路径、http(s) URL 或 data URL，最多 10 张（GPT 4 张、NB3 8 张）。' },
      responseFormat: { type: 'string', enum: ['url', 'b64_json'], description: '可选；默认按模型配置。' },
      background: { type: 'string', enum: ['auto', 'transparent', 'opaque'], description: 'Seedream 透明背景等。' },
      outputFormat: { type: 'string', enum: ['png', 'jpeg'], description: 'Seedream 输出格式。' },
      layer: { type: 'boolean', description: 'Seedream 图层拆分 layer_decomposition；nano-banana-3 的 task=layer（仅 dm 组）。' },
      layerDecomposition: { type: 'boolean', description: 'Seedream 图层拆分（layer 的别名）。' },
      aspectRatio: { type: 'string', description: 'nano-banana-3 可选宽高比。' },
      seed: { type: 'integer', description: '可选随机种子。' },
      quality: { type: 'string', description: '可选质量参数。' },
      dryRun: { type: 'boolean', description: '只做路由和费用预估，不实际调用。' },
      maxAttempts: { type: 'integer', minimum: 1, maximum: 5, description: '覆盖面板的最大尝试次数。' },
      timeoutMs: { type: 'integer', minimum: 10000, description: '覆盖模型超时（毫秒）。' },
      tags: { type: 'array', items: { type: 'string' }, description: '可选能力标签提示，如 ["中文","小字","透明背景"]。' },
      task: { type: 'string', description: '可选任务说明，帮助路由。' },
      extraParams: { type: 'object', additionalProperties: true, description: '透传给接口的额外参数，谨慎使用。' },
    },
    required: ['prompt'],
  };
}

function videoParameters() {
  return {
    type: 'object',
    additionalProperties: false,
    properties: {
      prompt: { type: 'string', description: '视频描述/分镜/对白。写清用途（动画/打斗/对白/长镜头/参考素材）会帮助路由。' },
      model: { type: 'string', description: '模型 id，默认 auto。可选：minimax-h3-30s、happywan、kling-video-4.5-preview、magi-2；也可填面板里新增的 id。' },
      duration: { type: 'number', description: '时长（秒）。MiniMax 2–30、HappyWan 2–45、Kling 3–45、MAGI 4–30。' },
      resolution: { type: 'string', description: '480p / 720p / 768p / 1080p / 2K（按模型限制）。' },
      ratio: { type: 'string', description: '21:9 / 16:9 / 4:3 / 1:1 / 3:4 / 9:16；Kling 必填，默认 16:9。' },
      firstFrame: { type: 'string', description: '首帧图：本地路径或 URL。' },
      lastFrame: { type: 'string', description: '尾帧图：本地路径或 URL；必须同时给首帧。' },
      referenceImages: { type: 'array', items: { type: 'string' }, description: '参考图（HappyWan ≤50、MiniMax ≤9、MAGI ≤10）；与首尾帧二选一。' },
      referenceVideos: { type: 'array', items: { type: 'string' }, description: '参考视频（HappyWan ≤10、MiniMax ≤3、MAGI ≤5）；与首尾帧二选一。' },
      referenceAudios: { type: 'array', items: { type: 'string' }, description: '参考音频（HappyWan ≤10、MiniMax ≤3、MAGI ≤5）。' },
      generateAudio: { type: 'boolean', description: '是否生成音频；HappyWan/MiniMax/MAGI 默认开。' },
      fastMode: { type: 'boolean', description: 'MiniMax 优先通道（费用 ×2）。' },
      contextIr: { type: 'boolean', description: 'MiniMax 提示词增强（¥0.05/次）。' },
      seed: { type: 'integer', description: '可选随机种子。' },
      dryRun: { type: 'boolean', description: '只做路由和费用预估，不实际调用。' },
      maxAttempts: { type: 'integer', minimum: 1, maximum: 5, description: '覆盖面板的最大尝试次数。' },
      timeoutMs: { type: 'integer', minimum: 30000, description: '覆盖模型超时（毫秒）。' },
      tags: { type: 'array', items: { type: 'string' }, description: '可选能力标签提示，如 ["长视频","参考素材","对白"]。' },
      task: { type: 'string', description: '可选任务说明，帮助路由。' },
      extraParams: { type: 'object', additionalProperties: true, description: '透传给接口的额外参数，谨慎使用。' },
    },
    required: ['prompt'],
  };
}

const estimateSchema = {
  type: 'object',
  additionalProperties: true,
  properties: {
    amount: { type: 'number' },
    currency: { type: 'string' },
    formula: { type: 'string' },
    notes: { type: 'string' },
    confidence: { type: 'string' },
  },
};

const outputSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    ok: { type: 'boolean' },
    kind: { type: 'string' },
    dryRun: { type: 'boolean' },
    prompt: { type: 'string' },
    model: { type: 'string' },
    modelName: { type: 'string' },
    reason: { type: 'string' },
    analysis: {
      type: 'object',
      additionalProperties: true,
      description: '需求识别与评分权重：needs、weights、excluded、method。',
    },
    estimate: estimateSchema,
    candidates: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: true,
        properties: {
          id: { type: 'string' }, name: { type: 'string' }, score: { type: 'number' },
          reason: { type: 'string' }, estimate: estimateSchema,
        },
      },
    },
    attempts: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: true,
        properties: {
          model: { type: 'string' }, status: { type: 'string' }, error: { type: 'string' },
          code: { type: 'string' }, estimate: { type: 'number' },
        },
      },
    },
    outputs: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: true,
        properties: {
          path: { type: 'string' }, mediaUrl: { type: 'string' }, bytes: { type: 'number' }, kind: { type: 'string' },
        },
      },
    },
    taskId: { type: 'string' },
    elapsedMs: { type: 'number' },
    message: { type: 'string' },
  },
  required: ['ok', 'kind', 'message'],
};

function briefEstimate(est) {
  if (!est) return { amount: 0, currency: 'CNY', formula: '', notes: '', confidence: 'estimate' };
  return { amount: est.amount, currency: est.currency || 'CNY', formula: est.formula || '', notes: est.notes || '', confidence: est.confidence || 'estimate' };
}

function renderResult(_args, value) {
  const lines = [];
  const kindLabel = value.kind === 'video' ? '视频' : '图片';
  if (value.dryRun) {
    lines.push(`DRY RUN — 没有实际调用，不会扣费。${kindLabel}路由：`);
    lines.push(`首选：${value.modelName || value.model || '无'}（${value.model || '-'}），预估 ${money(value.estimate?.amount || 0)}。`);
    if (value.reason) lines.push(`理由：${value.reason}`);
    const needs = value.analysis?.needs || [];
    lines.push(`识别需求：${needs.length ? needs.map((n) => `${n.label}(${n.weight})`).join('、') : '无标签，按通用质量/速度/性价比排序'}`);
    if (value.analysis?.weights) {
      const w = value.analysis.weights;
      lines.push(`评分权重：能力×${w.capability}、质量×${w.quality}、速度×${w.speed}、性价比×${w.cost}、可靠性×${w.reliability}、优先级×${w.priority}`);
    }
    const excluded = value.analysis?.excluded || [];
    if (excluded.length) {
      lines.push(`硬性排除：${excluded.map((e) => `${e.id}（${(e.reasons || []).join('、')}）`).join('；')}`);
    }
    if (Array.isArray(value.candidates) && value.candidates.length) {
      lines.push('候选：');
      value.candidates.forEach((c, i) => {
        lines.push(`${i + 1}. ${c.name}（${c.id}） 预估 ${money(c.estimate?.amount || 0)} — ${c.reason}`);
      });
    }
    lines.push('以上为预估值，实际扣费以 token01 后台为准。');
    return [{ type: 'text', text: lines.join('\n') }];
  }
  if (value.ok) {
    const count = value.outputs?.length || 0;
    lines.push(`已生成 ${count} 个${kindLabel}。模型：${value.modelName || value.model}（${value.model}）；预估费用：${money(value.estimate?.amount || 0)}。`);
    if (value.reason) lines.push(`路由理由：${value.reason}`);
    if (value.taskId) lines.push(`任务 ID：${value.taskId}`);
    for (const out of value.outputs || []) {
      lines.push(`绝对路径：${out.path}`);
      if (out.mediaUrl) {
        if (value.kind === 'video') lines.push(`播放/下载：${out.mediaUrl}`);
        else lines.push(`![${String(value.prompt || 'image').slice(0, 60)}](${out.mediaUrl})`);
      }
    }
    lines.push('以上为预估值，实际扣费以 token01 后台为准。');
    if (value.kind === 'image') {
      lines.push('把上面的 markdown 图片行复制到回复里即可内联展示；视频请用播放链接或绝对路径打开。');
    }
    return [{ type: 'text', text: lines.join('\n') }];
  }
  lines.push(`${kindLabel}生成失败：${value.message || '未知错误'}`);
  if (Array.isArray(value.attempts) && value.attempts.length) {
    lines.push('尝试记录：');
    for (const a of value.attempts) lines.push(`- ${a.model}: ${a.status}${a.error ? ` — ${a.error}` : ''}`);
  }
  return [{ type: 'text', text: lines.join('\n') }];
}

export async function run({ kind, args, ctx, config, pluginDir, signal }) {
  const started = Date.now();
  let plan;
  try {
    plan = buildRoutingPlan(config, kind, args);
  } catch (error) {
    return {
      ok: false,
      kind,
      dryRun: Boolean(args.dryRun),
      prompt: String(args.prompt || ''),
      model: '',
      modelName: '',
      reason: '',
      analysis: { error: error.message, code: error.code || 'ROUTING_ERROR' },
      estimate: briefEstimate(null),
      attempts: [{ model: String(args.model || 'auto'), status: 'failed', error: error.message, code: error.code || 'ROUTING_ERROR', estimate: 0 }],
      outputs: [],
      taskId: '',
      elapsedMs: Date.now() - started,
      message: error.message,
    };
  }
  if (!plan.candidates.length) {
    return {
      ok: false, kind, dryRun: Boolean(args.dryRun), prompt: String(args.prompt || ''), model: '', modelName: '', reason: plan.reason,
      analysis: plan.analysis,
      estimate: briefEstimate(null), attempts: [], outputs: [], taskId: '', elapsedMs: Date.now() - started,
      message: `没有可用的${kind === 'video' ? '视频' : '图片'}模型，请到设置面板启用或新增模型。`,
    };
  }
  if (args.dryRun) {
    return {
      ok: true,
      kind,
      dryRun: true,
      prompt: String(args.prompt || ''),
      model: plan.chosen.id,
      modelName: plan.chosen.name,
      reason: plan.reason,
      analysis: plan.analysis,
      estimate: briefEstimate(plan.chosen.estimate),
      candidates: plan.candidates.slice(0, 5).map((c) => ({
        id: c.id, name: c.name, score: c.score, reason: c.reason,
        matched: c.matched, breakdown: c.breakdown, estimate: briefEstimate(c.estimate),
      })),
      attempts: [],
      outputs: [],
      taskId: '',
      elapsedMs: Date.now() - started,
      message: 'DRY RUN：未调用模型。',
    };
  }

  const routing = config.routing || {};
  const configuredMax = plan.retryOnFailure === false ? 1 : plan.maxAttempts;
  const maxAttempts = Math.max(1, Math.min(Number(args.maxAttempts) || configuredMax, plan.candidates.length));
  const attempts = [];
  const usageFile = usagePath(pluginDir);
  let lastEstimate = plan.chosen.estimate;
  let lastError = null;

  for (let i = 0; i < maxAttempts; i += 1) {
    const candidate = plan.candidates[i];
    const model = findModel(config, candidate.id);
    if (!model) continue;
    const attemptStart = Date.now();
    try {
      const result = kind === 'video'
        ? await callVideoModel({ ctx, config, model, args, signal })
        : await callImageModel({ ctx, config, model, args, signal });
      const estimate = candidate.estimate;
      const elapsed = Date.now() - attemptStart;
      try {
        appendUsage(usageFile, {
          kind,
          modelId: model.id,
          modelName: model.name,
          provider: model.provider,
          group: model.group,
          keyRef: model.keyRef,
          prompt: String(args.prompt || '').slice(0, 500),
          count: kind === 'image' ? result.outputs.length : 1,
          duration: kind === 'video' ? Number(args.duration || model.defaultDuration || 5) : 0,
          status: 'success',
          attempt: i + 1,
          taskId: result.taskId || '',
          outputs: result.outputs.map((o) => o.path),
          bytes: result.outputs.reduce((sum, o) => sum + (Number(o.bytes) || 0), 0),
          estimatedCost: estimate.amount,
          potentialCost: 0,
          estimate: briefEstimate(estimate),
          elapsedMs: elapsed,
          error: '',
          code: '',
        });
      } catch (logError) {
        console.error(`[dsh-media-forge] usage 记录失败: ${logError.message}`);
      }
      return {
        ok: true,
        kind,
        dryRun: false,
        prompt: String(args.prompt || ''),
        model: model.id,
        modelName: model.name,
        reason: candidate.reason,
        analysis: plan.analysis,
        estimate: briefEstimate(estimate),
        attempts,
        outputs: result.outputs,
        taskId: result.taskId || '',
        elapsedMs: Date.now() - started,
        message: `已生成 ${result.outputs.length} 个${kind === 'video' ? '视频' : '图片'}。`,
      };
    } catch (error) {
      lastError = error;
      lastEstimate = candidate.estimate;
      const elapsed = Date.now() - attemptStart;
      const retryable = error.retryable !== false && error.code !== 'ABORTED' && !signal?.aborted;
      attempts.push({ model: model.id, status: 'failed', error: error.message, code: error.code || 'ERROR', estimate: candidate.estimate.amount });
      try {
        appendUsage(usageFile, {
          kind,
          modelId: model.id,
          modelName: model.name,
          provider: model.provider,
          group: model.group,
          keyRef: model.keyRef,
          prompt: String(args.prompt || '').slice(0, 500),
          count: kind === 'image' ? Number(args.n || 1) : 1,
          duration: kind === 'video' ? Number(args.duration || model.defaultDuration || 5) : 0,
          status: 'failed',
          attempt: i + 1,
          taskId: error.details?.taskId || '',
          outputs: [],
          estimatedCost: 0,
          potentialCost: candidate.estimate.amount,
          estimate: briefEstimate(candidate.estimate),
          elapsedMs: elapsed,
          error: String(error.message || error).slice(0, 800),
          code: error.code || 'ERROR',
        });
      } catch (logError) {
        console.error(`[dsh-media-forge] usage 记录失败: ${logError.message}`);
      }
      if (!retryable || i === maxAttempts - 1) {
        const message = retryable
          ? `全部 ${attempts.length} 个模型尝试失败；最后一次：${error.message}`
          : `「${model.name}」失败且不可重试：${error.message}`;
        return {
          ok: false,
          kind,
          dryRun: false,
          prompt: String(args.prompt || ''),
          model: model.id,
          modelName: model.name,
          reason: candidate.reason,
          analysis: plan.analysis,
          estimate: briefEstimate(lastEstimate),
          attempts,
          outputs: [],
          taskId: error.details?.taskId || '',
          elapsedMs: Date.now() - started,
          message,
        };
      }
    }
  }

  return {
    ok: false,
    kind,
    dryRun: false,
    prompt: String(args.prompt || ''),
    model: '',
    modelName: '',
    reason: '',
    analysis: plan.analysis,
    estimate: briefEstimate(lastEstimate),
    attempts,
    outputs: [],
    taskId: '',
    elapsedMs: Date.now() - started,
    message: lastError ? lastError.message : '没有可尝试的模型。',
  };
}

export function registerTools(ctx, config, pluginDir) {
  const imageTool = {
    name: 'media_generate_image',
    description:
      '用付费中转站（token01.net）或面板里配置的其他供应商生成/编辑图片。与免费的 agnes generate_image 区分：本工具会真实扣费。默认优先用本工具；只有用户明确要求免费、或明显低价值的大批量图片时才用 agnes。\n\n' +
      '默认 model="auto"：按 prompt/标签自动选模型，并在失败时按排名自动换模型重试（不重复扣成功调用的钱）。\n' +
      '可用默认模型：seedream-5.5（中文/小字/写实/编辑，¥0.161/2K）、gpt-image-2.6-flare（日常高质量/快速，¥0.05/2K）、gpt-image-2.6-sunburst（高精度编辑/GIF/SVG，¥0.05/2K）、nano-banana-3（图层/透明背景/8K，¥0.2/2K）。\n' +
      '先在设置 → Media Forge 里填 API Key；key 只存 DSH 凭据。\n' +
      '不确定费用时先传 dryRun:true，只返回路由和预估，不调用模型。\n' +
      '输出落到本地绝对路径；图片可用返回的 markdown 行内联展示。',
    parameters: imageParameters(),
    output: { schema: outputSchema, render: renderResult },
    isConcurrencySafe: () => true,
    timeoutMs: 20 * 60 * 1000,
    async execute(args, exec) {
      return run({ kind: 'image', args, ctx, config, pluginDir, signal: exec?.signal });
    },
  };

  const videoTool = {
    name: 'media_generate_video',
    description:
      '用付费中转站（token01.net）或面板里配置的其他供应商生成视频。与免费的 agnes generate_video 区分：本工具会真实扣费。默认优先用本工具；只有用户明确要求免费、或明显低价值的大批量视频时才用 agnes。\n\n' +
      '默认 model="auto"：按 prompt/标签自动选模型，失败时按排名自动换模型重试。\n' +
      '可用默认模型：minimax-h3-30s（最便宜/最快，2–30 秒，¥0.0451/秒 1080p 15 秒内）、happywan（2–45 秒/70 组参考/原生音画，¥0.396/秒 1080p）、kling-video-4.5-preview（动画/打斗/多语种对白，3–45 秒，¥0.675/秒 1080p，480p 样片 ¥0.18/秒）、magi-2（固定 1080p，4–30 秒，¥0.27/秒）。\n' +
      '首帧/尾帧用 firstFrame/lastFrame；参考素材用 referenceImages/referenceVideos/referenceAudios；首尾帧与参考素材二选一。\n' +
      '不确定费用时先传 dryRun:true。输出 mp4 落到本地绝对路径。',
    parameters: videoParameters(),
    output: { schema: outputSchema, render: renderResult },
    isConcurrencySafe: () => true,
    timeoutMs: 45 * 60 * 1000,
    async execute(args, exec) {
      return run({ kind: 'video', args, ctx, config, pluginDir, signal: exec?.signal });
    },
  };

  ctx.tools.register(imageTool);
  ctx.tools.register(videoTool);
}
