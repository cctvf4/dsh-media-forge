import { maskSecret, providerFor } from './config.js';

function credentialsOf(ctx) {
  try {
    return ctx?.get?.('credentials') || ctx?.credentials || null;
  } catch {
    return null;
  }
}

export async function resolveKey(ctx, config, model) {
  const provider = providerFor(config, model);
  const refs = [];
  if (model.keyRef) refs.push(String(model.keyRef).trim());
  if (provider.defaultKeyRef) refs.push(String(provider.defaultKeyRef).trim());
  const unique = [...new Set(refs.filter(Boolean))];
  const credentials = credentialsOf(ctx);
  for (const ref of unique) {
    const env = process.env[ref];
    if (env && String(env).trim()) return { value: String(env).trim(), source: `env:${ref}`, ref };
    if (credentials?.resolve) {
      try {
        const resolved = await credentials.resolve(ref);
        const value = resolved?.value ?? resolved?.secret ?? resolved;
        if (value && String(value).trim()) return { value: String(value).trim(), source: `credentials:${ref}`, ref };
      } catch {
        // not configured; try the next ref
      }
    }
  }
  const shown = unique.length ? unique.join(' / ') : '（模型未配置 keyRef）';
  const error = new Error(`模型「${model.name}」没有可用的 API Key。请到 设置 → 插件 → 生图生视频 里填写，凭据引用：${shown}`);
  error.code = 'MISSING_API_KEY';
  throw error;
}

export async function setKey(ctx, ref, value) {
  const credentials = credentialsOf(ctx);
  if (!credentials?.set) {
    const error = new Error('DSH 凭据服务不可用，无法保存 API Key。');
    error.code = 'NO_CREDENTIALS_SERVICE';
    throw error;
  }
  const clean = String(value || '').trim();
  if (!clean) {
    const error = new Error('API Key 不能为空。');
    error.code = 'EMPTY_KEY';
    throw error;
  }
  await credentials.set(ref, clean);
  return { ref, configured: true, masked: maskSecret(clean) };
}

export async function unsetKey(ctx, ref) {
  const credentials = credentialsOf(ctx);
  if (!credentials?.unset) {
    const error = new Error('DSH 凭据服务不可用，无法删除 API Key。');
    error.code = 'NO_CREDENTIALS_SERVICE';
    throw error;
  }
  await credentials.unset(ref);
  return { ref, configured: false };
}

export async function keyStatus(ctx, ref) {
  const credentials = credentialsOf(ctx);
  if (!ref) return { ref: '', configured: false };
  if (process.env[ref] && String(process.env[ref]).trim()) return { ref, configured: true, source: 'env' };
  if (credentials?.resolve) {
    try {
      const resolved = await credentials.resolve(ref);
      const value = resolved?.value ?? resolved?.secret ?? resolved;
      return { ref, configured: Boolean(value && String(value).trim()), source: 'credentials', masked: value ? maskSecret(value) : '' };
    } catch {
      return { ref, configured: false, source: 'credentials' };
    }
  }
  return { ref, configured: false, source: 'none' };
}
