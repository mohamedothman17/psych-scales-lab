import test from 'node:test';
import assert from 'node:assert/strict';
import { RateLimiter, parseRetryAfter } from '../lib/ratelimit.mjs';
import { USER_AGENT, classifyNetworkError } from '../lib/http.mjs';
import { testHttp, json, html } from './helpers.mjs';

function fakeLimiter(interval = 3000) {
  const clock = { t: 0 };
  const lim = new RateLimiter({ defaultIntervalMs: interval, now: () => clock.t, sleepFn: async (ms) => { clock.t += ms; } });
  return { lim, clock };
}

test('requests to one host are spaced by the default interval; other hosts are independent', async () => {
  const { lim, clock } = fakeLimiter(3000);
  const starts = [];
  for (let i = 0; i < 3; i++) { await lim.acquire('a.org'); starts.push(clock.t); }
  assert.deepEqual(starts, [0, 3000, 6000]);
  await lim.acquire('b.org');
  assert.equal(clock.t, 6000);
});

test('Crawl-delay raises the interval above the default', async () => {
  const { lim, clock } = fakeLimiter(3000);
  lim.setCrawlDelay('www.ebi.ac.uk', 10);
  await lim.acquire('www.ebi.ac.uk');
  await lim.acquire('www.ebi.ac.uk');
  assert.equal(clock.t, 10000);
});

test('concurrent callers for one host are serialised', async () => {
  const { lim, clock } = fakeLimiter(1000);
  const times = [];
  await Promise.all([1, 2, 3].map(async () => { await lim.acquire('h'); times.push(clock.t); }));
  assert.deepEqual(times, [0, 1000, 2000]);
});

test('penalties honour Retry-After and grow exponentially', async () => {
  const { lim } = fakeLimiter(0);
  assert.equal(lim.penalize('h', 0, 1000), 1000);
  assert.equal(lim.penalize('h', 0, 1000), 2000);
  assert.equal(lim.penalize('h', 0, 1000), 4000);
  assert.equal(lim.penalize('h', 30000, 1000), 30000);
  lim.succeed('h');
  assert.equal(lim.penalize('h', 0, 1000), 1000);
});

test('Retry-After parsing: seconds and HTTP dates', () => {
  assert.equal(parseRetryAfter('120'), 120000);
  const now = Date.parse('2026-11-28T10:00:00Z');
  assert.equal(parseRetryAfter('Sat, 28 Nov 2026 10:00:30 GMT', now), 30000);
  assert.equal(parseRetryAfter('junk'), null);
});

test('client sends our User-Agent and retries 429 after Retry-After, then succeeds', async () => {
  let n = 0;
  const { http, fetch, clock } = testHttp([['/api/x', () => (++n < 3 ? { status: 429, body: '', headers: { 'retry-after': '7' } } : json({ ok: true }))]]);
  const r = await http.getJson('https://api.example.org/api/x', { api: true });
  assert.equal(r.json.ok, true);
  assert.equal(n, 3);
  const page = fetch.calls.find((c) => c.url.includes('/api/x'));
  assert.equal(page.init.headers['User-Agent'], USER_AGENT);
  assert.ok(clock.slept.some((ms) => ms >= 7000), 'waited at least Retry-After');
});

test('503 retries with exponential backoff and then gives up with http-5xx', async () => {
  const { http, clock } = testHttp([['/x', { status: 503 }]], { retries: 3, backoffBaseMs: 1000 });
  await assert.rejects(http.getText('https://s.org/x'), (e) => e.type === 'http-5xx');
  const waits = clock.slept.filter((ms) => ms >= 1000);
  assert.deepEqual(waits, [1000, 2000, 4000]);
});

test('a Retry-After longer than the ceiling stops the source instead of hammering', async () => {
  const { http } = testHttp([['/x', { status: 429, headers: { 'retry-after': '86400' } }]], { maxWaitMs: 600000 });
  await assert.rejects(http.getText('https://s.org/x'), (e) => e.type === 'rate-limited');
});

test('responses above the size limit are refused', async () => {
  const big = 'x'.repeat(5000);
  const { http } = testHttp([['/big', { status: 200, body: big, headers: { 'content-type': 'text/plain' } }]], { maxBytes: 1000 });
  await assert.rejects(http.getText('https://s.org/big'), (e) => e.type === 'too-large');
});

test('robots.txt disallow: the page is never requested', async () => {
  const { http, fetch } = testHttp([], { robots: 'User-agent: *\nDisallow: /private' });
  await assert.rejects(http.getText('https://s.org/private/a'), (e) => e.type === 'robots');
  assert.equal(fetch.calls.filter((c) => !c.url.endsWith('robots.txt')).length, 0);
  assert.equal(http.stats.robotsSkipped, 1);
});

test('unreachable robots.txt means full disallow (RFC 9309)', async () => {
  const { http } = testHttp([['/robots.txt', { status: 500 }]]);
  await assert.rejects(http.getText('https://s.org/a'), (e) => e.type === 'robots-unreachable');
});

test('redirects are followed hop by hop, each hop checked against robots.txt', async () => {
  const { http } = testHttp([
    ['https://s.org/start', { status: 301, headers: { location: '/private/target' } }],
  ], { robots: 'User-agent: *\nDisallow: /private' });
  await assert.rejects(http.getText('https://s.org/start'), (e) => e.type === 'robots' && e.url.endsWith('/private/target'));
});

test('a 403 from a website blocks that host for the rest of the run', async () => {
  const { http, fetch } = testHttp([['/a', { status: 403 }], ['/b', html('<p>ok</p>')]]);
  await assert.rejects(http.getText('https://s.org/a'), (e) => e.type === 'forbidden');
  await assert.rejects(http.getText('https://s.org/b'), (e) => e.type === 'host-blocked');
  assert.equal(fetch.calls.filter((c) => c.url.endsWith('/b')).length, 0);
});

test('challenge/captcha pages are detected and not worked around', async () => {
  const { http } = testHttp([['/a', html('<html><head><title>Just a moment...</title></head><body><div id="cf-chl-widget"></div></body></html>')]]);
  await assert.rejects(http.getText('https://s.org/a'), (e) => e.type === 'challenge');
  await assert.rejects(http.getText('https://s.org/other'), (e) => e.type === 'host-blocked');
});

test('a huge Crawl-delay makes us skip the host instead of ignoring the delay', async () => {
  const { http } = testHttp([], { robots: 'User-agent: *\nCrawl-delay: 3600' });
  await assert.rejects(http.getText('https://slow.org/a'), (e) => e.type === 'crawl-delay-too-long');
});

test('timeouts are reported as timeouts', async () => {
  const { http } = testHttp([['/slow', (u, init) => new Promise((_, rej) => init.signal.addEventListener('abort', () => rej(init.signal.reason)))]], { timeoutMs: 50, retries: 0 });
  await assert.rejects(http.getText('https://s.org/slow', { robots: false }), (e) => e.type === 'timeout');
});

test('network error classification includes proxy refusals and resets', () => {
  const proxy = new TypeError('fetch failed', { cause: new Error('Request was cancelled.', { cause: Object.assign(new Error('Proxy response (403) !== 200 when HTTP Tunneling'), { code: 'UND_ERR_ABORTED' }) }) });
  assert.equal(classifyNetworkError(proxy), 'proxy-blocked');
  const reset = new TypeError('fetch failed', { cause: Object.assign(new Error('read ECONNRESET'), { code: 'ECONNRESET' }) });
  assert.equal(classifyNetworkError(reset), 'conn-reset');
});

test('a host that resets connections is reported as conn-reset, not as a robots problem', async () => {
  const reset = () => { throw new TypeError('fetch failed', { cause: Object.assign(new Error('read ECONNRESET'), { code: 'ECONNRESET' }) }); };
  const { http } = testHttp([['/robots.txt', reset]]);
  await assert.rejects(http.getText('https://journals.example.eg/'), (e) => e.type === 'conn-reset' && /unreachable/.test(e.message));
});
