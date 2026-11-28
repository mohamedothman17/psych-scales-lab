import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHttp } from '../lib/http.mjs';
import { RateLimiter } from '../lib/ratelimit.mjs';

export function fixture(name) {
  return fs.readFileSync(new URL('./fixtures/' + name, import.meta.url), 'utf8');
}

export function tmpDir(prefix = 'osmo-h-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function matches(m, url) {
  if (typeof m === 'function') return m(url);
  if (m instanceof RegExp) return m.test(url);
  return url.includes(m);
}

// routes: [[matcher, handler]] where handler(url, init, calls) returns a Response or {status, body, headers}.
export function mockFetch(routes, { robots = null } = {}) {
  const calls = [];
  const f = async (url, init = {}) => {
    calls.push({ url, init });
    if (url.endsWith('/robots.txt') && !routes.some(([m]) => matches(m, url))) {
      return robots == null ? new Response('', { status: 404 }) : new Response(robots, { status: 200, headers: { 'content-type': 'text/plain' } });
    }
    for (const [m, h] of routes) {
      if (!matches(m, url)) continue;
      const r = await (typeof h === 'function' ? h(url, init, calls) : h);
      if (r instanceof Response) return r;
      return new Response(r.body ?? '', { status: r.status ?? 200, headers: r.headers ?? { 'content-type': 'application/json' } });
    }
    return new Response('not found', { status: 404 });
  };
  f.calls = calls;
  return f;
}

// HTTP client with a fake clock so rate limits and backoff cost no real time.
export function testHttp(routes, opts = {}) {
  const clock = { t: 0, slept: [] };
  const limiter = new RateLimiter({
    defaultIntervalMs: opts.interval ?? 0,
    hostIntervals: opts.hostIntervals || {},
    now: () => clock.t,
    sleepFn: async (ms) => { clock.slept.push(ms); clock.t += ms; },
  });
  const fetchImpl = mockFetch(routes, { robots: opts.robots ?? null });
  const http = createHttp({ fetchImpl, limiter, backoffBaseMs: opts.backoffBaseMs ?? 1000, retries: opts.retries ?? 3, maxBytes: opts.maxBytes, timeoutMs: opts.timeoutMs ?? 5000, maxWaitMs: opts.maxWaitMs });
  return { http, fetch: fetchImpl, clock, limiter };
}

export const json = (obj, status = 200, headers = {}) => ({ status, body: JSON.stringify(obj), headers: { 'content-type': 'application/json', ...headers } });
export const xml = (text, status = 200) => ({ status, body: text, headers: { 'content-type': 'text/xml; charset=utf-8' } });
export const html = (text, status = 200) => ({ status, body: text, headers: { 'content-type': 'text/html; charset=utf-8' } });

export async function collect(gen) {
  const out = [];
  for await (const x of gen) out.push(x);
  return out;
}
