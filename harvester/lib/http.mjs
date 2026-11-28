// Polite HTTP client: identifies itself, checks robots.txt for every URL (redirect hops included),
// spaces requests per host, retries 429/503/5xx and transient network errors with exponential
// backoff (honouring Retry-After), enforces a timeout and a maximum response size, and stops
// using a host for the rest of the run when it blocks us (403 from a site, challenge pages).
// It never sends cookies or credentials other than the API keys an adapter passes explicitly.

import { RateLimiter, parseRetryAfter, sleep } from './ratelimit.mjs';
import { RobotsCache } from './robots.mjs';

export const USER_AGENT = 'OSMO-Harvester/0.1 (+https://mohamedothman17.github.io/psych-scales-lab/hub/)';

export class HarvestError extends Error {
  constructor(type, message, extra = {}) {
    super(message);
    this.type = type;
    Object.assign(this, extra);
  }
}

const CHALLENGE_RE = /(cf-chl-|challenge-platform|g-recaptcha|h-captcha|hcaptcha\.com|<title>\s*(just a moment|attention required|access denied|security check)|captcha)/i;

export function classifyNetworkError(e) {
  const msgs = [];
  let c = e;
  for (let i = 0; c && i < 6; i++) { msgs.push(String(c.code || '') + ' ' + String(c.message || '')); c = c.cause; }
  const all = msgs.join(' | ');
  if (/Proxy response \((403|407)\)/.test(all)) return 'proxy-blocked';
  if (/ECONNRESET|socket hang up|UND_ERR_SOCKET/.test(all)) return 'conn-reset';
  if (/ENOTFOUND|EAI_AGAIN/.test(all)) return 'dns';
  if (/ECONNREFUSED/.test(all)) return 'conn-refused';
  if (/TimeoutError|ETIMEDOUT|UND_ERR_CONNECT_TIMEOUT|UND_ERR_HEADERS_TIMEOUT|UND_ERR_BODY_TIMEOUT|aborted due to timeout/i.test(all)) return 'timeout';
  if (/certificate|SSL|TLS/i.test(all)) return 'tls';
  return 'network';
}

function charsetOf(contentType, head) {
  const m = /charset=["']?([\w-]+)/i.exec(contentType || '');
  if (m) return m[1].toLowerCase();
  const h = /<meta[^>]+charset=["']?([\w-]+)/i.exec(head || '') || /<\?xml[^>]+encoding=["']([\w-]+)/i.exec(head || '');
  return h ? h[1].toLowerCase() : 'utf-8';
}

export function decodeBody(buf, contentType) {
  const head = Buffer.from(buf.subarray(0, 2048)).toString('latin1');
  let cs = charsetOf(contentType, head);
  try { return new TextDecoder(cs).decode(buf); } catch { return new TextDecoder('utf-8').decode(buf); }
}

async function readCapped(res, maxBytes) {
  const len = Number(res.headers.get('content-length'));
  if (Number.isFinite(len) && len > maxBytes) {
    try { await res.body?.cancel(); } catch {}
    throw new HarvestError('too-large', `response of ${len} bytes exceeds limit ${maxBytes}`);
  }
  if (!res.body) return Buffer.alloc(0);
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      try { await reader.cancel(); } catch {}
      throw new HarvestError('too-large', `response exceeded limit ${maxBytes} bytes`);
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks.map((c) => Buffer.from(c)));
}

export function createHttp(opts = {}) {
  const userAgent = opts.userAgent || USER_AGENT;
  const fetchImpl = opts.fetchImpl || globalThis.fetch;
  const limiter = opts.limiter || new RateLimiter({ defaultIntervalMs: opts.defaultIntervalMs ?? 3000, hostIntervals: opts.hostIntervals || {} });
  const timeoutMs = opts.timeoutMs ?? 30000;
  const maxBytesDefault = opts.maxBytes ?? 20 * 1024 * 1024;
  const retriesDefault = opts.retries ?? 4;
  const backoffBaseMs = opts.backoffBaseMs ?? 2000;
  const maxWaitMs = opts.maxWaitMs ?? 10 * 60 * 1000;
  const maxCrawlDelaySec = opts.maxCrawlDelaySec ?? 60;
  const sleepFn = opts.sleepFn || sleep;
  const log = opts.log || (() => {});
  const stats = opts.stats || { requests: 0, bytes: 0, byHost: {}, robotsSkipped: 0, errors: {} };
  const blockedHosts = new Map(); // host -> reason

  async function rawFetch(url, { headers = {}, method = 'GET', body, timeout = timeoutMs } = {}) {
    const host = new URL(url).host;
    await limiter.acquire(host);
    stats.requests += 1;
    stats.byHost[host] = (stats.byHost[host] || 0) + 1;
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(new HarvestError('timeout', `timed out after ${timeout} ms`)), timeout);
    try {
      const res = await fetchImpl(url, {
        method,
        body,
        redirect: 'manual',
        headers: { 'User-Agent': userAgent, 'Accept-Language': 'ar,en;q=0.8', ...headers },
        signal: ac.signal,
      });
      return { res, timer, ac };
    } catch (e) {
      clearTimeout(timer);
      if (e instanceof HarvestError) throw e;
      if (ac.signal.aborted) throw new HarvestError('timeout', `timed out after ${timeout} ms`, { url });
      throw new HarvestError(classifyNetworkError(e), `${classifyNetworkError(e)}: ${e.message}`, { url });
    }
  }

  // robots.txt is fetched with the same identification and rate limits but without a robots check.
  async function fetchRobots(robotsUrl) {
    let url = robotsUrl;
    for (let hop = 0; hop < 5; hop++) {
      const { res, timer } = await rawFetch(url, { headers: { Accept: 'text/plain,*/*;q=0.5' }, timeout: Math.min(timeoutMs, 20000) });
      try {
        if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
          url = new URL(res.headers.get('location'), url).href;
          try { await res.body?.cancel(); } catch {}
          continue;
        }
        const buf = res.status >= 200 && res.status < 300 ? await readCapped(res, 512 * 1024).catch(() => Buffer.alloc(0)) : Buffer.alloc(0);
        if (!(res.status >= 200 && res.status < 300)) { try { await res.body?.cancel(); } catch {} }
        return { status: res.status, text: decodeBody(buf, res.headers.get('content-type')) };
      } finally { clearTimeout(timer); }
    }
    return { status: 500, text: '' };
  }

  const robots = opts.robots || new RobotsCache({ fetchRobots, userAgent });

  function bump(type) { stats.errors[type] = (stats.errors[type] || 0) + 1; }

  async function request(url, o = {}) {
    const maxBytes = o.maxBytes ?? maxBytesDefault;
    const retries = o.retries ?? retriesDefault;
    const useRobots = o.robots !== false;
    let current = url;
    for (let hop = 0; hop <= 5; hop++) {
      const host = new URL(current).host;
      if (blockedHosts.has(host)) throw new HarvestError('host-blocked', `host ${host} blocked earlier in this run: ${blockedHosts.get(host)}`, { url: current });
      if (useRobots) {
        const r = await robots.check(current);
        if (r.crawlDelay != null) {
          if (r.crawlDelay > maxCrawlDelaySec) {
            blockedHosts.set(host, `Crawl-delay ${r.crawlDelay}s is above our ${maxCrawlDelaySec}s ceiling; skipping host instead of ignoring it`);
            throw new HarvestError('crawl-delay-too-long', blockedHosts.get(host), { url: current });
          }
          limiter.setCrawlDelay(host, r.crawlDelay);
        }
        if (!r.allowed) {
          // 'robots': the site's robots.txt disallows the URL. 'robots-unreachable': robots.txt could not be
          // fetched (network error, 5xx, 429) or was refused (401/403), so RFC 9309 says assume full disallow.
          // When robots.txt could not be fetched because the host itself is unreachable (proxy refusal,
          // connection reset, DNS), report that cause rather than a robots problem.
          const netCause = r.kind === 'unreachable' && ['proxy-blocked', 'conn-reset', 'dns', 'conn-refused', 'tls', 'timeout', 'network'].includes(r.errorType);
          const t = r.kind === 'parsed' ? 'robots' : netCause ? r.errorType : 'robots-unreachable';
          if (t === 'robots') stats.robotsSkipped += 1;
          bump(t);
          const why = r.kind === 'parsed' ? `robots.txt disallows ${current}${r.rule ? ' by ' + r.rule : ''}`
            : netCause ? `${host} unreachable (${r.error}); nothing fetched`
            : `robots.txt ${r.kind}${r.status ? ' (HTTP ' + r.status + ')' : ''}, so ${current} is treated as disallowed`;
          throw new HarvestError(t, why, { url: current, robotsKind: r.kind });
        }
      }
      let attempt = 0;
      for (;;) {
        let res, timer;
        try {
          ({ res, timer } = await rawFetch(current, { headers: { Accept: o.accept || '*/*', ...(o.headers || {}) }, method: o.method, body: o.body, timeout: o.timeoutMs }));
        } catch (e) {
          const retryable = ['timeout', 'conn-reset', 'network'].includes(e.type);
          if (retryable && attempt < retries) {
            const d = limiter.penalize(host, 0, backoffBaseMs);
            log(`  ${e.type} on ${host}, retry ${attempt + 1}/${retries} in ${Math.round(d / 1000)}s`);
            attempt += 1;
            continue;
          }
          bump(e.type);
          throw e;
        }
        try {
          const st = res.status;
          if (st >= 300 && st < 400 && res.headers.get('location')) {
            try { await res.body?.cancel(); } catch {}
            current = new URL(res.headers.get('location'), current).href;
            break; // next hop, with its own robots check
          }
          if (st === 429 || st === 503 || st === 502 || st === 504 || st === 500) {
            try { await res.body?.cancel(); } catch {}
            const ra = parseRetryAfter(res.headers.get('retry-after'));
            if (ra != null && ra > maxWaitMs) {
              bump('rate-limited');
              throw new HarvestError('rate-limited', `${host} asked us to wait ${Math.round(ra / 1000)}s (Retry-After); stopping this source`, { url: current, status: st, retryAfterMs: ra });
            }
            if (attempt >= retries) {
              const t = st === 429 ? 'rate-limited' : 'http-5xx';
              bump(t);
              throw new HarvestError(t, `HTTP ${st} from ${host} after ${retries} retries`, { url: current, status: st });
            }
            const d = limiter.penalize(host, ra, backoffBaseMs);
            log(`  HTTP ${st} from ${host}, backing off ${Math.round(d / 1000)}s (retry ${attempt + 1}/${retries})`);
            attempt += 1;
            continue;
          }
          if (st >= 400) {
            const errBody = await readCapped(res, 64 * 1024).then((b) => decodeBody(b, res.headers.get('content-type'))).catch(() => '');
            if (o.allowStatus && o.allowStatus.includes(st)) {
              return { status: st, url: current, headers: res.headers, text: errBody, bytes: errBody.length };
            }
            if ((st === 403 || st === 401) && !o.api) blockedHosts.set(host, `HTTP ${st}`);
            const t = st === 404 || st === 410 ? 'not-found' : st === 401 || st === 403 ? 'forbidden' : 'http-4xx';
            bump(t);
            throw new HarvestError(t, `HTTP ${st} for ${current}`, { url: current, status: st, body: errBody.slice(0, 500) });
          }
          const buf = await readCapped(res, maxBytes).catch((e) => { bump(e.type || 'network'); throw e; });
          stats.bytes += buf.length;
          limiter.succeed(host);
          const ctype = res.headers.get('content-type') || '';
          const out = { status: st, url: current, headers: res.headers, contentType: ctype, bytes: buf.length };
          if (o.as === 'buffer') { out.buffer = buf; return out; }
          out.text = decodeBody(buf, ctype);
          if (!o.api && /html/i.test(ctype) && CHALLENGE_RE.test(out.text.slice(0, 20000)) && !/citation_title/i.test(out.text.slice(0, 50000))) {
            blockedHosts.set(host, 'challenge or captcha page');
            bump('challenge');
            throw new HarvestError('challenge', `${host} served a challenge/captcha page; we do not solve or bypass these`, { url: current });
          }
          if (o.as === 'json') {
            try { out.json = JSON.parse(out.text); } catch (e) { bump('bad-json'); throw new HarvestError('bad-json', `invalid JSON from ${current}`, { url: current }); }
          }
          return out;
        } finally { clearTimeout(timer); }
      }
    }
    bump('too-many-redirects');
    throw new HarvestError('too-many-redirects', `more than 5 redirects from ${url}`, { url });
  }

  return {
    userAgent,
    limiter,
    robots,
    stats,
    blockedHosts,
    get: (url, o) => request(url, o),
    getJson: (url, o = {}) => request(url, { ...o, as: 'json', accept: o.accept || 'application/json' }),
    getText: (url, o = {}) => request(url, { ...o, as: 'text' }),
    getBuffer: (url, o = {}) => request(url, { ...o, as: 'buffer' }),
    robotsCheck: (url) => robots.check(url),
    sleep: sleepFn,
  };
}
