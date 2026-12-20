import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadConfig } from './config.js';
import { registerTools } from './tools.js';
import { createApiHandler, createMediaHandler } from './routes.js';
import { syncStaleProviders } from './pricing-sync.js';

export const name = 'dsh-media-forge';
export const inject = ['tools', 'webServer', 'credentials'];

function registerRoute(ctx, route, label) {
  if (typeof ctx.effect === 'function') {
    return ctx.effect(() => ctx.webServer.register(route), label);
  }
  return ctx.webServer.register(route);
}

export function apply(ctx, pluginConfig) {
  try {
    // Data (config.json / usage.jsonl / outputs / state.json) must not live inside
    // node_modules: it would be lost on reinstall. Default to ~/.dsh/media-forge,
    // override with plugin config dataDir or DSH_MEDIA_FORGE_HOME.
    const dataDir = String(
      pluginConfig?.dataDir
      || process.env.DSH_MEDIA_FORGE_HOME
      || path.join(os.homedir(), '.dsh', 'media-forge'),
    );
    fs.mkdirSync(dataDir, { recursive: true });
    const { config, configPath } = loadConfig(dataDir);
    registerTools(ctx, config, dataDir);
    registerRoute(
      ctx,
      { kind: 'prefix', path: '/dsh-media-forge/api', handler: createApiHandler({ ctx, config, configPath, pluginDir: dataDir }) },
      'dsh-media-forge: api',
    );
    registerRoute(
      ctx,
      { kind: 'prefix', path: '/dsh-media-forge/media', handler: createMediaHandler({ config }) },
      'dsh-media-forge: media',
    );
    // Prices move; refresh stale sources in the background.  This never
    // blocks startup and never overwrites a price with a failed fetch.
    const runPricingSync = () => {
      syncStaleProviders({ config, configPath })
        .then((results) => {
          const updated = results.filter((item) => item.updated > 0);
          if (updated.length) {
            ctx.logger?.info?.(`[dsh-media-forge] 已自动同步价格：${updated.map((item) => `${item.providerId}:${item.updated}`).join('，')}`);
          }
        })
        .catch((error) => ctx.logger?.warn?.('[dsh-media-forge] 自动同步价格失败', error));
    };
    const initialPricingSync = setTimeout(runPricingSync, 2500);
    initialPricingSync.unref?.();
    const pricingTimer = setInterval(runPricingSync, 5 * 60 * 1000);
    pricingTimer.unref?.();
    if (typeof ctx.effect === 'function') {
      ctx.effect(() => () => {
        clearTimeout(initialPricingSync);
        clearInterval(pricingTimer);
      }, 'dsh-media-forge: pricing timer');
    }
    try {
      fs.writeFileSync(
        path.join(dataDir, 'state.json'),
        JSON.stringify({
          loadedAt: new Date().toISOString(),
          dataDir,
          configPath,
          outputDir: config.outputDir,
          models: config.models.length,
          apiPrefix: '/dsh-media-forge/api',
          mediaPrefix: '/dsh-media-forge/media',
        }, null, 2),
        'utf8',
      );
    } catch {
      // The state file is diagnostic only.
    }
    ctx.logger?.info?.(`[dsh-media-forge] 已加载，${config.models.length} 个模型，输出目录 ${config.outputDir}`);
  } catch (error) {
    ctx.logger?.error?.('[dsh-media-forge] 加载失败', error);
  }
}
