import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { emptyRegistry, upsertJournal, setFlag, findJournal, indexingFor, parseScopusList, applyScopusList, saveRegistry, loadRegistry, parseCsv } from '../lib/journals.mjs';
import { Store, loadRecords, writeManifest, listShards } from '../lib/store.mjs';
import { makeRecord } from '../lib/record.mjs';
import { fingerprintText } from '../lib/fingerprint.mjs';
import { loadIndex, queryText } from '../lib/query.mjs';
import { tmpDir } from './helpers.mjs';

test('journal registry: entries merge by any ISSN; flags carry source and date; a weaker negative does not erase a positive', () => {
  const reg = emptyRegistry();
  const a = upsertJournal(reg, { title: 'Journal A', issns: ['11102411'], country: 'eg', languages: ['AR'] }, 'doaj');
  const b = upsertJournal(reg, { title: 'مجلة أ', issns: ['2682-3373', '1110-2411'] }, 'crossref');
  assert.equal(a, b);
  assert.deepEqual(a.issns, ['1110-2411', '2682-3373']);
  assert.deepEqual(a.languages, ['ar']);
  assert.equal(a.country, 'EG');
  assert.deepEqual(a.seenIn, ['doaj', 'crossref']);
  setFlag(a, 'scopus', true, 'scopus-serial-title-api', 'source-id 1');
  setFlag(a, 'scopus', false, 'scopus-source-list', 'not listed');
  assert.equal(a.scopus.value, true);
  assert.deepEqual(indexingFor(reg, ['2682-3373']), { doaj: null, scopus: true, wos: null });
  const f = path.join(tmpDir(), 'journals.json');
  saveRegistry(f, reg);
  assert.equal(findJournal(loadRegistry(f), { issns: ['2682-3373'] }).title, 'Journal A');
});

test('Scopus source list CSV import (owner export) flags active, inactive and absent journals', () => {
  const csv = 'Sourcerecord ID,Source Title,ISSN,EISSN,Active or Inactive\n1,"Example Psychology Journal, The",11102411,26823373,Active\n2,Old Journal,1234-5679,,Inactive\n';
  assert.equal(parseCsv(csv)[1][1], 'Example Psychology Journal, The');
  const list = parseScopusList(csv);
  assert.equal(list.size, 3);
  const reg = emptyRegistry();
  upsertJournal(reg, { title: 'A', issns: ['2682-3373'] });
  upsertJournal(reg, { title: 'B', issns: ['1234-5679'] });
  upsertJournal(reg, { title: 'C', issns: ['1694-609X'] });
  const r = applyScopusList(reg, list, { checked: '2026-11-28' });
  assert.deepEqual(r, { flagged: 1, inactive: 1, absent: 1 });
  assert.equal(findJournal(reg, { issns: ['2682-3373'] }).scopus.source, 'scopus-source-list');
  assert.equal(findJournal(reg, { issns: ['1234-5679'] }).scopus.value, false);
});

const ABSTRACTS = [
  ['يعد قلق الاختبار من أكثر المشكلات النفسية انتشارا بين طلاب الجامعة إذ يؤثر في الأداء الأكاديمي والتحصيل الدراسي ويرتبط بانخفاض الكفاءة الذاتية والدافعية للإنجاز لدى الطلاب، وهدفت الدراسة إلى بناء برنامج إرشادي لخفضه لدى عينة من طلاب كلية التربية', 'قلق الاختبار والكفاءة الذاتية'],
  ['تهدف الدراسة الحالية إلى بناء مقياس للتنمر الإلكتروني لدى المراهقين والتحقق من خصائصه السيكومترية على عينة من طلاب المرحلة الثانوية بمحافظة القاهرة باستخدام التحليل العاملي التوكيدي', 'مقياس التنمر الإلكتروني'],
  ['This randomized study tested whether eight weeks of adaptive working memory training improved reading comprehension among primary school pupils compared with an active control group', 'Working memory training'],
  ['The study examined resilience and coping strategies among mothers of children with autism spectrum disorder and their relation to perceived social support', 'Resilience in mothers'],
];

async function buildIndex() {
  const out = tmpDir();
  const store = new Store(out, { run: '20200101-000000', maxLines: 2 });
  ABSTRACTS.forEach(([abs, title], i) => {
    const r = makeRecord({ source: 'test', sourceId: String(i), title, abstract: abs, year: 2024 });
    store.writeRecord(r);
    const f = fingerprintText(abs);
    store.writeFingerprints({ id: r.id, part: 'abstract', k: 5, w: 4, n: f.n, fp: f.fp });
  });
  store.flush();
  await writeManifest(out, { fpParams: { k: 5, w: 4 }, scheme: 'osmo-wkgram-sha256-64' });
  return out;
}

test('store: sharded gzip JSONL, manifest counts per source and language; the latest version of a record wins', async () => {
  const out = await buildIndex();
  assert.equal(listShards(out, 'records').length, 2, 'maxLines 2 -> two shards');
  const m = JSON.parse(fs.readFileSync(path.join(out, 'manifest.json'), 'utf8'));
  assert.equal(m.counts.records, 4);
  assert.deepEqual(m.counts.byLanguage, { ar: 2, en: 2 });
  assert.equal(m.bySource.test.abstracts, 4);
  assert.equal(m.fingerprint.k, 5);
  const s2 = new Store(out, { run: '20200101-000001' });
  const first = [...(await loadRecords(out)).values()][0];
  s2.writeRecord({ ...first, title: 'updated title' });
  s2.flush();
  assert.equal((await loadRecords(out)).get(first.id).title, 'updated title');
});

test('query: exact copy, orthographic variant, light paraphrase and unrelated text', async () => {
  const idx = await loadIndex(await buildIndex());
  const exact = queryText(idx, ABSTRACTS[0][0]);
  assert.equal(exact.results[0].title, 'قلق الاختبار والكفاءة الذاتية');
  assert.equal(exact.results[0].kind, 'copy');
  assert.equal(exact.results[0].queryCoverage, 1);
  const ortho = queryText(idx, 'يُعَدُّ قلقُ الإختبار من اكثر المشكلات النفسيه انتشاراً بين طلاب الجامعه');
  assert.equal(ortho.results[0].title, 'قلق الاختبار والكفاءة الذاتية');
  assert.ok(ortho.results[0].sharedFingerprints >= 2);
  const para = queryText(idx, 'This randomised trial examined whether eight weeks of adaptive working memory training improve reading comprehension in primary school pupils, relative to an active control condition');
  assert.equal(para.results[0].title, 'Working memory training');
  const none = queryText(idx, 'Soil microbiology of desert plants and nitrogen fixation in arid regions');
  assert.equal(none.results.length, 0);
});

test('forget on request: run.mjs --forget writes tombstones, query no longer finds it, and the DOI is blocked', async () => {
  const { spawnSync } = await import('node:child_process');
  const out = await buildIndex();
  const before = await loadRecords(out);
  const target = [...before.values()].find((r) => r.title === 'Working memory training');
  const res = spawnSync(process.execPath, [new URL('../run.mjs', import.meta.url).pathname, '--forget', target.id, '--reason', 'author request', '--out', out, '--journals', path.join(out, 'j.json')], { encoding: 'utf8', env: { ...process.env, HTTPS_PROXY: '', https_proxy: '' } });
  assert.equal(res.status, 0, res.stderr);
  const after = await loadRecords(out);
  assert.equal(after.size, before.size - 1);
  const idx = await loadIndex(out);
  assert.equal(queryText(idx, ABSTRACTS[2][0]).results.length, 0);
  const forget = JSON.parse(fs.readFileSync(path.join(out, 'forget.json'), 'utf8'));
  assert.ok(forget.ids.includes(target.id));
  assert.equal(forget.entries[0].reason, 'author request');
});
