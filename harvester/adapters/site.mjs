// Generic journal-website adapter driven by a per-site config (harvester/sites/*.json).
// Discovery order: the site's OAI-PMH endpoint if it has one, else sitemap.xml, RSS/Atom feeds,
// or bounded link-following from listed start pages. Article pages are read through citation_*
// (Highwire), Dublin Core and schema.org JSON-LD metadata. The readability-style text fallback is used
// only for pages that are openly accessible (HTTP 200, no login redirect, no paywall/challenge).
// Every URL is checked against the config's allowed paths and robots.txt.

import zlib from 'node:zlib';
import fs from 'node:fs';
import { HarvestError } from '../lib/http.mjs';
import { parseXml, arr, txt, attr } from '../lib/xml.mjs';
import { extractMeta, extractMainText, abstractFromText, extractLinks } from '../lib/meta.mjs';
import { isOpenLicence, normLicence } from '../lib/licence.mjs';
import { harvest as harvestOai } from './oai.mjs';

export const info = { name: 'site', label: 'Journal website', needs: [] };

export function loadSiteConfig(file) {
  const c = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!c.id || !c.baseUrl) throw new HarvestError('config', `${file}: id and baseUrl are required`);
  c.hosts = c.hosts && c.hosts.length ? c.hosts : [new URL(c.baseUrl).host];
  c.allowedPaths = c.allowedPaths && c.allowedPaths.length ? c.allowedPaths : [new URL(c.baseUrl).pathname];
  c.discovery = c.discovery || 'sitemap';
  c.maxPages = c.maxPages || 200;
  return c;
}

export function urlAllowedByConfig(c, url) {
  let u;
  try { u = new URL(url); } catch { return false; }
  if (!/^https?:$/.test(u.protocol)) return false;
  if (!c.hosts.includes(u.host)) return false;
  if (!c.allowedPaths.some((p) => u.pathname.startsWith(p))) return false;
  if ((c.disallowPaths || []).some((p) => u.pathname.startsWith(p))) return false;
  return true;
}

export function isArticleUrl(c, url) {
  if (!urlAllowedByConfig(c, url)) return false;
  return c.articleUrlPattern ? new RegExp(c.articleUrlPattern).test(new URL(url).pathname + new URL(url).search) : true;
}

export function parseSitemap(xmlText) {
  const doc = parseXml(xmlText);
  if (doc.sitemapindex) return { sitemaps: arr(doc.sitemapindex.sitemap).map((s) => txt(s.loc)).filter(Boolean), urls: [] };
  if (doc.urlset) return { sitemaps: [], urls: arr(doc.urlset.url).map((u) => ({ loc: txt(u.loc), lastmod: txt(u.lastmod) })).filter((u) => u.loc) };
  return { sitemaps: [], urls: [] };
}

export function parseFeed(xmlText) {
  const doc = parseXml(xmlText);
  if (doc.rss) return arr(doc.rss.channel?.item).map((i) => txt(i.link)).filter(Boolean);
  if (doc.RDF) return arr(doc.RDF.item).map((i) => txt(i.link)).filter(Boolean);
  if (doc.feed) return arr(doc.feed.entry).map((e) => { const l = arr(e.link); const alt = l.find((x) => !attr(x, 'rel') || attr(x, 'rel') === 'alternate') || l[0]; return alt ? attr(alt, 'href') || txt(alt) : ''; }).filter(Boolean);
  return [];
}

async function fetchSitemap(ctx, url) {
  const res = await ctx.http.getBuffer(url, { accept: 'application/xml,text/xml,*/*;q=0.5', maxBytes: 50 * 1024 * 1024 });
  let buf = res.buffer;
  if (buf[0] === 0x1f && buf[1] === 0x8b) buf = zlib.gunzipSync(buf, { maxOutputLength: 100 * 1024 * 1024 });
  return parseSitemap(buf.toString('utf8'));
}

async function discover(ctx, c) {
  const found = new Map(); // url -> lastmod
  const add = (u, lastmod = '') => { const clean = u.replace(/#.*$/, ''); if (isArticleUrl(c, clean) && !found.has(clean)) found.set(clean, lastmod); };
  if (c.discovery === 'sitemap') {
    let queue = [...(c.sitemapUrls || [])];
    if (!queue.length) {
      const r = await ctx.http.robotsCheck(c.baseUrl);
      queue = r.sitemaps.length ? r.sitemaps.filter((s) => c.hosts.includes(new URL(s).host)) : [new URL('/sitemap.xml', c.baseUrl).href];
    }
    const seen = new Set();
    while (queue.length && seen.size < 50 && found.size < c.maxPages) {
      const sm = queue.shift();
      if (seen.has(sm)) continue;
      seen.add(sm);
      try {
        const p = await fetchSitemap(ctx, sm);
        queue.push(...p.sitemaps.filter((s) => c.hosts.includes(new URL(s).host)));
        for (const u of p.urls) if (!c.since || !u.lastmod || u.lastmod >= c.since) add(u.loc, u.lastmod);
      } catch (e) { ctx.error(e, sm); }
    }
  } else if (c.discovery === 'rss') {
    for (const f of c.feedUrls || []) {
      try { for (const u of parseFeed((await ctx.http.getText(f, { accept: 'application/rss+xml,application/atom+xml,application/xml' })).text)) add(u); } catch (e) { ctx.error(e, f); }
    }
  } else if (c.discovery === 'links') {
    const queue = (c.startUrls || [c.baseUrl]).map((u) => ({ u, d: 0 }));
    const seen = new Set();
    const maxFetch = c.maxListPages || 30;
    while (queue.length && seen.size < maxFetch && found.size < c.maxPages) {
      const { u, d } = queue.shift();
      if (seen.has(u)) continue;
      seen.add(u);
      try {
        const res = await ctx.http.getText(u, { accept: 'text/html' });
        for (const l of extractLinks(res.text, res.url)) {
          if (isArticleUrl(c, l)) add(l);
          else if (d + 1 <= (c.linkDepth || 2) && urlAllowedByConfig(c, l) && (!c.listUrlPattern || new RegExp(c.listUrlPattern).test(new URL(l).pathname))) queue.push({ u: l, d: d + 1 });
        }
      } catch (e) { ctx.error(e, u); }
    }
  } else throw new HarvestError('config', `unknown discovery method ${c.discovery}`);
  return [...found.keys()].slice(0, c.maxPages);
}

const LOGIN_RE = /\/(login|signin|sign-in|account|user\/login|auth)\b/i;
const PAYWALL_RE = /(purchase this article|buy this article|subscribe to read|log in to access|access through your institution|شراء المقال|اشتراك للقراءة)/i;

export function recordFromPage(c, html, finalUrl) {
  const m = extractMeta(html, finalUrl);
  const open = !LOGIN_RE.test(new URL(finalUrl).pathname) && !PAYWALL_RE.test(html.slice(0, 200000));
  let abstract = m.abstract;
  let main = '';
  if ((!abstract || abstract.length < 80) && open) {
    main = extractMainText(html);
    abstract = abstractFromText(main) || abstract;
  }
  const licence = m.licence ? normLicence(m.licence) : c.licence ? normLicence(c.licence) : '';
  return {
    record: {
      source: 'site:' + c.id,
      sourceId: finalUrl,
      doi: m.doi,
      title: m.title,
      authors: m.authors,
      date: m.date,
      journal: m.journal || c.name || '',
      issns: m.issns.length ? m.issns : c.issns || [],
      languageDeclared: m.language || c.language || '',
      abstract,
      keywords: m.keywords,
      url: m.url || finalUrl,
      pdfUrl: m.pdfUrl,
      licence,
      oa: Boolean((c.oa || m.worldReadable) && isOpenLicence(licence)),
    },
    open,
    hasMeta: m.hasScholarMeta,
    mainText: main,
  };
}

export async function* harvest(ctx) {
  const c = ctx.site;
  if (!c) throw new HarvestError('config', 'site adapter needs --site <config.json>');
  if (c.enabled === false && !ctx.opts.force) {
    ctx.log(`  site ${c.id} is disabled in its config${c.disabledReason ? ': ' + c.disabledReason : ''} (use --force to try anyway)`);
    yield { skippedSource: 'site:' + c.id, reason: 'disabled in config' };
    return;
  }
  if (c.rateLimitMs) for (const h of c.hosts) ctx.http.limiter.hostIntervals[h] = Math.max(c.rateLimitMs, ctx.http.limiter.hostIntervals[h] || 0);
  if (c.discovery === 'oai') {
    ctx.opts = { ...ctx.opts, endpoint: c.oaiEndpoint, set: c.oaiSet || ctx.opts.set, sourceLabel: 'site:' + c.id, licence: c.licence || '', oa: Boolean(c.oa && isOpenLicence(normLicence(c.licence || ''))) };
    yield* harvestOai(ctx);
    return;
  }
  const urls = await discover(ctx, c);
  ctx.log(`  discovered ${urls.length} article URLs`);
  const done = new Set((ctx.resume && ctx.resume.done) || []);
  let n = 0;
  for (const url of urls) {
    if (done.has(url)) continue;
    try {
      const res = await ctx.http.getText(url, { accept: 'text/html,application/xhtml+xml' });
      const r = recordFromPage(c, res.text, res.url);
      if (!r.record.title) { yield { skipped: url, reason: 'no-title' }; }
      else {
        const allowFt = c.fulltext === 'if-licensed';
        const fulltext = allowFt && r.record.oa && r.record.pdfUrl && urlAllowedByConfig({ ...c, allowedPaths: c.fulltextPaths || c.allowedPaths }, r.record.pdfUrl)
          ? { kind: 'pdf', url: r.record.pdfUrl }
          : allowFt && r.record.oa && r.open && r.mainText ? { kind: 'text', text: r.mainText } : null;
        yield { record: r.record, fulltext, fulltextPolicy: allowFt ? 'allow' : 'metadata-only', journal: r.record.journal ? { title: r.record.journal, issns: r.record.issns, url: c.baseUrl, country: c.country || '', languages: c.language ? [c.language] : [] } : null };
      }
    } catch (e) {
      ctx.error(e, url);
      if (e.type === 'host-blocked' || e.type === 'challenge' || e.type === 'crawl-delay-too-long') return;
    }
    done.add(url);
    n += 1;
    if (n % 10 === 0) yield { pageDone: true, state: { done: [...done].slice(-5000) } };
  }
  yield { pageDone: true, state: null };
}
