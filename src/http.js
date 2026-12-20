import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

export class MediaError extends Error {
  constructor(message, options = {}) {
    super(message);
    this.name = 'MediaError';
    this.code = options.code || 'MEDIA_ERROR';
    this.status = options.status;
    this.retryable = options.retryable === true;
    this.details = options.details;
  }
}

function combineSignal(timeoutMs, signal) {
  const signals = [];
  if (signal) signals.push(signal);
  if (timeoutMs && timeoutMs > 0) signals.push(AbortSignal.timeout(timeoutMs));
  if (!signals.length) return undefined;
  if (signals.length === 1) return signals[0];
  if (typeof AbortSignal.any === 'function') return AbortSignal.any(signals);
  return signals[0];
}

function isRetryableStatus(status) {
  return status === 408 || status === 409 || status === 425 || status === 429 || status >= 500;
}

function extractMessage(text, json) {
  if (json) {
    const candidates = [
      json.error?.message,
      typeof json.error === 'string' ? json.error : null,
      json.message,
      json.detail,
      json.msg,
    ];
    for (const c of candidates) if (typeof c === 'string' && c.trim()) return c.trim();
  }
  const s = String(text || '').trim();
  return s.slice(0, 800) || '空响应';
}

export async function requestJson(url, options = {}) {
  const { method = 'GET', headers = {}, body, timeoutMs = 120000, signal } = options;
  let response;
  try {
    response = await fetch(url, {
      method,
      headers: { accept: 'application/json', ...headers },
      body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)),
      signal: combineSignal(timeoutMs, signal),
    });
  } catch (error) {
    const aborted = error?.name === 'AbortError' || error?.name === 'TimeoutError';
    throw new MediaError(aborted ? '请求超时或被取消' : `网络请求失败：${error?.message || error}`, {
      code: aborted ? 'TIMEOUT' : 'NETWORK_ERROR',
      retryable: true,
      details: error?.message,
    });
  }
  const contentType = response.headers.get('content-type') || '';
  const text = await response.text();
  let json = null;
  if (text) {
    try { json = JSON.parse(text); } catch { /* not JSON */ }
    if (!json && contentType.includes('text/event-stream')) {
      const lines = text.split(/\r?\n/).filter((l) => l.startsWith('data:'));
      for (let i = lines.length - 1; i >= 0; i -= 1) {
        const payload = lines[i].slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        try { json = JSON.parse(payload); break; } catch { /* keep looking */ }
      }
    }
  }
  if (!response.ok) {
    const message = extractMessage(text, json);
    throw new MediaError(`HTTP ${response.status}: ${message}`, {
      code: `HTTP_${response.status}`,
      status: response.status,
      retryable: isRetryableStatus(response.status),
      details: json || text,
    });
  }
  if (json === null) {
    throw new MediaError(`接口返回的不是 JSON：${String(text).slice(0, 200)}`, { code: 'INVALID_RESPONSE', retryable: true });
  }
  return json;
}

export function extensionFor(contentType, url, fallback = '.bin') {
  const ct = String(contentType || '').toLowerCase();
  if (ct.includes('image/png')) return '.png';
  if (ct.includes('image/jpeg') || ct.includes('image/jpg')) return '.jpg';
  if (ct.includes('image/webp')) return '.webp';
  if (ct.includes('image/gif')) return '.gif';
  if (ct.includes('image/svg')) return '.svg';
  if (ct.includes('video/mp4')) return '.mp4';
  if (ct.includes('video/webm')) return '.webm';
  if (ct.includes('video/quicktime')) return '.mov';
  try {
    const pathname = new URL(url).pathname;
    const ext = path.extname(pathname).toLowerCase();
    if (/^\.(png|jpg|jpeg|webp|gif|svg|mp4|webm|mov)$/.test(ext)) return ext === '.jpeg' ? '.jpg' : ext;
  } catch { /* ignore */ }
  return fallback;
}

export async function downloadToFile(url, dest, options = {}) {
  const { timeoutMs = 300000, signal, headers = {} } = options;
  if (String(url).startsWith('data:')) {
    const match = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(String(url));
    if (!match) throw new MediaError('data: URL 格式无法解析', { code: 'BAD_DATA_URL' });
    const [, mime, base64, data] = match;
    const buffer = base64 ? Buffer.from(data, 'base64') : Buffer.from(decodeURIComponent(data), 'utf8');
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, buffer);
    return { path: dest, bytes: buffer.length, contentType: mime || '' };
  }
  let response;
  try {
    response = await fetch(url, { headers, signal: combineSignal(timeoutMs, signal) });
  } catch (error) {
    const aborted = error?.name === 'AbortError' || error?.name === 'TimeoutError';
    throw new MediaError(aborted ? '下载超时或被取消' : `下载失败：${error?.message || error}`, {
      code: aborted ? 'DOWNLOAD_TIMEOUT' : 'DOWNLOAD_FAILED',
      retryable: true,
      details: error?.message,
    });
  }
  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new MediaError(`下载失败 HTTP ${response.status}: ${String(text).slice(0, 300)}`, {
      code: `DOWNLOAD_HTTP_${response.status}`,
      status: response.status,
      retryable: isRetryableStatus(response.status),
    });
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const tmp = `${dest}.part-${process.pid}`;
  try {
    if (!response.body) {
      const buf = Buffer.from(await response.arrayBuffer());
      fs.writeFileSync(dest, buf);
      return { path: dest, bytes: buf.length, contentType: response.headers.get('content-type') || '' };
    }
    await pipeline(Readable.fromWeb(response.body), fs.createWriteStream(tmp));
    fs.renameSync(tmp, dest);
    const stat = fs.statSync(dest);
    return { path: dest, bytes: stat.size, contentType: response.headers.get('content-type') || '' };
  } catch (error) {
    try { if (fs.existsSync(tmp)) fs.unlinkSync(tmp); } catch { /* ignore */ }
    throw new MediaError(`保存文件失败：${error?.message || error}`, { code: 'WRITE_FAILED', retryable: false });
  }
}

export function saveBase64(b64, dest) {
  const raw = String(b64 || '').replace(/^data:[^,]+,/, '');
  const buffer = Buffer.from(raw, 'base64');
  if (!buffer.length) throw new MediaError('接口返回了空的 b64_json', { code: 'EMPTY_B64', retryable: true });
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buffer);
  return { path: dest, bytes: buffer.length };
}

export function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(new MediaError('已取消', { code: 'ABORTED' })); return; }
    const timer = setTimeout(() => { cleanup(); resolve(); }, ms);
    const onAbort = () => { cleanup(); reject(new MediaError('已取消', { code: 'ABORTED' })); };
    const cleanup = () => { clearTimeout(timer); signal?.removeEventListener?.('abort', onAbort); };
    signal?.addEventListener?.('abort', onAbort, { once: true });
  });
}
