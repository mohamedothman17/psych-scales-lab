// Crossref REST API (https://api.crossref.org/works). Polite pool: a mailto parameter from
// CROSSREF_MAILTO (limits revised from 1 Dec 2025: polite list queries about 3/s, concurrency 3).
// Useful filters: issn:<ISSN> (one journal), prefix:10.21608 (the DOI prefix used by Egyptian
// Knowledge Bank journals), from-pub-date, has-abstract. Abstracts arrive as JATS fragments.
// Licences: license[] with content-version vor/am; only a Creative Commons VoR licence counts as OA.
// api.crossref.org is not reachable from the development sandbox; the GitHub Action can reach it.

import { stripTags } from '../lib/text.mjs';
import { isOpenLicence, normLicence } from '../lib/licence.mjs';

export const info = { name: 'crossref', label: 'Crossref', needs: ['CROSSREF_MAILTO (polite pool)'] };
const BASE = 'https://api.crossref.org/works';

export function buildFilter(o) {
  const f = ['type:journal-article'];
  if (o.issn) f.push('issn:' + o.issn);
  if (o.prefix) f.push('prefix:' + o.prefix);
  if (o.from) f.push('from-index-date:' + o.from);
  if (o.hasAbstract) f.push('has-abstract:true');
  return f.join(',');
}

function dateParts(d) {
  const p = d && d['date-parts'] && d['date-parts'][0];
  if (!p || !p[0]) return '';
  return [p[0], p[1] && String(p[1]).padStart(2, '0'), p[2] && String(p[2]).padStart(2, '0')].filter(Boolean).join('-');
}

export function mapItem(it) {
  const lic = (it.license || []).find((l) => l['content-version'] === 'vor' && isOpenLicence(normLicence(l.URL))) || (it.license || []).find((l) => isOpenLicence(normLicence(l.URL)));
  const links = it.link || [];
  const pdf = links.find((l) => /pdf/i.test(l['content-type'] || '') && /text-mining|similarity-checking|unspecified/.test(l['intended-application'] || ''));
  const date = dateParts(it.issued) || dateParts(it['published-print']) || dateParts(it['published-online']);
  return {
    source: 'crossref',
    sourceId: it.DOI,
    doi: it.DOI,
    title: (it.title || [])[0] || '',
    authors: (it.author || []).map((a) => ({ name: [a.given, a.family].filter(Boolean).join(' ') || a.name || '', affiliation: (a.affiliation || []).map((x) => x.name).filter(Boolean).join('; ') })),
    year: date ? Number(date.slice(0, 4)) : null,
    date,
    journal: (it['container-title'] || [])[0] || '',
    issns: it.ISSN || [],
    languageDeclared: it.language || '',
    abstract: stripTags(it.abstract || '').replace(/^(abstract|الملخص|المستخلص)\s*[:.]?\s*/i, ''),
    keywords: it.subject || [],
    url: it.URL || (it.DOI ? 'https://doi.org/' + it.DOI : ''),
    pdfUrl: lic && pdf ? pdf.URL : '',
    licence: lic ? lic.URL : ((it.license || [])[0] || {}).URL || '',
    oa: Boolean(lic),
    journalInfo: (it['container-title'] || [])[0] ? { title: it['container-title'][0], issns: it.ISSN || [], publisher: it.publisher || '' } : null,
  };
}

// ISSNs of registry journals that match a filter such as { languages: ['ar'], subjects: ['Psychology', 'Education'] }.
export function registryIssns(reg, f = {}) {
  const out = [];
  for (const j of Object.values(reg.journals || {})) {
    if (f.languages && !f.languages.some((l) => (j.languages || []).includes(l))) continue;
    if (f.country && j.country !== f.country) continue;
    if (f.subjects && !f.subjects.some((s) => (j.subjects || []).some((x) => x.toLowerCase().includes(s.toLowerCase())))) continue;
    if (j.issns[0]) out.push(j.issns[0]);
  }
  return out.sort();
}

export async function* harvest(ctx) {
  const o = ctx.opts;
  const mailto = ctx.env.CROSSREF_MAILTO || '';
  if (!mailto) ctx.log('  note: CROSSREF_MAILTO is not set, so requests use the public pool (lower limits)');
  const issns = o.registryFilter ? registryIssns(ctx.registry, o.registryFilter) : [o.issn || ''];
  if (o.registryFilter) ctx.log(`  ${issns.length} registry journals match the filter`);
  const rows = Math.min(100, o.max || 100);
  let ji = ctx.resume && ctx.resume.issn != null ? Math.max(0, issns.indexOf(ctx.resume.issn)) : 0;
  let cursor = (ctx.resume && ctx.resume.cursor) || '*';
  for (; ji < issns.length; ji++) {
    const filter = buildFilter({ ...o, issn: issns[ji] });
    for (;;) {
      const u = new URL(BASE);
      u.searchParams.set('filter', filter);
      if (o.query) u.searchParams.set('query.bibliographic', o.query);
      u.searchParams.set('rows', String(rows));
      u.searchParams.set('cursor', cursor);
      if (mailto) u.searchParams.set('mailto', mailto);
      const res = await ctx.http.getJson(u.href, { api: true });
      const msg = res.json?.message || {};
      for (const it of msg.items || []) {
        const m = mapItem(it);
        yield { record: m, fulltext: m.oa && m.pdfUrl ? { kind: 'pdf', url: m.pdfUrl } : null, journal: m.journalInfo };
      }
      const next = msg['next-cursor'];
      const done = !(msg.items || []).length || !next;
      cursor = done ? '*' : next;
      yield { pageDone: true, state: done ? (ji + 1 < issns.length ? { issn: issns[ji + 1], cursor: '*' } : null) : { issn: issns[ji], cursor }, total: msg['total-results'] };
      if (done) break;
    }
  }
}
