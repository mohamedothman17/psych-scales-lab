import test from 'node:test';
import assert from 'node:assert/strict';
import { extractMeta, extractMainText, abstractFromText } from '../lib/meta.mjs';
import { recordFromPage, parseSitemap, parseFeed, urlAllowedByConfig, isArticleUrl, harvest as siteHarvest } from '../adapters/site.mjs';
import { makeRecord } from '../lib/record.mjs';
import { emptyRegistry } from '../lib/journals.mjs';
import { fixture, testHttp, html, xml, collect } from './helpers.mjs';

test('Highwire citation_* tags: title, interleaved authors and institutions, abstract, PDF, DOI, ISSN, licence', () => {
  const m = extractMeta(fixture('article-highwire.html'), 'https://jfe.journals.example.eg/article_998877.html');
  assert.equal(m.title, 'فاعلية برنامج إرشادي معرفي سلوكي في خفض قلق المستقبل لدى طلاب الجامعة');
  assert.equal(m.authors.length, 2);
  assert.equal(m.authors[1].name, 'Khaled Samir');
  assert.equal(m.authors[1].affiliation, 'Faculty of Education, Example University');
  assert.match(m.abstract, /^هدف البحث/);
  assert.equal(m.pdfUrl, 'https://jfe.journals.example.eg/article_998877_abc.pdf');
  assert.equal(m.doi, '10.21608/jfe.2024.998877');
  assert.deepEqual(m.issns, ['1110-2411']);
  assert.equal(m.language, 'ar');
  assert.equal(m.licence, 'https://creativecommons.org/licenses/by/4.0/');
  assert.ok(m.keywords.includes('قلق المستقبل'));
  const r = makeRecord({ ...m, source: 'site:t', sourceId: 'u' });
  assert.doesNotMatch(r.authors[0].affiliation, /@/);
  assert.equal(r.year, 2024);
});

test('schema.org JSON-LD in @graph; readability fallback finds the abstract and skips boilerplate', () => {
  const page = fixture('article-jsonld.html');
  const m = extractMeta(page, 'https://journal.example.org/articles/42');
  assert.equal(m.title, 'Working memory training and reading comprehension in primary school');
  assert.equal(m.authors[0].name, 'Nadia Farouk');
  assert.equal(m.authors[0].affiliation, 'Cairo University');
  assert.equal(m.date, '2023-05-20');
  assert.equal(m.journal, 'Example Journal of Education');
  assert.equal(m.licence, 'https://creativecommons.org/licenses/by-sa/4.0/');
  assert.equal(m.abstract, '', 'no abstract in metadata');
  const main = extractMainText(page);
  assert.match(main, /randomized study/);
  assert.doesNotMatch(main, /Most read articles|Copyright notice/);
  assert.match(abstractFromText('Abstract\nThis randomized study tested whether eight weeks of adaptive working memory training improved reading comprehension.\nKeywords\nx'), /^This randomized/);
});

test('site record: openly accessible page uses the text fallback; licence from page; OA only with an open licence', () => {
  const c = { id: 't', name: 'Example', baseUrl: 'https://journal.example.org/', hosts: ['journal.example.org'], allowedPaths: ['/articles/'], oa: true };
  const r = recordFromPage(c, fixture('article-jsonld.html'), 'https://journal.example.org/articles/42');
  assert.equal(r.open, true);
  assert.match(r.record.abstract, /^This randomized study/);
  assert.equal(r.record.oa, true);
  assert.equal(r.record.doi, 'https://doi.org/10.5555/ej.2023.42');
  const closed = recordFromPage({ ...c, oa: false }, fixture('article-jsonld.html').replace('<article', '<p>Purchase this article to read the full text.</p><article'), 'https://journal.example.org/articles/42');
  assert.equal(closed.open, false);
  assert.equal(closed.record.abstract, '', 'no text extraction on a paywalled page');
  assert.equal(closed.record.oa, false);
});

test('sitemaps, feeds and the per-site path allowlist', () => {
  const idx = parseSitemap(fixture('sitemap-index.xml'));
  assert.equal(idx.sitemaps.length, 2);
  const s = parseSitemap(fixture('sitemap-articles.xml'));
  assert.equal(s.urls.length, 4);
  assert.deepEqual(parseFeed(fixture('feed-rss.xml')), ['https://journal.example.org/articles/42', 'https://journal.example.org/articles/45']);
  const c = { hosts: ['journal.example.org'], allowedPaths: ['/articles/'], disallowPaths: ['/articles/private'], articleUrlPattern: '^/articles/\\d+$' };
  assert.equal(isArticleUrl(c, 'https://journal.example.org/articles/42'), true);
  assert.equal(isArticleUrl(c, 'https://journal.example.org/about'), false);
  assert.equal(urlAllowedByConfig(c, 'https://other-host.example.net/articles/1'), false);
  assert.equal(urlAllowedByConfig(c, 'ftp://journal.example.org/articles/1'), false);
});

test('site harvest: sitemap discovery from robots.txt, other hosts ignored, disallowed pages skipped', async () => {
  const robots = 'User-agent: *\nDisallow: /articles/43\nSitemap: https://journal.example.org/sitemap-index.xml\n';
  const { http, fetch } = testHttp([
    ['https://journal.example.org/robots.txt', { status: 200, body: robots, headers: { 'content-type': 'text/plain' } }],
    ['sitemap-index.xml', xml(fixture('sitemap-index.xml'))],
    ['sitemap-articles.xml', xml(fixture('sitemap-articles.xml'))],
    ['/articles/42', html(fixture('article-jsonld.html'))],
  ]);
  const errors = [];
  const site = { id: 'ex', name: 'Example', baseUrl: 'https://journal.example.org/', hosts: ['journal.example.org'], allowedPaths: ['/articles/'], articleUrlPattern: '^/articles/\\d+$', discovery: 'sitemap', maxPages: 10, oa: true, fulltext: 'none' };
  const items = await collect(siteHarvest({ http, opts: {}, env: {}, log: () => {}, registry: emptyRegistry(), site, error: (e) => errors.push(e.type) }));
  const recs = items.filter((i) => i.record);
  assert.equal(recs.length, 1);
  assert.equal(recs[0].record.title, 'Working memory training and reading comprehension in primary school');
  assert.ok(errors.includes('robots'), 'article 43 is disallowed by robots.txt');
  assert.equal(fetch.calls.filter((c) => c.url.includes('other-host')).length, 0);
});

test('a disabled site config is skipped unless forced', async () => {
  const { http } = testHttp([]);
  const items = await collect(siteHarvest({ http, opts: {}, env: {}, log: () => {}, registry: emptyRegistry(), site: { id: 'x', enabled: false, baseUrl: 'https://x.org/', hosts: ['x.org'], allowedPaths: ['/'] }, error: () => {} }));
  assert.equal(items[0].skippedSource, 'site:x');
});
