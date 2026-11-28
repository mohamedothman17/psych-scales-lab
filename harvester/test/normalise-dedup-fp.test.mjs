import test from 'node:test';
import assert from 'node:assert/strict';
import { normAr, normText, detectLanguage, tokens, lightStemAr } from '../lib/text.mjs';
import { normDoi, normIssn, findIssns, scrubPersonal, makeRecord, isoDate } from '../lib/record.mjs';
import { normLicence, isOpenLicence, fulltextDecision, isNonCommercial } from '../lib/licence.mjs';
import { DedupIndex, dedupKeys, authorKey } from '../lib/dedup.mjs';
import { fingerprintText, winnow, kgrams, overlap } from '../lib/fingerprint.mjs';

test('Arabic normalisation matches OSMO hub folding (alef, ya, ta marbuta, hamza, harakat, tatweel, digits)', () => {
  assert.equal(normAr('إِسْتِبَانَةٌ'), 'استبانه');
  assert.equal(normAr('أآإٱ'), 'اااا');
  assert.equal(normAr('مستوى'), 'مستوي');
  assert.equal(normAr('مسؤول بيئة'), 'مسوول بييه');
  assert.equal(normAr('الـــطلاب'), 'الطلاب');
  assert.equal(normAr('٢٠٢٥ ۱۲'), '2025 12');
  assert.equal(normAr('ﻻ'), 'لا', 'presentation-form ligature from PDF text');
  assert.equal(normText('قلقُ «الاختبار»، والتحصيل!'), 'قلق الاختبار والتحصيل');
});

test('language detection: Arabic, English, mixed, other Latin-script, undetermined', () => {
  assert.equal(detectLanguage('هدفت الدراسة إلى الكشف عن العلاقة بين قلق الاختبار والتحصيل'), 'ar');
  assert.equal(detectLanguage('The study examined the relation between test anxiety and achievement'), 'en');
  assert.equal(detectLanguage('هدفت الدراسة إلى الكشف عن العلاقة', 'The study examined the relation between anxiety and achievement'), 'mixed');
  assert.equal(detectLanguage('Badanie dotyczyło lęku przed egzaminem wśród studentów uczelni wyższych w Polsce'), 'other');
  assert.equal(detectLanguage('ok'), 'und');
});

test('DOI and ISSN normalisation (with ISSN check digit)', () => {
  assert.equal(normDoi('https://doi.org/10.21608/JFE.2024.998877.'), '10.21608/jfe.2024.998877');
  assert.equal(normDoi('doi:10.1037/abc0000001'), '10.1037/abc0000001');
  assert.equal(normDoi('not a doi'), '');
  assert.equal(normIssn('11102411'), '1110-2411');
  assert.equal(normIssn('1694-609x'), '1694-609X');
  assert.equal(normIssn('1110-2412'), '', 'bad check digit');
  assert.deepEqual(findIssns('Journal; Vol 3 (2020); 1110-2411', 'ISSN 2682-3373'), ['1110-2411', '2682-3373']);
  assert.equal(isoDate('2024/11/15'), '2024-11-15');
});

test('personal data beyond names and affiliations is removed', () => {
  assert.equal(scrubPersonal('Department of Medicine, University of Alexandria, Egypt. amira@contact.com.eg'), 'Department of Medicine, University of Alexandria, Egypt');
  assert.equal(scrubPersonal('كلية التربية، جامعة المثال، مصر. البريد: mona@example.edu.eg'), 'كلية التربية، جامعة المثال، مصر. البريد:');
  assert.doesNotMatch(scrubPersonal('Faculty of Arts, tel +20 100 123 4567, https://orcid.org/0000-0002-1825-0097'), /\d{4}|orcid/);
});

test('makeRecord fills the whole unified schema with stable ids', () => {
  const r = makeRecord({ source: 'doaj', sourceId: 'x1', doi: 'https://doi.org/10.1234/ABC', title: ' <b>Title</b> ', authors: [{ name: 'A B', affiliation: 'U, a@b.org' }], date: '2024-03-02', abstract: 'The study examined the relation between test anxiety and achievement.', licence: 'CC BY', oa: true, issns: ['11102411'] });
  for (const k of ['id', 'source', 'sourceId', 'doi', 'title', 'authors', 'year', 'date', 'journal', 'issn', 'language', 'abstract', 'keywords', 'url', 'pdfUrl', 'licence', 'oa', 'fulltextStatus', 'harvestedAt', 'robotsAllowed', 'hash']) assert.ok(k in r, k);
  assert.equal(r.title, 'Title');
  assert.equal(r.year, 2024);
  assert.equal(r.issn, '1110-2411');
  assert.equal(r.authors[0].affiliation, 'U');
  assert.equal(r.licence, 'CC-BY');
  assert.equal(r.id, makeRecord({ source: 'other', sourceId: 'y', doi: '10.1234/abc' }).id, 'id derives from the DOI');
});

test('licences: CC variants, CC0, arXiv, closed; full-text rule', () => {
  assert.equal(normLicence('https://creativecommons.org/licenses/by-nc-nd/4.0/'), 'CC-BY-NC-ND-4.0');
  assert.equal(normLicence('cc by'), 'CC-BY');
  assert.equal(normLicence('CC BY-NC 4.0'), 'CC-BY-NC-4.0');
  assert.equal(normLicence('This article is licensed under a Creative Commons Attribution 4.0 International License'), 'CC-BY-4.0');
  assert.equal(normLicence('http://creativecommons.org/publicdomain/zero/1.0/'), 'CC0-1.0');
  assert.equal(normLicence('http://arxiv.org/licenses/nonexclusive-distrib/1.0/'), 'arXiv-nonexclusive-distrib-1.0');
  assert.equal(isOpenLicence('arXiv-nonexclusive-distrib-1.0'), false);
  assert.equal(isNonCommercial('CC-BY-NC-4.0'), true);
  assert.deepEqual(fulltextDecision({ oa: true, licence: 'CC-BY-4.0' }), { ok: true, status: 'eligible' });
  assert.equal(fulltextDecision({ oa: true, licence: '' }).status, 'licence-unclear');
  assert.equal(fulltextDecision({ oa: false, licence: 'CC-BY-4.0' }).status, 'not-oa');
  assert.equal(fulltextDecision({ oa: true, licence: 'CC-BY-4.0' }, 'metadata-only').status, 'not-permitted');
});

test('de-duplication by DOI, then by normalised title + year + first author', () => {
  const idx = new DedupIndex();
  const a = makeRecord({ source: 'doaj', sourceId: '1', doi: '10.1234/x', title: 'قلق الاختبار لدى طلاب الجامعة', year: 2024, authors: [{ name: 'منى حسن' }] });
  const b = makeRecord({ source: 'crossref', sourceId: '10.1234/X', doi: 'https://doi.org/10.1234/X', title: 'other', year: 2024, abstract: 'An abstract that the first copy did not have.' });
  assert.equal(idx.upsert(a).status, 'new');
  const ub = idx.upsert(b);
  assert.equal(ub.status, 'updated');
  assert.equal(ub.record.abstract, 'An abstract that the first copy did not have.');
  assert.deepEqual(ub.record.alsoIn, ['crossref:10.1234/X']);
  const c = makeRecord({ source: 'oai:x', sourceId: 'z', title: 'قَلَق الإختبار لدى طلاب الجامعة.', year: 2024, authors: [{ name: 'Dr منى حسن' }] });
  assert.equal(idx.upsert(c).status, 'updated', 'same title after normalisation, same year, same first author');
  assert.equal(idx.upsert(c).status, 'duplicate');
  const d = makeRecord({ source: 'oai:x', sourceId: 'w', title: 'قلق الاختبار لدى طلاب الجامعة', year: 2019, authors: [{ name: 'منى حسن' }] });
  assert.equal(idx.upsert(d).status, 'new', 'a different year is a different work');
  assert.equal(authorKey('Seif Eldin AG'), authorKey('A. G. Seif Eldin'));
  assert.equal(dedupKeys(makeRecord({ source: 's', sourceId: '1', title: 'short' })).length, 0, 'very short titles are not used as keys');
});

test('winnowing keeps the minimum of each window and guarantees shared fingerprints for long shared runs', () => {
  assert.deepEqual(winnow(['05', '03', '07', '01', '09', '02'], 3).map((x) => x.i), [1, 3]);
  assert.deepEqual(winnow(['05', '03', '07', '01', '09', '02', '00'], 3).map((x) => x.i), [1, 3, 6]);
  const base = 'يعد قلق الاختبار من أكثر المشكلات النفسية انتشارا بين طلاب الجامعة إذ يؤثر في الأداء الأكاديمي والتحصيل الدراسي ويرتبط بانخفاض الكفاءة الذاتية والدافعية للإنجاز لدى الطلاب';
  const other = 'تهدف الدراسة الحالية إلى بناء مقياس للتنمر الإلكتروني لدى المراهقين والتحقق من خصائصه السيكومترية على عينة من طلاب المرحلة الثانوية ' + base + ' وقد استخدم الباحث المنهج الوصفي';
  const f1 = fingerprintText(base);
  const f2 = fingerprintText(other);
  const shared = overlap(new Set(f1.fp), f2.fp).shared;
  assert.ok(shared >= f1.fp.length - 1, `embedded copy shares fingerprints (${shared}/${f1.fp.length})`);
  assert.ok(f1.fp.every((h) => /^[0-9a-f]{16}$/.test(h)));
});

test('orthographic variants give the same fingerprints; unrelated text shares none', () => {
  const a = 'يُعدّ قلق الاختبار من أكثر المشكلات النفسية انتشاراً بين طلاب الجامعة، إذ يؤثر في الأداء الأكاديمي والتحصيل الدراسي';
  const b = 'يعد قلق الإختبار من اكثر المشكلات النفسيه انتشارا بين طلاب الجامعة اذ يؤثر فى الاداء الاكاديمى والتحصيل الدراسى';
  const c = 'تهدف الدراسة الحالية إلى بناء مقياس للتنمر الإلكتروني لدى المراهقين والتحقق من خصائصه السيكومترية';
  assert.deepEqual(fingerprintText(a).fp, fingerprintText(b).fp);
  assert.equal(overlap(new Set(fingerprintText(a).fp), fingerprintText(c).fp).shared, 0);
  assert.equal(lightStemAr('والمعلمين'), 'معلم');
  assert.ok(tokens('the effect of the training').every((t) => !['the', 'of'].includes(t)));
  assert.equal(kgrams(['a', 'b', 'c'], 5).length, 0);
});
