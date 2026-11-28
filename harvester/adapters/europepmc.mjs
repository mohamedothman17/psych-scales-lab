// Europe PMC REST API (https://www.ebi.ac.uk/europepmc/webservices/rest, checked 2026-11-28, API 6.9).
// - GET /search?query=&format=json&resultType=core&pageSize=(<=1000)&cursorMark=*
// - full text for open-access items: GET /{PMCID}/fullTextXML (JATS); only fetched when the item's
//   licence field is an open licence.
// - www.ebi.ac.uk robots.txt sets Crawl-delay: 10 for all agents; the client honours it.

import { stripTags } from '../lib/text.mjs';

export const info = { name: 'europepmc', label: 'Europe PMC', needs: [] };
const BASE = 'https://www.ebi.ac.uk/europepmc/webservices/rest';
const LANGS = { ar: 'ara', en: 'eng', fr: 'fre' };

export function buildQuery(o) {
  const parts = [o.query ? `(${o.query})` : '(psychology OR psychological OR psychometric OR "mental health")'];
  const langs = (o.lang || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (langs.length) parts.push('(' + langs.map((l) => `LANG:"${LANGS[l] || l}"`).join(' OR ') + ')');
  if (o.oaOnly) parts.push('OPEN_ACCESS:y');
  if (o.from) parts.push(`FIRST_PDATE:[${o.from} TO 3000-12-31]`);
  return parts.join(' AND ');
}

export function mapResult(r) {
  const authors = (r.authorList?.author || []).map((a) => ({
    name: a.fullName || [a.firstName, a.lastName].filter(Boolean).join(' ') || a.collectiveName || '',
    affiliation: (a.authorAffiliationDetailsList?.authorAffiliation || []).map((x) => x.affiliation).filter(Boolean).join('; '),
  }));
  const ji = r.journalInfo || {};
  const j = ji.journal || {};
  const urls = r.fullTextUrlList?.fullTextUrl || [];
  const pdf = urls.find((u) => u.documentStyle === 'pdf' && /^(OA|F)$/.test(u.availabilityCode || ''));
  const oa = r.isOpenAccess === 'Y';
  return {
    source: 'europepmc',
    sourceId: `${r.source}:${r.id}`,
    doi: r.doi || '',
    title: r.title || '',
    authors,
    year: r.pubYear || ji.yearOfPublication || null,
    date: r.firstPublicationDate || ji.printPublicationDate || r.pubYear || '',
    journal: j.title || r.bookOrReportDetails?.publisher || '',
    issns: [j.issn, j.essn].filter(Boolean),
    languageDeclared: r.language || '',
    abstract: stripTags(r.abstractText || ''),
    keywords: [...(r.keywordList?.keyword || []), ...((r.meshHeadingList?.meshHeading || []).map((m) => m.descriptorName))].filter(Boolean),
    url: r.pmcid ? `https://europepmc.org/article/PMC/${r.pmcid}` : `https://europepmc.org/article/${r.source}/${r.id}`,
    pdfUrl: pdf ? pdf.url : '',
    licence: r.license || '',
    oa,
    pmcid: r.pmcid || '',
  };
}

export async function* harvest(ctx) {
  const o = ctx.opts;
  const q = buildQuery(o);
  ctx.log(`  query: ${q}`);
  let cursor = (ctx.resume && ctx.resume.query === q && ctx.resume.cursor) || '*';
  const pageSize = Math.max(1, Math.min(1000, o.pageSize || Math.min(100, o.max || 100)));
  for (;;) {
    const u = new URL(BASE + '/search');
    u.searchParams.set('query', q);
    u.searchParams.set('format', 'json');
    u.searchParams.set('resultType', 'core');
    u.searchParams.set('pageSize', String(pageSize));
    u.searchParams.set('cursorMark', cursor);
    const res = await ctx.http.getJson(u.href, { api: true });
    const js = res.json || {};
    const list = js.resultList?.result || [];
    for (const r of list) {
      const m = mapResult(r);
      const fulltext = m.pmcid && m.oa && r.inEPMC === 'Y' ? { kind: 'jats', url: `${BASE}/${m.pmcid}/fullTextXML` } : null;
      yield { record: m, fulltext, journal: m.journal ? { title: m.journal, issns: m.issns } : null };
    }
    const next = js.nextCursorMark;
    const done = !list.length || !next || next === cursor;
    yield { pageDone: true, state: { query: q, cursor: done ? null : next }, total: js.hitCount };
    if (done) return;
    cursor = next;
  }
}
