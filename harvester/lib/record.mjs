// The unified record and the helpers that build it.
//
// {id, source, sourceId, doi, title, authors[{name, affiliation}], year, date, journal, issn, language,
//  abstract, keywords, url, pdfUrl, licence, oa, fulltextStatus, harvestedAt, robotsAllowed, hash}
// plus: issns (all known ISSNs), indexing {doaj, scopus, wos} (true/false/null, joined from journals.json),
// alsoIn (other source:sourceId pairs merged by de-duplication).
//
// Personal data is limited to author names and affiliations as they appear in the scholarly record;
// e-mail addresses, phone numbers and ORCID URLs inside those strings are removed.

import { createHash } from 'node:crypto';
import { cleanText, stripTags, detectLanguage, langCode } from './text.mjs';
import { normLicence } from './licence.mjs';

export const FULLTEXT_STATUS = ['none', 'not-oa', 'licence-unclear', 'not-permitted', 'eligible', 'skipped-limit',
  'robots-disallowed', 'error', 'fingerprinted', 'stored'];

export function sha256hex(s) { return createHash('sha256').update(String(s)).digest('hex'); }

export function normDoi(v) {
  if (!v) return '';
  let s = String(v).trim();
  try { s = decodeURIComponent(s); } catch {}
  s = s.replace(/^(?:https?:\/\/)?(?:dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '').trim();
  const m = /(10\.\d{4,9}\/[^\s"<>]+)/.exec(s);
  if (!m) return '';
  return m[1].replace(/[.,;:)\]}>]+$/, '').toLowerCase();
}

function issnCheck(d7) {
  let sum = 0;
  for (let i = 0; i < 7; i++) sum += Number(d7[i]) * (8 - i);
  const r = (11 - (sum % 11)) % 11;
  return r === 10 ? 'X' : String(r);
}

export function normIssn(v) {
  if (!v) return '';
  const s = String(v).toUpperCase().replace(/[^0-9X]/g, '');
  if (!/^\d{7}[\dX]$/.test(s)) return '';
  if (issnCheck(s.slice(0, 7)) !== s[7]) return '';
  return s.slice(0, 4) + '-' + s.slice(4);
}

export function findIssns(...texts) {
  const out = new Set();
  for (const t of texts.flat()) {
    for (const m of String(t || '').matchAll(/\b(\d{4})[-\s]?(\d{3}[\dXx])\b/g)) {
      const n = normIssn(m[1] + m[2]);
      if (n) out.add(n);
    }
  }
  return [...out];
}

export function scrubPersonal(s) {
  return cleanText(String(s || '')
    .replace(/(?:e-?mail|electronic address)\s*:?\s*/gi, ' ')
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, ' ')
    .replace(/(?:https?:\/\/)?orcid\.org\/[\d-]+X?/gi, ' ')
    .replace(/(?:\+?\d[\d\s().-]{8,}\d)/g, ' ')
    .replace(/\s+([,;.])/g, '$1')
    .replace(/[,;]\s*[,;.]+/g, ',')
    .replace(/[\s,;.]+$/, ''));
}

export function yearOf(...vals) {
  for (const v of vals) {
    const m = /\b(1[89]\d\d|20\d\d)\b/.exec(String(v || ''));
    if (m) return Number(m[1]);
  }
  return null;
}

export function isoDate(v) {
  if (!v) return '';
  const s = String(v).trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /^(\d{4})-(\d{2})$/.exec(s);
  if (m) return `${m[1]}-${m[2]}`;
  m = /^(\d{4})$/.exec(s);
  if (m) return m[1];
  const t = Date.parse(s);
  if (Number.isFinite(t)) return new Date(t).toISOString().slice(0, 10);
  return '';
}

function uniq(a) { return [...new Set(a.filter(Boolean))]; }

export function normAuthors(list) {
  const out = [];
  for (const a of list || []) {
    if (!a) continue;
    const name = scrubPersonal(typeof a === 'string' ? a : a.name);
    if (!name || name.length > 200) continue;
    const aff = scrubPersonal(typeof a === 'string' ? '' : a.affiliation || '');
    out.push(aff ? { name, affiliation: aff.slice(0, 400) } : { name });
  }
  return out.slice(0, 100);
}

// Build a complete record from an adapter's partial record.
export function makeRecord(p, { now = new Date() } = {}) {
  const doi = normDoi(p.doi);
  const title = cleanText(stripTags(p.title || '')).slice(0, 1000);
  const abstract = cleanText(stripTags(p.abstract || '')).slice(0, 20000);
  const issns = uniq([...(p.issns || []), p.issn].map(normIssn));
  const keywords = uniq((p.keywords || []).map((k) => cleanText(stripTags(k)).slice(0, 120))).slice(0, 40);
  const date = isoDate(p.date) || (p.year ? String(p.year) : '');
  const year = p.year ? Number(p.year) || yearOf(p.year) : yearOf(date);
  const authors = normAuthors(p.authors);
  const licence = p.licence ? normLicence(p.licence) : '';
  const r = {
    id: '',
    source: p.source,
    sourceId: String(p.sourceId || ''),
    doi,
    title,
    authors,
    year: year || null,
    date,
    journal: cleanText(p.journal || '').slice(0, 300),
    issn: issns[0] || '',
    issns,
    language: detectLanguage(title, abstract),
    languageDeclared: langCode(p.languageDeclared) || '',
    abstract,
    keywords,
    url: p.url || '',
    pdfUrl: p.pdfUrl || '',
    licence,
    oa: Boolean(p.oa),
    fulltextStatus: p.fulltextStatus || 'none',
    harvestedAt: now.toISOString(),
    robotsAllowed: p.robotsAllowed !== false,
    indexing: { doaj: p.indexing?.doaj ?? null, scopus: p.indexing?.scopus ?? null, wos: p.indexing?.wos ?? null },
    alsoIn: [],
    hash: '',
  };
  if (r.language === 'und' && r.languageDeclared) r.language = r.languageDeclared === 'ar' || r.languageDeclared === 'en' ? r.languageDeclared : 'other';
  r.id = 'osmo:' + sha256hex(doi ? 'doi:' + doi : r.source + ':' + r.sourceId).slice(0, 20);
  r.hash = contentHash(r);
  return r;
}

export function contentHash(r) {
  return sha256hex(JSON.stringify([r.doi, r.title, r.abstract, r.authors.map((a) => a.name), r.year, r.journal, r.licence, r.pdfUrl])).slice(0, 32);
}
