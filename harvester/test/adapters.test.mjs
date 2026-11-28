import test from 'node:test';
import assert from 'node:assert/strict';
import * as doaj from '../adapters/doaj.mjs';
import * as europepmc from '../adapters/europepmc.mjs';
import * as openalex from '../adapters/openalex.mjs';
import * as crossref from '../adapters/crossref.mjs';
import * as scopus from '../adapters/scopus.mjs';
import * as wos from '../adapters/wos.mjs';
import * as s2 from '../adapters/semanticscholar.mjs';
import * as pubmed from '../adapters/pubmed.mjs';
import * as eric from '../adapters/eric.mjs';
import { runSource } from '../lib/pipeline.mjs';
import { Store, loadRecords, loadFingerprints } from '../lib/store.mjs';
import { DedupIndex } from '../lib/dedup.mjs';
import { emptyRegistry, upsertJournal, findJournal } from '../lib/journals.mjs';
import { makeRecord } from '../lib/record.mjs';
import { jatsBodyText, jatsLicence } from '../lib/fulltext.mjs';
import { normLicence } from '../lib/licence.mjs';
import { fixture, testHttp, json, xml, collect, tmpDir } from './helpers.mjs';

const ctx = (http, opts = {}, env = {}, extra = {}) => ({ http, opts, env, log: () => {}, registry: emptyRegistry(), error: () => {}, ...extra });

function pipe(name, adapter, http, opts, extra = {}) {
  const out = tmpDir();
  return {
    out,
    run: () => runSource({ name, adapter, opts, env: extra.env || {}, http, store: new Store(out, { run: 'r' }), index: extra.index || new DedupIndex(), registry: extra.registry || emptyRegistry(), log: () => {}, outDir: out, fp: { k: 5, w: 4 }, storeFulltext: extra.storeFulltext }),
  };
}

test('DOAJ: query building with subject and language filters', () => {
  assert.equal(doaj.buildQuery({ lang: 'ar' }), '(index.classification:Psychology OR index.classification:Education) AND (index.language:Arabic)');
  assert.equal(doaj.buildQuery({ query: 'psychology', lang: 'ar' }), '(psychology) AND (index.language:Arabic)');
  assert.equal(doaj.buildQuery({ query: 'bibjson.abstract:"anxiety"' }), 'bibjson.abstract:"anxiety"');
});

test('DOAJ: articles mapped, journal licence looked up by ISSN, registry flagged', async () => {
  const { http, fetch } = testHttp([
    [(u) => u.includes('/search/journals/'), json(JSON.parse(fixture('doaj-journal.json')))],
    [(u) => u.includes('/search/articles/'), (u) => json(u.includes('bibjson.year%3A2026') ? { ...JSON.parse(fixture('doaj-articles.json')), total: 3 } : { total: 0, results: [] })],
  ]);
  const c = ctx(http, { lang: 'ar', untilYear: 2026, sinceYear: 2026 });
  const items = await collect(doaj.harvest(c));
  const recs = items.filter((i) => i.record);
  assert.equal(recs.length, 3);
  const ar = recs.find((r) => /اضطراب الشخصية/.test(r.record.title));
  assert.equal(ar.record.oa, true);
  assert.equal(normLicence(ar.record.licence), 'CC-BY-NC-4.0');
  assert.ok(ar.record.abstract.length > 100);
  assert.ok(ar.fulltext && ar.fulltext.kind === 'pdf');
  const j = findJournal(c.registry, { issns: ['1110-2411'] });
  assert.equal(j.doaj.value, true);
  assert.equal(j.doaj.source, 'doaj-api');
  assert.ok(fetch.calls.some((x) => x.url.includes('sort=created_date%3Aasc')));
});

test('DOAJ: the 1000-result cap is handled by splitting a year into months', async () => {
  const seen = [];
  const { http } = testHttp([[(u) => u.includes('/search/articles/'), (u) => { seen.push(decodeURIComponent(u)); return json(u.includes('bibjson.month') ? { total: 0, results: [] } : { total: 4449, results: [] }); }]]);
  await collect(doaj.harvest(ctx(http, { lang: 'ar', untilYear: 2026, sinceYear: 2026 })));
  assert.equal(seen.filter((u) => u.includes('bibjson.month:')).length, 12);
});

test('Europe PMC: core results mapped; OA JATS full text fingerprinted, references excluded, NC flagged', async () => {
  const body = jatsBodyText(fixture('europepmc-fulltext.xml'));
  assert.ok(body.length > 500);
  assert.doesNotMatch(body, /Reference that must not be indexed/);
  assert.equal(normLicence(jatsLicence(fixture('europepmc-fulltext.xml'))), 'CC-BY-4.0');
  const { http } = testHttp([
    [(u) => u.includes('/fullTextXML'), xml(fixture('europepmc-fulltext.xml'))],
    [(u) => u.includes('/search?') && u.includes('cursorMark=*'), json(JSON.parse(fixture('europepmc-search.json')))],
    [(u) => u.includes('/search?'), json({ hitCount: 2, resultList: { result: [] } })],
  ]);
  const p = pipe('europepmc', europepmc, http, { query: 'psychometric', oaOnly: true, max: 10, maxFulltext: 1 });
  const st = await p.run();
  assert.equal(st.records.seen, 2);
  assert.equal(st.fulltext.fingerprinted, 1);
  assert.equal(st.fulltext.skippedLimit, 1);
  const recs = [...(await loadRecords(p.out)).values()];
  assert.ok(recs.every((r) => r.licence === 'CC-BY' && r.oa));
  assert.equal(recs.filter((r) => r.fulltextStatus === 'fingerprinted').length, 1);
  const fps = await loadFingerprints(p.out);
  assert.equal([...fps.keys()].filter((k) => k.endsWith('#body')).length, 1);
  assert.equal([...fps.keys()].filter((k) => k.endsWith('#abstract')).length, recs.filter((r) => r.abstract).length);
  assert.equal(europepmc.buildQuery({ lang: 'ar', oaOnly: true, from: '2025-01-01' }), '(psychology OR psychological OR psychometric OR "mental health") AND (LANG:"ara") AND OPEN_ACCESS:y AND FIRST_PDATE:[2025-01-01 TO 3000-12-31]');
});

test('full text is never fetched without an open licence, and body text is not stored unless asked', async () => {
  const js = JSON.parse(fixture('europepmc-search.json'));
  js.resultList.result.forEach((r) => { r.license = ''; });
  const { http, fetch } = testHttp([[(u) => u.includes('/search?') && u.includes('cursorMark=*'), json(js)], [(u) => u.includes('/search?'), json({ resultList: { result: [] } })], [(u) => u.includes('/fullTextXML'), xml(fixture('europepmc-fulltext.xml'))]]);
  const p = pipe('europepmc', europepmc, http, { max: 10 });
  const st = await p.run();
  assert.equal(st.fulltext.licenceUnclear, 2);
  assert.equal(fetch.calls.filter((c) => c.url.includes('fullTextXML')).length, 0);
  const { http: h2 } = testHttp([[(u) => u.includes('/search?') && u.includes('cursorMark=*'), json(JSON.parse(fixture('europepmc-search.json')))], [(u) => u.includes('/search?'), json({ resultList: { result: [] } })], [(u) => u.includes('/fullTextXML'), xml(fixture('europepmc-fulltext.xml'))]]);
  const p2 = pipe('europepmc', europepmc, h2, { max: 10, maxFulltext: 5 });
  await p2.run();
  const fs = await import('node:fs');
  assert.equal(fs.readdirSync(p2.out).filter((f) => f.startsWith('fulltext-')).length, 0, 'minimisation: fingerprints only');
});

test('OpenAlex: abstract rebuilt from the inverted index, source ISSNs and DOAJ flag passed on', async () => {
  const { http, fetch } = testHttp([[(u) => u.includes('api.openalex.org/works'), json(JSON.parse(fixture('openalex-works.json')))]]);
  const items = await collect(openalex.harvest(ctx(http, { lang: 'ar' }, { OPENALEX_API_KEY: 'k' })));
  const recs = items.filter((i) => i.record);
  assert.equal(recs[0].record.abstract, 'هدف البحث إلى التحقق من فاعلية برنامج إرشادي');
  assert.equal(recs[0].journal.isInDoaj, true);
  assert.deepEqual(recs[0].record.issns, ['1110-2411', '1110-2411', '2682-3373']);
  assert.equal(recs[1].record.oa, false);
  const u = new URL(fetch.calls.find((c) => c.url.includes('openalex.org/works')).url);
  assert.equal(u.searchParams.get('api_key'), 'k');
  assert.equal(u.searchParams.get('filter'), 'primary_topic.field.id:fields/32,language:ar');
});

test('Crossref: only a Creative Commons licence makes an item OA; EKB prefix filter', async () => {
  const { http, fetch } = testHttp([[(u) => u.includes('api.crossref.org'), json(JSON.parse(fixture('crossref-works.json')))]]);
  const items = await collect(crossref.harvest(ctx(http, { prefix: '10.21608' }, { CROSSREF_MAILTO: 'owner@example.org' })));
  const recs = items.filter((i) => i.record).map((i) => i.record);
  assert.equal(recs[0].oa, true);
  assert.match(recs[0].abstract, /^هدف البحث/);
  assert.equal(recs[0].pdfUrl, 'https://jfe.journals.ekb.eg/article_998877_abc.pdf');
  assert.equal(recs[1].oa, false);
  assert.equal(recs[1].pdfUrl, '');
  const u = new URL(fetch.calls.find((c) => c.url.includes('crossref.org/works')).url);
  assert.equal(u.searchParams.get('filter'), 'type:journal-article,prefix:10.21608');
  assert.equal(u.searchParams.get('mailto'), 'owner@example.org');
});

test('Scopus: skips cleanly without SCOPUS_API_KEY', async () => {
  const { http, fetch } = testHttp([]);
  const items = await collect(scopus.harvest(ctx(http, {}, {})));
  assert.equal(items[0].skippedSource, 'scopus');
  assert.equal(fetch.calls.length, 0);
});

test('Scopus Serial Title API flags registry journals by ISSN, with evidence and date', async () => {
  const reg = emptyRegistry();
  upsertJournal(reg, { title: 'Example Psychology Journal', issns: ['1110-2411'] }, 'doaj');
  upsertJournal(reg, { title: 'Not in Scopus', issns: ['1234-5679'] }, 'doaj');
  const { http, fetch } = testHttp([
    [(u) => u.includes('/serial/title/issn/1110-2411'), json(JSON.parse(fixture('scopus-serial.json')))],
    [(u) => u.includes('/serial/title/issn/1234-5679'), json(JSON.parse(fixture('scopus-notfound.json')), 404)],
  ]);
  const items = await collect(scopus.harvest(ctx(http, { mode: 'serials' }, { SCOPUS_API_KEY: 'key', SCOPUS_INSTTOKEN: 'tok' }, { registry: reg })));
  assert.equal(items.filter((i) => i.journalOnly).length, 2);
  const a = findJournal(reg, { issns: ['1110-2411'] });
  assert.equal(a.scopus.value, true);
  assert.equal(a.scopus.source, 'scopus-serial-title-api');
  assert.match(a.scopus.evidence, /21100000001/);
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(a.scopus.checked));
  assert.equal(findJournal(reg, { issns: ['1234-5679'] }).scopus.value, false);
  const call = fetch.calls.find((c) => c.url.includes('serial'));
  assert.equal(call.init.headers['X-ELS-APIKey'], 'key');
  assert.equal(call.init.headers['X-ELS-Insttoken'], 'tok');
});

test('Scopus Search API: identifiers only by default; merges with open records by DOI', async () => {
  const index = new DedupIndex();
  index.add(makeRecord({ source: 'oai:x', sourceId: 'a', doi: '10.21608/pjp.2025.1520', title: 'قلق الاختبار وعلاقته بالكفاءة الذاتية', abstract: 'نص الملخص المفتوح', issns: ['1110-2411'] }));
  const { http } = testHttp([[(u) => u.includes('/search/scopus') && u.includes('cursor=*'), json(JSON.parse(fixture('scopus-search.json')))], [(u) => u.includes('/search/scopus'), json(JSON.parse(fixture('scopus-search-last.json')))]]);
  const p = pipe('scopus', scopus, http, { mode: 'search', query: 'SUBJAREA(PSYC)' }, { env: { SCOPUS_API_KEY: 'k' }, index });
  const st = await p.run();
  assert.equal(st.records.seen, 2);
  assert.equal(st.records.updated, 1);
  const recs = [...(await loadRecords(p.out)).values()];
  const merged = recs.find((r) => r.doi === '10.21608/pjp.2025.1520');
  assert.equal(merged.indexing.scopus, true);
  assert.equal(merged.abstract, 'نص الملخص المفتوح');
  const minimal = recs.find((r) => r.source === 'scopus');
  assert.equal(minimal.title, '', 'no Scopus title stored under SCOPUS_STORE=ids');
  assert.equal(minimal.abstract, '');
});

test('Web of Science Starter: skips without key; flags journals by ISSN within the daily budget', async () => {
  const { http: h0 } = testHttp([]);
  assert.equal((await collect(wos.harvest(ctx(h0))))[0].skippedSource, 'wos');
  const reg = emptyRegistry();
  upsertJournal(reg, { title: 'A', issns: ['1110-2411'] }, 'doaj');
  upsertJournal(reg, { title: 'B', issns: ['1234-5679'] }, 'doaj');
  upsertJournal(reg, { title: 'C', issns: ['1694-609X'] }, 'doaj');
  const { http, fetch } = testHttp([[(u) => u.includes('IS%3D1110-2411'), json(JSON.parse(fixture('wos-documents.json')))], [(u) => u.includes('/documents'), json(JSON.parse(fixture('wos-empty.json')))]]);
  await collect(wos.harvest(ctx(http, { max: 2 }, { WOS_API_KEY: 'w' }, { registry: reg })));
  assert.equal(findJournal(reg, { issns: ['1110-2411'] }).wos.value, true);
  assert.equal(findJournal(reg, { issns: ['1234-5679'] }).wos.value, false);
  assert.equal(findJournal(reg, { issns: ['1694-609X'] }).wos.value, null, 'budget of 2 requests respected');
  assert.equal(fetch.calls[fetch.calls.length - 1].init.headers['X-ApiKey'], 'w');
  assert.equal(wos.mapHit(JSON.parse(fixture('wos-documents.json')).hits[0], 'ids').title, undefined);
});

test('Semantic Scholar, PubMed and ERIC mappings', async () => {
  const { http: hs } = testHttp([[(u) => u.includes('semanticscholar'), json(JSON.parse(fixture('s2-bulk.json')))]]);
  const s = (await collect(s2.harvest(ctx(hs, { query: 'working memory' }, { S2_API_KEY: 'x' })))).find((i) => i.record).record;
  assert.equal(s.doi, '10.5555/ej.2023.42');
  assert.equal(s.oa, true);
  assert.equal(normLicence(s.licence), 'CC-BY-SA');

  const { http: hp, fetch: fp } = testHttp([
    [(u) => u.includes('esearch.fcgi'), json(JSON.parse(fixture('pubmed-esearch.json')))],
    [(u) => u.includes('efetch.fcgi'), xml(fixture('pubmed-efetch.xml'))],
  ]);
  const pm = (await collect(pubmed.harvest(ctx(hp, { lang: 'ar' }, { NCBI_API_KEY: 'n', NCBI_EMAIL: 'owner@example.org' })))).find((i) => i.record).record;
  assert.equal(pm.sourceId, '16700394');
  assert.equal(pm.doi, '10.26719/2005.11.4.776');
  assert.match(pm.abstract, /OBJECTIVE: To assess/);
  assert.equal(makeRecord(pm).authors[0].affiliation, 'Department of Community Medicine, Faculty of Medicine, University of Alexandria, Alexandria, Egypt');
  const es = new URL(fp.calls.find((c) => c.url.includes('esearch')).url);
  assert.match(es.searchParams.get('term'), /arabic\[lang\]/);
  assert.equal(es.searchParams.get('tool'), 'osmo-harvester');

  const { http: he } = testHttp([[(u) => u.includes('api.ies.ed.gov'), json(JSON.parse(fixture('eric.json')))]]);
  const er = (await collect(eric.harvest(ctx(he, { query: 'test anxiety' })))).filter((i) => i.record).map((i) => i.record);
  assert.equal(er[0].pdfUrl, 'https://files.eric.ed.gov/fulltext/EJ1400001.pdf');
  assert.equal(er[0].fulltextStatus, 'licence-unclear');
  assert.deepEqual(er[0].issns, ['1694-609X']);
  assert.equal(er[1].pdfUrl, '');
});

test('JATS body extraction is not confused by <fig-count/> in the front matter or self-closing xrefs', () => {
  const x = '<article><front><article-meta><counts><fig-count count="2"/><table-count count="1"/></counts></article-meta></front>'
    + '<body><sec><title>Introduction</title><p>Trichotillomania is a body-focused repetitive behaviour <xref ref-type="bibr" rid="r1"/>studied here.</p>'
    + '<fig id="f1"><caption><p>Figure caption text</p></caption></fig><p>Second paragraph <xref rid="r2">[2]</xref>continues.</p></sec></body>'
    + '<back><ref-list><ref id="r1">Reference</ref></ref-list></back></article>';
  const t = jatsBodyText(x);
  assert.match(t, /^Introduction Trichotillomania is a body-focused repetitive behaviour studied here\. Second paragraph continues\.$/);
});
