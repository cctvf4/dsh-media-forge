import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export function usagePath(pluginDir) {
  return path.join(pluginDir, 'usage.jsonl');
}

export function appendUsage(file, record) {
  const line = JSON.stringify({
    id: crypto.randomUUID(),
    ts: new Date().toISOString(),
    ...record,
  }) + '\n';
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, line, 'utf8');
}

export function readUsage(file, limit = 2000) {
  if (!fs.existsSync(file)) return [];
  const text = fs.readFileSync(file, 'utf8');
  const lines = text.split(/\r?\n/).filter(Boolean);
  const records = [];
  for (const line of lines.slice(-limit)) {
    try { records.push(JSON.parse(line)); } catch { /* ignore a broken line */ }
  }
  return records;
}

function dayOf(ts) {
  const s = String(ts || '');
  return s.slice(0, 10) || '未知';
}

export function summarizeUsage(records) {
  const summary = {
    calls: 0,
    success: 0,
    failed: 0,
    skipped: 0,
    successRate: 0,
    avgLatencyMs: 0,
    estimatedCost: 0,
    potentialCost: 0,
    images: 0,
    videoSeconds: 0,
    bytes: 0,
    byKind: {},
    byModel: {},
    byDay: {},
    lastTs: null,
  };
  let latencySum = 0;
  let latencyCount = 0;
  for (const r of records) {
    summary.calls += 1;
    if (r.status === 'success') summary.success += 1;
    else if (r.status === 'failed') summary.failed += 1;
    else if (r.status === 'skipped') summary.skipped += 1;
    const elapsed = Math.max(0, Number(r.elapsedMs) || 0);
    if (elapsed > 0) {
      latencySum += elapsed;
      latencyCount += 1;
    }
    const cost = Number(r.estimatedCost) || 0;
    const potential = Number(r.potentialCost) || 0;
    let bytes = Number(r.bytes) || 0;
    if (!bytes && Array.isArray(r.outputs)) {
      for (const o of r.outputs) {
        if (typeof o === 'string') {
          try { bytes += fs.statSync(o).size; } catch { /* file missing */ }
        } else if (o && typeof o === 'object') {
          bytes += Number(o.bytes) || 0;
        }
      }
    }
    summary.estimatedCost += cost;
    summary.potentialCost += potential;
    summary.bytes += bytes;
    const count = r.kind === 'image' ? (Number(r.count) || 1) : 0;
    const seconds = r.kind === 'video' ? (Number(r.duration) || 0) : 0;
    if (r.kind === 'image') summary.images += count;
    if (r.kind === 'video') summary.videoSeconds += seconds;
    const kindKey = r.kind || 'unknown';
    if (!summary.byKind[kindKey]) {
      summary.byKind[kindKey] = { calls: 0, success: 0, failed: 0, estimatedCost: 0, potentialCost: 0, bytes: 0, images: 0, videoSeconds: 0, latencySum: 0, latencyCount: 0 };
    }
    const kind = summary.byKind[kindKey];
    kind.calls += 1;
    if (r.status === 'success') kind.success += 1;
    if (r.status === 'failed') kind.failed += 1;
    kind.estimatedCost += cost;
    kind.potentialCost += potential;
    kind.bytes += bytes;
    kind.images += count;
    kind.videoSeconds += seconds;
    if (elapsed > 0) { kind.latencySum += elapsed; kind.latencyCount += 1; }
    const modelKey = r.modelId || 'unknown';
    if (!summary.byModel[modelKey]) {
      summary.byModel[modelKey] = { name: r.modelName || modelKey, calls: 0, success: 0, failed: 0, estimatedCost: 0, potentialCost: 0, bytes: 0, images: 0, videoSeconds: 0, kind: kindKey, latencySum: 0, latencyCount: 0 };
    }
    const model = summary.byModel[modelKey];
    model.calls += 1;
    if (r.status === 'success') model.success += 1;
    if (r.status === 'failed') model.failed += 1;
    model.estimatedCost += cost;
    model.potentialCost += potential;
    model.bytes += bytes;
    model.images += count;
    model.videoSeconds += seconds;
    if (elapsed > 0) { model.latencySum += elapsed; model.latencyCount += 1; }
    const day = dayOf(r.ts);
    if (!summary.byDay[day]) summary.byDay[day] = { calls: 0, estimatedCost: 0, potentialCost: 0, bytes: 0, images: 0, videoSeconds: 0 };
    summary.byDay[day].calls += 1;
    summary.byDay[day].estimatedCost += cost;
    summary.byDay[day].potentialCost += potential;
    summary.byDay[day].bytes += bytes;
    summary.byDay[day].images += count;
    summary.byDay[day].videoSeconds += seconds;
    if (!summary.lastTs || String(r.ts) > String(summary.lastTs)) summary.lastTs = r.ts;
  }
  const rate = (success, failed) => {
    const total = success + failed;
    return total > 0 ? Math.round((success / total) * 1000) / 10 : 0;
  };
  summary.successRate = rate(summary.success, summary.failed);
  summary.avgLatencyMs = latencyCount > 0 ? Math.round(latencySum / latencyCount) : 0;
  for (const kind of Object.values(summary.byKind)) {
    kind.successRate = rate(kind.success, kind.failed);
    kind.avgLatencyMs = kind.latencyCount > 0 ? Math.round(kind.latencySum / kind.latencyCount) : 0;
    delete kind.latencySum;
    delete kind.latencyCount;
  }
  for (const model of Object.values(summary.byModel)) {
    model.successRate = rate(model.success, model.failed);
    model.avgLatencyMs = model.latencyCount > 0 ? Math.round(model.latencySum / model.latencyCount) : 0;
    delete model.latencySum;
    delete model.latencyCount;
  }
  return summary;
}
