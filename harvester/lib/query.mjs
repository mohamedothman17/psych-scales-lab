// Query the harvested index with a text: winnowing-fingerprint overlap (copy and near-copy) plus a
// bag-of-stems overlap over stored abstracts (a cheap paraphrase candidate signal, as in the
// originality design's candidate filter).

import { loadRecords, loadFingerprints, readManifest } from './store.mjs';
import { fingerprintText, DEFAULT_FP } from './fingerprint.mjs';
import { tokens } from './text.mjs';

export async function loadIndex(outDir) {
  const manifest = readManifest(outDir);
  const records = await loadRecords(outDir);
  const fps = await loadFingerprints(outDir);
  const inverted = new Map();
  for (const [key, x] of fps) {
    for (const h of x.fp) {
      let a = inverted.get(h);
      if (!a) { a = []; inverted.set(h, a); }
      a.push(key);
    }
  }
  const fpParams = manifest?.fingerprint ? { k: manifest.fingerprint.k, w: manifest.fingerprint.w } : DEFAULT_FP;
  return { manifest, records, fps, inverted, fpParams, stems: null };
}

function stemIndex(idx) {
  if (idx.stems) return idx.stems;
  const inv = new Map();
  const sizes = new Map();
  for (const r of idx.records.values()) {
    if (!r.abstract) continue;
    const set = new Set(tokens(r.title + ' ' + r.abstract));
    sizes.set(r.id, set.size);
    for (const s of set) { let a = inv.get(s); if (!a) { a = []; inv.set(s, a); } a.push(r.id); }
  }
  idx.stems = { inv, sizes, N: sizes.size };
  return idx.stems;
}

export function queryText(idx, text, { top = 10, minShared = 2, minBag = 0.35 } = {}) {
  const q = fingerprintText(text, idx.fpParams);
  const qSet = new Set(q.fp);
  const shared = new Map(); // id -> { abstract, body }
  for (const h of qSet) {
    for (const key of idx.inverted.get(h) || []) {
      const [id, part] = key.split('#');
      const s = shared.get(id) || { abstract: 0, body: 0 };
      s[part] = (s[part] || 0) + 1;
      shared.set(id, s);
    }
  }
  // bag-of-stems overlap, IDF-weighted so that common academic words count less
  const si = stemIndex(idx);
  const qStems = new Set(tokens(text));
  const bag = new Map();
  for (const s of qStems) {
    const posting = si.inv.get(s);
    if (!posting || posting.length > Math.max(50, si.N * 0.2)) continue;
    const idf = Math.log(1 + si.N / posting.length);
    for (const id of posting) bag.set(id, (bag.get(id) || 0) + idf);
  }
  let qIdf = 0;
  for (const s of qStems) { const p = si.inv.get(s); qIdf += p ? Math.log(1 + si.N / p.length) : Math.log(1 + si.N); }

  const cands = new Set([...shared.keys(), ...[...bag.entries()].sort((a, b) => b[1] - a[1]).slice(0, 50).map(([id]) => id)]);
  const out = [];
  for (const id of cands) {
    const r = idx.records.get(id);
    if (!r) continue;
    const s = shared.get(id) || { abstract: 0, body: 0 };
    const best = Math.max(s.abstract || 0, s.body || 0);
    const part = (s.body || 0) > (s.abstract || 0) ? 'body' : 'abstract';
    const docFp = idx.fps.get(id + '#' + part);
    const bagScore = qIdf ? (bag.get(id) || 0) / qIdf : 0;
    const kind = best >= minShared && best / Math.max(1, qSet.size) >= 0.5 ? 'copy'
      : best >= minShared ? 'partial-copy'
      : bagScore >= minBag ? 'paraphrase-candidate' : null;
    if (!kind) continue;
    out.push({
      id, kind, part,
      sharedFingerprints: best,
      queryFingerprints: qSet.size,
      queryCoverage: qSet.size ? best / qSet.size : 0,
      docCoverage: docFp && docFp.fp.length ? best / docFp.fp.length : 0,
      stemOverlap: Math.round(bagScore * 1000) / 1000,
      title: r.title, year: r.year, journal: r.journal, doi: r.doi, url: r.url, source: r.source, language: r.language,
      licence: r.licence, indexing: r.indexing,
    });
  }
  const rank = { copy: 3, 'partial-copy': 2, 'paraphrase-candidate': 1 };
  out.sort((a, b) => rank[b.kind] - rank[a.kind] || b.sharedFingerprints - a.sharedFingerprints || b.stemOverlap - a.stemOverlap);
  return { query: { tokens: q.n, fingerprints: qSet.size, params: idx.fpParams }, indexSize: idx.records.size, results: out.slice(0, top) };
}
