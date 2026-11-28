// Per-host rate limiter. Requests to one host are serialised and spaced by at least
// max(default interval, host override, robots Crawl-delay). A 429/503 or Retry-After pushes the
// host's next slot further out; repeated penalties grow exponentially.

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class RateLimiter {
  constructor({ defaultIntervalMs = 3000, hostIntervals = {}, now = () => Date.now(), sleepFn = sleep } = {}) {
    this.defaultIntervalMs = defaultIntervalMs;
    this.hostIntervals = { ...hostIntervals };
    this.now = now;
    this.sleep = sleepFn;
    this.hosts = new Map(); // host -> { next, chain, crawlDelayMs, strikes }
  }

  state(host) {
    let s = this.hosts.get(host);
    if (!s) { s = { next: 0, chain: Promise.resolve(), crawlDelayMs: 0, strikes: 0 }; this.hosts.set(host, s); }
    return s;
  }

  intervalFor(host) {
    const s = this.state(host);
    const own = this.hostIntervals[host];
    return Math.max(own != null ? own : this.defaultIntervalMs, s.crawlDelayMs);
  }

  setCrawlDelay(host, seconds) {
    if (seconds == null || !Number.isFinite(seconds)) return;
    // A very large Crawl-delay is honoured as written; callers decide whether to skip such hosts.
    this.state(host).crawlDelayMs = Math.max(0, seconds * 1000);
  }

  // Wait for this host's next slot. Resolves when the caller may send its request.
  acquire(host) {
    const s = this.state(host);
    const run = s.chain.then(async () => {
      const wait = s.next - this.now();
      if (wait > 0) await this.sleep(wait);
      s.next = this.now() + this.intervalFor(host);
    });
    s.chain = run.catch(() => {});
    return run;
  }

  // Server asked us to slow down. retryAfterMs comes from Retry-After when present.
  penalize(host, retryAfterMs, baseMs = 2000, capMs = 15 * 60 * 1000) {
    const s = this.state(host);
    s.strikes += 1;
    const backoff = Math.min(capMs, baseMs * 2 ** (s.strikes - 1));
    const delay = Math.max(retryAfterMs || 0, backoff);
    s.next = Math.max(s.next, this.now() + delay);
    return delay;
  }

  succeed(host) { this.state(host).strikes = 0; }
}

// Parse Retry-After: either delta-seconds or an HTTP date. Returns milliseconds or null.
export function parseRetryAfter(v, now = Date.now()) {
  if (v == null || v === '') return null;
  const s = String(v).trim();
  if (/^\d+$/.test(s)) return Number(s) * 1000;
  const t = Date.parse(s);
  return Number.isFinite(t) ? Math.max(0, t - now) : null;
}
