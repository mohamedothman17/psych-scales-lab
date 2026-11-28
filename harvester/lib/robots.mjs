// robots.txt parser and matcher following RFC 9309, plus the common Crawl-delay extension.
// - Groups start with one or more user-agent lines; rules that follow belong to that group.
// - The group for our product token is used; several matching groups are merged; otherwise the '*' group.
// - Allow/Disallow patterns support '*' (any sequence) and a trailing '$' (end of URL).
// - The longest matching pattern wins; on a tie, Allow wins.
// - /robots.txt itself is always allowed.

export const MAX_ROBOTS_BYTES = 512 * 1024;

export function parseRobots(text) {
  const groups = [];
  const sitemaps = [];
  let cur = null;
  let lastWasAgent = false;
  const body = String(text || '').slice(0, MAX_ROBOTS_BYTES).replace(/^﻿/, '');
  for (const rawLine of body.split(/\r\n|\r|\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) continue;
    const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const val = m[2].trim();
    if (key === 'user-agent' || key === 'useragent') {
      if (!cur || !lastWasAgent) { cur = { agents: [], rules: [], crawlDelay: null }; groups.push(cur); }
      cur.agents.push(val.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    if (key === 'sitemap') { if (val) sitemaps.push(val); continue; }
    lastWasAgent = false;
    if (!cur) continue; // rules before any user-agent line are ignored
    if (key === 'allow' || key === 'disallow') {
      if (key === 'disallow' && val === '') continue; // empty Disallow allows everything
      cur.rules.push({ allow: key === 'allow', pattern: normalisePattern(val) });
    } else if (key === 'crawl-delay') {
      const n = Number(val);
      if (Number.isFinite(n) && n >= 0) cur.crawlDelay = n;
    }
  }
  return { groups, sitemaps };
}

function normalisePattern(p) {
  let s = p;
  if (!s.startsWith('/') && !s.startsWith('*')) s = '/' + s;
  return encodePath(s);
}

// Percent-encode characters that are not already encoded so patterns and paths compare the same way.
function encodePath(s) {
  return s.replace(/%[0-9a-fA-F]{2}|[^A-Za-z0-9\-._~!$&'()*+,;=:@/?%]/g, (c) => {
    if (c.length === 3 && c[0] === '%') return c.toUpperCase();
    return Array.from(new TextEncoder().encode(c)).map((b) => '%' + b.toString(16).toUpperCase().padStart(2, '0')).join('');
  });
}

// Product token (RFC 9309: letters, '_' and '-'): the leading run of the User-Agent, e.g. "OSMO-Harvester".
export function productToken(userAgent) {
  const m = /^[A-Za-z_-]+/.exec(String(userAgent || '').trim());
  return m ? m[0].toLowerCase() : '';
}

export function selectGroup(parsed, userAgent) {
  const token = productToken(userAgent);
  const exact = parsed.groups.filter((g) => g.agents.some((a) => a !== '*' && a === token));
  const chosen = exact.length ? exact : parsed.groups.filter((g) => g.agents.includes('*'));
  if (!chosen.length) return { rules: [], crawlDelay: null, matchedAgent: null };
  const delays = chosen.map((g) => g.crawlDelay).filter((d) => d != null);
  return {
    rules: chosen.flatMap((g) => g.rules),
    crawlDelay: delays.length ? Math.max(...delays) : null,
    matchedAgent: exact.length ? token : '*',
  };
}

function patternToRegExp(pattern) {
  let p = pattern;
  let anchored = false;
  if (p.endsWith('$')) { anchored = true; p = p.slice(0, -1); }
  const re = p.split('*').map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*');
  return new RegExp('^' + re + (anchored ? '$' : ''));
}

export function pathOf(url) {
  const u = new URL(url);
  return encodePath((u.pathname || '/') + (u.search || ''));
}

export function isAllowed(group, url) {
  const path = pathOf(url);
  if (path === '/robots.txt') return { allowed: true, rule: null };
  let best = null;
  for (const r of group.rules) {
    if (!r.pattern) continue;
    if (!patternToRegExp(r.pattern).test(path)) continue;
    const len = r.pattern.length;
    if (!best || len > best.len || (len === best.len && r.allow && !best.allow)) best = { len, allow: r.allow, pattern: r.pattern };
  }
  return { allowed: best ? best.allow : true, rule: best ? (best.allow ? 'Allow: ' : 'Disallow: ') + best.pattern : null };
}

// Policy for a robots.txt fetch outcome (RFC 9309 section 2.3.1):
// 2xx parse; 4xx "unavailable" means allow all, except 401/403 which we treat as a block (we never work around one);
// 429, 5xx and network failures mean "unreachable", so everything is disallowed for now.
export function policyFromStatus(status, text) {
  if (status >= 200 && status < 300) return { kind: 'parsed', parsed: parseRobots(text) };
  if (status === 401 || status === 403) return { kind: 'blocked', parsed: { groups: [{ agents: ['*'], rules: [{ allow: false, pattern: '/' }], crawlDelay: null }], sitemaps: [] } };
  if (status >= 400 && status < 500 && status !== 429) return { kind: 'unavailable', parsed: { groups: [], sitemaps: [] } };
  return { kind: 'unreachable', parsed: { groups: [{ agents: ['*'], rules: [{ allow: false, pattern: '/' }], crawlDelay: null }], sitemaps: [] } };
}

// Cache of robots policies per origin, refreshed after 24 hours.
export class RobotsCache {
  constructor({ fetchRobots, userAgent, ttlMs = 24 * 3600 * 1000, now = () => Date.now() }) {
    this.fetchRobots = fetchRobots; // async (robotsUrl) => { status, text }
    this.userAgent = userAgent;
    this.ttlMs = ttlMs;
    this.now = now;
    this.map = new Map();
  }

  async policy(url) {
    const origin = new URL(url).origin;
    const hit = this.map.get(origin);
    if (hit && this.now() - hit.at < this.ttlMs) return hit;
    let entry;
    try {
      const { status, text } = await this.fetchRobots(origin + '/robots.txt');
      const p = policyFromStatus(status, text);
      entry = { at: this.now(), status, kind: p.kind, parsed: p.parsed, group: selectGroup(p.parsed, this.userAgent) };
    } catch (e) {
      const p = policyFromStatus(0, '');
      entry = { at: this.now(), status: 0, kind: 'unreachable', error: String(e && e.message || e), errorType: e && e.type, parsed: p.parsed, group: selectGroup(p.parsed, this.userAgent) };
    }
    this.map.set(origin, entry);
    return entry;
  }

  async check(url) {
    const p = await this.policy(url);
    const r = isAllowed(p.group, url);
    return { allowed: r.allowed, rule: r.rule, kind: p.kind, status: p.status, error: p.error, errorType: p.errorType, crawlDelay: p.group.crawlDelay, sitemaps: p.parsed.sitemaps };
  }
}
