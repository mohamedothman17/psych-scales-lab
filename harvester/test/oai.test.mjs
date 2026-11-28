import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { harvest, mapMetadata, chooseFormat, parseOai } from '../adapters/oai.mjs';
import * as oai from '../adapters/oai.mjs';
import { runSource } from '../lib/pipeline.mjs';
import { Store, loadRecords } from '../lib/store.mjs';
import { DedupIndex } from '../lib/dedup.mjs';
import { emptyRegistry } from '../lib/journals.mjs';
import { makeRecord } from '../lib/record.mjs';
import { fixture, testHttp, xml, collect, tmpDir } from './helpers.mjs';

const ARXIV = 'https://oaipmh.arxiv.org/oai';

function arxivRoutes(counter = {}) {
  return [
    [(u) => u.includes('verb=Identify'), xml(fixture('arxiv-identify.xml'))],
    [(u) => u.includes('verb=ListMetadataFormats'), xml(fixture('arxiv-formats.xml'))],
    [(u) => u.includes('resumptionToken=tok-2'), () => { counter.p2 = (counter.p2 || 0) + 1; return xml(fixture('arxiv-page2.xml')); }],
    [(u) => u.includes('resumptionToken=tok-3'), () => { counter.p3 = (counter.p3 || 0) + 1; return xml(fixture('arxiv-page3.xml')); }],
    [(u) => u.includes('verb=ListRecords'), () => { counter.p1 = (counter.p1 || 0) + 1; return xml(fixture('arxiv-page1.xml')); }],
  ];
}

function ctxFor(http, opts, extra = {}) {
  return { http, opts, env: {}, log: () => {}, registry: emptyRegistry(), error: () => {}, ...extra };
}

test('ListRecords pages through resumption tokens until the token is empty', async () => {
  const { http, fetch } = testHttp(arxivRoutes());
  const items = await collect(harvest(ctxFor(http, { endpoint: ARXIV, set: 'q-bio:q-bio:NC', from: '2026-11-20' })));
  const recs = items.filter((i) => i.record);
  const pages = items.filter((i) => i.pageDone);
  assert.equal(recs.length, 5);
  assert.equal(items.filter((i) => i.deleted).length, 1);
  assert.equal(pages.length, 3);
  assert.equal(pages[0].state.token, 'tok-2');
  assert.equal(pages[2].state.token, '');
  assert.equal(pages[0].total, 6);
  const first = fetch.calls.find((c) => c.url.includes('verb=ListRecords'));
  assert.match(first.url, /metadataPrefix=arXiv/);
  assert.match(first.url, /set=q-bio%3Aq-bio%3ANC/);
  assert.match(first.url, /from=2026-11-20/);
  const second = fetch.calls.find((c) => c.url.includes('tok-2'));
  assert.doesNotMatch(second.url, /metadataPrefix/, 'resumptionToken is an exclusive argument');
});

test('arXiv: metadata only, because its data policy forbids full-content harvesting', async () => {
  const { http } = testHttp(arxivRoutes());
  const items = await collect(harvest(ctxFor(http, { endpoint: ARXIV })));
  const r = items.find((i) => i.record);
  assert.equal(r.fulltext, null);
  assert.equal(r.fulltextPolicy, 'metadata-only');
  assert.equal(r.record.source, 'arxiv');
  assert.equal(r.record.fulltextStatus, 'not-permitted');
  assert.equal(r.record.title, 'Neural Dynamics Model of Visual Decision-Making: Learning from Human Experts');
  assert.equal(r.record.doi, '10.1073/pnas.2426883123');
  assert.equal(r.record.authors[0].name, 'Jie Su');
  assert.match(r.record.licence, /nonexclusive-distrib/);
});

test('an interrupted harvest resumes from the saved token and incremental runs use the last completion date', async () => {
  const out = tmpDir();
  const counter = {};
  const { http } = testHttp(arxivRoutes(counter));
  const base = { name: 'oai', adapter: oai, env: {}, http, index: new DedupIndex(), registry: emptyRegistry(), log: () => {}, outDir: out, fp: { k: 5, w: 4 } };
  const st1 = await runSource({ ...base, opts: { endpoint: ARXIV, set: 'q-bio:q-bio:NC', max: 3 }, store: new Store(out, { run: 'r1' }) });
  assert.equal(st1.stoppedAtMax, true);
  assert.equal(st1.records.seen, 3);
  const stateFile = fs.readdirSync(path.join(out, 'state'))[0];
  const saved = JSON.parse(fs.readFileSync(path.join(out, 'state', stateFile), 'utf8'));
  assert.equal(saved.inProgress.token, 'tok-2');
  const st2 = await runSource({ ...base, opts: { endpoint: ARXIV, set: 'q-bio:q-bio:NC' }, store: new Store(out, { run: 'r2' }) });
  assert.equal(st2.completed, true);
  assert.equal(counter.p1, 1, 'page 1 is not fetched again');
  assert.equal(st2.records.duplicate, 1, 'the record seen after the last saved page is recognised as a duplicate');
  const recs = await loadRecords(out);
  assert.equal(recs.size, 5);
  const done = JSON.parse(fs.readFileSync(path.join(out, 'state', stateFile), 'utf8'));
  assert.equal(done.inProgress, null);
  assert.ok(done.lastCompleted);
});

test('badResumptionToken restarts from the last datestamp seen; noRecordsMatch ends cleanly', async () => {
  let call = 0;
  const { http } = testHttp([
    [(u) => u.includes('verb=Identify'), xml(fixture('arxiv-identify.xml'))],
    [(u) => u.includes('verb=ListMetadataFormats'), xml(fixture('arxiv-formats.xml'))],
    [(u) => u.includes('resumptionToken=stale'), xml(fixture('ojs-error-badtoken.xml'))],
    [(u) => u.includes('verb=ListRecords'), (u) => { call++; return xml(u.includes('from=2026-11-21') ? fixture('arxiv-page3.xml') : fixture('oai-norecords.xml')); }],
  ]);
  const items = await collect(harvest(ctxFor(http, { endpoint: ARXIV }, { resume: { token: 'stale', format: 'arXiv', set: '', lastDatestamp: '2026-11-21' } })));
  assert.equal(items.filter((i) => i.record).length, 1);
  assert.equal(call, 1);
  const { http: h2 } = testHttp([
    [(u) => u.includes('verb=Identify'), xml(fixture('arxiv-identify.xml'))],
    [(u) => u.includes('verb=ListMetadataFormats'), xml(fixture('arxiv-formats.xml'))],
    [(u) => u.includes('verb=ListRecords'), xml(fixture('oai-norecords.xml'))],
  ]);
  assert.equal((await collect(harvest(ctxFor(h2, { endpoint: ARXIV, from: '2030-01-01' })))).filter((i) => i.record).length, 0);
});

test('format choice prefers JATS, then arXiv, MARCXML, oai_dc; an explicit format must be offered', () => {
  assert.equal(chooseFormat(['oai_dc', 'jats', 'marcxml'], ''), 'jats');
  assert.equal(chooseFormat(['oai_dc', 'arXiv'], ''), 'arXiv');
  assert.equal(chooseFormat(['oai_dc', 'marcxml'], ''), 'marcxml');
  assert.equal(chooseFormat([], ''), 'oai_dc');
  assert.throws(() => chooseFormat(['oai_dc'], 'jats'));
});

function onlyRecord(xmlText, format) {
  const { root } = parseOai(xmlText);
  const rec = [].concat(root.ListRecords.record)[0];
  return mapMetadata(format, rec.metadata);
}

test('OJS oai_dc: bilingual description, DOI, ISSNs from dc:source, CC licence, galley download URL', () => {
  const m = onlyRecord(fixture('ojs-oai_dc.xml'), 'oai_dc');
  assert.match(m.title, /^قلق الاختبار/);
  assert.equal(m.authors.length, 2);
  assert.match(m.abstract, /هدفت الدراسة/);
  assert.match(m.abstract, /The study examined/);
  assert.equal(m.doi, '10.21608/pjp.2025.1520');
  assert.deepEqual(m.issns, ['1110-2411', '2682-3373']);
  assert.equal(m.journal, 'مجلة الدراسات النفسية');
  assert.equal(m.licence, 'https://creativecommons.org/licenses/by/4.0');
  assert.equal(m.pdfUrl, 'https://journal.example.edu.eg/index.php/pjp/article/download/1520/980');
  assert.ok(m.keywords.includes('الكفاءة الذاتية'));
  const r = makeRecord({ ...m, source: 'oai:x', sourceId: 'a' });
  assert.equal(r.language, 'mixed');
  assert.equal(r.licence, 'CC-BY-4.0');
  assert.equal(r.languageDeclared, 'ar');
});

test('JATS: authors with affiliations (e-mail removed), DOI, licence, PDF self-uri', () => {
  const m = onlyRecord(fixture('ojs-jats.xml'), 'jats');
  assert.equal(m.title, 'Validation of an Arabic cyberbullying scale for adolescents');
  assert.equal(m.authors[0].name, 'Laila Mahmoud');
  assert.match(m.authors[0].affiliation, /Faculty of Education/);
  assert.equal(m.doi, '10.21608/PJP.2025.1521');
  assert.equal(m.date, '2025-04-02');
  assert.equal(m.licence, 'https://creativecommons.org/licenses/by-nc/4.0/');
  assert.match(m.pdfUrl, /\/1521\/990$/);
  const r = makeRecord({ ...m, source: 'oai:x', sourceId: 'b' });
  assert.doesNotMatch(JSON.stringify(r.authors), /@/);
  assert.equal(r.doi, '10.21608/pjp.2025.1521');
  assert.equal(r.licence, 'CC-BY-NC-4.0');
});

test('MARCXML (DSpace): title with subtitle, author affiliation, abstract, DOI, licence, bitstream PDF', () => {
  const m = onlyRecord(fixture('dspace-marcxml.xml'), 'marcxml');
  assert.match(m.title, /الصمود النفسي .* دراسة سيكومترية/);
  assert.equal(m.authors[0].name, 'Ibrahim, Mona');
  assert.match(m.authors[0].affiliation, /Psychology/);
  assert.equal(m.doi, '10.1234/thesis.77');
  assert.match(m.licence, /creativecommons\.org\/licenses\/by\/4\.0/);
  assert.match(m.pdfUrl, /thesis\.pdf$/);
  assert.equal(m.url, 'https://repository.example.edu/handle/123456789/77');
});
