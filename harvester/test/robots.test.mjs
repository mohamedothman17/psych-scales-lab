import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRobots, selectGroup, isAllowed, policyFromStatus, RobotsCache, productToken } from '../lib/robots.mjs';
import { USER_AGENT } from '../lib/http.mjs';
import { fixture } from './helpers.mjs';

const allow = (txt, url, ua = USER_AGENT) => isAllowed(selectGroup(parseRobots(txt), ua), url).allowed;

test('product token comes from the User-Agent', () => {
  assert.equal(productToken(USER_AGENT), 'osmo-harvester');
});

test('DOAJ robots.txt: API search allowed, website search and query routes disallowed, sitemaps read', () => {
  const t = fixture('robots-doaj.txt');
  const p = parseRobots(t);
  assert.ok(p.sitemaps.length >= 3);
  assert.equal(allow(t, 'https://doaj.org/api/search/articles/psychology?pageSize=50'), true);
  assert.equal(allow(t, 'https://doaj.org/search/articles?ref=x'), false);
  assert.equal(allow(t, 'https://doaj.org/query/journal/_search'), false);
  assert.equal(allow(t, 'https://doaj.org/toc/1110-2411'), true);
});

test('EBI robots.txt: Crawl-delay for the * group, wildcard rules, other agents ignored', () => {
  const t = fixture('robots-ebi.txt');
  const g = selectGroup(parseRobots(t), USER_AGENT);
  assert.equal(g.crawlDelay, 10);
  assert.equal(g.matchedAgent, '*');
  assert.equal(allow(t, 'https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=x'), true);
  assert.equal(allow(t, 'https://www.ebi.ac.uk/cgi-bin/tool?x=1'), false);
  assert.equal(allow(t, 'https://www.ebi.ac.uk/cgi-bin/tool'), true);
  assert.equal(allow(t, 'https://www.ebi.ac.uk/data/my-private-area/x'), false);
  assert.equal(allow(t, 'https://www.ebi.ac.uk/~user/'), false);
  // Sogou's "Disallow: /" does not apply to us
  assert.equal(allow(t, 'https://www.ebi.ac.uk/ena/'), true);
  assert.equal(allow(t, 'https://www.ebi.ac.uk/ena/', 'Sogou web spider/4.0'), false);
});

test('a group naming our product token wins over *, and duplicate groups merge', () => {
  const t = `User-agent: *\nDisallow: /\n\nUser-agent: OSMO-Harvester\nDisallow: /private\nCrawl-delay: 5\n\nUser-agent: osmo-harvester\nDisallow: /tmp\n`;
  assert.equal(allow(t, 'https://x.org/articles/1'), true);
  assert.equal(allow(t, 'https://x.org/private/1'), false);
  assert.equal(allow(t, 'https://x.org/tmp/a'), false);
  assert.equal(selectGroup(parseRobots(t), USER_AGENT).crawlDelay, 5);
});

test('consecutive user-agent lines share one group; rules before any group are ignored', () => {
  const t = `Disallow: /nothing\nUser-agent: a\nUser-agent: OSMO-Harvester\nDisallow: /x\n`;
  assert.equal(allow(t, 'https://x.org/x/1'), false);
  assert.equal(allow(t, 'https://x.org/nothing'), true);
});

test('longest match wins, Allow wins ties, $ anchors, * matches any run', () => {
  const t = `User-agent: *\nDisallow: /a\nAllow: /a/b\nDisallow: /*.pdf$\nAllow: /tie\nDisallow: /tie\nDisallow: /p*q\n`;
  assert.equal(allow(t, 'https://x.org/a/c'), false);
  assert.equal(allow(t, 'https://x.org/a/b/c'), true);
  assert.equal(allow(t, 'https://x.org/files/x.pdf'), false);
  assert.equal(allow(t, 'https://x.org/files/x.pdf?download=1'), true);
  assert.equal(allow(t, 'https://x.org/tie'), true);
  assert.equal(allow(t, 'https://x.org/p123q'), false);
  assert.equal(allow(t, 'https://x.org/robots.txt'), true);
});

test('empty Disallow allows all; comments and CRLF handled; percent-encoding compared consistently', () => {
  assert.equal(allow('User-agent: *\r\nDisallow:\r\n', 'https://x.org/anything'), true);
  const t = 'User-agent: * # all\nDisallow: /مقالات # Arabic path\n';
  assert.equal(allow(t, 'https://x.org/%D9%85%D9%82%D8%A7%D9%84%D8%A7%D8%AA/1'), false);
  assert.equal(allow(t, 'https://x.org/مقالات/1'), false);
});

test('status policy: 404 allows all, 401/403 block, 5xx and 429 mean unreachable (disallow all)', () => {
  const g = (st) => selectGroup(policyFromStatus(st, '').parsed, USER_AGENT);
  assert.equal(isAllowed(g(404), 'https://x.org/a').allowed, true);
  assert.equal(isAllowed(g(403), 'https://x.org/a').allowed, false);
  assert.equal(policyFromStatus(403, '').kind, 'blocked');
  assert.equal(isAllowed(g(503), 'https://x.org/a').allowed, false);
  assert.equal(isAllowed(g(429), 'https://x.org/a').allowed, false);
});

test('RobotsCache fetches once per origin, refreshes after the TTL and treats errors as disallow', async () => {
  let n = 0;
  let now = 0;
  const cache = new RobotsCache({ userAgent: USER_AGENT, ttlMs: 1000, now: () => now, fetchRobots: async (u) => { n++; if (u.includes('down')) throw new Error('ECONNRESET'); return { status: 200, text: 'User-agent: *\nDisallow: /x' }; } });
  assert.equal((await cache.check('https://a.org/x/1')).allowed, false);
  assert.equal((await cache.check('https://a.org/y')).allowed, true);
  assert.equal(n, 1);
  now = 2000;
  await cache.check('https://a.org/y');
  assert.equal(n, 2);
  const down = await cache.check('https://down.org/anything');
  assert.equal(down.allowed, false);
  assert.equal(down.kind, 'unreachable');
});
