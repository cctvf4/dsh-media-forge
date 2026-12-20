import fs from 'node:fs';
import path from 'node:path';
import { MediaError } from './http.js';

const MIME = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.bmp': 'image/bmp', '.tif': 'image/tiff', '.tiff': 'image/tiff',
  '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.mkv': 'video/x-matroska',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.aac': 'audio/aac',
  '.ogg': 'audio/ogg', '.flac': 'audio/flac',
};

export function toMediaReference(value, config, options = {}) {
  const { maxMb = 50, kind = 'image' } = options;
  const s = String(value || '').trim();
  if (!s) return null;
  if (/^data:/i.test(s) || /^https?:\/\//i.test(s)) return s;
  let p = s;
  if (!path.isAbsolute(p)) {
    const cwdPath = path.resolve(process.cwd(), p);
    const outPath = path.resolve(config.outputDir || '.', p);
    p = fs.existsSync(cwdPath) ? cwdPath : outPath;
  }
  if (!fs.existsSync(p) || !fs.statSync(p).isFile()) {
    throw new MediaError(`参考${kind === 'video' ? '视频' : kind === 'audio' ? '音频' : '图'}不存在：${s}`, { code: 'REFERENCE_NOT_FOUND', retryable: false });
  }
  const stat = fs.statSync(p);
  if (stat.size > maxMb * 1024 * 1024) {
    throw new MediaError(`参考文件过大（${(stat.size / 1024 / 1024).toFixed(1)} MB，上限 ${maxMb} MB）：${s}`, { code: 'REFERENCE_TOO_LARGE', retryable: false });
  }
  const ext = path.extname(p).toLowerCase();
  const mime = MIME[ext] || 'application/octet-stream';
  const b64 = fs.readFileSync(p).toString('base64');
  return `data:${mime};base64,${b64}`;
}
