// OpenAlex works API (https://api.openalex.org/works). Since 13 Feb 2026 an API key is required for
// normal use (free key: $1/day of usage; without a key about $0.10/day). Key from OPENALEX_API_KEY,
// sent as the api_key query parameter. Cursor paging, up to 200 per page.
// Psychology = field 32 in the OpenAlex topic taxonomy; Education = subfield 3304 (Social Sciences).
// api.openalex.org is not reachable from the development sandbox; the GitHub Action can reach it.

export const info = { name: 'openalex', label: 'OpenAlex', needs: ['OPENALEX_API_KEY (recommended)'] };
const BASE = 'https://api.openalex.org/works';

export function invertedToText(inv) {
  if (!inv || typeof inv !== 'object') return '';
  const pos = [];
  for (const [w, idxs] of Object.entries(inv)) for (const i of idxs) pos[i] = w;
  return pos.filter((x) => x != null).join(' ');
}

export function buildFilter(o) {
  const f = [];
  const topic = o.subject || 'psychology,education';
  const ids = topic.split(',').map((s) => s.trim().toLowerCase()).map((s) => (s === 'psychology' ? 'fields/32' : s === 'education' ? 'subfields/3304' : s));
  const fields = ids.filter((x) => x.startsWith('fields/'));
  const subs = ids.filter((x) => x.startsWith('subfields/'));
  // OpenAlex ORs values with '|' inside one filter; field OR subfield needs two queries, so prefer field when both.
  if (fields.length) f.push('primary_topic.field.id:' + fields.join('|'));
  else if (subs.length) f.push('primary_topic.subfield.id:' + subs.join('|'));
  if (o.lang) f.push('language:' + o.lang.split(',').join('|'));
  if (o.from) f.push('from_publication_date:' + o.from);
  if (o.oaOnly) f.push('is_oa:true');
  if (o.issn) f.push('primary_location.source.issn:' + o.issn);
  if (o.country) f.push('authorships.institutions.country_code:' + o.country);
  return f.join(',');
}

export function mapWork(w) {
  const src = w.primary_location?.source || {};
  const best = w.best_oa_location || {};
  const authors = (w.authorships || []).map((a) => ({
    name: a.author?.display_name || a.raw_author_name || '',
    affiliation: (a.institutions || []).map((i) => i.display_name).filter(Boolean).join('; ') || (a.raw_affiliation_strings || []).join('; '),
  }));
  return {
    source: 'openalex',
    sourceId: String(w.id || '').replace('https://openalex.org/', ''),
    doi: w.doi || '',
    title: w.title || w.display_name || '',
    authors,
    year: w.publication_year || null,
    date: w.publication_date || '',
    journal: src.display_name || '',
    issns: [src.issn_l, ...(src.issn || [])].filter(Boolean),
    languageDeclared: w.language || '',
    abstract: invertedToText(w.abstract_inverted_index),
    keywords: [...(w.keywords || []).map((k) => k.display_name), ...(w.primary_topic ? [w.primary_topic.display_name] : [])].filter(Boolean),
    url: w.primary_location?.landing_page_url || w.doi || w.id || '',
    pdfUrl: best.pdf_url || '',
    licence: best.license || w.primary_location?.license || '',
    oa: Boolean(w.open_access?.is_oa),
    journalInfo: src.display_name ? {
      title: src.display_name,
      issns: [src.issn_l, ...(src.issn || [])].filter(Boolean),
      publisher: src.host_organization_name || '',
      isInDoaj: src.is_in_doaj,
      isOa: src.is_oa,
    } : null,
  };
}

export async function* harvest(ctx) {
  const o = ctx.opts;
  const key = ctx.env.OPENALEX_API_KEY;
  if (!key) ctx.log('  note: OPENALEX_API_KEY is not set; OpenAlex allows only a very small keyless budget. Get a free key at https://openalex.org/settings/api');
  const filter = buildFilter(o);
  let cursor = (ctx.resume && ctx.resume.filter === filter && ctx.resume.cursor) || '*';
  const perPage = Math.min(200, o.max || 200);
  for (;;) {
    const u = new URL(BASE);
    if (filter) u.searchParams.set('filter', filter);
    if (o.query) u.searchParams.set('search', o.query);
    u.searchParams.set('per-page', String(perPage));
    u.searchParams.set('cursor', cursor);
    if (key) u.searchParams.set('api_key', key);
    if (ctx.env.CROSSREF_MAILTO || ctx.env.CONTACT_EMAIL) u.searchParams.set('mailto', ctx.env.CROSSREF_MAILTO || ctx.env.CONTACT_EMAIL);
    const res = await ctx.http.getJson(u.href, { api: true });
    const js = res.json || {};
    for (const w of js.results || []) {
      const m = mapWork(w);
      const fulltext = m.oa && m.pdfUrl ? { kind: 'pdf', url: m.pdfUrl } : null;
      yield { record: m, fulltext, journal: m.journalInfo, openalexSource: m.journalInfo };
    }
    const next = js.meta?.next_cursor;
    const done = !next || !(js.results || []).length;
    yield { pageDone: true, state: { filter, cursor: done ? null : next }, total: js.meta?.count };
    if (done) return;
    cursor = next;
  }
}
