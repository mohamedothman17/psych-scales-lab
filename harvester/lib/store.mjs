// Output store: sharded, gzip-compressed JSONL plus a manifest.
//   out/records-<run>-<nnn>.jsonl.gz       one record per line (latest version of a record wins on read)
//   out/fingerprints-<run>-<nnn>.jsonl.gz  {id, part: 'abstract'|'body', k, w, n, fp: [hex16...]}
//   out/fulltext-<run>-<nnn>.jsonl.gz      only when full-text storage is switched on (off by default)
//   out/manifest.json                      counts per source and language, parameters, shard list
// Shards are append-only; a run never rewrites an earlier shard.

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import readline from 'node:readline';

export function runId(now = new Date()) {
  return now.toISOString().replace(/[-:]/g, '').replace(/\..+$/, '').replace('T', '-');
}

class ShardWriter {
  constructor(dir, prefix, run, maxLines) {
    Object.assign(this, { dir, prefix, run, maxLines, n: 0, shard: 0, lines: [], files: [] });
  }
  write(obj) {
    this.lines.push(JSON.stringify(obj));
    this.n += 1;
    if (this.lines.length >= this.maxLines) this.flush();
  }
  flush() {
    if (!this.lines.length) return;
    this.shard += 1;
    const name = `${this.prefix}-${this.run}-${String(this.shard).padStart(3, '0')}.jsonl.gz`;
    const file = path.join(this.dir, name);
    fs.writeFileSync(file + '.tmp', zlib.gzipSync(this.lines.join('\n') + '\n', { level: 9 }));
    fs.renameSync(file + '.tmp', file);
    this.files.push(name);
    this.lines = [];
  }
}

export class Store {
  constructor(outDir, { run = runId(), maxLines = 5000, dryRun = false } = {}) {
    this.outDir = outDir;
    this.run = run;
    this.dryRun = dryRun;
    if (!dryRun) fs.mkdirSync(outDir, { recursive: true });
    this.records = new ShardWriter(outDir, 'records', run, maxLines);
    this.fingerprints = new ShardWriter(outDir, 'fingerprints', run, maxLines * 2);
    this.fulltext = new ShardWriter(outDir, 'fulltext', run, Math.max(100, maxLines / 10));
  }
  writeRecord(r) { if (!this.dryRun) this.records.write(r); }
  writeFingerprints(fp) { if (!this.dryRun) this.fingerprints.write(fp); }
  writeFulltext(ft) { if (!this.dryRun) this.fulltext.write(ft); }
  // Flush everything; called after each source page so a crash loses at most one page.
  flush() {
    if (this.dryRun) return;
    this.records.flush();
    this.fingerprints.flush();
    this.fulltext.flush();
  }
}

export function listShards(outDir, prefix) {
  if (!fs.existsSync(outDir)) return [];
  return fs.readdirSync(outDir).filter((f) => f.startsWith(prefix + '-') && f.endsWith('.jsonl.gz')).sort();
}

export async function* readJsonlGz(file) {
  const rl = readline.createInterface({ input: fs.createReadStream(file).pipe(zlib.createGunzip()), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.trim()) continue;
    try { yield JSON.parse(line); } catch { /* skip a damaged line */ }
  }
}

// Latest version of every record (shards are read in name order, which is run order).
export async function loadRecords(outDir) {
  const map = new Map();
  for (const f of listShards(outDir, 'records')) {
    for await (const r of readJsonlGz(path.join(outDir, f))) {
      if (r.deleted) map.delete(r.id);
      else map.set(r.id, r);
    }
  }
  return map;
}

// Records removed on request ("forget"): their ids and DOIs are never harvested again.
export function loadForgetList(outDir) {
  try { const j = JSON.parse(fs.readFileSync(path.join(outDir, 'forget.json'), 'utf8')); return { ids: new Set(j.ids || []), dois: new Set(j.dois || []), entries: j.entries || [] }; }
  catch { return { ids: new Set(), dois: new Set(), entries: [] }; }
}

export function saveForgetList(outDir, f) {
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'forget.json'), JSON.stringify({ ids: [...f.ids], dois: [...f.dois], entries: f.entries }, null, 2) + '\n');
}

// Latest fingerprint set per (id, part).
export async function loadFingerprints(outDir) {
  const map = new Map();
  for (const f of listShards(outDir, 'fingerprints')) {
    for await (const x of readJsonlGz(path.join(outDir, f))) {
      if (!x.fp || !x.fp.length) map.delete(x.id + '#' + x.part);
      else map.set(x.id + '#' + x.part, x);
    }
  }
  return map;
}

export function readManifest(outDir) {
  try { return JSON.parse(fs.readFileSync(path.join(outDir, 'manifest.json'), 'utf8')); } catch { return null; }
}

// Recompute the manifest from the shards so it always matches what is on disk.
export async function writeManifest(outDir, { fpParams, scheme, minimiseFulltext, lastRun } = {}) {
  const records = await loadRecords(outDir);
  const fps = await loadFingerprints(outDir);
  const bySource = {};
  const byLanguage = {};
  let abstracts = 0;
  let oa = 0;
  let bodies = 0;
  const fulltextStatus = {};
  for (const r of records.values()) {
    const s = (bySource[r.source] ||= { records: 0, abstracts: 0, oa: 0, byLanguage: {} });
    s.records += 1;
    if (r.abstract) { s.abstracts += 1; abstracts += 1; }
    if (r.oa) { s.oa += 1; oa += 1; }
    s.byLanguage[r.language] = (s.byLanguage[r.language] || 0) + 1;
    byLanguage[r.language] = (byLanguage[r.language] || 0) + 1;
    fulltextStatus[r.fulltextStatus] = (fulltextStatus[r.fulltextStatus] || 0) + 1;
  }
  for (const k of fps.keys()) if (k.endsWith('#body')) bodies += 1;
  const prev = readManifest(outDir) || {};
  const m = {
    name: 'OSMO harvested index',
    version: 1,
    updatedAt: new Date().toISOString(),
    fingerprint: { scheme, ...fpParams, normalisation: 'osmo-ar-1 (NFKC, harakat/tatweel removed, alef/ya/ta marbuta/hamza folded, digits to ASCII) + light stemming' },
    minimiseFulltext: minimiseFulltext !== false,
    counts: { records: records.size, abstracts, oa, fingerprintSets: fps.size, bodyFingerprintSets: bodies, byLanguage, fulltextStatus },
    bySource,
    shards: {
      records: listShards(outDir, 'records'),
      fingerprints: listShards(outDir, 'fingerprints'),
      fulltext: listShards(outDir, 'fulltext'),
    },
    runs: [...(prev.runs || []), ...(lastRun ? [lastRun] : [])].slice(-100),
  };
  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(m, null, 2) + '\n');
  return m;
}
