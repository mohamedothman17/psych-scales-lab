// Semantic Scholar Academic Graph API, bulk paper search
//   GET https://api.semanticscholar.org/graph/v1/paper/search/bulk?query=&fields=&fieldsOfStudy=&token=
// Optional key in the x-api-key header (S2_API_KEY); with a key the introductory limit is 1 request/s,
// without one requests share a public pool and may be throttled. Data use is governed by the
// Semantic Scholar API License Agreement (attribution; commercial use needs a separate licence).

export const info = { name: 's2', label: 'Semantic Scholar', needs: ['S2_API_KEY (optional)'] };
const BASE = 'https://api.semanticscholar.org/graph/v1/paper/search/bulk';
const FIELDS = 'title,abstract,year,publicationDate,venue,journal,publicationVenue,externalIds,authors,isOpenAccess,openAccessPdf,fieldsOfStudy,s2FieldsOfStudy';

export function mapPaper(p) {
  const ext = p.externalIds || {};
  const pv = p.publicationVenue || {};
  const oaPdf = p.openAccessPdf || {};
  return {
    source: 's2',
    sourceId: p.paperId,
    doi: ext.DOI || '',
    title: p.title || '',
    authors: (p.authors || []).map((a) => ({ name: a.name || '' })),
    year: p.year || null,
    date: p.publicationDate || (p.year ? String(p.year) : ''),
    journal: p.journal?.name || pv.name || p.venue || '',
    issns: [pv.issn, ...(pv.alternate_issns || [])].filter(Boolean),
    abstract: p.abstract || '',
    keywords: [...(p.fieldsOfStudy || []), ...((p.s2FieldsOfStudy || []).map((f) => f.category))].filter(Boolean),
    url: `https://www.semanticscholar.org/paper/${p.paperId}`,
    pdfUrl: oaPdf.url || '',
    licence: oaPdf.license || '',
    oa: Boolean(p.isOpenAccess && oaPdf.url),
  };
}

export async function* harvest(ctx) {
  const o = ctx.opts;
  const key = ctx.env.S2_API_KEY;
  let token = (ctx.resume && ctx.resume.query === o.query && ctx.resume.token) || '';
  for (;;) {
    const u = new URL(BASE);
    u.searchParams.set('query', o.query || 'psychology');
    u.searchParams.set('fields', FIELDS);
    u.searchParams.set('fieldsOfStudy', o.subject || 'Psychology,Education');
    if (o.from) u.searchParams.set('publicationDateOrYear', o.from + ':');
    if (token) u.searchParams.set('token', token);
    const res = await ctx.http.getJson(u.href, { api: true, headers: key ? { 'x-api-key': key } : {} });
    const js = res.json || {};
    for (const p of js.data || []) {
      const m = mapPaper(p);
      yield { record: m, fulltext: m.oa && m.pdfUrl ? { kind: 'pdf', url: m.pdfUrl } : null, journal: m.journal && m.issns.length ? { title: m.journal, issns: m.issns } : null };
    }
    const next = js.token || '';
    yield { pageDone: true, state: { query: o.query, token: next || null }, total: js.total };
    if (!next || !(js.data || []).length) return;
    token = next;
  }
}
