// Journal registry (journals.json): one entry per journal with its ISSNs, publisher, country,
// languages and evidence-backed flags. Every flag records where it came from and when it was checked:
//   { value: true|false|null, source: 'doaj-api'|'scopus-serial-title-api'|'scopus-source-list'|
//     'wos-starter-api'|'openalex'|..., checked: 'YYYY-MM-DD', evidence: '<url or note>' }
// value null means "not checked yet"; false means a check was made and the journal was not found.

import fs from 'node:fs';
import { normIssn } from './record.mjs';
import { titleKey } from './dedup.mjs';
import { langCode } from './text.mjs';

const FLAGS = ['doaj', 'scopus', 'wos', 'oa'];

export function emptyRegistry() {
  return {
    name: 'OSMO journal registry',
    description: 'Journals seen by the harvester, with indexing flags. Each flag names its source and the date it was checked.',
    updatedAt: null,
    journals: {},
  };
}

export function loadRegistry(file) {
  try {
    const r = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!r.journals) r.journals = {};
    return r;
  } catch { return emptyRegistry(); }
}

export function saveRegistry(file, reg) {
  reg.updatedAt = new Date().toISOString();
  const sorted = {};
  for (const k of Object.keys(reg.journals).sort()) sorted[k] = reg.journals[k];
  reg.journals = sorted;
  fs.writeFileSync(file + '.tmp', JSON.stringify(reg, null, 1) + '\n');
  fs.renameSync(file + '.tmp', file);
}

function today() { return new Date().toISOString().slice(0, 10); }

function indexOf(reg) {
  if (reg._index && reg._indexSize === Object.keys(reg.journals).length) return reg._index;
  const idx = new Map();
  for (const [k, j] of Object.entries(reg.journals)) {
    for (const i of j.issns || []) idx.set('issn:' + i, k);
    if (j.title) idx.set('title:' + titleKey(j.title), k);
  }
  Object.defineProperty(reg, '_index', { value: idx, enumerable: false, writable: true, configurable: true });
  Object.defineProperty(reg, '_indexSize', { value: Object.keys(reg.journals).length, enumerable: false, writable: true, configurable: true });
  return idx;
}

export function findJournal(reg, { issns = [], title = '' } = {}) {
  const idx = indexOf(reg);
  for (const i of issns.map(normIssn).filter(Boolean)) {
    const k = idx.get('issn:' + i);
    if (k) return reg.journals[k];
  }
  if (title && !issns.length) {
    const k = idx.get('title:' + titleKey(title));
    if (k) return reg.journals[k];
  }
  return null;
}

export function upsertJournal(reg, info, seenIn) {
  const issns = [...new Set((info.issns || []).map(normIssn).filter(Boolean))].sort();
  if (!issns.length && !info.title) return null;
  let j = findJournal(reg, { issns, title: info.title });
  if (!j) {
    const key = issns[0] || 'title:' + titleKey(info.title).slice(0, 80);
    j = { key, title: '', altTitles: [], issns: [], publisher: '', country: '', languages: [], url: '', subjects: [], seenIn: [] };
    for (const f of FLAGS) j[f] = { value: null, source: null, checked: null };
    reg.journals[key] = j;
  }
  if (info.title && !j.title) j.title = info.title;
  else if (info.title && info.title !== j.title && !j.altTitles.includes(info.title) && j.altTitles.length < 5) j.altTitles.push(info.title);
  for (const t of info.altTitles || []) if (t && t !== j.title && !j.altTitles.includes(t) && j.altTitles.length < 5) j.altTitles.push(t);
  for (const i of issns) if (!j.issns.includes(i)) j.issns.push(i);
  if (info.publisher && !j.publisher) j.publisher = info.publisher;
  if (info.country && !j.country) j.country = String(info.country).toUpperCase().slice(0, 2);
  for (const l of info.languages || []) { const c = langCode(l) || String(l).toLowerCase(); if (c && !j.languages.includes(c)) j.languages.push(c); }
  if (info.url && !j.url) j.url = info.url;
  for (const s of info.subjects || []) if (s && !j.subjects.includes(s) && j.subjects.length < 10) j.subjects.push(s);
  if (seenIn && !j.seenIn.includes(seenIn)) j.seenIn.push(seenIn);
  if (reg._index) for (const i of j.issns) reg._index.set('issn:' + i, j.key);
  return j;
}

export function setFlag(j, flag, value, source, evidence = '', extra = {}) {
  if (!j) return;
  const cur = j[flag] || {};
  // A positive finding from a direct check is not overwritten by a weaker negative one.
  if (cur.value === true && value === false && cur.source !== source) return;
  j[flag] = { value, source, checked: extra.checked || today(), ...(evidence ? { evidence } : {}), ...omit(extra, ['checked']) };
}

function omit(o, keys) { const r = { ...o }; for (const k of keys) delete r[k]; return r; }

export function indexingFor(reg, issns) {
  const j = findJournal(reg, { issns });
  if (!j) return { doaj: null, scopus: null, wos: null };
  return { doaj: j.doaj?.value ?? null, scopus: j.scopus?.value ?? null, wos: j.wos?.value ?? null };
}

// ---------- Scopus source list (exported by the owner from Scopus, saved as CSV) ----------

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let f = '';
  let q = false;
  const s = String(text || '').replace(/^﻿/, '');
  const delim = (s.split('\n')[0].match(/;/g) || []).length > (s.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; }
      else f += c;
    } else if (c === '"') q = true;
    else if (c === delim) { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(f); f = '';
      if (row.some((x) => x !== '')) rows.push(row);
      row = [];
    } else f += c;
  }
  if (f !== '' || row.length) { row.push(f); if (row.some((x) => x !== '')) rows.push(row); }
  return rows;
}

// Returns Map issn -> { title, active } from a Scopus "Source title list" CSV export.
export function parseScopusList(csvText) {
  const rows = parseCsv(csvText);
  if (!rows.length) return new Map();
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const col = (re) => head.findIndex((h) => re.test(h));
  const cTitle = col(/^(source title|title)/);
  const cIssn = col(/^(print[- ]?)?issn$/);
  const cEissn = col(/^e-?issn$/);
  const cStatus = col(/active or inactive|^status$|^active/);
  const out = new Map();
  for (const r of rows.slice(1)) {
    const status = cStatus >= 0 ? String(r[cStatus] || '').trim().toLowerCase() : 'active';
    const info = { title: cTitle >= 0 ? r[cTitle].trim() : '', active: !/inactive|discontinued/.test(status) };
    for (const c of [cIssn, cEissn]) {
      if (c < 0) continue;
      const i = normIssn(r[c]);
      if (i) out.set(i, info);
    }
  }
  return out;
}

export function applyScopusList(reg, list, { sourceName = 'scopus-source-list', checked = today() } = {}) {
  let flagged = 0;
  let inactive = 0;
  let absent = 0;
  for (const j of Object.values(reg.journals)) {
    const hit = j.issns.map((i) => list.get(i)).find(Boolean);
    if (hit) {
      setFlag(j, 'scopus', hit.active, sourceName, hit.active ? 'listed as active' : 'listed as inactive (discontinued coverage)', { checked });
      hit.active ? flagged++ : inactive++;
    } else if (j.issns.length) {
      setFlag(j, 'scopus', false, sourceName, 'ISSN not in the list', { checked });
      absent++;
    }
  }
  return { flagged, inactive, absent };
}
