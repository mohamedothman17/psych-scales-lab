// Scopus through the official Elsevier Developer APIs only (https://dev.elsevier.com). Scraping
// scopus.com is forbidden by its terms, so there is no website fallback.
//   Serial Title API     GET https://api.elsevier.com/content/serial/title/issn/{issn}
//   Scopus Search API    GET https://api.elsevier.com/content/search/scopus?query=&cursor=*&count=25
//   Abstract Retrieval   GET https://api.elsevier.com/content/abstract/doi/{doi}?view=META
// Headers: X-ELS-APIKey (SCOPUS_API_KEY), optional X-ELS-Insttoken (SCOPUS_INSTTOKEN).
// Entitlement: a personal key works from a subscribing institution's IP range; off campus an
// institutional token is needed. Without entitlement Scopus returns reduced views (no abstracts).
// Quotas are per key and per API, reset weekly; X-RateLimit-Remaining / X-RateLimit-Reset report them,
// and HTTP 429 with X-ELS-Status QUOTA_EXCEEDED means stop until the reset.
// Storage: Elsevier's academic-research use of Scopus data allows limited fields (record IDs, DOI,
// PubMed ID) and no public display outside a published scholarly work. So by default this adapter
// stores only identifiers and the "indexed in Scopus" flag (SCOPUS_STORE=ids). SCOPUS_STORE=metadata
// also keeps title, first author and year; it never stores Scopus abstracts. Read the API Service
// Agreement before changing this. Abstracts come from open sources (DOAJ, Crossref, OpenAlex) by DOI.

import { HarvestError } from '../lib/http.mjs';
import { setFlag, upsertJournal } from '../lib/journals.mjs';
import { normIssn } from '../lib/record.mjs';

export const info = { name: 'scopus', label: 'Scopus (Elsevier APIs)', needs: ['SCOPUS_API_KEY', 'SCOPUS_INSTTOKEN (optional)'] };
const BASE = 'https://api.elsevier.com/content';

export function scopusHeaders(env) {
  const h = { 'X-ELS-APIKey': env.SCOPUS_API_KEY, Accept: 'application/json' };
  if (env.SCOPUS_INSTTOKEN) h['X-ELS-Insttoken'] = env.SCOPUS_INSTTOKEN;
  return h;
}

async function call(ctx, url) {
  const res = await ctx.http.getJson(url, { api: true, headers: scopusHeaders(ctx.env), retries: 1, allowStatus: [401, 403, 404, 429] });
  const remaining = res.headers?.get?.('x-ratelimit-remaining');
  if (remaining != null) ctx.quota = { remaining: Number(remaining), reset: res.headers.get('x-ratelimit-reset') };
  if (res.status === 429) {
    const reset = res.headers?.get?.('x-ratelimit-reset');
    throw new HarvestError('quota', `Scopus quota exhausted${reset ? ' until ' + new Date(Number(reset) * 1000).toISOString() : ''}`);
  }
  if (res.status === 401 || res.status === 403) {
    let msg = '';
    try { msg = JSON.parse(res.text)['service-error']?.status?.statusText || ''; } catch {}
    throw new HarvestError('forbidden', `Scopus refused the request (HTTP ${res.status}${msg ? ': ' + msg : ''}); check the key and entitlement`);
  }
  if (res.status === 404) return { notFound: true, json: (() => { try { return JSON.parse(res.text); } catch { return {}; } })() };
  return { json: res.json };
}

// Serial Title API response -> flag details.
export function parseSerial(json) {
  const e = json?.['serial-metadata-response']?.entry?.[0];
  if (!e) return null;
  const cov = e.coverageStartYear || e['coverageStartYear'];
  return {
    title: e['dc:title'] || '',
    issns: [e['prism:issn'], e['prism:eIssn']].map(normIssn).filter(Boolean),
    publisher: e['dc:publisher'] || '',
    sourceId: e['source-id'] || '',
    coverage: cov || e.coverageEndYear ? `${cov || '?'}-${e.coverageEndYear || ''}` : '',
    coverageEndYear: e.coverageEndYear ? Number(e.coverageEndYear) : null,
    subjects: (e['subject-area'] || []).map((s) => s['$'] || s['@abbrev']).filter(Boolean),
    openaccess: e.openaccess === '1' || e.openaccess === 1,
  };
}

export function mapSearchEntry(e, store) {
  const eid = e.eid || String(e['dc:identifier'] || '').replace('SCOPUS_ID:', '2-s2.0-');
  const base = {
    source: 'scopus',
    sourceId: eid,
    doi: e['prism:doi'] || '',
    issns: [e['prism:issn'], e['prism:eIssn']].filter(Boolean),
    journal: e['prism:publicationName'] || '',
    indexing: { scopus: true },
    url: eid ? `https://www.scopus.com/record/display.uri?eid=${eid}&origin=resultslist` : '',
    oa: e.openaccessFlag === true || e.openaccess === '1',
  };
  if (store === 'metadata') {
    base.title = e['dc:title'] || '';
    base.authors = e['dc:creator'] ? [{ name: e['dc:creator'] }] : [];
    base.date = e['prism:coverDate'] || '';
  }
  return base;
}

export async function* harvest(ctx) {
  const o = ctx.opts;
  if (!ctx.env.SCOPUS_API_KEY) {
    ctx.log('  skipped: SCOPUS_API_KEY is not set. Get a key at https://dev.elsevier.com (see README, "keys").');
    yield { skippedSource: 'scopus', reason: 'no SCOPUS_API_KEY' };
    return;
  }
  const store = (ctx.env.SCOPUS_STORE || 'ids').toLowerCase() === 'metadata' ? 'metadata' : 'ids';
  const mode = o.mode || 'serials';
  if (mode === 'serials') { yield* flagSerials(ctx); return; }
  if (mode === 'dois') { yield* flagDois(ctx); return; }
  if (mode !== 'search') throw new HarvestError('config', 'scopus --mode must be serials, dois or search');
  const q = o.query || 'SUBJAREA(PSYC) AND AFFILCOUNTRY(egypt)';
  ctx.log(`  query: ${q} (storing: ${store})`);
  let cursor = (ctx.resume && ctx.resume.q === q && ctx.resume.cursor) || '*';
  for (;;) {
    const u = new URL(BASE + '/search/scopus');
    u.searchParams.set('query', q);
    u.searchParams.set('count', '25');
    u.searchParams.set('cursor', cursor);
    u.searchParams.set('field', 'eid,dc:identifier,prism:doi,prism:issn,prism:eIssn,prism:publicationName,openaccess,openaccessFlag' + (store === 'metadata' ? ',dc:title,dc:creator,prism:coverDate' : ''));
    const r = await call(ctx, u.href);
    const sr = r.json?.['search-results'] || {};
    const entries = (sr.entry || []).filter((e) => !e.error);
    for (const e of entries) {
      const m = mapSearchEntry(e, store);
      const j = m.issns.length ? upsertJournal(ctx.registry, { title: m.journal, issns: m.issns }, 'scopus') : null;
      if (j) setFlag(j, 'scopus', true, 'scopus-search-api', `document ${m.sourceId} indexed`);
      yield { record: m, fulltext: null, minimal: store === 'ids' };
    }
    const next = sr.cursor?.['@next'];
    const done = !entries.length || !next || next === cursor;
    yield { pageDone: true, state: { q, cursor: done ? null : next }, total: Number(sr['opensearch:totalResults'] || 0) };
    if (done) return;
    if (ctx.quota && ctx.quota.remaining < 25) { ctx.log('  stopping: Scopus weekly quota nearly used up'); return; }
    cursor = next;
  }
}

// Mark journals in the registry as indexed or not indexed in Scopus, by ISSN.
async function* flagSerials(ctx) {
  const o = ctx.opts;
  const maxAgeDays = o.recheckDays || 90;
  const cutoff = new Date(Date.now() - maxAgeDays * 86400000).toISOString().slice(0, 10);
  const todo = Object.values(ctx.registry.journals).filter((j) => j.issns.length && (!j.scopus?.checked || j.scopus.checked < cutoff || j.scopus.source !== 'scopus-serial-title-api'));
  ctx.log(`  ${todo.length} journals to check against the Serial Title API`);
  let n = 0;
  for (const j of todo) {
    if (n >= (o.max || 200)) break;
    let found = null;
    for (const issn of j.issns) {
      const r = await call(ctx, `${BASE}/serial/title/issn/${issn}?view=STANDARD`);
      n += 1;
      if (!r.notFound) { found = parseSerial(r.json); if (found) break; }
    }
    if (found) {
      const ended = found.coverageEndYear && found.coverageEndYear < new Date().getUTCFullYear() - 1;
      setFlag(j, 'scopus', !ended, 'scopus-serial-title-api', `source-id ${found.sourceId}; coverage ${found.coverage}${ended ? ' (coverage ended)' : ''}`, { subjects: found.subjects.slice(0, 5) });
    } else {
      setFlag(j, 'scopus', false, 'scopus-serial-title-api', 'RESOURCE_NOT_FOUND for ' + j.issns.join(', '));
    }
    yield { journalOnly: j, flag: 'scopus' };
    if (ctx.quota && ctx.quota.remaining < 10) { ctx.log('  stopping: Serial Title quota nearly used up'); break; }
  }
  yield { pageDone: true, state: null };
}

// Check DOIs already in the index against the Abstract Retrieval API (view=META, identifiers only)
// and record whether each item is in Scopus. Nothing but the EID and the flag is kept.
async function* flagDois(ctx) {
  const o = ctx.opts;
  const todo = [...(ctx.index?.records.values() || [])].filter((r) => r.doi && r.indexing?.scopus == null).slice(0, o.max || 200);
  ctx.log(`  ${todo.length} DOIs to check with the Abstract Retrieval API`);
  for (const rec of todo) {
    const r = await call(ctx, `${BASE}/abstract/doi/${encodeURIComponent(rec.doi)}?view=META&field=eid,prism:doi`);
    const core = r.json?.['abstracts-retrieval-response']?.coredata || {};
    if (r.notFound) yield { record: { source: 'scopus', sourceId: 'doi:' + rec.doi, doi: rec.doi, indexing: { scopus: false } }, minimal: true, flagOnly: true };
    else yield { record: { source: 'scopus', sourceId: core.eid || 'doi:' + rec.doi, doi: rec.doi, indexing: { scopus: true } }, minimal: true, flagOnly: true };
    if (ctx.quota && ctx.quota.remaining < 10) { ctx.log('  stopping: Abstract Retrieval quota nearly used up'); break; }
  }
  yield { pageDone: true, state: null };
}
