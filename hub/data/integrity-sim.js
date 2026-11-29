/* Pre-submission self-check: similarity with files the user chose. No DOM.
   Words are normalised (Arabic: alef forms, ya and alef maqsura, ta marbuta, hamza seats, diacritics and tatweel,
   as in hub/mod-cases.js; English: lower case, accents dropped; both: invisible characters dropped and Cyrillic or
   Greek look-alikes folded to Latin, so those tricks cannot hide a match; then light-stemmed by integrity-orig.js, so
   clitics such as wa-, bi-, al- and plural endings do not hide a match either). Every run of 5 words is hashed and a
   subset is kept by winnowing (Schleimer, Wilkerson and Aiken, 2003; window 4, so any shared run of 8 or more words
   is guaranteed to be seen). Shared fingerprints are grown into the longest word-for-word passages, close passages
   are joined, and each passage is labelled by whether it sits inside quotation marks and is followed by a citation.
   No cross-language and no meaning-level (paraphrase) matching. */
(function (root) {
  'use strict';
  var I = root.HubIntegrity = root.HubIntegrity || {}, C = I.core;
  var K = 5, W = 4, MIN = 8, GAP = 3;
  var WORDCH = /[\p{L}\p{M}\p{N}ـ​-‍⁠﻿­]/u;

  function normTok(raw) {
    var s = I.text ? I.text.clean(raw) : String(raw).normalize('NFKC');
    s = C.foldAr(s.normalize('NFD').replace(/[̀-ͯ]/g, '')).toLowerCase();
    s = s.replace(/[^\p{L}\p{N}]/gu, '');
    /* light stem from the originality engine, so «والطلاب» and «الطلاب» are the same word here too */
    return I.orig && s ? I.orig.stem(s) : s;
  }
  function tokens(text) {
    var out = [], i = 0, n = text.length;
    while (i < n) {
      if (!WORDCH.test(text[i])) { i++; continue; }
      var a = i; while (i < n && WORDCH.test(text[i])) i++;
      var t = normTok(text.slice(a, i));
      if (t) out.push({ n: t, a: a, b: i });
    }
    return out;
  }
  function prints(toks) {
    var hs = [];
    for (var i = 0; i + K <= toks.length; i++) { var s = toks[i].n; for (var j = 1; j < K; j++) s += ' ' + toks[i + j].n; hs.push(C.hash(s)); }
    var fp = [], last = -1;
    if (hs.length && hs.length < W) { var mi = 0; for (var q = 1; q < hs.length; q++) if (hs[q] <= hs[mi]) mi = q; fp.push({ h: hs[mi], i: mi }); return fp; }
    for (var w0 = 0; w0 + W <= hs.length; w0++) {
      var m = w0; for (var k = w0 + 1; k < w0 + W; k++) if (hs[k] <= hs[m]) m = k;
      if (m !== last) { fp.push({ h: hs[m], i: m }); last = m; }
    }
    return fp;
  }
  function prepare(text, name, kind) {
    var toks = tokens(text), idx = {};
    prints(toks).forEach(function (f) { var l = idx[f.h] || (idx[f.h] = []); if (l.length < 40) l.push(f.i); });
    return { name: name, kind: kind || 'paper', text: text, toks: toks, idx: idx, words: toks.length };
  }

  /* quotation spans in the document text */
  function quotes(text) {
    var spans = [], pairs = [['“', '”'], ['«', '»'], ['„', '“']], i;
    pairs.forEach(function (p) {
      var at = -1;
      for (i = 0; i < text.length; i++) { if (text[i] === p[0] && at < 0) at = i; else if (text[i] === p[1] && at >= 0) { spans.push([at, i + 1]); at = -1; } else if (text[i] === '\n' && at >= 0 && i - at > 2000) at = -1; }
    });
    var open = -1;
    for (i = 0; i < text.length; i++) if (text[i] === '"') { if (open < 0) open = i; else { spans.push([open, i + 1]); open = -1; } } else if (text[i] === '\n') open = -1;
    return spans;
  }
  var CITE_AFTER = /^[^\n]{0,40}?(?:\([^()\n]{0,160}?(?:\d{4}|n\.\s?d\.|د\.\s?ت)[a-z]?[^()\n]{0,40}\)|\[\d+(?:[,–-]\s*\d+)*\])/;
  var CITE_BEFORE = /(?:[A-Z][A-Za-z'’\-]+(?:\s+(?:et al\.|and|&)\s*[A-Z]?[A-Za-z'’\-]*)?|[؀-ۿ]{2,}(?:\s+[؀-ۿ]{2,})?)\s*\((?:\d{4}|[٠-٩]{4})[a-z]?\)[^.\n]{0,120}$/;

  /* pid: paragraph of each document word; passages never cross a paragraph boundary. */
  function compare(docText, docToks, src, pid) {
    var out = [], covered = {};
    var dprints = prints(docToks);
    dprints.forEach(function (f) {
      var list = src.idx[f.h]; if (!list) return;
      list.forEach(function (j) {
        var i = f.i;
        if (covered[i + ':' + (j - i)]) return;
        for (var q = 0; q < K; q++) if (!docToks[i + q] || !src.toks[j + q] || docToks[i + q].n !== src.toks[j + q].n) return;
        var a = i, b = j; while (a > 0 && b > 0 && docToks[a - 1].n === src.toks[b - 1].n) { a--; b--; }
        var e = i + K, f2 = j + K; while (e < docToks.length && f2 < src.toks.length && docToks[e].n === src.toks[f2].n) { e++; f2++; }
        for (var z = a; z < e; z++) covered[z + ':' + (j - i)] = 1;
        var cut = a;
        for (var y = a + 1; y <= e; y++) if (y === e || (pid && pid[y] !== pid[y - 1])) { out.push({ d0: cut, d1: y, s0: b + (cut - a), s1: b + (y - a) }); cut = y; }
      });
    });
    out.sort(function (x, y) { return x.d0 - y.d0 || y.d1 - x.d1; });
    var merged = [];
    out.forEach(function (m) {
      var c = merged[merged.length - 1];
      if (c && (!pid || pid[m.d0] === pid[c.d0]) && m.d0 <= c.d1 + GAP && m.s0 >= c.s0 && m.s0 <= c.s1 + GAP && m.d1 > c.d1) { c.d1 = m.d1; c.s1 = Math.max(c.s1, m.s1); c.edits = true; c.parts.push(m); }
      else if (c && m.d0 >= c.d0 && m.d1 <= c.d1) { /* inside */ }
      else merged.push({ d0: m.d0, d1: m.d1, s0: m.s0, s1: m.s1, edits: false, parts: [m] });
    });
    return merged.filter(function (m) { return m.d1 - m.d0 >= MIN; });
  }

  var KIND = { own: 'مسودة سابقة ليك', paper: 'بحث أو مصدر بتستشهد بيه', batch: 'ملف من مجموعة (من المشرف مثلاً)', project: 'مشروع محفوظ ليك على المنصة' };
  /* doc: model from core; sources: [{ name, kind, text }] */
  function run(doc, sources) {
    var dt = doc.text, dtoks = tokens(dt), qs = quotes(dt), res = [], F = [], all = {}, pid = dtoks.map(function (t) { return C.paraAt(doc, t.a); });
    function inQuotes(a, b) { var inside = 0; qs.forEach(function (s) { inside += Math.max(0, Math.min(b, s[1]) - Math.max(a, s[0])); }); return inside >= 0.8 * (b - a); }
    sources.forEach(function (s, si) {
      var src = s.idx ? s : prepare(s.text, s.name, s.kind);
      var ms = compare(dt, dtoks, src, pid), cov = {};
      ms.forEach(function (m, mi) {
        for (var z = m.d0; z < m.d1; z++) { cov[z] = 1; all[z] = 1; }
        var a = dtoks[m.d0].a, b = dtoks[m.d1 - 1].b, sa = src.toks[m.s0].a, sb = src.toks[m.s1 - 1].b;
        var pEnd = dt.indexOf('\n', b); if (pEnd < 0) pEnd = dt.length;
        var pStart = dt.lastIndexOf('\n', a - 1) + 1;
        m.quoted = inQuotes(a, b) || (/["“«]\s*$/.test(dt.slice(Math.max(pStart, a - 3), a)) && /^\s*["”»]/.test(dt.slice(b, b + 3)));
        m.cited = CITE_AFTER.test(dt.slice(b, pEnd).replace(/^\s*["”»]/, '')) || CITE_BEFORE.test(dt.slice(pStart, a));
        m.cat = m.quoted && m.cited ? 'quoted-cited' : m.cited ? 'cited-unquoted' : m.quoted ? 'quoted-uncited' : 'plain';
        m.words = m.d1 - m.d0; m.a = a; m.b = b; m.sa = sa; m.sb = sb; m.src = si;
        m.p = C.paraAt(doc, a);
        m.hl = m.parts.map(function (x) { return [dtoks[x.d0].a - a, dtoks[x.d1 - 1].b - a, src.toks[x.s0].a - sa, src.toks[x.s1 - 1].b - sa]; });
      });
      var n = Object.keys(cov).length;
      res.push({ name: s.name, kind: s.kind || 'paper', words: src.words, matches: ms, coverage: dtoks.length ? n / dtoks.length : 0, covered: n,
        citedCov: ms.filter(function (m) { return m.cat === 'quoted-cited'; }).reduce(function (x, m) { return x + m.words; }, 0) / (dtoks.length || 1), text: src.text });
    });
    res.forEach(function (r, si) {
      r.matches.forEach(function (m) {
        if (m.cat === 'quoted-cited') return;
        var own = r.kind === 'own' || r.kind === 'project';
        var p0 = m.p, pStart = doc.starts[p0];
        var passage = { before: '', hit: C.visible(dt.slice(m.a, m.b)), after: '' };
        var pa = doc.paras[p0].text; passage.before = C.visible(pa.slice(Math.max(0, m.a - pStart - 50), Math.max(0, m.a - pStart)));
        var T = { 'cited-unquoted': 'نص متطابق حرفيًا عليه توثيق من غير علامات تنصيص', 'quoted-uncited': 'نص متطابق بين علامات تنصيص من غير توثيق', plain: 'نص متطابق حرفيًا من غير تنصيص ولا توثيق' };
        F.push(C.finding({ mod: 'sim', cat: own ? 'own' : m.cat, key: si + ':' + m.d0 + ':' + r.name, loc: { p: p0, page: doc.paras[p0].page }, passage: passage,
          title: own ? 'نص متكرر من ' + (r.kind === 'project' ? 'مشروعك المحفوظ' : 'مسودتك السابقة') : T[m.cat],
          side: { src: si, name: r.name, kind: r.kind, docText: dt.slice(m.a, m.b), srcText: src(r).slice(m.sa, m.sb), srcBefore: src(r).slice(Math.max(0, m.sa - 80), m.sa), srcAfter: src(r).slice(m.sb, m.sb + 80), hl: m.hl, edits: m.edits },
          evidence: [m.words + ' كلمة متتالية متطابقة' + (m.edits ? ' (مع فروق بسيطة في كلمات قليلة)' : '') + ' مع «' + r.name + '» (' + KIND[r.kind] + ')', m.quoted ? 'جوه علامات تنصيص' : 'مش جوه علامات تنصيص', m.cited ? 'بعده أو قبله توثيق (اسم وسنة أو رقم)' : 'ملقيناش توثيق جنبه'],
          conf: own ? 'low' : 'high', confWhy: own ? 'المصدر ملف إنت قلت إنه بتاعك' : 'نفس الكلمات بنفس الترتيب موجودة في الملفين',
          innocent: own ? ['إعادة استخدام كلامك من مسودة مش منشورة طبيعية', 'لو المسودة اتنشرت قبل كده، قواعد النشر بتطلب الإشارة ليها'] : m.cat === 'cited-unquoted' ? ['الجملة تعريف أو مصطلح ثابت صعب يتقال بشكل تاني', 'نية اقتباس مع نسيان علامات التنصيص'] : m.cat === 'quoted-uncited' ? ['التوثيق في جملة سابقة أو في الفقرة اللي قبلها', 'نسيان التوثيق بعد الاقتباس'] : ['عبارة شائعة في المجال أو جملة منهجية متكررة', 'الملفين بيقتبسوا من نفس المصدر', r.kind === 'batch' ? 'الملف التاني هو اللي نقل منك، أو الاتنين من نفس المسودة' : 'كلام إنت كاتبه ومنشور في المصدر ده'],
          action: own ? 'لو المسودة منشورة، أشِر ليها. غير كده مش محتاج تعمل حاجة.' : m.cat === 'cited-unquoted' ? 'حط النص بين علامات تنصيص مع رقم الصفحة، أو أعد صياغته بأسلوبك.' : m.cat === 'quoted-uncited' ? 'ضيف التوثيق (الاسم والسنة ورقم الصفحة) بعد الاقتباس.' : 'أعد الصياغة بأسلوبك مع التوثيق، أو اقتبس بعلامات تنصيص وتوثيق.' }));
      });
    });
    function src(r) { return r.text; }
    return { docWords: dtoks.length, sources: res, covered: Object.keys(all).length, findings: C.uniqueIds(F) };
  }

  /* The user's own saved projects as sources (opt-in). */
  function projectSources(projects) {
    return (projects || []).map(function (p) {
      var parts = [p.title || ''];
      if (p.d && typeof p.d === 'object') Object.keys(p.d).forEach(function (k) { if (typeof p.d[k] === 'string') parts.push(p.d[k]); });
      return { name: p.title || 'مشروع بدون عنوان', kind: 'project', text: parts.join('\n') };
    }).filter(function (s) { return tokens(s.text).length >= MIN; });
  }

  I.sim = { K: K, W: W, MIN: MIN, tokens: tokens, prints: prints, prepare: prepare, quotes: quotes, compare: compare, run: run, projectSources: projectSources, KIND: KIND };
  if (typeof module !== 'undefined' && module.exports) module.exports = I;
})(typeof window !== 'undefined' ? window : globalThis);
