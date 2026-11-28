// Metadata extraction from article landing pages:
//   1. Highwire / Google Scholar meta tags (citation_*)
//   2. Dublin Core (DC.*, DCTERMS.*)
//   3. schema.org JSON-LD (ScholarlyArticle, Article, ...)
//   4. Open Graph as a last resort for title/description
// plus a readability-style main-text extractor used only for openly accessible pages.

import { parseHTML } from 'linkedom';
import { cleanText } from './text.mjs';

function metas(doc) {
  const out = new Map();
  for (const m of doc.querySelectorAll('meta')) {
    const k = (m.getAttribute('name') || m.getAttribute('property') || m.getAttribute('itemprop') || '').trim().toLowerCase();
    const v = m.getAttribute('content');
    if (!k || v == null) continue;
    if (!out.has(k)) out.set(k, []);
    out.get(k).push(cleanText(v));
  }
  return out;
}

function firstOf(map, ...keys) {
  for (const k of keys) { const v = map.get(k); if (v && v.find(Boolean)) return v.find(Boolean); }
  return '';
}
function allOf(map, ...keys) {
  for (const k of keys) { const v = map.get(k); if (v && v.some(Boolean)) return v.filter(Boolean); }
  return [];
}

function jsonLd(doc) {
  const items = [];
  for (const s of doc.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const j = JSON.parse(s.textContent);
      const stack = Array.isArray(j) ? [...j] : [j];
      while (stack.length) {
        const x = stack.shift();
        if (!x || typeof x !== 'object') continue;
        if (Array.isArray(x['@graph'])) stack.push(...x['@graph']);
        const t = [].concat(x['@type'] || []).join(' ');
        if (/ScholarlyArticle|Article|Thesis|Report|Chapter|CreativeWork/.test(t)) items.push(x);
      }
    } catch { /* ignore invalid JSON-LD */ }
  }
  return items.sort((a, b) => (/Scholarly/.test([].concat(b['@type']).join()) ? 1 : 0) - (/Scholarly/.test([].concat(a['@type']).join()) ? 1 : 0))[0] || null;
}

function ldText(v) {
  if (v == null) return '';
  if (typeof v === 'string') return cleanText(v);
  if (Array.isArray(v)) return ldText(v[0]);
  if (typeof v === 'object') return cleanText(v.name || v['@value'] || v.url || v['@id'] || '');
  return String(v);
}

// citation_author and citation_author_institution come as interleaved sequences.
function highwireAuthors(doc) {
  const out = [];
  for (const m of doc.querySelectorAll('meta')) {
    const k = (m.getAttribute('name') || '').toLowerCase();
    const v = cleanText(m.getAttribute('content') || '');
    if (k === 'citation_author' && v) out.push({ name: v, affiliation: '' });
    else if ((k === 'citation_author_institution' || k === 'citation_author_affiliation') && v && out.length) {
      const last = out[out.length - 1];
      last.affiliation = last.affiliation ? last.affiliation + '; ' + v : v;
    }
  }
  return out;
}

export function extractMeta(html, baseUrl = '') {
  const { document } = parseHTML(String(html || ''));
  const m = metas(document);
  const ld = jsonLd(document);
  const abs = (u) => { try { return u ? new URL(u, baseUrl || undefined).href : ''; } catch { return u || ''; } };
  const licenceLink = document.querySelector('link[rel="license"], a[rel="license"]');

  let authors = highwireAuthors(document);
  if (!authors.length) authors = allOf(m, 'dc.creator', 'dcterms.creator').map((name) => ({ name }));
  if (!authors.length && ld && ld.author) authors = [].concat(ld.author).map((a) => ({ name: ldText(a), affiliation: a && a.affiliation ? ldText(a.affiliation) : '' })).filter((a) => a.name);

  const out = {
    title: firstOf(m, 'citation_title', 'dc.title', 'dcterms.title') || (ld && ldText(ld.headline || ld.name)) || firstOf(m, 'og:title') || cleanText(document.querySelector('title')?.textContent || ''),
    authors,
    abstract: firstOf(m, 'citation_abstract', 'dcterms.abstract', 'dc.description', 'dcterms.description') || (ld && ldText(ld.abstract || ld.description)) || '',
    doi: firstOf(m, 'citation_doi', 'dc.identifier.doi', 'prism.doi') || allOf(m, 'dc.identifier', 'dcterms.identifier').find((x) => /10\.\d{4,9}\//.test(x)) || (ld && /10\.\d{4,9}\//.test(ldText(ld.identifier || ld.sameAs)) ? ldText(ld.identifier || ld.sameAs) : ''),
    date: firstOf(m, 'citation_publication_date', 'citation_date', 'citation_online_date', 'dc.date', 'dcterms.issued', 'dc.date.issued') || (ld && ldText(ld.datePublished)) || '',
    journal: firstOf(m, 'citation_journal_title', 'citation_conference_title', 'prism.publicationname', 'dc.source') || (ld && ld.isPartOf ? ldText(ld.isPartOf) : ''),
    issns: allOf(m, 'citation_issn', 'prism.issn', 'prism.eissn'),
    language: firstOf(m, 'citation_language', 'dc.language', 'dcterms.language') || (ld && ldText(ld.inLanguage)) || document.documentElement?.getAttribute('lang') || '',
    keywords: [...allOf(m, 'citation_keywords', 'dc.subject', 'keywords').flatMap((k) => k.split(/[;,،؛]\s*/)), ...(ld && ld.keywords ? [].concat(ld.keywords).flatMap((k) => String(k).split(/[;,،؛]\s*/)) : [])].map((k) => k.trim()).filter(Boolean),
    pdfUrl: abs(firstOf(m, 'citation_pdf_url')),
    fulltextHtmlUrl: abs(firstOf(m, 'citation_fulltext_html_url')),
    licence: firstOf(m, 'dc.rights', 'dcterms.rights', 'dcterms.license', 'citation_license') || (licenceLink && licenceLink.getAttribute('href')) || (ld && ldText(ld.license)) || '',
    worldReadable: m.has('citation_fulltext_world_readable'),
    url: abs(firstOf(m, 'citation_abstract_html_url', 'og:url') || document.querySelector('link[rel="canonical"]')?.getAttribute('href') || baseUrl),
    hasScholarMeta: m.has('citation_title') || m.has('dc.title') || Boolean(ld),
  };
  if (!out.abstract) out.abstract = firstOf(m, 'og:description', 'description');
  return out;
}

// Readability-style extraction: drop navigation and boilerplate, score blocks by text length and
// link density, and return the text of the best container.
export function extractMainText(html) {
  const { document } = parseHTML(String(html || ''));
  for (const sel of ['script', 'style', 'noscript', 'nav', 'header', 'footer', 'aside', 'form', 'iframe', 'svg', 'button', 'select', '[role="navigation"]', '[aria-hidden="true"]']) {
    for (const el of document.querySelectorAll(sel)) el.remove();
  }
  const BAD = /comment|sidebar|menu|footer|header|nav|share|social|related|breadcrumb|cookie|banner|ad-|advert|login|subscribe/i;
  let best = null;
  let bestScore = 0;
  for (const el of document.querySelectorAll('article, main, section, div, td')) {
    const idc = (el.getAttribute('id') || '') + ' ' + (el.getAttribute('class') || '');
    if (BAD.test(idc)) continue;
    const blocks = [...el.querySelectorAll('h1, h2, h3, h4, p, li')];
    if (!blocks.some((b) => b.tagName === 'P')) continue;
    const text = blocks.map((b) => ({ h: /^H\d$/.test(b.tagName), t: cleanText(b.textContent) }))
      .filter((b) => (b.h ? b.t.length > 2 && b.t.length < 120 : b.t.length > 40)).map((b) => b.t).join('\n');
    if (text.length < 200) continue;
    const linkText = [...el.querySelectorAll('a')].reduce((n, a) => n + cleanText(a.textContent).length, 0);
    const density = linkText / Math.max(1, cleanText(el.textContent).length);
    const score = text.length * (1 - Math.min(0.9, density)) * (/article|main|content|abstract|body/i.test(idc + el.tagName) ? 1.25 : 1);
    if (score > bestScore) { best = text; bestScore = score; }
  }
  return best || '';
}

// Find an abstract section in page text when no meta tag carries one.
export function abstractFromText(text) {
  const t = String(text || '');
  const m = /(?:^|\n)\s*(?:abstract|summary|المستخلص|الملخص|ملخص البحث|ملخص الدراسة|مستخلص)\s*[:.\-–]?\s*\n?([\s\S]{80,3000}?)(?:\n\s*(?:keywords|key words|الكلمات المفتاحية|كلمات مفتاحية|introduction|مقدمة)|$)/i.exec(t);
  return m ? cleanText(m[1]) : '';
}

// Links from an HTML page (for issue/table-of-contents pages), absolute and de-duplicated.
export function extractLinks(html, baseUrl) {
  const { document } = parseHTML(String(html || ''));
  const out = new Set();
  for (const a of document.querySelectorAll('a[href]')) {
    try { out.add(new URL(a.getAttribute('href'), baseUrl).href.replace(/#.*$/, '')); } catch {}
  }
  return [...out];
}
