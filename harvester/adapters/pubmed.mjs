// PubMed through NCBI E-utilities (https://eutils.ncbi.nlm.nih.gov/entrez/eutils/).
//   esearch.fcgi?db=pubmed&term=&usehistory=y  ->  efetch.fcgi?db=pubmed&WebEnv=&query_key=&retstart=&retmax=&retmode=xml
// Limits: 3 requests/s without a key, 10/s with NCBI_API_KEY; large jobs on weekends or 21:00-05:00 US
// Eastern. tool= and email= identify the client (NCBI_EMAIL, optional).
// Default query: psychology, psychiatry, behaviour, mental disorders and education MeSH headings.
// Abstracts stay under their publishers' copyright; we keep them for indexing and matching only.

import { parseXml, arr, txt, attr, findAll } from '../lib/xml.mjs';

export const info = { name: 'pubmed', label: 'PubMed (E-utilities)', needs: ['NCBI_API_KEY (optional)', 'NCBI_EMAIL (optional)'] };
const BASE = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';
const LANGS = { ar: 'arabic', en: 'english', fr: 'french' };
const DEFAULT_TERM = '("Psychology"[MeSH Terms] OR "Psychiatry"[MeSH Terms] OR "Behavior"[MeSH Terms] OR "Mental Disorders"[MeSH Terms] OR "Education"[MeSH Terms] OR "Psychometrics"[MeSH Terms])';

export function buildTerm(o) {
  const parts = [o.query ? `(${o.query})` : DEFAULT_TERM];
  const langs = (o.lang || '').split(',').filter(Boolean);
  if (langs.length) parts.push('(' + langs.map((l) => `${LANGS[l] || l}[lang]`).join(' OR ') + ')');
  if (o.from) parts.push(`("${o.from.replace(/-/g, '/')}"[EDAT] : "3000"[EDAT])`);
  return parts.join(' AND ');
}

function common(ctx) {
  const p = { tool: 'osmo-harvester' };
  if (ctx.env.NCBI_EMAIL) p.email = ctx.env.NCBI_EMAIL;
  if (ctx.env.NCBI_API_KEY) p.api_key = ctx.env.NCBI_API_KEY;
  return p;
}

export function mapArticle(pa) {
  const mc = pa.MedlineCitation || {};
  const art = mc.Article || {};
  const ids = arr(pa.PubmedData?.ArticleIdList?.ArticleId);
  const idOf = (t) => txt(ids.find((i) => attr(i, 'IdType') === t));
  const authors = arr(art.AuthorList?.Author).map((a) => ({
    name: txt(a.CollectiveName) || [txt(a.ForeName), txt(a.LastName)].filter(Boolean).join(' '),
    affiliation: arr(a.AffiliationInfo).map((x) => txt(x.Affiliation)).filter(Boolean).join('; '),
  }));
  const pd = art.Journal?.JournalIssue?.PubDate || {};
  const year = txt(pd.Year) || (txt(pd.MedlineDate).match(/\d{4}/) || [''])[0];
  const abstract = arr(art.Abstract?.AbstractText).map((t) => (attr(t, 'Label') ? attr(t, 'Label') + ': ' : '') + txt(t)).join('\n');
  const issns = arr(art.Journal?.ISSN).map(txt);
  const pmid = txt(mc.PMID);
  const pmc = idOf('pmc');
  return {
    source: 'pubmed',
    sourceId: pmid,
    doi: idOf('doi') || txt(arr(art.ELocationID).find((e) => attr(e, 'EIdType') === 'doi')),
    title: txt(art.ArticleTitle),
    authors,
    year: year || null,
    date: [year, txt(pd.Month)].filter(Boolean).join(' '),
    journal: txt(art.Journal?.Title),
    issns,
    languageDeclared: txt(arr(art.Language)[0]),
    abstract,
    keywords: [...findAll(mc.KeywordList, 'Keyword').map(txt), ...arr(mc.MeshHeadingList?.MeshHeading).map((m) => txt(m.DescriptorName))].filter(Boolean),
    url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
    pdfUrl: '',
    licence: '',
    oa: false,
    pmcid: pmc,
  };
}

export async function* harvest(ctx) {
  const o = ctx.opts;
  const term = buildTerm(o);
  ctx.log(`  term: ${term}`);
  const es = new URL(BASE + '/esearch.fcgi');
  for (const [k, v] of Object.entries({ db: 'pubmed', term, usehistory: 'y', retmax: '0', retmode: 'json', ...common(ctx) })) es.searchParams.set(k, v);
  const s = (await ctx.http.getJson(es.href, { api: true })).json?.esearchresult || {};
  const count = Number(s.count || 0);
  ctx.log(`  ${count} matching PubMed records`);
  let retstart = (ctx.resume && ctx.resume.term === term && ctx.resume.retstart) || 0;
  const retmax = Math.min(200, o.max || 200);
  while (retstart < count) {
    const ef = new URL(BASE + '/efetch.fcgi');
    for (const [k, v] of Object.entries({ db: 'pubmed', WebEnv: s.webenv, query_key: s.querykey, retstart: String(retstart), retmax: String(retmax), retmode: 'xml', ...common(ctx) })) ef.searchParams.set(k, v);
    const xml = (await ctx.http.getText(ef.href, { api: true, accept: 'text/xml' })).text;
    const doc = parseXml(xml);
    const arts = arr(doc.PubmedArticleSet?.PubmedArticle);
    for (const pa of arts) {
      const m = mapArticle(pa);
      yield { record: m, fulltext: null, journal: m.journal ? { title: m.journal, issns: m.issns } : null };
    }
    retstart += retmax;
    yield { pageDone: true, state: { term, retstart: retstart < count ? retstart : null }, total: count };
    if (!arts.length) return;
  }
}
