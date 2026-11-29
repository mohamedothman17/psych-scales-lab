/* Pre-submission self-check: references and in-text citations. No DOM.
   Finds the reference list, reads author, year, title, venue and DOI from each entry (APA-like, Arabic and English),
   finds author-year citations in the text, and matches them both ways. On request it asks the open OpenAlex index
   about each reference (by DOI, else by title) with the same request shape as the literature explorer
   (hub/mod-explore.js: api.openalex.org/works, select, per-page, optional api_key), and compares title, authors,
   year, venue and DOI, and reads is_retracted when the index returns it. Title searches ask for pulled works too
   (include_pulled=true): since 2026 OpenAlex leaves retracted works out of searches by default, and a retracted
   reference must still be found. Requests go one at a time, spaced out,
   and answers are cached by the caller. Not found in OpenAlex is never treated as proof that a work does not exist. */
(function (root) {
  'use strict';
  var I = root.HubIntegrity = root.HubIntegrity || {}, C = I.core;
  var API = 'https://api.openalex.org/works';
  var SELECT = 'id,doi,title,display_name,publication_year,authorships,primary_location,is_retracted,is_pulled,pull_notice_works,type';

  /* ---------- normalising names and titles ---------- */
  function latinFold(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function norm(s) { return C.foldAr(latinFold(C.normDigits(s))).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim(); }
  /* family names: hyphens and apostrophes join the parts (Okonkwo-Bale, O'Brien) */
  function nname(s) { return norm(String(s || '').replace(/[-‐'’]/g, '')).replace(/(^| )(عبد|ابو|ابن|بن) (?=\S)/g, '$1$2'); }
  var PARTICLE = /^(?:van|von|de|der|den|del|da|di|la|le|du|dos|al|el)$/;
  var STOP = { the: 1, a: 1, an: 1, of: 1, and: 1, in: 1, on: 1, for: 1, to: 1, with: 1, 'في': 1, 'من': 1, 'على': 1, 'الى': 1, 'عن': 1, 'و': 1 };
  function words(s) { return norm(s).split(' ').filter(function (w) { return w && !STOP[w]; }); }
  function dice(a, b) {
    var A = words(a), Bw = words(b); if (!A.length || !Bw.length) return 0;
    var m = {}, hit = 0; Bw.forEach(function (w) { m[w] = (m[w] || 0) + 1; });
    A.forEach(function (w) { if (m[w]) { hit++; m[w]--; } });
    return 2 * hit / (A.length + Bw.length);
  }
  function tri(s) { s = ' ' + norm(s) + ' '; var o = {}; for (var i = 0; i < s.length - 2; i++) o[s.substr(i, 3)] = 1; return o; }
  function triSim(a, b) { var A = tri(a), Bt = tri(b), n = 0, x = 0; Object.keys(A).forEach(function (k) { n++; if (Bt[k]) x++; }); var nb = Object.keys(Bt).length; return n + nb ? 2 * x / (n + nb) : 0; }
  /* loose: the work is already pinned by a DOI, so a short index title contained in the full title counts (subtitles are often dropped). */
  function contain(a, b, min) { var A = words(a), Bw = words(b), s = A.length <= Bw.length ? A : Bw, l = A.length <= Bw.length ? Bw : A; if (s.length < min) return 0; var hit = s.filter(function (w) { return l.indexOf(w) > -1; }).length; return hit / s.length; }
  function mainTitle(t) { return String(t || '').split(/\s*[:؟?]\s+|\s[–—-]\s/)[0]; }
  function titleSim(a, b, loose) {
    var s = Math.max(dice(a, b), triSim(a, b), contain(a, b, loose ? 2 : 4) >= 1 ? 0.95 : 0);
    if (loose && s < 0.95 && norm(mainTitle(a)) && (norm(mainTitle(a)) === norm(b) || norm(mainTitle(b)) === norm(a))) s = 0.95;
    return s;
  }

  /* ---------- reference list ---------- */
  var HEAD = /^(?:\d+[.\-)]?\s*)?(?:references|reference list|bibliography|works cited|literature cited|sources|المراجع|قائمة المراجع|المصادر والمراجع|المصادر|مراجع البحث|ثبت المراجع|المراجع العربية|المراجع الأجنبية|المراجع الإنجليزية|أولا:? المراجع العربية|ثانيا:? المراجع الأجنبية)\s*[:：]?$/i;
  var SUBHEAD = /^(?:أولا|ثانيا|أولًا|ثانيًا)?\s*[:\-]?\s*(?:المراجع|المصادر)\s+(?:العربية|الأجنبية|الإنجليزية)|^(?:arabic|english|foreign)\s+references$/i;
  var STOPHEAD = /^(?:appendix|appendices|annex|الملاحق|ملحق|الملحق|ملاحق البحث)\b/i;
  var YEAR = /\(\s*(\d{4})([a-z]|[أ-ي])?\s*(?:,[^)]{0,30})?\)|\(\s*(n\.\s?d\.|د\.\s?ت\.?|بدون تاريخ)\s*\)/i;
  var DOI = /\b(10\.\d{4,9}\/[^\s"<>]+)/i;
  function cleanDoi(d) { return d.replace(/[.,;:)\]}>]+$/, '').toLowerCase(); }
  function startsLikeRef(t) { return /^[A-Z][A-Za-z'’\-]+(?:\s[A-Z][A-Za-z'’\-]+)?,\s*(?:[A-Z]\.|[A-Z][a-z]+)/.test(t) || /^[؀-ۿ]/.test(t) && YEAR.test(C.normDigits(t.slice(0, 160))) || /^[A-Z][\w &'’.-]{2,80}\.?\s*\(\s*\d{4}/.test(t); }

  function findList(doc) {
    var at = -1;
    for (var i = doc.paras.length - 1; i >= 0; i--) { var t = doc.paras[i].text.trim(); if (t.length < 60 && HEAD.test(t)) { at = i; if (!SUBHEAD.test(t)) break; } }
    var from = at + 1, to = doc.paras.length;
    if (at < 0) {
      var run = 0, start = -1;
      for (var k = doc.paras.length - 1; k >= 0; k--) { if (startsLikeRef(doc.paras[k].text.trim()) && YEAR.test(C.normDigits(doc.paras[k].text))) { run++; start = k; } else if (run >= 3) break; else { run = 0; start = -1; } }
      if (run < 3) return { head: -1, from: -1, to: -1, entries: [] };
      from = start; at = -1;
    }
    for (var j = from; j < to; j++) if (STOPHEAD.test(doc.paras[j].text.trim())) { to = j; break; }
    var entries = [];
    for (var p = from; p < to; p++) {
      var tx = doc.paras[p].text.trim();
      if (!tx || SUBHEAD.test(tx) || HEAD.test(tx)) continue;
      var last = entries[entries.length - 1];
      var hasYear = YEAR.test(C.normDigits(tx.slice(0, 200)));
      if (last && !hasYear && !startsLikeRef(tx) && (doc.kind === 'pdf' || tx.length < 60 || /^(?:https?:|doi)/i.test(tx))) { last.text += ' ' + tx; last.paras.push(p); continue; }
      entries.push({ text: tx, para: p, paras: [p] });
    }
    return { head: at, from: from, to: to, entries: entries.map(function (e, i) { return parseRef(e, i); }) };
  }

  function parseRef(e, i) {
    var t = C.normDigits(e.text), y = YEAR.exec(t), d = DOI.exec(t);
    var r = { i: i, text: e.text, para: e.para, paras: e.paras, year: '', suf: '', nd: false, authors: '', names: [], first: '', title: '', venue: '', doi: d ? cleanDoi(d[1]) : '', ar: /[؀-ۿ]/.test(e.text) };
    if (y) { r.year = y[1] || ''; r.suf = y[2] || ''; r.nd = !!y[3]; r.authors = t.slice(0, y.index).replace(/[\s.,،]+$/, '').trim(); var rest = t.slice(y.index + y[0].length).replace(/^[\s.,،:]+/, ''); splitTitle(r, rest); }
    else { var m = /[\s,.(](\d{4})[a-z]?[.,)]/.exec(t); if (m) { r.year = m[1]; r.authors = t.slice(0, m.index).replace(/[\s.,،]+$/, ''); splitTitle(r, t.slice(m.index + m[0].length).replace(/^[\s.,]+/, '')); } }
    r.names = nameTokens(r.authors, r.ar);
    r.first = r.names.length ? r.names[0] : '';
    return r;
  }
  function splitTitle(r, rest) {
    rest = rest.replace(/https?:\/\/\S+/g, '').replace(DOI, '').trim();
    var m = /^(.{6,400}?[^A-Z\s])([.?!؟])\s+(.*)$/.exec(rest);
    if (m) { r.title = (m[1] + (m[2] === '.' ? '' : m[2])).replace(/\s*\[[^\]]*\]\s*$/, '').trim(); r.venue = m[3].split(/,\s*\d|،\s*\d|\.\s/)[0].replace(/[.,،\s]+$/, '').trim(); }
    else r.title = rest.replace(/[.\s]+$/, '');
  }
  /* Family names, first author first. English "Smith, J. A., & Doe, B." and Arabic "علي، محمد أحمد؛ و..." or natural order. */
  function nameTokens(a, ar) {
    a = String(a || '');
    if (!ar || /[A-Za-z]/.test(a.slice(0, 3))) {
      var out = [], re = /([A-Z][A-Za-z'’\-]+(?:\s(?:van|de|der|von|del|da|la|le)\s[A-Z][A-Za-z'’\-]+)?(?:\s[A-Z][A-Za-z'’\-]{1,})?),\s*(?:[A-Z]\.[\s-]*)+/g, m;
      while ((m = re.exec(a))) out.push(nname(m[1]).split(' ').pop());
      if (!out.length) { var w = nname(a).split(' ').filter(Boolean); if (w.length) out.push(w[0]); }
      return out;
    }
    var parts = a.split(/[؛;]|\s+و(?=[؀-ۿ])|،\s*و\s*|\s&\s/).map(function (s) { return s.trim(); }).filter(Boolean);
    var names = [];
    parts.forEach(function (p) {
      var segs = p.split('،').map(function (s) { return nname(s); }).filter(Boolean);
      if (segs.length >= 2 && segs[0].split(' ').length <= 3) names.push(segs[0].split(' ').filter(function (w) { return w.length > 1; }).slice(-1)[0] || segs[0]);
      else segs.forEach(function (s) { var w = s.split(' ').filter(function (x) { return x.length > 1; }); if (w.length) names.push(w[w.length - 1]); });
    });
    return names;
  }

  /* ---------- in-text citations ---------- */
  var PREFIX = /^(?:e\.g\.,?|see(?: also)?|cf\.|i\.e\.,?|for (?:a )?review,? see|انظر|راجع|مثل|مثلا|مثلًا|على سبيل المثال)\s*/i;
  function citations(doc, list) {
    var out = [];
    doc.paras.forEach(function (p, pi) {
      if (list.from >= 0 && pi >= list.from && pi < list.to) return;
      var t = C.normDigits(p.text), m, re = /\(([^()]{2,300}?)\)/g;
      while ((m = re.exec(t))) {
        var inner = m[1];
        if (!/\d{4}[a-zأ-ي]?|n\.\s?d\.|د\.\s?ت/.test(inner) || !/[A-Za-z؀-ۿ]{2}/.test(inner)) continue;
        if (/^\s*(?:N|n|ن|p|M|SD|r|t|F)\s*[=<>]/.test(inner)) continue;
        inner.split(/[;؛]/).forEach(function (part) {
          part = part.trim().replace(PREFIX, '');
          var ym = /(\d{4})([a-z]|[أ-ي])?|(n\.\s?d\.|د\.\s?ت)/.exec(part); if (!ym) return;
          var who = part.slice(0, ym.index).replace(/[\s,،]+$/, '').trim();
          if (!who || !/[A-Za-z؀-ۿ]{2}/.test(who) || who.length > 120) return;
          var years = []; part.replace(/(\d{4})([a-z])?|(n\.\s?d\.|د\.\s?ت)/g, function (x, yy, s, nd) { years.push({ y: yy || '', s: s || '', nd: !!nd }); return x; });
          years.forEach(function (Y) { out.push(mk(pi, who, Y, m.index, m.index + m[0].length, 'paren', p.text)); });
        });
      }
      var reN = /([A-Z][A-Za-z'’\-]+(?:\s+(?:and|&)\s+[A-Z][A-Za-z'’\-]+)?(?:\s+et\s+al\.)?)\s+\((\d{4})([a-z])?(?:,\s*p+\.\s*\d+)?\)/g;
      while ((m = reN.exec(t))) out.push(mk(pi, m[1], { y: m[2], s: m[3] || '' }, m.index, m.index + m[0].length, 'narr', p.text));
      var reA = /((?:[؀-ۿ]{2,}\s+){0,1}[؀-ۿ]{2,}(?:\s+(?:وآخرون|وآخرين|وزملاؤه|وزملائه))?)\s*\((\d{4})\)/g;
      while ((m = reA.exec(t))) {
        var w = m[1].replace(/^(?:دراسة|ويرى|يرى|يشير|أشار|ذكر|وذكر|وجد|توصل|وتوصل|أكد|وأكد|ويؤكد|حسب|وفقا ل|وفقًا ل|بحسب|عند|قام|أجرى)\s+/, '');
        out.push(mk(pi, w, { y: m[2], s: '' }, m.index, m.index + m[0].length, 'narr', p.text));
      }
    });
    return out;
  }
  function mk(pi, who, Y, a, b, kind, text) {
    var ar = /[؀-ۿ]/.test(who);
    var clean = who.replace(/\bet\s+al\.?/i, '').replace(/وآخرون|وآخرين|وزملاؤه|وزملائه/, '');
    var toks = nname(clean).split(' ').filter(function (w) { return w.length > 1 && !/^(and|و)$/.test(w); });
    while (!ar && toks.length > 1 && PARTICLE.test(toks[0])) toks.shift();
    var first = ar ? (toks.length ? toks[toks.length > 1 && clean.indexOf('،') < 0 && !/\s(?:و|&)/.test(clean) ? toks.length - 1 : 0] : '') : (toks.length ? toks[0] : '');
    if (!ar && /\s(?:and|&)\s/.test(clean)) first = nname(clean.split(/\s(?:and|&)\s/)[0]).split(' ').pop();
    return { para: pi, who: who.trim(), toks: toks, first: first, year: Y.y, suf: Y.s, nd: Y.nd, start: a, end: b, kind: kind, ar: ar, text: text.slice(a, b) };
  }

  function sameYear(c, r) { if (c.nd || r.nd) return c.nd && r.nd; return c.year === r.year && (!c.suf || !r.suf || c.suf === r.suf); }
  function nameHit(c, r) {
    if (!c.first) return false;
    if (r.names.indexOf(c.first) > -1) return true;
    if (c.ar) return c.toks.some(function (t) { return t.length > 2 && nname(r.authors).split(' ').indexOf(t) > -1; });
    return nname(r.authors).split(' ').indexOf(c.first) > -1;
  }

  function match(doc) {
    var list = findList(doc), cites = citations(doc, list), refs = list.entries;
    refs.forEach(function (r) { r.cited = []; r.near = []; });
    cites.forEach(function (c) {
      c.ref = null; c.near = null;
      for (var i = 0; i < refs.length; i++) if (nameHit(c, refs[i]) && sameYear(c, refs[i])) { c.ref = refs[i]; refs[i].cited.push(c); break; }
      if (!c.ref) for (var j = 0; j < refs.length; j++) if (nameHit(c, refs[j])) { c.near = refs[j]; refs[j].near.push(c); break; }
    });
    var numeric = 0; doc.paras.forEach(function (p, pi) { if (list.from >= 0 && pi >= list.from) return; var mm = p.text.match(/\[\d+(?:[,–-]\s*\d+)*\]/g); if (mm) numeric += mm.length; });
    return { list: list, refs: refs, cites: cites, numeric: numeric };
  }

  /* ---------- findings that need no network ---------- */
  function findings(doc, M) {
    var F = [];
    var groups = {};
    M.cites.forEach(function (c) { if (c.ref) return; var k = c.first + '|' + c.year + c.suf; (groups[k] = groups[k] || []).push(c); });
    Object.keys(groups).forEach(function (k) {
      var g = groups[k], c = g[0], where = g.map(function (x) { return x.para + 1; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
      var pas = C.snippet(doc, c.para, c.start, c.end);
      if (c.near) F.push(C.finding({ mod: 'refs', cat: 'year', key: k, loc: { p: c.para, page: doc.paras[c.para].page }, passage: pas, title: 'السنة في الاستشهاد مختلفة عن قايمة المراجع',
        evidence: ['في النص: ' + c.who + '، ' + (c.year || 'بدون تاريخ') + c.suf, 'في القايمة: ' + C.visible(c.near.text.slice(0, 160)) + (c.near.text.length > 160 ? '…' : ''), (where.length === 1 ? 'في فقرة ' + where[0] + (g.length > 1 ? ' (' + g.length + ' مرات)' : '') : 'اتكرر في ' + g.length + ' مواضع (فقرات ' + where.join('، ') + ')')],
        conf: 'mid', confWhy: 'نفس اسم المؤلف موجود في القايمة بسنة تانية', innocent: ['طبعة أو سنة نشر إلكتروني مختلفة', 'مرجعين لنفس المؤلف والتاني ناقص من القايمة'], action: 'وحّد السنة بين النص والقايمة.' }));
      else F.push(C.finding({ mod: 'refs', cat: 'missing', key: k, loc: { p: c.para, page: doc.paras[c.para].page }, passage: pas, title: 'استشهاد في النص ملهوش مرجع في القايمة',
        evidence: ['في النص: ' + c.who + '، ' + (c.year || 'بدون تاريخ') + c.suf, M.list.entries.length ? 'ملقيناش مرجع بنفس الاسم في قايمة المراجع (' + M.list.entries.length + ' مرجع)' : 'ملقيناش قايمة مراجع أصلاً', (where.length === 1 ? 'في فقرة ' + where[0] + (g.length > 1 ? ' (' + g.length + ' مرات)' : '') : 'اتكرر في ' + g.length + ' مواضع (فقرات ' + where.join('، ') + ')')],
        conf: M.list.entries.length ? 'mid' : 'low', confWhy: 'المطابقة بالاسم والسنة؛ الأسماء العربية ممكن تتكتب بأكتر من شكل',
        innocent: ['الاسم مكتوب بشكل مختلف في القايمة (اسم العائلة مقابل الاسم الأول)', 'المرجع في قايمة تانية (ملحق أو هوامش)', 'استشهاد بمصدر ثانوي («كما ورد في»)'], action: 'ضيف المرجع للقايمة، أو وحّد كتابة الاسم.' }));
    });
    M.refs.forEach(function (r) {
      if (r.cited.length || r.near.length) return;
      F.push(C.finding({ mod: 'refs', cat: 'uncited', key: 'u' + r.i + r.text.slice(0, 40), loc: { p: r.para, page: doc.paras[r.para].page, label: 'قايمة المراجع' }, passage: C.snippet(doc, r.para, 0, Math.min(doc.paras[r.para].text.length, 90), 0),
        title: 'مرجع في القايمة ملوش استشهاد في النص', evidence: ['الاسم الأول: ' + (r.first || 'مش واضح') + '، السنة: ' + (r.year || (r.nd ? 'بدون تاريخ' : 'مش واضحة'))],
        conf: r.first && (r.year || r.nd) ? 'mid' : 'low', confWhy: r.first ? 'دوّرنا على الاسم والسنة في النص كله' : 'مقدرناش نقرا اسم المؤلف من المرجع بثقة',
        innocent: ['الاستشهاد جوه جدول أو شكل أو حاشية مقريناهاش', 'الاسم مكتوب بشكل مختلف في النص', 'قايمة قراءات إضافية مقصودة'], action: 'استشهد بيه في مكانه، أو شيله من القايمة.' }));
    });
    var seen = {};
    M.refs.forEach(function (r) {
      var raw = C.normDigits(r.text);
      if (/\b10\.\s+\d{4}|\b10\.\d{4,9}\/\s+\S|\b10\.\d{4,9}\s+\//i.test(raw)) F.push(C.finding({ mod: 'refs', cat: 'doi-bad', key: 'db' + r.i, loc: { p: r.para, label: 'قايمة المراجع' }, passage: C.snippet(doc, r.para, 0, Math.min(90, doc.paras[r.para].text.length), 0),
        title: 'DOI مكتوب بشكل مكسور', evidence: ['فيه مسافة جوه الـ DOI، فالرابط مش هيفتح'], conf: 'mid', confWhy: 'شكل الـ DOI مش مطابق للصيغة', innocent: ['نسخ من PDF قسّم السطر'], action: 'اكتب الـ DOI بشكل https://doi.org/10.xxxx/… من غير مسافات.' }));
      if (r.doi) { if (seen[r.doi]) F.push(C.finding({ mod: 'refs', cat: 'doi-dup', key: 'dd' + r.doi, loc: { p: r.para, label: 'قايمة المراجع' }, passage: C.snippet(doc, r.para, 0, Math.min(90, doc.paras[r.para].text.length), 0),
        title: 'نفس الـ DOI على مرجعين', evidence: ['10.' + r.doi.slice(3) + ' موجود كمان في مرجع رقم ' + (seen[r.doi].i + 1)], conf: 'high', confWhy: 'الـ DOI معرّف فريد لعمل واحد', innocent: ['مرجع متكرر في القايمة بالغلط'], action: 'امسح التكرار أو صحّح الـ DOI.' })); else seen[r.doi] = r; }
    });
    return C.uniqueIds(F);
  }

  /* ---------- OpenAlex ---------- */
  function work(w) {
    w = w && typeof w === 'object' ? w : {};
    var src = w.primary_location && w.primary_location.source;
    return {
      id: /^https:\/\/openalex\.org\/W\d+$/.test(w.id || '') ? w.id : '', doi: /^https:\/\/doi\.org\/10\.\S+$/i.test(w.doi || '') ? w.doi : '',
      title: String(w.title || w.display_name || '').replace(/<[^>]+>/g, ''), year: typeof w.publication_year === 'number' ? w.publication_year : null,
      authors: Array.isArray(w.authorships) ? w.authorships.map(function (a) { return a && a.author ? String(a.author.display_name || '') : ''; }).filter(Boolean) : [],
      venue: src ? String(src.display_name || '') : '', retracted: typeof w.is_retracted === 'boolean' ? w.is_retracted : null, type: String(w.type || ''),
      /* retraction, withdrawal or removal notices OpenAlex holds (Retraction Watch, Crossref, PubMed) */
      notices: Array.isArray(w.pull_notice_works) ? w.pull_notice_works.filter(function (n) { return n && /^https:\/\/openalex\.org\/W\d+$/.test(n.id || ''); }).slice(0, 5).map(function (n) { return { id: n.id, title: String(n.display_name || ''), type: String(n.link_type || '') }; }) : [],
      pulled: w.is_pulled === true,
      /* journal lists the venue is on, as OpenAlex records them (allow lists only; OpenAlex keeps no deny list) */
      doaj: src && typeof src.is_in_doaj === 'boolean' ? src.is_in_doaj : null, lists: src && Array.isArray(src.listed_in) ? src.listed_in.filter(function (x) { return typeof x === 'string'; }).slice(0, 40) : null,
      issn: src && typeof src.issn_l === 'string' ? src.issn_l : '', srcId: src && /^https:\/\/openalex\.org\/S\d+$/.test(src.id || '') ? src.id : ''
    };
  }
  function compare(r, w, via) {
    var ts = r.title ? titleSim(r.title, w.title, via === 'doi') : 0, diffs = [], au = w.authors.map(function (n) { return nname(n).split(' ').pop(); });
    var firstOk = !r.first ? null : au.some(function (x) { return x === r.first; }) || w.authors.some(function (n) { return nname(n).split(' ').indexOf(r.first) > -1; });
    var yd = r.year && w.year ? Math.abs(+r.year - w.year) : null;
    var vs = r.venue && w.venue ? titleSim(r.venue, w.venue) : null;
    if (r.title && ts < 0.9) diffs.push(ts < 0.5 ? 'العنوان مختلف تمامًا' : 'العنوان مختلف شوية (تشابه ' + Math.round(ts * 100) + '%)');
    if (firstOk === false) diffs.push('المؤلف الأول في المرجع (' + r.first + ') مش ضمن مؤلفي العمل في الفهرس');
    if (yd) diffs.push('السنة في المرجع ' + r.year + ' وفي الفهرس ' + w.year + (yd === 1 ? ' (ممكن فرق نشر إلكتروني وورقي)' : ''));
    if (vs != null && vs < 0.5) diffs.push('الدورية في المرجع «' + r.venue + '» وفي الفهرس «' + w.venue + '»');
    var status = !diffs.length ? 'verified' : 'partial';
    if (via === 'doi' && r.title && ts < 0.5) status = 'doi-other';
    return { status: status, ts: ts, firstOk: firstOk, yd: yd, vs: vs, diffs: diffs };
  }
  function query(params, key) {
    var q = []; Object.keys(params).forEach(function (n) { if (params[n] !== '' && params[n] != null) q.push(n + '=' + encodeURIComponent(params[n])); });
    if (key) q.push('api_key=' + encodeURIComponent(key));
    return API + '?' + q.join('&');
  }
  function ask(fetchFn, url, timeout) {
    return new Promise(function (resolve) {
      var done = false, ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var t = setTimeout(function () { if (ctl) ctl.abort(); fin({ err: 'time' }); }, timeout || 20000);
      function fin(x) { if (done) return; done = true; clearTimeout(t); resolve(x); }
      var req; try { req = fetchFn(url, ctl ? { signal: ctl.signal } : {}); } catch (e) { return fin({ err: 'net' }); }
      req.then(function (r) {
        if (r.status === 429) return fin({ err: 'limit' });
        if (r.status === 401 || r.status === 403) return fin({ err: 'auth' });
        if (r.status === 400 || r.status === 404) return fin({ err: 'bad' });
        if (!r.ok) return fin({ err: 'server' });
        return r.json().then(function (j) { if (!j || !j.meta || !Array.isArray(j.results)) return fin({ err: 'shape' }); fin({ json: j }); }, function () { fin({ err: 'shape' }); });
      }, function () { fin({ err: 'net' }); });
    });
  }
  function searchTitle(t) { return norm(t).split(' ').slice(0, 24).join(' '); }
  /* The cache keys one reference can use, so a caller can load them before a run. */
  function cacheKeys(r) { var k = []; if (r.doi) k.push('doi:' + r.doi); if (r.title) k.push('t:' + C.hid(searchTitle(r.title))); return k; }
  /* Cached per request (the index answer), compared fresh each time, so two references sharing a DOI are judged on their own text. */
  async function cached(o, key, url) {
    var hit = o.cache && o.cache.get(key);
    if (hit && hit.v === 3) return { works: hit.works, cached: true };
    var a = await ask(o.fetch, url, o.timeout);
    if (a.err) return { err: a.err };
    var works = a.json.results.slice(0, 5).map(work);
    if (o.cache) o.cache.set(key, { v: 3, at: o.now || '', works: works });
    if (o.wait) await o.wait();
    return { works: works };
  }
  /* Verifies one reference. o: { fetch, key, cache: { get(k), set(k, v) }, wait() }. Resolves to a result, never throws. */
  async function verifyOne(r, o) {
    if (!r.doi && (!r.title || norm(r.title).length < 8)) return { status: 'skip', why: 'مقدرناش نقرا عنوان أو DOI من المرجع' };
    var res = null, fromCache = true;
    if (r.doi && /^10\.\d{4,9}\/\S+$/.test(r.doi)) {
      var a = await cached(o, 'doi:' + r.doi, query({ filter: 'doi:' + r.doi, select: SELECT, 'per-page': 1 }, o.key));
      if (a.err) return { status: 'error', err: a.err };
      fromCache = fromCache && a.cached;
      if (a.works.length) res = Object.assign({ via: 'doi', work: a.works[0] }, compare(r, a.works[0], 'doi'));
    }
    if (!res && r.title) {
      var st = searchTitle(r.title), b = await cached(o, 't:' + C.hid(st), query({ search: st, select: SELECT, 'per-page': 5, include_pulled: 'true' }, o.key));
      if (b.err) return { status: 'error', err: b.err };
      fromCache = fromCache && b.cached;
      var best = null, bs = 0;
      b.works.forEach(function (w2) { var s2 = titleSim(r.title, w2.title); if (s2 > bs) { bs = s2; best = w2; } });
      if (best && bs >= 0.75) res = Object.assign({ via: 'title', work: best }, compare(r, best, 'title'));
      if (res && r.doi) {
        if (res.work.doi && res.work.doi.toLowerCase() !== 'https://doi.org/' + r.doi) res.diffs.push('الـ DOI في المرجع مش موجود في الفهرس، والعمل اللي لقيناه بالعنوان ليه DOI تاني: ' + res.work.doi);
        else res.diffs.push('الـ DOI المكتوب مش موجود في الفهرس');
        res.status = 'partial';
      }
    }
    if (!res) res = { status: 'notfound', via: r.doi ? 'doi+title' : 'title' };
    res.cached = fromCache;
    return res;
  }
  var ERR = { net: 'مقدرناش نوصل لفهرس OpenAlex. ممكن النت مقطوع. باقي الفحص شغال من غير نت.', time: 'الفهرس اتأخر في الرد.', limit: 'وصلنا للحد المسموح من OpenAlex دلوقتي (رد 429). استنى شوية، أو حط مفتاح OpenAlex المجاني من إعدادات مستكشف الأدبيات.', auth: 'OpenAlex رفض الطلب (مفتاح غلط أو مطلوب مفتاح). راجع المفتاح في إعدادات مستكشف الأدبيات.', bad: 'الفهرس مفهمش الطلب.', server: 'في مشكلة عند OpenAlex نفسه دلوقتي.', shape: 'الرد اللي جه من الفهرس مش بالشكل المتوقع.' };
  function verifyFindings(doc, M, V) {
    var F = [];
    M.refs.forEach(function (r) {
      var v = V[r.i]; if (!v) return;
      var loc = { p: r.para, page: doc.paras[r.para].page, label: 'قايمة المراجع، مرجع ' + (r.i + 1) };
      var pas = C.snippet(doc, r.para, 0, Math.min(doc.paras[r.para].text.length, 120), 0);
      if (v.work && v.work.retracted === true) F.push(C.finding({ mod: 'refs', cat: 'retracted', key: 'rt' + r.i, loc: loc, passage: pas, title: 'الفهرس معلّم العمل ده إنه «مسحوب»',
        evidence: ['OpenAlex: is_retracted = true', 'العمل في الفهرس: ' + v.work.title + (v.work.year ? ' (' + v.work.year + ')' : '')], conf: 'mid', confWhy: 'الحقل جاي من OpenAlex، واتنشر إنه أحيانًا بيعلّم التصحيحات كأنها سحب',
        innocent: ['العمل اتصحّح بس ومش مسحوب', 'الإشارة لعمل مسحوب مقصودة (بتناقش السحب نفسه)'], action: 'افتح صفحة العمل عند الناشر واتأكد. لو مسحوب فعلاً، اذكر ده أو استبدل المرجع.' }));
      if (v.status === 'doi-other') F.push(C.finding({ mod: 'refs', cat: 'doi-other', key: 'do' + r.i, loc: loc, passage: pas, title: 'الـ DOI بيودّي لعمل تاني',
        evidence: ['العنوان في المرجع: ' + r.title, 'الـ DOI في الفهرس لعمل بعنوان: ' + v.work.title], conf: 'high', confWhy: 'الـ DOI معرّف فريد، والعنوانين مختلفين تمامًا', innocent: ['خطأ نسخ في رقم الـ DOI', 'الـ DOI لفصل أو مراجعة للعمل'], action: 'دوّر على الـ DOI الصحيح من صفحة العمل عند الناشر.' }));
      else if (v.status === 'partial') F.push(C.finding({ mod: 'refs', cat: 'partial', key: 'pa' + r.i, loc: loc, passage: pas, title: 'المرجع متطابق جزئيًا مع الفهرس',
        evidence: v.diffs.concat(['العمل في الفهرس: ' + v.work.title + (v.work.year ? ' (' + v.work.year + ')' : '') + (v.work.venue ? '، ' + v.work.venue : '')]), conf: 'low', confWhy: 'لقينا عمل قريب، والفروق ممكن تكون في الفهرس نفسه',
        innocent: ['الفهرس نفسه فيه بيانات ناقصة أو مختلفة', 'طبعة تانية أو ترجمة', 'خطأ كتابة بسيط في المرجع'], action: 'قارن المرجع بصفحة العمل عند الناشر وصحّح المختلف.' }));
      else if (v.status === 'notfound') F.push(C.finding({ mod: 'refs', cat: 'notfound', key: 'nf' + r.i, loc: loc, passage: pas, title: 'ملقيناش المرجع في OpenAlex',
        evidence: ['دوّرنا ' + (r.doi ? 'بالـ DOI وبالعنوان' : 'بالعنوان') + ' ومفيش عمل قريب كفاية', 'ده مش دليل إن المرجع مش موجود'], conf: 'low', confWhy: r.ar ? 'الدوريات العربية متغطية بشكل ضعيف في الفهرس' : 'الكتب والرسائل والتقارير متغطية أقل من المقالات',
        innocent: ['دورية عربية أو محلية مش متفهرسة', 'كتاب أو رسالة جامعية أو تقرير', 'العنوان في المرجع مكتوب بشكل مختلف'], action: 'اتأكد من المرجع في بنك المعرفة المصري أو موقع الدورية أو الجامعة.' }));
    });
    return C.uniqueIds(F);
  }

  I.refs = { API: API, SELECT: SELECT, norm: norm, titleSim: titleSim, findList: findList, parseRef: parseRef, citations: citations, match: match, findings: findings,
    nname: nname, work: work, compare: compare, query: query, verifyOne: verifyOne, verifyFindings: verifyFindings, cacheKeys: cacheKeys, ERR: ERR, nameTokens: nameTokens };
  if (typeof module !== 'undefined' && module.exports) module.exports = I;
})(typeof window !== 'undefined' ? window : globalThis);
