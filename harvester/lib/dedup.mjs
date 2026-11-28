// De-duplication: first by DOI, then by normalised title + year + first author.
// The first-author key is the longest token of the normalised name (ties broken alphabetically),
// which survives "Seif Eldin AG" vs "A. G. Seif Eldin" and Arabic name order differences.

import { normText } from './text.mjs';

export function titleKey(title) {
  return normText(title).split(' ').filter(Boolean).join(' ').slice(0, 200);
}

export function authorKey(name) {
  const toks = normText(name).split(' ').filter((t) => t.length > 1);
  if (!toks.length) return '';
  return toks.sort((a, b) => b.length - a.length || (a < b ? -1 : a > b ? 1 : 0))[0];
}

export function dedupKeys(r) {
  const keys = [];
  if (r.doi) keys.push('doi:' + r.doi);
  // Title + year + first author, only when all three exist: front matter such as "Editorial" or
  // "المحتويات" repeats every issue without authors and must not collapse into one record.
  const t = titleKey(r.title);
  const a = authorKey(r.authors?.[0]?.name || '');
  if (t && t.length >= 12 && r.year && a) keys.push('tya:' + t + '|' + r.year + '|' + a);
  return keys;
}

// Merge a newly harvested duplicate into the existing record. Returns { record, changed }.
export function mergeRecords(old, neu) {
  const r = { ...old, authors: old.authors, keywords: [...old.keywords] };
  let changed = false;
  const fill = (k) => { if (!r[k] && neu[k]) { r[k] = neu[k]; changed = true; } };
  for (const k of ['doi', 'title', 'abstract', 'journal', 'issn', 'url', 'pdfUrl', 'licence', 'date', 'year']) fill(k);
  if ((neu.abstract || '').length > (r.abstract || '').length * 1.3 && neu.abstract) { r.abstract = neu.abstract; changed = true; }
  if (!r.authors?.length && neu.authors?.length) { r.authors = neu.authors; changed = true; }
  else if (r.authors?.length && neu.authors?.length && !r.authors.some((a) => a.affiliation) && neu.authors.some((a) => a.affiliation)) { r.authors = neu.authors; changed = true; }
  const issns = [...new Set([...(r.issns || []), ...(neu.issns || [])])];
  if (issns.length !== (r.issns || []).length) { r.issns = issns; changed = true; }
  for (const k of neu.keywords || []) if (!r.keywords.includes(k)) { r.keywords.push(k); changed = true; }
  if (neu.oa && !r.oa) { r.oa = true; changed = true; }
  for (const f of ['doaj', 'scopus', 'wos']) {
    if (r.indexing?.[f] == null && neu.indexing?.[f] != null) { r.indexing = { ...r.indexing, [f]: neu.indexing[f] }; changed = true; }
  }
  const tag = neu.source + ':' + neu.sourceId;
  if (tag !== old.source + ':' + old.sourceId && !(r.alsoIn || []).includes(tag)) { r.alsoIn = [...(r.alsoIn || []), tag]; changed = true; }
  return { record: r, changed };
}

export class DedupIndex {
  constructor() { this.byKey = new Map(); this.records = new Map(); }

  add(r) {
    this.records.set(r.id, r);
    for (const k of dedupKeys(r)) if (!this.byKey.has(k)) this.byKey.set(k, r.id);
  }

  find(r) {
    if (this.records.has(r.id)) return this.records.get(r.id);
    for (const k of dedupKeys(r)) {
      const id = this.byKey.get(k);
      if (id) return this.records.get(id);
    }
    return null;
  }

  // Returns { status: 'new'|'duplicate'|'updated', record }
  upsert(r) {
    const old = this.find(r);
    if (!old) { this.add(r); return { status: 'new', record: r }; }
    const { record, changed } = mergeRecords(old, r);
    if (!changed) return { status: 'duplicate', record: old };
    this.add(record);
    return { status: 'updated', record };
  }
}
