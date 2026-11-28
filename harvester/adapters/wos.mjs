// Web of Science Starter API (Clarivate, https://developer.clarivate.com/apis/wos-starter).
//   GET https://api.clarivate.com/apis/wos-starter/v1/documents?q=&db=WOS&limit=(<=50)&page=
//   header X-ApiKey (WOS_API_KEY)
// Free plan (as listed on the developer portal, checked via search 2026-11-28): 1 request/second and
// 50 requests/day, no times-cited data; institutional plans allow more. Scraping webofscience.com is
// forbidden, so this adapter is API only.
// Storage: only identifiers (UT, DOI, ISSN) and the "indexed in Web of Science" flag by default
// (WOS_STORE=ids); WOS_STORE=metadata also keeps title and year. Check Clarivate's API terms first.
// Modes: journals (default: flag registry journals by ISSN with q=IS=<issn>), search (documents).

import { HarvestError } from '../lib/http.mjs';
import { setFlag, upsertJournal } from '../lib/journals.mjs';

export const info = { name: 'wos', label: 'Web of Science Starter', needs: ['WOS_API_KEY'] };
const BASE = 'https://api.clarivate.com/apis/wos-starter/v1';

async function call(ctx, url) {
  const res = await ctx.http.getJson(url, { api: true, headers: { 'X-ApiKey': ctx.env.WOS_API_KEY, Accept: 'application/json' }, retries: 1, allowStatus: [401, 403, 429] });
  if (res.status === 429) throw new HarvestError('quota', 'Web of Science Starter daily quota reached; the rest waits for the next run');
  if (res.status === 401 || res.status === 403) throw new HarvestError('forbidden', `Web of Science refused the request (HTTP ${res.status}); check WOS_API_KEY and plan`);
  ctx.wosCalls = (ctx.wosCalls || 0) + 1;
  return res.json || {};
}

export function mapHit(h, store) {
  const ids = h.identifiers || {};
  const r = {
    source: 'wos',
    sourceId: h.uid,
    doi: ids.doi || '',
    issns: [ids.issn, ids.eissn].filter(Boolean),
    journal: h.source?.sourceTitle || '',
    indexing: { wos: true },
    url: h.links?.record || '',
  };
  if (store === 'metadata') {
    r.title = h.title || '';
    r.year = h.source?.publishYear || null;
    r.authors = (h.names?.authors || []).slice(0, 1).map((a) => ({ name: a.displayName || a.wosStandard || '' }));
  }
  return r;
}

export async function* harvest(ctx) {
  const o = ctx.opts;
  if (!ctx.env.WOS_API_KEY) {
    ctx.log('  skipped: WOS_API_KEY is not set. Request a Starter API key at https://developer.clarivate.com (see README, "keys").');
    yield { skippedSource: 'wos', reason: 'no WOS_API_KEY' };
    return;
  }
  const store = (ctx.env.WOS_STORE || 'ids').toLowerCase() === 'metadata' ? 'metadata' : 'ids';
  const budget = o.max || 40; // free plan: 50 requests/day
  if ((o.mode || 'journals') === 'journals') {
    const cutoff = new Date(Date.now() - (o.recheckDays || 90) * 86400000).toISOString().slice(0, 10);
    const todo = Object.values(ctx.registry.journals).filter((j) => j.issns.length && (!j.wos?.checked || j.wos.checked < cutoff));
    ctx.log(`  ${todo.length} journals to check; budget ${budget} requests`);
    for (const j of todo) {
      if ((ctx.wosCalls || 0) >= budget) break;
      const q = j.issns.map((i) => `IS=${i}`).join(' OR ');
      const js = await call(ctx, `${BASE}/documents?q=${encodeURIComponent(q)}&db=WOS&limit=1&page=1`);
      const total = js.metadata?.total || 0;
      setFlag(j, 'wos', total > 0, 'wos-starter-api', `${total} documents in the Core Collection for ${j.issns.join(', ')}`);
      yield { journalOnly: j, flag: 'wos' };
    }
    yield { pageDone: true, state: null };
    return;
  }
  if (!o.query) throw new HarvestError('config', 'wos --mode search needs --query (WoS advanced syntax, e.g. TS=(psychology) AND CU=Egypt)');
  let page = (ctx.resume && ctx.resume.q === o.query && ctx.resume.page) || 1;
  for (;;) {
    if ((ctx.wosCalls || 0) >= budget) { ctx.log('  stopping at the daily request budget'); return; }
    const js = await call(ctx, `${BASE}/documents?q=${encodeURIComponent(o.query)}&db=WOS&limit=50&page=${page}`);
    const hits = js.hits || [];
    for (const h of hits) {
      const m = mapHit(h, store);
      const j = m.issns.length ? upsertJournal(ctx.registry, { title: m.journal, issns: m.issns }, 'wos') : null;
      if (j) setFlag(j, 'wos', true, 'wos-starter-api', `document ${m.sourceId} indexed`);
      yield { record: m, minimal: store === 'ids' };
    }
    const total = js.metadata?.total || 0;
    const done = !hits.length || page * 50 >= total;
    yield { pageDone: true, state: { q: o.query, page: done ? null : page + 1 }, total };
    if (done) return;
    page += 1;
  }
}
