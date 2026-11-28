// ERIC API (US Department of Education, Institute of Education Sciences): https://api.ies.ed.gov/eric/
//   ?search=&format=json&rows=(<=200)&start=&fields=
// No key. Queries take Solr-style field syntax (e.g. subject:"Test Anxiety", language:Arabic).
// Records with e_fulltextauth=1 have a free PDF at files.eric.ed.gov, but ERIC grants no reuse licence,
// so the PDF link is recorded and the full text is not processed (fulltextStatus 'licence-unclear').
// api.ies.ed.gov is not reachable from the development sandbox; the GitHub Action can reach it.

export const info = { name: 'eric', label: 'ERIC', needs: [] };
const BASE = 'https://api.ies.ed.gov/eric/';
const FIELDS = 'id,title,author,description,publicationdateyear,publicationdate,source,issn,language,subject,peerreviewed,e_fulltextauth,url,publicationtype,publisher';

export function buildSearch(o) {
  const parts = [o.query || 'psychology'];
  if (o.lang === 'ar') parts.push('language:Arabic');
  if (o.from) parts.push(`publicationdateyear:[${o.from.slice(0, 4)} TO 3000]`);
  if (o.peerReviewed) parts.push('peerreviewed:T');
  return parts.join(' AND ');
}

export function mapDoc(d) {
  const id = d.id;
  const issns = [].concat(d.issn || []).map((x) => String(x).replace(/^ISSN-/i, ''));
  const free = String(d.e_fulltextauth) === '1' || d.e_fulltextauth === 1;
  return {
    source: 'eric',
    sourceId: id,
    doi: '',
    title: d.title || '',
    authors: [].concat(d.author || []).map((name) => ({ name })),
    year: d.publicationdateyear || null,
    date: d.publicationdate || (d.publicationdateyear ? String(d.publicationdateyear) : ''),
    journal: d.source || '',
    issns,
    languageDeclared: [].concat(d.language || [])[0] || '',
    abstract: d.description || '',
    keywords: [].concat(d.subject || []),
    url: `https://eric.ed.gov/?id=${id}`,
    pdfUrl: free ? `https://files.eric.ed.gov/fulltext/${id}.pdf` : '',
    licence: '',
    oa: free,
    fulltextStatus: free ? 'licence-unclear' : 'none',
  };
}

export async function* harvest(ctx) {
  const o = ctx.opts;
  const search = buildSearch(o);
  ctx.log(`  search: ${search}`);
  let start = (ctx.resume && ctx.resume.search === search && ctx.resume.start) || 0;
  const rows = Math.min(200, o.max || 200);
  for (;;) {
    const u = new URL(BASE);
    u.searchParams.set('search', search);
    u.searchParams.set('format', 'json');
    u.searchParams.set('rows', String(rows));
    u.searchParams.set('start', String(start));
    u.searchParams.set('fields', FIELDS);
    const res = await ctx.http.getJson(u.href, { api: true });
    const r = res.json?.response || {};
    const docs = r.docs || [];
    for (const d of docs) {
      const m = mapDoc(d);
      yield { record: m, fulltext: null, journal: m.journal && m.issns.length ? { title: m.journal, issns: m.issns } : null };
    }
    start += docs.length;
    const done = !docs.length || start >= (r.numFound || 0);
    yield { pageDone: true, state: { search, start: done ? null : start }, total: r.numFound };
    if (done) return;
  }
}
