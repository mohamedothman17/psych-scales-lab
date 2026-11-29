#!/usr/bin/env node
/* Builds the static, indexable pages of osom.site (Modern Standard Arabic and English) from the app's own data
   (hub/data/theories*.js) and the copy in hub/seo-src/. Writes:
     ar/, en/ (introduction pages), s/<section>/ and en/s/<section>/ (share pages for the app's sections),
     ar/theories/ and en/theories/ (library index and one page per theory), ar/glossary/ and en/glossary/,
     sitemap.xml (with hreflang alternates), llms.txt, and the static header and share tags of index.html.
   Usage: node hub/tools-seo.mjs          write the files
          node hub/tools-seo.mjs --check  exit 1 if any written file differs from a fresh build
   No dependencies. Every page: one h1, canonical, hreflang ar/en/x-default, Open Graph and Twitter tags,
   a strict Content-Security-Policy, no inline script or style (JSON-LD data blocks only). */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { ORIGIN, UI, HOME, SECTIONS, LANDING, LIBRARY, REF_NOTES, SAY, UPDATED, VENUES } from './seo-src/site.mjs';
import T1 from './seo-src/theories-1.mjs';
import T2 from './seo-src/theories-2.mjs';
import T3 from './seo-src/theories-3.mjs';
import T4 from './seo-src/theories-4.mjs';

const HUB = path.dirname(fileURLToPath(import.meta.url));
const CHECK = process.argv.includes('--check');
const TEXT = Object.assign({}, T1, T2, T3, T4);
const LANGS = ['ar', 'en'];

/* ---------- the app's theory data ---------- */
const ctx = { window: {} };
vm.createContext(ctx);
for (const f of ['theories.js', 'theories-2.js', 'theories-extra.js', 'theories-refs.js']) vm.runInContext(fs.readFileSync(path.join(HUB, 'data', f), 'utf8'), ctx, { filename: f });
const TH = ctx.window.HubTheories;
const BY = Object.fromEntries(TH.list.map(t => [t.id, t]));
for (const t of TH.list) if (!TEXT[t.id]) throw new Error('no MSA/English text for theory ' + t.id);
for (const id of Object.keys(TEXT)) if (!BY[id]) throw new Error('text for an unknown theory ' + id);
const LEVEL = Object.fromEntries(TH.evidence.map(e => [e.id, e.level]));

/* ---------- helpers ---------- */
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const abs = p => ORIGIN + p;
const depth = p => p.split('/').filter(Boolean).length;
const rel = (from, to) => '../'.repeat(depth(from)) + to.replace(/^\//, '');
const strip = u => String(u || '').replace(/[?&]utm_[^&#]*/g, '').replace(/\?$/, '');
const CSP = hubspot => [
  "default-src 'self'",
  "img-src 'self' data:" + (hubspot ? ' https://track-eu1.hubspot.com' : ''),
  "style-src 'self'",
  "script-src 'self'" + (hubspot ? ' https://js-eu1.hs-scripts.com https://js-eu1.hs-analytics.net https://js-eu1.hs-banner.com' : ''),
  "font-src 'self'",
  "connect-src 'self'" + (hubspot ? ' https://js-eu1.hs-banner.com' : ''),
  "object-src 'none'", "frame-src 'none'", "base-uri 'self'", "form-action 'self'"
].join('; ');
const FAVICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%230A6E73'/%3E%3Cpath fill='%23D6A23C' transform='translate(16.2 6.4) scale(3.85)' d='M0,0L4,0L4,4L-0.6,7.07L-2.4,7.07L2.2,4L0,4ZM1,1L1,3L3,3L3,1Z'/%3E%3C/svg%3E";
const MARK = '<svg class="mark" viewBox="-2.4 0 6.4 7.07" aria-hidden="true" focusable="false"><path d="M0,0L4,0L4,4L-0.6,7.07L-2.4,7.07L2.2,4L0,4ZM1,1L1,3L3,3L3,1Z"/></svg>';
const WM_AR = '<svg class="wm-ar" viewBox="0.5 -6.6 23.6 15.4" aria-hidden="true" focusable="false"><path d="M21.5,-3.2L22.5,-3.2L22.5,5L21.5,5ZM21.1,-6L23.1,-6L23.1,-5.3L21.8,-5.3L21.8,-4.7L23.1,-4.7L23.1,-4L20.5,-4L20.5,-4.7L21.1,-4.7ZM16.5,1L20.5,1L20.5,5L15.9,8.07L14.1,8.07L18.7,5L16.5,5ZM17.5,2L17.5,4L19.5,4L19.5,2ZM9,5L9,4L10.5,4L10.5,2L11.5,2L11.5,4L12.5,4L12.5,2L13.5,2L13.5,4L14.5,4L14.5,2L15.5,2L15.5,5ZM5.5,1L9.5,1L9.5,5L4.9,8.07L3.1,8.07L7.7,5L5.5,5ZM6.5,2L6.5,4L8.5,4L8.5,2ZM1.5,2L4.5,2L4.5,5L2.5,5L2.5,8.07L1.5,8.07ZM2.5,3L2.5,4L3.5,4L3.5,3Z"/></svg>';
const WM_LA = '<svg class="wm-la" viewBox="0 0 23 5" aria-hidden="true" focusable="false"><path d="M0,0L5,0L5,5L0,5ZM1,1L1,4L4,4L4,1ZM6,0L11,0L11,1L7,1L7,2L11,2L11,5L6,5L6,4L10,4L10,3L6,3ZM12,0L17,0L17,5L12,5ZM13,1L13,4L16,4L16,1ZM18,0L23,0L23,5L22,5L22,1L21,1L21,5L20,5L20,1L19,1L19,5L18,5Z"/></svg>';
/* Section icons, the same drawings as the app's navigation (hub.js ICONS). */
const ICON = {
  projects: '<path d="M3 4h4v4H3zM8.5 4h4v4h-4zM3 12h4v4H3zM8.5 12h4v4h-4z"/><path class="fill" d="M14 4h3v4h-3z"/><path d="M14 12h3v4h-3z"/>',
  theories: '<path d="M10 5.2C8.3 4 6.2 3.7 3.5 3.9v11c2.7-.2 4.8.1 6.5 1.3 1.7-1.2 3.8-1.5 6.5-1.3v-11c-2.7-.2-4.8.1-6.5 1.3zM10 5.2v11"/>',
  kids: '<path d="M4 4h12v12H4z"/><path class="fill" d="M7 7.5h2v2.5H7zM11 7.5h2v2.5h-2z"/><path d="M7.5 12.5q2.5 2 5 0"/>',
  decide: '<path d="M3.5 16.5h13M5.5 13.5v-3M10 13.5v-7M14.5 13.5V4"/>',
  explore: '<path d="M3.5 3.5h9v9h-9z"/><path d="m12.5 12.5 4 4"/>',
  integrity: '<path d="M4.5 3.5h8l3 3v10h-11z"/><path d="m7.5 11 2 2 3.5-4"/>',
  cases: '<path d="M3 5.5h5l1.5 1.5H17v9.5H3z"/><path d="M3 9.5h14"/>',
  assistant: '<path d="M7.6 3.5h6v6l-6.6 4.4H4.6l6.6-4.4H7.6z"/><path d="M9.6 5.5h2v2h-2z"/>',
  exams: '<path d="M4 2.5h12v15H4z"/><path d="M6.5 6h1.5v1.5H6.5zM6.5 10h1.5v1.5H6.5zM6.5 14h1.5v1.5H6.5z"/><path class="fill" d="M10 6h1.5v1.5H10zM12.5 10H14v1.5h-1.5zM10 14h1.5v1.5H10z"/>',
  measure: '<path d="M3 13.5 13.5 3l3.5 3.5L6.5 17zM6 10.5 7.5 12M8.5 8l1.5 1.5M11 5.5 12.5 7"/>',
  stats: '<path d="M2.5 15.5c3 0 3.7-11 7.5-11s4.5 11 7.5 11M10 4.5v11"/>',
  fwd: '<path d="m12 5-5 5 5 5"/>'
};
const ic = (n, cls) => '<svg class="ic' + (cls ? ' ' + cls : '') + (n === 'fwd' ? ' flip' : '') + '" viewBox="0 0 20 20" aria-hidden="true" focusable="false">' + ICON[n] + '</svg>';

/* Page addresses */
const P = {
  landing: { ar: '/ar/', en: '/en/' },
  section: id => ({ ar: '/s/' + id + '/', en: '/en/s/' + id + '/' }),
  library: { ar: '/ar/theories/', en: '/en/theories/' },
  theory: id => ({ ar: '/ar/theories/' + id + '/', en: '/en/theories/' + id + '/' }),
  glossary: { ar: '/ar/glossary/', en: '/en/glossary/' }
};
const IMG = {
  home: { ar: '/og.jpg', en: '/og-en.jpg' },
  section: id => ({ ar: '/og/' + id + '.jpg', en: '/og/' + id + '-en.jpg' }),
  theory: id => ({ ar: '/og/t/' + id + '.jpg', en: '/og/t/' + id + '-en.jpg' })
};
const sectionById = Object.fromEntries(SECTIONS.map(s => [s.id, s]));

/* Split a headline at its first comma or colon: the first part light, the rest heavy (as on the share images). */
function headline(text) {
  const m = /^(.+?[،,:])\s+(.+)$/.exec(text);
  return m ? esc(m[1]) + '<b>' + esc(m[2]) + '</b>' : '<b>' + esc(text) + '</b>';
}
function evMeter(status, lang) {
  const lv = LEVEL[status] || 0, words = LIBRARY[lang].levels[status][0];
  return '<span class="ev"><span class="cells" aria-hidden="true">' + [1, 2, 3, 4].map(i => '<i' + (i <= lv ? ' class="on"' : '') + '></i>').join('') + '</span><span>' + esc(words) + '</span></span>';
}
const titleOf = (id, lang) => lang === 'ar' ? BY[id].title.ar : BY[id].title.en;

/* ---------- page shell ---------- */
function page(o) {
  const L = UI[o.lang], here = o.paths[o.lang], other = o.paths[L.other], pre = p => rel(here, p);
  const img = abs(o.img), alt = o.imgAlt;
  const crumbs = o.crumbs ? '<nav class="crumbs" aria-label="' + esc(L.crumbs) + '"><ol>' + o.crumbs.map((c, i) => '<li>' + (i < o.crumbs.length - 1 ? '<a href="' + esc(pre(c[1])) + '">' + esc(c[0]) + '</a>' : '<span aria-current="page">' + esc(c[0]) + '</span>') + '</li>').join('') + '</ol></nav>' : '';
  const ld = [];
  if (o.crumbs) ld.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: o.crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c[0], item: abs(c[1]) })) });
  if (o.ld) ld.push(o.ld);
  const nav = [['about', P.landing[o.lang]], ['sections', P.landing[o.lang] + '#sections'], ['library', P.library[o.lang]], ['glossary', P.glossary[o.lang]]];
  const secLinks = SECTIONS.map(s => '<li><a href="' + esc(pre(P.section(s.id)[o.lang])) + '">' + esc(s[o.lang].name) + '</a></li>').join('');
  const fontPre = o.lang === 'ar' ? 'fonts/ibm-plex-sans-arabic-arabic-400-normal.woff2' : 'fonts/ibm-plex-sans-arabic-latin-400-normal.woff2';
  return `<!doctype html>
<html lang="${L.lang}" dir="${L.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="${CSP(o.hubspot)}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.desc)}">
<meta name="theme-color" content="#0A1314">
<link rel="canonical" href="${abs(here)}">
<link rel="alternate" hreflang="ar" href="${abs(o.paths.ar)}">
<link rel="alternate" hreflang="en" href="${abs(o.paths.en)}">
<link rel="alternate" hreflang="x-default" href="${abs(o.paths.ar)}">
<meta property="og:type" content="${o.ogType || 'website'}">
<meta property="og:site_name" content="${esc(L.brandFull)}">
<meta property="og:url" content="${abs(here)}">
<meta property="og:title" content="${esc(o.ogTitle || o.title)}">
<meta property="og:description" content="${esc(o.ogDesc || o.desc)}">
<meta property="og:image" content="${img}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(alt)}">
<meta property="og:locale" content="${L.locale}">
<meta property="og:locale:alternate" content="${UI[L.other].locale}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(o.ogTitle || o.title)}">
<meta name="twitter:description" content="${esc(o.ogDesc || o.desc)}">
<meta name="twitter:image" content="${img}">
<meta name="twitter:image:alt" content="${esc(alt)}">
<link rel="icon" href="${FAVICON}">
<link rel="apple-touch-icon" href="${esc(pre('/icon-512.png'))}">
<link rel="preload" href="${esc(pre('/' + fontPre))}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${esc(pre('/site.css'))}">
${o.hubspot ? `<link rel="privacy-policy" href="${esc(pre(P.landing[o.lang] + '#cookies'))}">\n` : ''}<script src="${esc(pre('/boot.js'))}"></script>
<script src="${esc(pre('/site.js'))}" defer></script>
${o.hubspot ? `<script src="${esc(pre('/consent.js'))}" defer></script>\n` : ''}${ld.map(j => '<script type="application/ld+json">' + JSON.stringify(j).replace(/</g, '\\u003c') + '</script>').join('\n')}
</head>
<body>
<a class="skip" href="#main">${esc(L.skip)}</a>
<header class="sh"><div class="wrap sh-in">
<a class="sh-brand" href="${esc(pre(P.landing[o.lang]))}" aria-label="${esc(L.brand + ': ' + L.home)}">${MARK}<span class="lockup">${WM_AR}${WM_LA}</span></a>
<nav class="sh-nav" aria-label="${esc(L.navLabel)}">${nav.map(n => '<a href="' + esc(pre(n[1])) + '"' + (o.nav === n[0] ? ' aria-current="page"' : '') + '>' + esc(L.nav[n[0]]) + '</a>').join('')}</nav>
<a class="sh-lang" href="${esc(pre(other))}" hreflang="${L.other}" lang="${L.other}" aria-label="${esc(L.otherLabel)}">${esc(L.otherName)}</a>
<a class="btn primary" data-app href="${esc(pre('/'))}">${esc(L.open)}</a>
</div></header>
<main id="main" tabindex="-1">
${o.crumbs ? '<div class="wrap">' + crumbs + '</div>\n' : ''}${o.body}
</main>
<footer class="sf"><div class="wrap">
<div class="sf-cols">
<div><h2>${esc(L.footSections)}</h2><ul>${secLinks}</ul></div>
<div><h2>${esc(L.footLearn)}</h2><ul><li><a href="${esc(pre(P.landing[o.lang]))}">${esc(L.nav.about)}</a></li><li><a href="${esc(pre(P.library[o.lang]))}">${esc(L.nav.library)}</a></li><li><a href="${esc(pre(P.glossary[o.lang]))}">${esc(L.nav.glossary)}</a></li><li><a href="${esc(pre(other))}" hreflang="${L.other}" lang="${L.other}">${esc(L.otherName)}</a></li></ul></div>
<div><h2>${esc(L.footLabs)}</h2><ul><li><a href="https://scales.osom.site/">${esc(L.labScales)}</a></li><li><a href="https://stats.osom.site/">${esc(L.labStats)}</a></li><li><a data-app href="${esc(pre('/'))}">${esc(L.open)}</a></li></ul></div>
</div>
<div class="sf-end"><p>${esc(L.footNote)}</p><p><span class="mono" dir="ltr">OSOM</span> — <span class="num">2026</span></p>${o.hubspot ? `<button type="button" class="linkbtn" data-consent-open hidden>${esc(L.cookies)}</button>` : ''}</div>
</div></footer>
</body>
</html>
`;
}

/* ---------- landing ---------- */
const CURVE = (() => { /* the item characteristic curve with five points, as on the app's welcome */
  const xs = [0.02, 0.27, 0.5, 0.73, 0.98], f = x => 1 / (1 + Math.exp(-9 * (x - 0.5))), y = x => (92 - f(x) * 80).toFixed(1);
  let d = ''; for (let i = 0; i <= 50; i++) { const x = i / 50; d += (i ? 'L' : 'M') + (x * 1000).toFixed(1) + ' ' + y(x); }
  return '<svg class="qs-curve" viewBox="0 0 1000 100" aria-hidden="true" focusable="false"><path d="' + d + '"/>' + xs.map(x => '<rect x="' + (x * 1000 - 7).toFixed(1) + '" y="' + (y(x) - 7) + '" width="14" height="14"/>').join('') + '</svg>';
})();
/* The «و» mark with a gold counter holding a section icon: the art beside a section headline. */
const sectionArt = id => '<div class="sec-art" aria-hidden="true"><svg viewBox="-2.7 -0.3 7 7.7" focusable="false"><path class="m" d="M0,0L4,0L4,4L-0.6,7.07L-2.4,7.07L2.2,4L0,4ZM1,1L1,3L3,3L3,1Z"/><rect class="h" x="1" y="1" width="2" height="2"/><g class="i" transform="translate(1.2 1.2) scale(.08)">' + ICON[id] + '</g></svg></div>';
function landing(lang) {
  const C = LANDING[lang], L = UI[lang], paths = P.landing, here = paths[lang], pre = p => rel(here, p);
  const dirRow = id => { const s = sectionById[id]; return '<li><a href="' + esc(pre(P.section(id)[lang])) + '">' + ic(id) + '<span><strong>' + esc(s[lang].name) + '</strong><small>' + esc(SAY[id][lang === 'ar' ? 0 : 1]) + '</small></span></a></li>'; };
  const body = `<div class="wrap">
<section class="hero">
<div>
<p class="eyebrow">${esc(C.eyebrow)}</p>
<h1 class="mega">${esc(C.h1a)}<b>${esc(C.h1b)}</b></h1>
<p class="lead">${esc(C.lead)}</p>
<p class="row"><a class="btn primary big" data-app href="${esc(pre('/'))}">${esc(C.cta)}${ic('fwd')}</a><a class="btn big" href="#sections">${esc(C.cta2)}</a></p>
<p class="hint">${esc(C.ctaNote)}</p>
</div>
<div class="art" aria-hidden="true"><img class="a-dark" src="${esc(pre('/img/osom-hero-900.webp'))}" alt="" width="900" height="563" decoding="async" fetchpriority="high"><img class="a-light" src="${esc(pre('/img/osom-hero-light.webp'))}" alt="" width="663" height="804" decoding="async"></div>
</section>
<section class="qs" aria-labelledby="qs-h"><h2 id="qs-h">${esc(C.qHead)}</h2>${CURVE}<ol>${C.qs.map((q, i) => '<li><span class="num">0' + (i + 1) + '</span><strong>' + esc(q[0]) + '</strong><small>' + esc(q[1]) + '</small><em>' + esc(q[2]) + '</em></li>').join('')}</ol></section>
<section class="block" aria-labelledby="pb-h"><h2 id="pb-h">${esc(C.probHead)}</h2><ol class="probs cols">${C.probs.map(p => '<li>' + esc(p) + '</li>').join('')}</ol></section>
<section class="block" aria-labelledby="how-h"><h2 id="how-h">${esc(C.howHead)}</h2><ol class="steps">${C.how.map(h => '<li><span class="cell" aria-hidden="true"></span><h3>' + esc(h[0]) + '</h3><p>' + esc(h[1]) + '</p></li>').join('')}</ol></section>
<section class="block" id="sections" aria-labelledby="ft-h"><h2 id="ft-h">${esc(C.featHead)}</h2><p class="lead">${esc(C.featLead)}</p>
<div class="groups">${C.groups.map(g => '<div><h3>' + esc(g[0]) + '</h3><ul class="dir">' + g[1].map(dirRow).join('') + '</ul></div>').join('')}</div>
<h2 class="sr">${esc(C.labsHead)}</h2><div class="labs">${C.labs.map(l => '<a class="lab" href="https://' + l[0] + '.osom.site/"><strong>' + esc(L[l[0] === 'scales' ? 'labScales' : 'labStats']) + '</strong><span>' + esc(l[1]) + '</span><span class="mono" dir="ltr">' + l[0] + '.osom.site</span></a>').join('')}</div>
</section>
<section class="block" aria-labelledby="kp-h"><h2 id="kp-h">${esc(C.keepHead)}</h2><div class="keep">${C.keep.map(k => '<div><h3>' + esc(k[0]) + '</h3><p>' + esc(k[1]) + '</p></div>').join('')}</div></section>
<section class="block" aria-labelledby="fq-h"><h2 id="fq-h">${esc(C.faqHead)}</h2><div class="faq">${C.faq.map(q => '<details><summary>' + esc(q[0]) + '</summary><p>' + esc(q[1]) + '</p></details>').join('')}</div></section>
<section class="end" aria-labelledby="end-h"><div><h2 id="end-h">${esc(C.endHead)}</h2><p>${esc(C.endLead)}</p></div><a class="btn primary big" data-app href="${esc(pre('/'))}">${esc(C.cta)}${ic('fwd')}</a></section>
<section class="block cookies" id="cookies" aria-labelledby="ck-h"><h2 id="ck-h">${esc(C.cookieHead)}</h2>${C.cookieText.map(t => '<p>' + esc(t) + '</p>').join('')}<p><button type="button" class="btn" data-consent-open hidden>${esc(L.cookies)}</button></p></section>
</div>`;
  const ld = { '@context': 'https://schema.org', '@type': 'WebPage', name: C.ogTitle, description: C.desc, url: abs(here), inLanguage: lang, isPartOf: { '@type': 'WebSite', name: 'OSOM — أوسوم', url: ORIGIN + '/' } };
  return { path: here, html: page({ lang, paths, title: C.title, desc: C.desc, ogTitle: C.ogTitle, img: IMG.home[lang], imgAlt: HOME[lang].alt, hubspot: true, nav: 'about', body, ld }) };
}

/* ---------- section share pages ---------- */
function section(s, lang) {
  const C = s[lang], L = UI[lang], paths = P.section(s.id), here = paths[lang], pre = p => rel(here, p);
  const others = SECTIONS.filter(x => x.id !== s.id);
  const second = s.library ? '<a class="btn big" href="' + esc(pre(P.library[lang])) + '">' + esc(lang === 'ar' ? 'تصفّح النظريات هنا' : 'Browse the theories here') + '</a>' : '<a class="btn big" href="' + esc(pre(P.landing[lang])) + '">' + esc(L.nav.about) + '</a>';
  const body = `<div class="wrap">
<section class="sec-hero"><div class="sec-top">
<p class="eyebrow">${esc(L.partOf)}</p>
<h1 class="mega">${headline(C.h1)}</h1>
<p class="lead">${esc(C.lead)}</p>
<p class="row"><a class="btn primary big" data-app href="${esc(pre('/' + s.route))}">${esc(C.cta)}${ic('fwd')}</a>${second}</p>
</div>${sectionArt(s.id)}</section>
<ol class="points">${C.points.map(p => '<li><h2>' + esc(p[0]) + '</h2><p>' + esc(p[1]) + '</p></li>').join('')}</ol>
<div class="aside"><div><h2>${esc(L.who)}</h2><p>${esc(C.who)}</p></div><div class="warn"><h2>${esc(L.note)}</h2><p>${esc(C.note)}</p></div></div>
<section class="block also" aria-labelledby="also-h"><h2 id="also-h">${esc(L.backSections)}</h2><ul class="dir cols">${others.map(x => '<li><a href="' + esc(pre(P.section(x.id)[lang])) + '">' + ic(x.id) + '<span><strong>' + esc(x[lang].name) + '</strong><small>' + esc(SAY[x.id][lang === 'ar' ? 0 : 1]) + '</small></span></a></li>').join('')}</ul></section>
</div>`;
  const crumbs = [[L.brand, P.landing[lang]], [L.nav.sections, P.landing[lang] + '#sections'], [C.name, here]];
  return { path: here, html: page({ lang, paths, title: C.title, desc: C.desc, ogTitle: C.ogTitle, img: IMG.section(s.id)[lang], imgAlt: C.alt, hubspot: s.hubspot, nav: 'sections', crumbs, body }) };
}

/* ---------- theory library ---------- */
function refItem(r, lang, kindWord) {
  /* References stay in their original language: one left-to-right citation, the venue in English. */
  const venue = VENUES[r.venue] ? VENUES[r.venue][1] : r.venue;
  const link = r.doi ? 'https://doi.org/' + r.doi : strip(r.url);
  const label = r.doi ? 'doi:' + r.doi : (link ? new URL(link).hostname.replace(/^www\./, '') : '');
  const note = r.note && REF_NOTES[r.note] ? REF_NOTES[r.note][lang === 'ar' ? 0 : 1] : '';
  const cite = '<span class="cite" dir="ltr" lang="en">' + esc(r.authors) + ' (' + esc(r.year) + '). <cite>' + esc(r.title) + '</cite>. ' + esc(venue) + '.' + (link ? ' <a href="' + esc(link) + '" rel="noopener">' + esc(label) + '</a>' : '') + '</span>';
  return '<li>' + (kindWord ? '<span class="kind">' + esc(kindWord) + '</span>' : '') + cite + (note ? '<span class="note">' + esc(note) + '</span>' : '') + '</li>';
}
function theory(id, lang) {
  const t = BY[id], X = TEXT[id][lang], LB = LIBRARY[lang], L = UI[lang], paths = P.theory(id), here = paths[lang], pre = p => rel(here, p);
  const fam = LB.families[t.family][0];
  const opp = new Set(t.opposing || []);
  const related = (t.related || []).filter(r => BY[r] && !opp.has(r)), opposing = (t.opposing || []).filter(r => BY[r]);
  const tlink = r => '<li><a href="' + esc(pre(P.theory(r)[lang])) + '">' + esc(titleOf(r, lang)) + '</a></li>';
  const refs = (TH.refs[id] || []).map(r => refItem(r, lang, ''));
  const recent = ((TH.recent || {})[id] || []).map(r => refItem(r, lang, (LB.kinds[r.kind] || r.kind) + (r.arab ? ' · ' + LB.arab : '')));
  const otherTitle = '<p class="en"><span ' + (lang === 'ar' ? 'lang="en" dir="ltr">' + esc(t.title.en) : 'lang="ar" dir="rtl">' + esc(t.title.ar)) + '</span></p>';
  const body = `<div class="wrap">
<header class="t-head"><p class="eyebrow">${esc(fam)}</p><h1>${esc(titleOf(id, lang))}</h1>${otherTitle}</header>
<div class="t-wrap">
<article class="t-body">
<section><h2>${esc(LB.core)}</h2><p class="core">${esc(X.core)}</p></section>
<section><h2>${esc(LB.concepts)}</h2><dl class="defs">${X.concepts.map(c => '<div><dt>' + esc(c[0]) + '</dt><dd>' + esc(c[1]) + '</dd></div>').join('')}</dl></section>
${X.parts ? `<section><h2>${esc(X.partsLabel)}</h2><${t.parts && t.parts.ordered ? 'ol' : 'ul'}>${X.parts.map(p => '<li><strong>' + esc(p[0]) + '</strong>: ' + esc(p[1]) + '</li>').join('')}</${t.parts && t.parts.ordered ? 'ol' : 'ul'}></section>\n` : ''}<section><h2>${esc(LB.apps)}</h2><ul>${X.apps.map(a => '<li>' + esc(a) + '</li>').join('')}</ul></section>
<section><h2>${esc(LB.why)}</h2><p>${evMeter(t.evidence.status, lang)}</p><p>${esc(X.why)}</p></section>
<section><h2>${esc(LB.crit)}</h2><ul>${X.crit.map(c => '<li>' + esc(c) + '</li>').join('')}</ul></section>
${related.length || opposing.length ? `<section><h2>${esc(LB.related)}</h2>${related.length ? '<ul class="links">' + related.map(tlink).join('') + '</ul>' : ''}${opposing.length ? '<h3>' + esc(LB.opposing) + '</h3><ul class="links">' + opposing.map(tlink).join('') + '</ul>' : ''}</section>\n` : ''}${refs.length ? `<section><h2>${esc(LB.refs)}</h2><ol class="refs">${refs.join('')}</ol>${recent.length ? '<h3>' + esc(LB.recent) + '</h3><ol class="refs">' + recent.join('') + '</ol>' : ''}<p class="src">${esc(LB.checked)} <span class="num" dir="ltr">${esc(TH.checked)}</span>. ${esc(LB.source)}</p></section>\n` : ''}</article>
<aside class="facts" aria-label="${esc(titleOf(id, lang))}">
<dl><dt>${esc(LB.family)}</dt><dd><a href="${esc(pre(P.library[lang]))}#f-${esc(familyKey(t.family))}">${esc(fam)}</a></dd><dt>${esc(LB.theorists)}</dt><dd>${X.who.map(esc).join('<br>')}</dd><dt>${esc(LB.period)}</dt><dd>${esc(X.period)}</dd><dt>${esc(LB.evidence)}</dt><dd>${evMeter(t.evidence.status, lang)}</dd><dt>${esc(LB.context)}</dt><dd>${esc(X.context)}</dd></dl>
<a class="btn primary" data-app href="${esc(pre('/#theories/t/' + id))}">${esc(LB.openApp)}</a>
<p>${esc(LB.inApp)}</p>
</aside>
</div>
</div>`;
  const desc = summary(X.core, (lang === 'ar' ? 'مستوى الأدلة: ' : 'Evidence: ') + LB.levels[t.evidence.status][0] + '.');
  const crumbs = [[L.brand, P.landing[lang]], [L.nav.library, P.library[lang]], [titleOf(id, lang), here]];
  const ld = { '@context': 'https://schema.org', '@type': 'WebPage', name: titleOf(id, lang), description: desc, url: abs(here), inLanguage: lang, about: { '@type': 'Thing', name: t.title.en }, isPartOf: { '@type': 'CollectionPage', name: LB.h1, url: abs(P.library[lang]) } };
  const title = titleOf(id, lang) + (lang === 'ar' ? ': الفكرة والأدلة والنقد | أوسوم' : ': core idea, evidence and critique | OSOM');
  const imgAlt = lang === 'ar' ? 'بطاقة مكتبة النظريات في أوسوم: ' + titleOf(id, lang) + '، مستوى الأدلة: ' + LB.levels[t.evidence.status][0] + '، مع بعض مفاهيمها الأساسية.' : 'OSOM theory library card: ' + titleOf(id, lang) + ', evidence: ' + LB.levels[t.evidence.status][0] + ', with some of its key concepts.';
  return { path: here, html: page({ lang, paths, title, desc, img: IMG.theory(id)[lang], imgAlt, hubspot: false, nav: 'library', crumbs, body, ld, ogType: 'article' }) };
}
function familyKey(f) { return ['نمو', 'معرفة', 'تعلّم', 'دافعية وشخصية', 'ذكاء وموهبة'].indexOf(f) + 1; }
/* First sentence of the core idea plus the evidence level, cut at a word boundary to about 160 characters. */
function summary(core, tail) {
  const first = core.split(/(?<=[.؛])\s/)[0];
  let s = first + ' ' + tail;
  if (s.length > 165) { s = first.slice(0, 160 - tail.length).replace(/\s+\S*$/, '') + '… ' + tail; }
  return s;
}
function library(lang) {
  const LB = LIBRARY[lang], L = UI[lang], paths = P.library, here = paths[lang], pre = p => rel(here, p);
  const fams = TH.families.map(f => f.id);
  const body = `<div class="wrap">
<header class="sec-hero"><div class="sec-top"><p class="eyebrow">${esc(L.partOf)}</p><h1 class="mega"><b>${esc(LB.h1)}</b></h1><p class="lead">${esc(LB.lead)}</p>
<p class="row"><a class="btn primary big" data-app href="${esc(pre('/#theories'))}">${esc(sectionById.theories[lang].cta)}${ic('fwd')}</a><a class="btn big" href="${esc(pre(P.glossary[lang]))}">${esc(LB.glossLink)}</a></p></div>${sectionArt('theories')}</header>
<section class="lib-scale" aria-labelledby="sc-h"><h2 id="sc-h">${esc(LB.scaleHead)}</h2><ol class="scale">${TH.evidence.map(e => '<li>' + evMeter(e.id, lang).replace('class="ev"', 'class="ev"') + esc(LB.levels[e.id][1]) + '</li>').join('')}</ol></section>
${fams.map(f => {
    const list = TH.list.filter(t => t.family === f);
    return `<section class="lib-fam" id="f-${familyKey(f)}" aria-labelledby="fh-${familyKey(f)}"><h2 id="fh-${familyKey(f)}">${esc(LB.families[f][0])}</h2><p>${esc(LB.families[f][1])}</p><ul class="t-list">${list.map(t => '<li><a href="' + esc(pre(P.theory(t.id)[lang])) + '"><strong>' + esc(titleOf(t.id, lang)) + '</strong><span class="en" ' + (lang === 'ar' ? 'lang="en" dir="ltr"' : 'lang="ar" dir="rtl"') + '>' + esc(lang === 'ar' ? t.title.en : t.title.ar) + '</span>' + evMeter(t.evidence.status, lang) + '</a></li>').join('')}</ul></section>`;
  }).join('\n')}
</div>`;
  const crumbs = [[L.brand, P.landing[lang]], [L.nav.library, here]];
  const ld = { '@context': 'https://schema.org', '@type': 'CollectionPage', name: LB.h1, description: LB.desc, url: abs(here), inLanguage: lang, hasPart: TH.list.map(t => ({ '@type': 'WebPage', name: titleOf(t.id, lang), url: abs(P.theory(t.id)[lang]) })) };
  return { path: here, html: page({ lang, paths, title: LB.title, desc: LB.desc, img: IMG.section('theories')[lang], imgAlt: sectionById.theories[lang].alt, hubspot: false, nav: 'library', crumbs, body, ld }) };
}

/* ---------- glossary: the concepts of every theory ---------- */
function glossary(lang) {
  const LB = LIBRARY[lang], L = UI[lang], paths = P.glossary, here = paths[lang], pre = p => rel(here, p);
  const name = s => s.replace(/\s*\(.*\)\s*$/, '').trim();
  const items = [];
  for (const t of TH.list) {
    const A = TEXT[t.id].ar.concepts, E = TEXT[t.id].en.concepts;
    if (A.length !== E.length) throw new Error('concept lists differ in length for ' + t.id);
    A.forEach((c, i) => {
      const ar = name(c[0]), en = E[i][0];
      items.push(lang === 'ar' ? { term: ar, other: en, def: c[1], id: t.id } : { term: en, other: ar, def: E[i][1], id: t.id });
    });
  }
  const key = s => lang === 'ar' ? s.replace(/^ال/, '').replace(/^[«"(]/, '') : s.replace(/^[“"(]/, '');
  const coll = new Intl.Collator(lang === 'ar' ? 'ar' : 'en', { sensitivity: 'base' });
  items.sort((a, b) => coll.compare(key(a.term), key(b.term)) || coll.compare(a.id, b.id));
  const letterOf = s => { const c = key(s).charAt(0); return lang === 'ar' ? c.replace(/[أإآ]/, 'ا') : c.toUpperCase(); };
  const groups = [];
  for (const it of items) { const l = letterOf(it.term); if (!groups.length || groups[groups.length - 1][0] !== l) groups.push([l, []]); groups[groups.length - 1][1].push(it); }
  const slug = l => 'l-' + l.codePointAt(0).toString(16);
  const body = `<div class="wrap">
<header class="sec-top"><p class="eyebrow">${esc(L.partOf)}</p><h1 class="mega"><b>${esc(LB.glossH1)}</b></h1><p class="lead">${esc(LB.glossLead)} <span class="num">${items.length}</span> ${esc(LB.glossCount)}.</p>
<ul class="gl-letters" aria-label="${esc(LB.glossH1)}">${groups.map(g => '<li><a href="#' + slug(g[0]) + '">' + esc(g[0]) + '</a></li>').join('')}</ul></header>
${groups.map(g => `<section class="gl-group" id="${slug(g[0])}" aria-labelledby="${slug(g[0])}-h"><h2 id="${slug(g[0])}-h">${esc(g[0])}</h2><dl class="gl">${g[1].map(it => '<div><dt>' + esc(it.term) + '<span class="other" lang="' + (lang === 'ar' ? 'en' : 'ar') + '" dir="' + (lang === 'ar' ? 'ltr' : 'rtl') + '">' + esc(it.other) + '</span></dt><dd>' + esc(it.def) + ' <a href="' + esc(pre(P.theory(it.id)[lang])) + '">' + esc(LB.glossFrom + titleOf(it.id, lang)) + '</a></dd></div>').join('')}</dl></section>`).join('\n')}
</div>`;
  const crumbs = [[L.brand, P.landing[lang]], [L.nav.glossary, here]];
  return { path: here, html: page({ lang, paths, title: LB.glossTitle, desc: LB.glossDesc, img: IMG.section('theories')[lang], imgAlt: sectionById.theories[lang].alt, hubspot: false, nav: 'glossary', crumbs, body }) };
}

/* ---------- index.html: share tags and a static header crawlers can read before the app draws ---------- */
function indexHtml() {
  const file = path.join(HUB, 'index.html');
  let s = fs.readFileSync(file, 'utf8');
  const H = HOME.ar, alt = H.alt;
  const head = `<!-- seo:head -->
<title>${esc(H.title)}</title>
<meta name="description" content="${esc(H.desc)}">
<meta name="theme-color" content="#0A1314">
<link rel="canonical" href="${ORIGIN}/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="أوسوم OSOM">
<meta property="og:url" content="${ORIGIN}/">
<meta property="og:title" content="${esc(H.title)}">
<meta property="og:description" content="${esc(H.desc)}">
<meta property="og:image" content="${ORIGIN}/og.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(alt)}">
<meta property="og:locale" content="ar_EG">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(H.title)}">
<meta name="twitter:description" content="${esc(H.desc)}">
<meta name="twitter:image" content="${ORIGIN}/og.jpg">
<meta name="twitter:image:alt" content="${esc(alt)}">
<!-- /seo:head -->`;
  const C = LANDING.ar;
  const pre = `<!-- seo:prerender -->
<div class="prerender">
<h1>${esc(C.h1a)} ${esc(C.h1b)}</h1>
<p>${esc(C.lead)}</p>
<p>${esc(HOME.ar.desc)}</p>
<h2>${esc(C.howHead)}</h2>
<ol>${C.how.map(h => '<li><strong>' + esc(h[0]) + '</strong>: ' + esc(h[1]) + '</li>').join('')}</ol>
<h2>${esc(UI.ar.footSections)}</h2>
<ul>${SECTIONS.map(x => '<li><a href="s/' + x.id + '/">' + esc(x.ar.name) + '</a>: ' + esc(SAY[x.id][0]) + '</li>').join('')}</ul>
<p><a href="ar/">${esc(UI.ar.nav.about)}</a> · <a href="ar/theories/">${esc(UI.ar.nav.library)}</a> · <a href="ar/glossary/">${esc(UI.ar.nav.glossary)}</a> · <a href="en/" hreflang="en" lang="en">OSOM in English</a></p>
<p>${esc(UI.ar.footNote)}</p>
</div>
<!-- /seo:prerender -->`;
  const rHead = /<!-- seo:head -->[\s\S]*?<!-- \/seo:head -->/, rPre = /<!-- seo:prerender -->[\s\S]*?<!-- \/seo:prerender -->/;
  if (!rHead.test(s) || !rPre.test(s)) throw new Error('index.html is missing the seo:head or seo:prerender markers');
  s = s.replace(rHead, head).replace(rPre, pre);
  return { path: '/index.html', html: s };
}

/* ---------- sitemap and llms.txt ---------- */
function sitemap(pairs) {
  const alt = p => LANGS.map(l => `<xhtml:link rel="alternate" hreflang="${l}" href="${abs(p[l])}"/>`).join('') + `<xhtml:link rel="alternate" hreflang="x-default" href="${abs(p.ar)}"/>`;
  const rows = [`  <url><loc>${ORIGIN}/</loc><lastmod>${UPDATED}</lastmod></url>`];
  for (const p of pairs) for (const l of LANGS) rows.push(`  <url><loc>${abs(p[l])}</loc><lastmod>${UPDATED}</lastmod>${alt(p)}</url>`);
  return { path: '/sitemap.xml', html: `<?xml version="1.0" encoding="UTF-8"?>
<!-- Indexable pages only: the app home and the static Arabic (MSA) and English pages. App sections live behind # in the
     app address and are never listed. Generated by hub/tools-seo.mjs. -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${rows.join('\n')}
</urlset>
` };
}
function llms() {
  const lines = ['# OSOM — أوسوم', '',
    '> منصة عربية للبحث النفسي والقياس وتنمية قدرات الأطفال، للباحث والطالب والأخصائي وولي الأمر: خطة البحث في عشر مراحل، ومختبرا القياس والإحصاء، ومكتبة نظريات علم النفس بأدلتها ونقدها، وفحص قبل التسليم، ومحاكي للأخصائي، وألعاب لأطفال المرحلة الابتدائية.',
    '> An Arabic platform for psychology research, measurement and child development: a ten-stage research plan, two labs (psychometrics and statistics), a theory library with evidence and critique, a pre-submission check, a specialist case workbench and games for primary-school children.', '',
    '## الصفحات / Pages', '',
    `- المنصة (التطبيق) / The app: ${ORIGIN}/`,
    `- عن المنصة / About: ${abs(P.landing.ar)} · ${abs(P.landing.en)}`,
    ...SECTIONS.map(s => `- ${s.ar.name} / ${s.en.name}: ${abs(P.section(s.id).ar)} · ${abs(P.section(s.id).en)}`),
    `- مكتبة النظريات / Theory library: ${abs(P.library.ar)} · ${abs(P.library.en)}`,
    `- مسرد المصطلحات / Glossary: ${abs(P.glossary.ar)} · ${abs(P.glossary.en)}`,
    '- مختبر المقاييس النفسية / Psychometrics lab: https://scales.osom.site/',
    '- مختبر الإحصاء النفسي / Statistics lab: https://stats.osom.site/', '',
    '## النظريات / Theories', '',
    ...TH.list.map(t => `- ${t.title.ar} / ${t.title.en}: ${abs(P.theory(t.id).ar)} · ${abs(P.theory(t.id).en)}`), '',
    'المحتوى القابل للفهرسة بالعربية الفصحى والإنجليزية، والعامية المصرية خيار في واجهة التطبيق فقط. الأنشطة والنتائج ليست تشخيصًا ولا اختبار ذكاء.',
    'Indexable content is in Modern Standard Arabic and English; Egyptian Arabic is an interface option inside the app only. Activities and results are not a diagnosis or an IQ test.', ''];
  return { path: '/llms.txt', html: lines.join('\n') };
}

/* ---------- build ---------- */
const files = [];
const pairs = [P.landing];
for (const l of LANGS) files.push(landing(l));
for (const s of SECTIONS) { pairs.push(P.section(s.id)); for (const l of LANGS) files.push(section(s, l)); }
pairs.push(P.library); for (const l of LANGS) files.push(library(l));
for (const t of TH.list) { pairs.push(P.theory(t.id)); for (const l of LANGS) files.push(theory(t.id, l)); }
pairs.push(P.glossary); for (const l of LANGS) files.push(glossary(l));
files.push(sitemap(pairs), llms(), indexHtml());

let changed = 0;
for (const f of files) {
  const out = path.join(HUB, f.path.endsWith('/') ? f.path + 'index.html' : f.path);
  const old = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : null;
  if (old === f.html) continue;
  changed++;
  if (CHECK) { console.log('out of date: ' + path.relative(HUB, out)); continue; }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, f.html);
}
/* pages this build no longer makes */
const made = new Set(files.map(f => path.join(HUB, f.path.endsWith('/') ? f.path + 'index.html' : f.path)));
for (const dir of ['ar', 'en', 's']) {
  const root = path.join(HUB, dir); if (!fs.existsSync(root)) continue;
  for (const f of fs.readdirSync(root, { recursive: true })) {
    const full = path.join(root, f);
    if (f.endsWith('.html') && !made.has(full)) { changed++; if (CHECK) console.log('not built any more: ' + path.relative(HUB, full)); else fs.rmSync(full); }
  }
}
if (CHECK) { if (changed) { console.log(changed + ' file(s) out of date; run node hub/tools-seo.mjs'); process.exit(1); } console.log('static pages up to date (' + files.length + ' files)'); }
else console.log((changed ? 'wrote ' + changed : 'no changes in') + ' of ' + files.length + ' files');

