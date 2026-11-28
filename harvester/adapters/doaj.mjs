// DOAJ API v4 (https://doaj.org/api/, docs at https://doaj.org/api/docs, checked 2026-11-28).
// - GET /api/search/articles/{query}?page=&pageSize= (pageSize max 50), /api/search/journals/{query}
// - rate limit: 2 requests/s with bursts of 5; we stay well below that.
// - a query can page through at most 1000 results, so full harvests are split by year (and by month
//   when a year has more than 1000 hits); for very large sets DOAJ recommends its OAI-PMH endpoints
//   (https://doaj.org/oai.article, sets such as LCC:Psychology), which adapters/oai.mjs can harvest.
// - article metadata is CC0; licences are set per journal, so we look the journal up by ISSN.
// Query syntax: Elasticsearch query string; wildcards and range '*' are disabled by DOAJ.

import { HarvestError } from '../lib/http.mjs';
import { normLicence } from '../lib/licence.mjs';
import { upsertJournal, setFlag, findJournal } from '../lib/journals.mjs';

export const info = { name: 'doaj', label: 'DOAJ', needs: [] };
const BASE = 'https://doaj.org/api';
const PAGE_SIZE = 50;
const CAP = 1000;

const LANG_NAMES = { ar: 'Arabic', en: 'English', fr: 'French' };
const SUBJECTS = { psychology: 'Psychology', education: 'Education', psychiatry: 'Psychiatry' };

export function buildQuery(o) {
  const parts = [];
  if (o.query) parts.push(o.query.includes(':') ? o.query : `(${o.query})`);
  const subjects = (o.subject || (o.query ? '' : 'psychology,education')).split(',').map((s) => s.trim()).filter(Boolean);
  if (subjects.length) parts.push('(' + subjects.map((s) => `index.classification:${SUBJECTS[s.toLowerCase()] || s}`).join(' OR ') + ')');
  const langs = (o.lang || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (langs.length) parts.push('(' + langs.map((l) => `index.language:${LANG_NAMES[l] || l}`).join(' OR ') + ')');
  return parts.join(' AND ') || 'psychology';
}

function searchUrl(kind, q, page, extra = {}) {
  const u = new URL(`${BASE}/search/${kind}/${encodeURIComponent(q)}`);
  u.searchParams.set('page', String(page));
  u.searchParams.set('pageSize', String(PAGE_SIZE));
  for (const [k, v] of Object.entries(extra)) if (v) u.searchParams.set(k, v);
  return u.href;
}

async function search(ctx, kind, q, page, extra) {
  const res = await ctx.http.getJson(searchUrl(kind, q, page, extra), { api: true, allowStatus: [400] });
  if (res.status === 400) {
    let msg = res.text;
    try { msg = JSON.parse(res.text).error || msg; } catch {}
    throw new HarvestError('api-error', 'DOAJ: ' + String(msg).split('\n')[0]);
  }
  return res.json;
}

export function journalInfo(j) {
  const b = j.bibjson || {};
  const lic = (b.license || [])[0] || {};
  return {
    title: b.title || '',
    altTitles: b.alternative_title ? [b.alternative_title] : [],
    issns: [b.pissn, b.eissn].filter(Boolean),
    publisher: b.publisher?.name || '',
    country: b.publisher?.country || '',
    languages: b.language || [],
    url: b.ref?.journal || '',
    subjects: (b.subject || []).map((s) => s.term).filter(Boolean),
    licence: /creativecommons\.org/.test(lic.url || '') ? lic.url : lic.type || lic.url || '',
    licenceUrl: lic.url || '',
    doajId: j.id,
    seal: Boolean(j.admin?.seal),
  };
}

export function registerDoajJournal(reg, j) {
  const ji = journalInfo(j);
  const entry = upsertJournal(reg, ji, 'doaj');
  if (entry) {
    setFlag(entry, 'doaj', true, 'doaj-api', `https://doaj.org/toc/${ji.issns[0] || j.id}`, { licence: normLicence(ji.licence) });
    setFlag(entry, 'oa', true, 'doaj-api', 'listed in DOAJ (fully open access journal)');
  }
  return { entry, info: ji };
}

// Licence for an article's journal: registry first, then a DOAJ journal lookup by ISSN (cached per run).
async function journalLicence(ctx, issns, cache) {
  const key = issns.join(',');
  if (cache.has(key)) return cache.get(key);
  let lic = '';
  const known = findJournal(ctx.registry, { issns });
  if (known && known.doaj?.value === true && known.doaj.licence) lic = known.doaj.licence;
  else if (issns[0]) {
    try {
      const js = await search(ctx, 'journals', `issn:${issns[0]}`, 1);
      const j = (js.results || [])[0];
      if (j) lic = normLicence(registerDoajJournal(ctx.registry, j).info.licence);
    } catch (e) { ctx.log('  journal lookup failed for ' + issns[0] + ': ' + e.message); }
  }
  cache.set(key, lic);
  return lic;
}

export function mapArticle(a) {
  const b = a.bibjson || {};
  const ids = b.identifier || [];
  const doi = (ids.find((i) => String(i.type).toLowerCase() === 'doi') || {}).id || '';
  const issns = [...new Set([...(b.journal?.issns || []), ...ids.filter((i) => /issn/i.test(i.type)).map((i) => i.id)])];
  const links = b.link || [];
  const ft = links.find((l) => l.type === 'fulltext' && /pdf/i.test(l.content_type || '')) || links.find((l) => l.type === 'fulltext');
  const date = b.year ? [b.year, b.month ? String(b.month).padStart(2, '0') : ''].filter(Boolean).join('-') : '';
  return {
    source: 'doaj',
    sourceId: a.id,
    doi,
    title: b.title || '',
    authors: (b.author || []).map((x) => ({ name: x.name, affiliation: x.affiliation || '' })),
    year: b.year || null,
    date,
    journal: b.journal?.title || '',
    issns,
    languageDeclared: (b.journal?.language || [])[0] || '',
    abstract: b.abstract || '',
    keywords: b.keywords || [],
    url: doi ? 'https://doi.org/' + doi : `https://doaj.org/article/${a.id}`,
    pdfUrl: ft && /pdf/i.test(ft.content_type || '') ? ft.url : '',
    htmlUrl: ft && !/pdf/i.test(ft.content_type || '') ? ft.url : '',
    oa: true,
    createdDate: a.created_date || '',
    journalInfo: { title: b.journal?.title || '', issns, publisher: b.journal?.publisher || '', country: b.journal?.country || '', languages: b.journal?.language || [] },
  };
}

function partitions(o) {
  const thisYear = new Date().getUTCFullYear();
  const first = Number(o.untilYear || thisYear);
  const last = Number(o.sinceYear || 1990);
  const out = [];
  for (let y = first; y >= last; y--) out.push({ year: y });
  return out;
}

export async function* harvest(ctx) {
  const o = ctx.opts;
  const q = buildQuery(o);
  ctx.log(`  query: ${q}`);
  if ((o.doajType || 'articles') === 'journals') { yield* harvestJournals(ctx, q); return; }
  const licCache = new Map();

  async function* emit(results) {
    for (const a of results) {
      const m = mapArticle(a);
      if (m.journalInfo.issns.length) upsertJournal(ctx.registry, m.journalInfo, 'doaj:article');
      m.licence = await journalLicence(ctx, m.issns, licCache);
      const fulltext = m.pdfUrl ? { kind: 'pdf', url: m.pdfUrl } : m.htmlUrl ? { kind: 'html', url: m.htmlUrl } : null;
      yield { record: m, fulltext, journal: m.journalInfo };
    }
  }

  // Incremental: newest first, stop at --from (bounded by the 1000-result cap).
  if (o.from) {
    for (let page = 1; page <= CAP / PAGE_SIZE; page++) {
      const js = await search(ctx, 'articles', q, page, { sort: 'created_date:desc' });
      const res = js.results || [];
      const fresh = res.filter((a) => (a.created_date || '') >= o.from);
      yield* emit(fresh);
      yield { pageDone: true, state: { mode: 'from', page: page + 1 }, total: js.total };
      if (fresh.length < res.length || res.length < PAGE_SIZE) return;
    }
    ctx.log('  note: more than 1000 new articles since --from; use the OAI-PMH endpoint for the rest');
    return;
  }

  // Full harvest by year partitions, resumable.
  const parts = partitions(o);
  const resume = ctx.resume || {};
  let pi = resume.pi || 0;
  let sub = resume.sub || null; // month list when a year is split
  let si = resume.si || 0;
  let page = resume.page || 1;
  while (pi < parts.length) {
    const y = parts[pi].year;
    const months = sub;
    const pq = months ? `${q} AND bibjson.year:${y} AND bibjson.month:${months[si]}` : `${q} AND bibjson.year:${y}`;
    const js = await search(ctx, 'articles', pq, page, { sort: 'created_date:asc' });
    const total = js.total || 0;
    if (!months && page === 1 && total > CAP) {
      ctx.log(`  ${y}: ${total} articles, splitting by month`);
      sub = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
      si = 0;
      continue;
    }
    yield* emit(js.results || []);
    const more = page * PAGE_SIZE < Math.min(total, CAP);
    if (more) page += 1;
    else {
      if (total > CAP) ctx.log(`  ${y}${months ? '-' + months[si] : ''}: ${total} hits, only the first ${CAP} are reachable through the API`);
      page = 1;
      if (months && si + 1 < months.length) si += 1;
      else { sub = null; si = 0; pi += 1; }
    }
    yield { pageDone: true, state: { pi, sub, si, page }, total };
  }
}

async function* harvestJournals(ctx, q) {
  let page = (ctx.resume && ctx.resume.page) || 1;
  for (;;) {
    const js = await search(ctx, 'journals', q, page);
    for (const j of js.results || []) {
      const { info: ji } = registerDoajJournal(ctx.registry, j);
      yield { journalOnly: ji };
    }
    const more = page * PAGE_SIZE < Math.min(js.total || 0, CAP);
    yield { pageDone: true, state: { page: page + 1 }, total: js.total };
    if (!more) return;
    page += 1;
  }
}
