import fs from 'node:fs';
import path from 'node:path';

const BAD_CHARS = /[<>:"/\\|?*\u0000-\u001f]/g;

export function slugify(text, max = 36) {
  let s = String(text || '')
    .replace(BAD_CHARS, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!s) return 'media';
  // Keep Chinese/Japanese/Korean and ASCII letters/digits; collapse the rest.
  s = s.replace(/[^\p{L}\p{N}\u4e00-\u9fff_-]+/gu, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  if (!s) return 'media';
  return s.length > max ? s.slice(0, max) : s;
}

function pad(n, w = 2) { return String(n).padStart(w, '0'); }

export function stamp(date = new Date()) {
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}-${pad(date.getMilliseconds(), 3)}`;
}

export function dayFolder(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function uniqueFile(dir, baseName, ext) {
  fs.mkdirSync(dir, { recursive: true });
  let candidate = path.join(dir, `${baseName}${ext}`);
  let n = 2;
  while (fs.existsSync(candidate)) {
    candidate = path.join(dir, `${baseName}-${n}${ext}`);
    n += 1;
  }
  return candidate;
}

export function outputPlan(config, kind, model, prompt, ext) {
  const now = new Date();
  const root = path.resolve(config.outputDir || '.');
  const dir = path.join(root, kind === 'video' ? 'videos' : 'images', dayFolder(now));
  const baseName = `${stamp(now)}-${slugify(model.id, 28)}-${slugify(prompt, 24)}`;
  const file = uniqueFile(dir, baseName, ext);
  return { dir, file, root, baseName };
}

export function relativeTo(root, file) {
  const absRoot = path.resolve(root);
  const absFile = path.resolve(file);
  const rel = path.relative(absRoot, absFile);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return null;
  return rel.split(path.sep).join('/');
}

export function mediaUrl(rel) {
  return `/dsh-media-forge/media?path=${encodeURIComponent(rel)}`;
}
