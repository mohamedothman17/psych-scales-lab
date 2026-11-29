/* Exam studio core: pure functions with no DOM. Blueprint (table of specifications), question classification,
   difficulty estimates and assembly, rule-based item writing, quality checks, parallel versions, exports, scoring
   and item analysis. mod-exams.js uses it in the browser (window.HubExamsCore); the tests load it in Node.
   Every number it returns comes from the lecturer's input or a formula written out below. */
(function (root) {
  'use strict';

  /* ---------- small utilities ---------- */
  function rng(seed) { var a = (seed >>> 0) || 1; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function shuffle(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(a, r) { return a[Math.floor(r() * a.length)]; }
  function ri(r, lo, hi) { return lo + Math.floor(r() * (hi - lo + 1)); }
  function hash(s) { var h = 0x811c9dc5; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); }
  function sum(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s; }
  function mean(a) { return a.length ? sum(a) / a.length : NaN; }
  function variance(a) { var n = a.length; if (n < 2) return NaN; var m = mean(a), s = 0; for (var i = 0; i < n; i++) s += (a[i] - m) * (a[i] - m); return s / (n - 1); }
  function sd(a) { return Math.sqrt(variance(a)); }
  function pearson(x, y) { var n = x.length; if (n < 2) return NaN; var mx = mean(x), my = mean(y), sxy = 0, sxx = 0, syy = 0; for (var i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) * (x[i] - mx); syy += (y[i] - my) * (y[i] - my); } return sxx && syy ? sxy / Math.sqrt(sxx * syy) : NaN; }
  function median(a) { var s = a.slice().sort(function (x, y) { return x - y; }), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; }
  function r2(x) { return Math.round(x * 100) / 100; }
  function r3(x) { return Math.round(x * 1000) / 1000; }
  function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }
  /* Largest-remainder apportionment: integer counts that add up to total, in proportion to the weights. */
  function apportion(total, w) {
    var s = sum(w.map(function (x) { return x > 0 ? x : 0; })), out = w.map(function () { return 0; });
    if (!(total > 0) || !(s > 0)) return out;
    var raw = w.map(function (x) { return (x > 0 ? x : 0) / s * total; }), left = total;
    raw.forEach(function (x, i) { out[i] = Math.floor(x); left -= out[i]; });
    var order = raw.map(function (x, i) { return [x - Math.floor(x), i]; }).sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; });
    for (var k = 0; k < left; k++) out[order[k % order.length][1]]++;
    return out;
  }
  /* Arabic text for matching only: no diacritics or tatweel, one alef, ya and ta marbuta folded. */
  var DIGITS = '٠١٢٣٤٥٦٧٨٩';
  function westDigits(s) { return String(s == null ? '' : s).replace(/[٠-٩]/g, function (d) { return DIGITS.indexOf(d); }); }
  function norm(s) {
    return westDigits(s).toLowerCase().replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[«»"“”'‘’()[\]{}،,.:;؛!?؟\-–—_/\\|*✓✗✔✘…]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function words(s) { var n = norm(s); return n ? n.split(' ') : []; }
  function wc(s) { return String(s || '').trim().split(/\s+/).filter(Boolean).length; }
  var STOP = {}; ('في من على الى عن ان او و ثم هو هي ما ماذا هل التي الذي الذين هذا هذه ذلك تلك كان كانت يكون مع بين كل بعض اي لا ليس غير لم لن قد به بها له لها عند حتى اذا '
    + 'the a an of to in on for and or is are was were be by with as at that this these those it its from which what who how why not no').split(' ').forEach(function (w) { STOP[w] = 1; });
  function content(s) { return words(s).filter(function (w) { return w.length > 2 && !STOP[w]; }); }
  function hasPhrase(normText, phrase) { var p = norm(phrase); if (!p) return false; return (' ' + normText + ' ').indexOf(' ' + p + ' ') > -1 || (' ' + normText + ' ').indexOf(' و' + p + ' ') > -1 || (' ' + normText + ' ').indexOf(' ف' + p + ' ') > -1; }
  function lead(s) { return String(s || '').replace(/^[\s«"“(]+|[\s»"”).:،,؛;]+$/g, ''); }

  /* ---------- formats and Bloom levels ---------- */
  var TYPES = ['tf', 'mcq', 'match', 'fill', 'short', 'case', 'stat', 'essay'];
  var OBJECTIVE = { tf: 1, mcq: 1, case: 1 };
  /* Bloom levels a format can reasonably reach (revised taxonomy, Anderson and Krathwohl 2001): allowed and best range. */
  var RANGE = { tf: [1, 3, 1, 2], mcq: [1, 4, 1, 3], match: [1, 2, 1, 2], fill: [1, 2, 1, 2], short: [1, 4, 1, 3], case: [3, 5, 3, 4], stat: [3, 4, 3, 3], essay: [2, 6, 4, 6] };
  var DEFAULT_LEVEL = { tf: 1, mcq: 2, match: 1, fill: 1, short: 2, case: 3, stat: 3, essay: 2 };
  /* Command words per level, checked from the highest level down so "list, then compare" counts as compare. */
  var VERBS = {
    6: ['صمم', 'اقترح', 'ابتكر', 'ابن', 'طور', 'خطط', 'ضع خطه', 'الف', 'صغ', 'اعد تصميم', 'design', 'propose', 'construct', 'develop', 'plan', 'create', 'formulate', 'compose', 'devise', 'invent'],
    5: ['قيم', 'انقد', 'انتقد', 'احكم', 'برر', 'دافع', 'ناقش', 'ما رايك', 'هل توافق', 'ايهما افضل', 'evaluate', 'critique', 'judge', 'justify', 'defend', 'assess', 'argue', 'discuss', 'appraise', 'do you agree', 'which is better'],
    4: ['قارن', 'ميز', 'حلل', 'ما الفرق', 'الفرق بين', 'فرق بين', 'صنف', 'استنتج', 'compare', 'contrast', 'distinguish', 'analyze', 'analyse', 'differentiate', 'categorize', 'classify', 'infer', 'what is the difference'],
    3: ['احسب', 'طبق', 'استخدم', 'اوجد', 'حل', 'استخرج', 'وظف', 'حول', 'calculate', 'compute', 'apply', 'use', 'solve', 'find the value', 'determine', 'convert', 'estimate'],
    2: ['اشرح', 'وضح', 'فسر', 'علل', 'لخص', 'اعط مثالا', 'اعط مثال', 'بين', 'ما دلاله', 'ماذا يعني', 'تناول بالشرح', 'explain', 'describe', 'interpret', 'summarize', 'summarise', 'illustrate', 'give an example', 'clarify', 'why'],
    1: ['عرف', 'اذكر', 'عدد', 'سم', 'ما المقصود', 'المقصود', 'من صاحب', 'متى', 'اكمل', 'define', 'list', 'name', 'state', 'recall', 'identify', 'who', 'when', 'what is', 'complete']
  };
  function classifyBloom(text, type) {
    var n = norm(text);
    for (var lv = 6; lv >= 1; lv--) {
      var vs = VERBS[lv];
      for (var i = 0; i < vs.length; i++) if (hasPhrase(n, vs[i])) return { level: lv, why: vs[i], rule: 'verb' };
    }
    var nums = (westDigits(text).match(/\d+(?:\.\d+)?/g) || []).length;
    if (nums >= 3 && type !== 'tf') return { level: 3, why: String(nums), rule: 'numbers' };
    return { level: DEFAULT_LEVEL[type] || 2, why: type || '', rule: 'format' };
  }
  /* Topic by keyword hits: each topic has its name words and the lecturer's keywords. */
  function classifyTopic(text, topics) {
    var n = ' ' + norm(text) + ' ', best = null, bestN = 0, bestW = '';
    (topics || []).forEach(function (t) {
      var kws = (t.kw || []).concat(content(t.name)).filter(function (k) { return norm(k).length > 1; }), hit = 0, w = '';
      kws.forEach(function (k) { var nk = norm(k); if (nk && n.indexOf(' ' + nk) > -1) { hit++; if (!w) w = k; } });
      if (hit > bestN) { bestN = hit; best = t; bestW = w; }
    });
    return best ? { id: best.id, why: bestW, hits: bestN } : { id: '', why: '', hits: 0 };
  }

  /* ---------- reading pasted questions (past exams, ready-made items, drafts pasted back) ---------- */
  var AR_LET = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'], EN_LET = ['A', 'B', 'C', 'D', 'E', 'F'];
  var HEAD_TYPE = [
    ['tf', /(ضع علام|صح او خطا|صواب او خطا|صح ام خطا|true or false|true\/false|\bt\s*\/\s*f\b|✓|✗)/],
    ['match', /(صل |وصل|العمود|match)/],
    ['fill', /(اكمل|املا الفراغ|complete the|fill in)/],
    ['mcq', /(اختر|اختار|الاجابه الصحيحه|choose|multiple choice|circle the)/],
    ['case', /(اقرا الحاله|الحاله الاتيه|حاله|case|vignette|scenario)/],
    ['stat', /(مسال|مساله|احسب|problems?|calculate)/],
    ['essay', /(مقال|تناول بالشرح|اكتب في|اجب عن .* فقط|essay)/],
    ['short', /(اجب باختصار|علل|عرف|short answer|briefly)/]
  ];
  var NUMBERED = /^\s*(?:س\s*)?\(?([0-9٠-٩]{1,3})\s*[).\-–ـ:]\s*(.*)$/;
  var OPTION = /^\s*\(?\s*([أابجده]|هـ|[a-fA-F])\s*[).\-–ـ]\s+(.+)$/;
  var HEADER = /^\s*(السؤال|سؤال|السوال|سوال|الجزء|القسم|question|section|part)(?=[\s:：\-–]|$)/i;
  var MARKS = /[(\[]\s*([0-9٠-٩]+(?:[.,][0-9٠-٩]+)?)\s*(درجه|درجة|درجات|درجتان|درجتين|marks?|pts?|points?)\s*[)\]]/i;
  var STATS = /\bp\s*=\s*([0-9.]+)(?:[^0-9]+d\s*=\s*(-?[0-9.]+))?/i;
  function letterIndex(l) { var a = { 'أ': 0, 'ا': 0, 'ب': 1, 'ج': 2, 'د': 3, 'ه': 4, 'هـ': 4, 'و': 5 }; if (a[l] != null) return a[l]; var c = String(l).toUpperCase().charCodeAt(0) - 65; return c >= 0 && c < 6 ? c : -1; }
  function splitInlineOptions(s) {
    var re = /(?:^|\s)\(?([أبجد]|هـ|[a-dA-D])\s*[).\-–]\s+/g, m, cuts = [];
    while ((m = re.exec(s))) cuts.push({ i: m.index, j: re.lastIndex, l: m[1] });
    if (cuts.length < 2 || letterIndex(cuts[0].l) !== 0) return null;
    var stem = s.slice(0, cuts[0].i).trim(), out = [];
    cuts.forEach(function (c, k) { out.push(s.slice(c.j, k + 1 < cuts.length ? cuts[k + 1].i : s.length).trim()); });
    return { stem: stem, opts: out };
  }
  function cleanKeyMark(o) {
    var key = false, t = String(o);
    if (/^\s*\*/.test(t) || /\*\s*$/.test(t) || /[(\[]\s*(صح|صحيح|correct|key)\s*[)\]]\s*$/i.test(t) || /✔\s*$/.test(t)) { key = true; t = t.replace(/^\s*\*|\*\s*$/g, '').replace(/[(\[]\s*(صح|صحيح|correct|key)\s*[)\]]\s*$/i, '').replace(/✔\s*$/, ''); }
    return { t: t.trim(), key: key };
  }
  function parseQuestions(text, topics) {
    var lines = westDigits(String(text || '')).replace(/\r/g, '').split('\n'), out = [], cur = null, ctx = { type: '', marks: 0, why: '' };
    function close() { if (cur) { finish(cur); out.push(cur); cur = null; } }
    function finish(q) {
      q.stem = q.stem.replace(/\s+/g, ' ').trim();
      var m = MARKS.exec(q.stem); if (m) { q.marks = parseFloat(m[1].replace(',', '.')); q.stem = q.stem.replace(MARKS, '').trim(); }
      var st = STATS.exec(q.stem); if (st) { q.p = parseFloat(st[1]); if (st[2] != null) q.D = parseFloat(st[2]); q.stem = q.stem.replace(/[(\[]?\s*\bp\s*=\s*[0-9.]+([^0-9]+d\s*=\s*-?[0-9.]+)?\s*[)\]]?/i, '').trim(); }
      var tfm = /[(\[]\s*(✓|✗|✔|✘|صح|خطا|خطأ|صواب|t|f|true|false)\s*[)\]]\s*$/i.exec(q.stem);
      if (tfm) { var v = norm(tfm[1]); q.tfKey = /^(✓|✔|صح|صواب|t|true)$/i.test(tfm[1]) || v === 'صح' || v === 'صواب' ? true : false; q.stem = q.stem.slice(0, tfm.index).trim(); }
      q.stem = q.stem.replace(/[(\[]\s*[)\]]\s*$/, '').trim();
      var n = norm(q.stem);
      if (q.opts.length >= 2) { q.type = wc(q.stem) > 40 ? 'case' : 'mcq'; q.typeWhy = 'options:' + q.opts.length; }
      else if (q.pairs && q.pairs.length) { q.type = 'match'; q.typeWhy = 'pairs'; }
      else if (q.tfKey != null) { q.type = 'tf'; q.typeWhy = 'tf-mark'; }
      else if (/(\.{4,}|_{3,}|…{2,})/.test(q.stem)) { q.type = 'fill'; q.typeWhy = 'blank'; }
      else if (/(احسب|اوجد|calculate|compute)/.test(n) && (q.stem.match(/\d/g) || []).length >= 2) { q.type = 'stat'; q.typeWhy = 'calc'; }
      else if (ctx.type && !(ctx.type === 'mcq' || ctx.type === 'case')) { q.type = ctx.type; q.typeWhy = 'header:' + ctx.why; }
      else if (/(تناول بالشرح|اكتب مقال|ناقش|قارن بين|discuss|essay|critically)/.test(n)) { q.type = 'essay'; q.typeWhy = 'essay-verb'; }
      else { q.type = 'short'; q.typeWhy = 'default'; }
      if (q.type === 'mcq' || q.type === 'case') { q.opts = q.opts.map(cleanKeyMark); q.key = -1; q.opts.forEach(function (o, i) { if (o.key && q.key < 0) q.key = i; }); q.opts = q.opts.map(function (o) { return o.t; }); if (q.ansLetter != null && q.key < 0) q.key = q.ansLetter; }
      if (q.type === 'tf' && q.tfKey == null && q.ans) { var a = norm(q.ans); q.tfKey = /^(صح|صحيح|صواب|true|t|✓)/.test(a) ? true : /^(خطا|false|f|✗)/.test(a) ? false : null; }
      var b = classifyBloom(q.stem, q.type); q.bloom = b.level; q.bloomWhy = b.why; q.bloomRule = b.rule;
      var tp = classifyTopic(q.stem + ' ' + q.opts.join(' '), topics); q.topic = tp.id; q.topicWhy = tp.why;
      q.steps = stepsOf(q.stem, q.type);
    }
    lines.forEach(function (raw) {
      var line = raw.trim(); if (!line) return;
      var nl = norm(line);
      if (HEADER.test(nl) || HEADER.test(line)) {
        close(); ctx = { type: '', marks: 0, why: '' };
        for (var i = 0; i < HEAD_TYPE.length; i++) if (HEAD_TYPE[i][1].test(nl) || HEAD_TYPE[i][1].test(line.toLowerCase())) { ctx.type = HEAD_TYPE[i][0]; ctx.why = line.slice(0, 60); break; }
        var hm = MARKS.exec(line); if (hm) ctx.marks = parseFloat(hm[1]);
        return;
      }
      var am = /^\s*(الاجابه|الإجابة|الاجابة|الجواب|answer|key)\s*[:：]\s*(.+)$/i.exec(line);
      if (am && cur) { var a = am[2].trim(), li = letterIndex(a.replace(/[()\s.]/g, '')); if (a.replace(/[()\s.]/g, '').length <= 2 && li >= 0) cur.ansLetter = li; cur.ans = a; return; }
      var om = OPTION.exec(line);
      if (om && cur && (cur.opts.length || letterIndex(om[1]) === 0)) {
        var inl = splitInlineOptions(line); if (inl && !inl.stem) { inl.opts.forEach(function (o) { cur.opts.push(o); }); return; }
        cur.opts.push(om[2].trim()); return;
      }
      var mm = /^(.{2,80}?)\s*(?:->|→|=>|⟵|<-)\s*(.{2,200})$/.exec(line);
      if (mm && cur && !cur.opts.length) { (cur.pairs = cur.pairs || []).push([mm[1].trim(), mm[2].trim()]); return; }
      var qm = NUMBERED.exec(line);
      if (qm) {
        close(); cur = { n: parseInt(qm[1], 10), stem: '', opts: [], marks: 0 };
        var rest = qm[2], inl2 = splitInlineOptions(rest);
        if (inl2 && inl2.stem) { cur.stem = inl2.stem; cur.opts = inl2.opts; } else cur.stem = rest;
        return;
      }
      if (cur) { if (cur.opts.length) cur.opts[cur.opts.length - 1] += ' ' + line; else cur.stem += ' ' + line; }
      else { cur = { n: out.length + 1, stem: line, opts: [], marks: 0 }; }
    });
    close();
    return out.filter(function (q) { return q.stem || q.opts.length; });
  }
  /* Steps a question asks for: one plus each chained request ("ثم", "then", a second command, each further number to use). */
  function stepsOf(stem, type) {
    var n = norm(stem), s = 1;
    s += (n.match(/(^| )(ثم|then|and then)( |$)/g) || []).length;
    s += Math.max(0, (n.match(/(^| )(و?اذكر|و?وضح|و?احسب|و?فسر|و?قارن|explain|calculate|list|compare|interpret)( |$)/g) || []).length - 1);
    if (type === 'stat') s += Math.min(3, Math.floor(((westDigits(stem).match(/\d+(?:\.\d+)?/g) || []).length) / 3));
    return Math.min(5, s);
  }

  /* ---------- difficulty ---------- */
  /* Bands used throughout (proportion correct p): easy p >= .70, medium .40 to .69, hard below .40. */
  var BANDS = ['e', 'm', 'h'], CENTER = { e: 0.80, m: 0.55, h: 0.30 };
  function band(p) { return p >= 0.70 ? 'e' : p >= 0.40 ? 'm' : 'h'; }
  var BASE = [0, 0.85, 0.72, 0.58, 0.45, 0.38, 0.32];
  var FORMAT_ADJ = { tf: 0.05, mcq: 0, match: -0.02, fill: -0.08, short: -0.10, case: -0.05, stat: -0.08, essay: -0.08 };
  function similarity(a, b) {
    var A = content(a), B = content(b); if (!A.length || !B.length) return 0;
    var set = {}, inter = 0, uni = {}; A.forEach(function (w) { set[w] = 1; uni[w] = 1; }); B.forEach(function (w) { if (set[w] === 1) { inter++; set[w] = 2; } uni[w] = 1; });
    var jac = inter / Object.keys(uni).length, la = String(a).length, lb = String(b).length, lr = Math.min(la, lb) / Math.max(la, lb, 1);
    return clamp(0.7 * jac + 0.3 * lr, 0, 1);
  }
  /* Transparent estimate, shown to the lecturer term by term and open to override. Items scored right or wrong start from a
     base by Bloom level; partial-credit essays start from 0.62 at the understanding level and lose 0.04 per level above it.
     Then: a format adjustment, -0.05 per extra step (to -0.15), -0.05 for a negative stem ("not", "except"), and up to
     -0.15 when the distractors sit close to the key. These are starting conventions, not norms; real p values replace them. */
  function estimate(item) {
    var lv = clamp(item.bloom || DEFAULT_LEVEL[item.type] || 2, 1, 6), parts = [], p;
    if (item.type === 'essay') { p = r2(0.62 - 0.04 * (lv - 2)); parts.push(['bloom', p]); }
    else {
      p = BASE[lv]; parts.push(['bloom', BASE[lv]]);
      var fa = FORMAT_ADJ[item.type] || 0; if (fa) { parts.push(['format', fa]); p += fa; }
    }
    var st = item.steps || stepsOf(item.stem || '', item.type), sa = -Math.min(0.15, 0.05 * Math.max(0, st - 1)); if (sa) { parts.push(['steps', sa, st]); p += sa; }
    if ((item.type === 'mcq' || item.type === 'case' || item.type === 'tf') && negs(norm(item.stem)) + countPhrases(norm(item.stem), W.except).c > 0) { parts.push(['neg', -0.05]); p -= 0.05; }
    if ((item.type === 'mcq' || item.type === 'case') && item.options && item.options.length > 1 && item.key >= 0) {
      var k = item.options[item.key], ds = item.options.filter(function (o, i) { return i !== item.key; });
      var c = mean(ds.map(function (d) { return similarity(k, d); })), ca = -r2(0.15 * c);
      if (ca) { parts.push(['close', ca, r2(c)]); p += ca; }
    }
    p = r2(clamp(p, 0.15, 0.95));
    return { p: p, parts: parts };
  }
  /* "Balanced" target for one item: halfway between the chance score and a full score (a common textbook rule for the most
     informative difficulty): 4 options 0.625, true/false 0.75, items with no guessing 0.50. */
  function optimum(it) {
    var k = (it.type === 'mcq' || it.type === 'case') ? (it.options || []).length || 4 : it.type === 'tf' ? 2 : it.type === 'match' ? Math.max(2, (it.right || []).length) : 0;
    return r3(k ? (1 + 1 / k) / 2 : 0.5);
  }
  /* The p used for assembly: real statistics from the item bank first, then the lecturer's override, then the estimate. */
  function pOf(item, bankEntry) {
    if (bankEntry && bankEntry.adm && bankEntry.adm.length) { var n = 0, s = 0; bankEntry.adm.forEach(function (a) { if (a.n > 0 && isFinite(a.p)) { n += a.n; s += a.n * a.p; } }); if (n > 0) return { p: r3(s / n), src: 'bank', n: n, times: bankEntry.adm.length }; }
    if (item.pOver != null && isFinite(item.pOver)) return { p: clamp(+item.pOver, 0, 1), src: 'over' };
    var e = estimate(item); return { p: e.p, src: 'est', parts: e.parts };
  }

  /* ---------- blueprint ---------- */
  function bpCompute(bp) {
    var topics = (bp.topics || []).filter(function (t) { return t.name && t.w > 0; }), lw = (bp.levels || []).map(function (x) { return +x || 0; });
    var types = TYPES.filter(function (y) { return bp.types && bp.types[y] && bp.types[y].n > 0; });
    var N = sum(types.map(function (y) { return +bp.types[y].n; })), notes = [];
    var res = { N: N, slots: [], matrix: {}, topics: topics, totalMarks: 0, notes: notes, levelN: [0, 0, 0, 0, 0, 0, 0], typeN: {} };
    if (!N || !topics.length || !(sum(lw) > 0)) return res;
    var cells = [], weights = [];
    topics.forEach(function (t) { for (var l = 1; l <= 6; l++) { cells.push([t.id, l]); weights.push(t.w * (lw[l - 1] || 0)); } });
    var counts = apportion(N, weights), cap = {};
    cells.forEach(function (c, i) { cap[c[0] + ':' + c[1]] = counts[i]; });
    var order = ['stat', 'case', 'match', 'fill', 'tf', 'essay', 'short', 'mcq'].filter(function (y) { return types.indexOf(y) > -1; }), used = {};
    order.forEach(function (y) {
      var R = RANGE[y], n = +bp.types[y].n, m = +bp.types[y].m || 1;
      for (var k = 0; k < n; k++) {
        var best = null, bestS = -1e9;
        cells.forEach(function (c) {
          var key = c[0] + ':' + c[1]; if (!(cap[key] > 0)) return;
          var l = c[1], fit = l >= R[2] && l <= R[3] ? 2 : l >= R[0] && l <= R[1] ? 1 : 0;
          var u = used[y + ':' + c[0]] || 0, s = fit * 100 + cap[key] * 3 - u * 4 - Math.abs(l - (R[2] + R[3]) / 2);
          if (s > bestS) { bestS = s; best = c; }
        });
        if (!best) break;
        var bk = best[0] + ':' + best[1]; cap[bk]--; used[y + ':' + best[0]] = (used[y + ':' + best[0]] || 0) + 1;
        if (best[1] < R[0] || best[1] > R[1]) notes.push({ code: 'level-fit', type: y, level: best[1] });
        res.slots.push({ topic: best[0], level: best[1], type: y, marks: m });
      }
    });
    res.slots.forEach(function (s) {
      var row = res.matrix[s.topic] = res.matrix[s.topic] || {}, c = row[s.level] = row[s.level] || { n: 0, marks: 0 };
      c.n++; c.marks += s.marks; res.totalMarks += s.marks; res.levelN[s.level]++; res.typeN[s.type] = (res.typeN[s.type] || 0) + 1;
    });
    /* slot order in the paper: by format section, then topic order, then level */
    var tix = {}; topics.forEach(function (t, i) { tix[t.id] = i; });
    res.slots.sort(function (a, b) { return TYPES.indexOf(a.type) - TYPES.indexOf(b.type) || tix[a.topic] - tix[b.topic] || a.level - b.level; });
    var seen = {}; notes.forEach(function (x) { seen[x.type + x.level] = x; }); res.notes = Object.keys(seen).map(function (k) { return seen[k]; });
    return res;
  }
  /* A blueprint that copies the pattern of pasted past questions: topic weights by marks, level weights by count,
     formats with their usual marks. */
  function bpFromPast(qs, topics) {
    var tw = {}, lv = [0, 0, 0, 0, 0, 0], ty = {}, total = 0;
    var known = {}; qs.forEach(function (q) { if (q.marks > 0) (known[q.type] = known[q.type] || []).push(q.marks); });
    qs.forEach(function (q) {
      var mk = q.marks > 0 ? q.marks : known[q.type] ? median(known[q.type]) : 1, tid = q.topic || (topics[0] && topics[0].id) || 'general';
      tw[tid] = (tw[tid] || 0) + mk; total += mk; lv[(q.bloom || 2) - 1]++;
      var t = ty[q.type] = ty[q.type] || { n: 0, marks: [] }; t.n++; t.marks.push(mk);
    });
    var tps = (topics && topics.length ? topics : [{ id: 'general', name: '' }]).map(function (t) { return { id: t.id, name: t.name, kw: t.kw || [], w: r2((tw[t.id] || 0) / (total || 1) * 100) }; }).filter(function (t) { return t.w > 0; });
    var types = {}; TYPES.forEach(function (y) { types[y] = ty[y] ? { n: ty[y].n, m: median(ty[y].marks) } : { n: 0, m: y === 'essay' ? 10 : y === 'stat' ? 5 : 1 }; });
    return { topics: tps, levels: lv.map(function (x) { return r2(x / (qs.length || 1) * 100); }), types: types };
  }
  /* Difficulty of pasted past questions: entered p values where the lecturer has them, estimates otherwise. */
  function pastDifficulty(qs) {
    var c = { e: 0, m: 0, h: 0 }, wp = 0, wm = 0, real = 0, known = {};
    qs.forEach(function (q) { if (q.marks > 0) (known[q.type] = known[q.type] || []).push(q.marks); });
    qs.forEach(function (q) {
      var p = q.p != null && isFinite(q.p) ? (real++, +q.p) : estimate({ type: q.type, bloom: q.bloom, stem: q.stem, options: q.opts, key: q.key, steps: q.steps }).p;
      var mk = q.marks > 0 ? q.marks : known[q.type] ? median(known[q.type]) : 1;
      c[band(p)]++; wp += mk * p; wm += mk;
    });
    var n = qs.length || 1;
    /* shares by question count, mean weighted by marks: the same measures the assembler reports */
    return { props: { e: r3(c.e / n), m: r3(c.m / n), h: r3(c.h / n) }, mean: wm ? r3(wp / wm) : NaN, real: real, n: qs.length };
  }
  /* ---------- assembly: pick items for the blueprint's slots so the difficulty target is met ---------- */
  var TOL = { props: 10, mean: 3, topic: 10 };
  function tolProps(N) { return Math.max(TOL.props, N < 10 ? Math.ceil(100 / Math.max(1, N)) : 0); }
  function targetOf(t) {
    if (t.mode === 'mean') return { mean: clamp(+t.mean, 0.05, 0.98) };
    if (t.mode === 'auto') return { auto: true };
    if (t.mode === 'past') return { props: t.props, mean: t.mean, past: true };
    var e = +t.e || 0, m = +t.m || 0, h = +t.h || 0, s = e + m + h || 1;
    return { props: { e: e / s, m: m / s, h: h / s } };
  }
  function assemble(slots, pool, target, opts) {
    opts = opts || {};
    var T = targetOf(target), N = slots.length, R = rng(opts.seed || 7), pmap = {}, bank = opts.bank || {}, flex = opts.flex !== false;
    var opt = {};
    pool.forEach(function (it) { pmap[it.id] = pOf(it, bank[bankKey(it)]); opt[it.id] = optimum(it); });
    var tgt = T.props ? apportion(N, [T.props.e, T.props.m, T.props.h]) : null;
    /* candidates: same format; same topic first; level distance as a penalty */
    var cand = slots.map(function (s) {
      var list = [];
      pool.forEach(function (it) {
        if (it.type !== s.type || it.off) return;
        var pen = it.topic === s.topic ? 0 : 1000, d = Math.abs((it.bloom || 2) - s.level);
        pen += d === 0 ? 0 : d === 1 ? (flex ? 2 : 40) : 40 * d;
        list.push({ id: it.id, pen: pen });
      });
      list.sort(function (a, b) { return a.pen - b.pen || (a.id < b.id ? -1 : 1); });
      return list.filter(function (c) { return c.pen < 1000 || !list.some(function (x) { return x.pen < 1000; }); });
    });
    var pick = slots.map(function () { return null; }), used = {}, penSum = 0;
    function pen(si, id) { var L = cand[si]; for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i].pen; return 1e6; }
    function diffCost(pk) {
      var cnt = { e: 0, m: 0, h: 0 }, wp = 0, wm = 0, byTopic = {};
      pk.forEach(function (id, i) { if (!id) return; var p = pmap[id].p; cnt[band(p)]++; wp += slots[i].marks * p; wm += slots[i].marks; if (T.spread) { var bt = byTopic[slots[i].topic] = byTopic[slots[i].topic] || {}; bt[band(p)] = 1; } });
      /* Inside the tolerance the blueprint wins; outside it the difficulty target weighs heavily (30 per point beyond).
         The search aims at 80% of each stated tolerance, so results do not sit on the edge of what is reported. */
      var c = 0, em = wm ? wp / wm : 0;
      function over(dev, tol) { return 2 * dev + 30 * Math.max(0, dev - 0.8 * tol); }
      if (T.auto) {
        var ow = 0, dsum = 0, tm = {}, tmk = {}, tn = {};
        var up = 0, un = 0;
        pk.forEach(function (id, i) { if (!id) return; var p = pmap[id].p, o = opt[id], m = slots[i].marks, tp = slots[i].topic; ow += m * o; dsum += Math.abs(p - o); up += p; un++; tm[tp] = (tm[tp] || 0) + p; tn[tp] = (tn[tp] || 0) + 1; });
        c += over(Math.abs(em - (wm ? ow / wm : 0)) * 100, TOL.mean) + 0.5 * dsum;
        Object.keys(tm).forEach(function (tp) { if (tn[tp] >= 3) c += over(Math.abs(tm[tp] / tn[tp] - up / un) * 100, TOL.topic) * 0.5; });
        return c;
      }
      if (tgt) { var n = cnt.e + cnt.m + cnt.h || 1, dev = Math.max(Math.abs(cnt.e - tgt[0]), Math.abs(cnt.m - tgt[1]), Math.abs(cnt.h - tgt[2])) / n * 100; c += 2 * (Math.abs(cnt.e - tgt[0]) + Math.abs(cnt.m - tgt[1]) + Math.abs(cnt.h - tgt[2])) + 30 * Math.max(0, dev - 0.8 * tolProps(N)) / (100 / n); }
      if (T.mean != null && wm) c += (T.props ? 0.25 : 1) * over(Math.abs(em - T.mean) * 100, TOL.mean);
      if (T.spread) { var k = {}; slots.forEach(function (s) { k[s.topic] = (k[s.topic] || 0) + 1; }); Object.keys(k).forEach(function (t) { var have = Object.keys(byTopic[t] || {}).length; c += Math.max(0, Math.min(3, k[t]) - have) * 1.5; }); }
      return c;
    }
    function cost(pk) { var c = diffCost(pk); pk.forEach(function (id, i) { c += id ? pen(i, id) : 2000; }); return c; }
    /* greedy start: most constrained slots first; prefer the band still needed, or p near the target mean */
    var need = tgt ? { e: tgt[0], m: tgt[1], h: tgt[2] } : null;
    var orderS = slots.map(function (s, i) { return i; }).sort(function (a, b) { return cand[a].length - cand[b].length || a - b; });
    orderS.forEach(function (si) {
      var best = null, bestV = 1e9;
      cand[si].forEach(function (c) {
        if (used[c.id]) return;
        var p = pmap[c.id].p, v = c.pen * 10;
        if (need) { var b = band(p); v += need[b] > 0 ? 0 : 6; v += Math.abs(p - CENTER[b]) * 2; }
        else if (T.mean != null) v += Math.abs(p - T.mean) * 10;
        else if (T.auto) v += Math.abs(p - opt[c.id]) * 10;
        v += R() * 0.01;
        if (v < bestV) { bestV = v; best = c; }
      });
      if (best) { pick[si] = best.id; used[best.id] = 1; if (need) need[band(pmap[best.id].p)]--; }
    });
    /* local search: replace or swap while the total cost falls */
    var cur = cost(pick), passes = 0, improved = true;
    while (improved && passes < 40) {
      improved = false; passes++;
      for (var si = 0; si < N; si++) {
        var L = cand[si], bestC = cur, bestMove = null;
        for (var k = 0; k < L.length; k++) {
          var id = L[k].id; if (id === pick[si]) continue;
          var trial = pick.slice();
          if (used[id]) { var sj = pick.indexOf(id); if (sj < 0 || !pick[si] || pen(sj, pick[si]) >= 1e6) continue; trial[sj] = pick[si]; }
          trial[si] = id;
          var c = cost(trial); if (c < bestC - 1e-9) { bestC = c; bestMove = trial; }
        }
        if (bestMove) { pick = bestMove; cur = bestC; used = {}; pick.forEach(function (x) { if (x) used[x] = 1; }); improved = true; }
      }
    }
    return { picks: pick, report: report(slots, pick, pmap, target, T, tgt, opt) };
  }
  function report(slots, pick, pmap, target, T, tgt, opt) {
    var N = slots.length, cnt = { e: 0, m: 0, h: 0 }, wp = 0, wm = 0, filled = 0, src = { bank: 0, over: 0, est: 0 }, lvMiss = 0, topicMiss = 0, missing = [];
    pick.forEach(function (id, i) {
      if (!id) { missing.push(i); return; }
      filled++; var p = pmap[id]; cnt[band(p.p)]++; wp += slots[i].marks * p.p; wm += slots[i].marks; src[p.src]++;
    });
    var out = { N: N, filled: filled, missing: missing, counts: cnt, achieved: { e: filled ? cnt.e / filled : 0, m: filled ? cnt.m / filled : 0, h: filled ? cnt.h / filled : 0 }, mean: wm ? wp / wm : NaN, src: src, mode: target.mode };
    if (T.props) { out.target = { e: T.props.e, m: T.props.m, h: T.props.h }; out.targetN = { e: tgt[0], m: tgt[1], h: tgt[2] }; out.tol = tolProps(N); out.dev = Math.max.apply(null, BANDS.map(function (b) { return Math.abs(out.achieved[b] - T.props[b]) * 100; })); out.ok = out.dev <= out.tol + 1e-9 && !missing.length; }
    if (T.mean != null) { out.targetMean = T.mean; out.meanDev = Math.abs(out.mean - T.mean) * 100; out.meanTol = TOL.mean; if (!T.props) out.ok = out.meanDev <= TOL.mean + 1e-9 && !missing.length; else out.meanOk = out.meanDev <= TOL.mean + 1e-9; }
    if (T.auto) {
      var ow = 0, tm = {}, tn = {}, up = 0;
      pick.forEach(function (id, i) { if (!id) return; var m = slots[i].marks, tp = slots[i].topic; ow += m * opt[id]; tm[tp] = (tm[tp] || 0) + pmap[id].p; tn[tp] = (tn[tp] || 0) + 1; up += pmap[id].p; });
      out.targetMean = wm ? ow / wm : NaN; out.meanDev = Math.abs(out.mean - out.targetMean) * 100; out.meanTol = TOL.mean; out.itemMean = filled ? up / filled : NaN;
      out.topics = Object.keys(tm).map(function (tp) { return { id: tp, n: tn[tp], mean: tm[tp] / tn[tp], dev: r2(Math.abs(tm[tp] / tn[tp] - out.itemMean) * 100) }; });
      out.topicTol = TOL.topic; out.topicDev = Math.max.apply(null, out.topics.filter(function (t) { return t.n >= 3; }).map(function (t) { return t.dev; }).concat([0]));
      out.ok = out.meanDev <= TOL.mean + 1e-9 && out.topicDev <= TOL.topic + 1e-9 && !missing.length;
    }
    out.dev = out.dev != null ? r2(out.dev) : undefined; if (out.meanDev != null) out.meanDev = r2(out.meanDev);
    return out;
  }

  /* ---------- item writing from course text (rule-based) ---------- */
  function sentences(text) { return westDigits(String(text || '')).replace(/\r/g, '').split(/(?<=[.!؟?])\s+|\n+|؛\s*/).map(function (s) { return s.trim(); }).filter(function (s) { return s.length > 6; }); }
  var DEF_AR = [
    /^(?:يُ?عرَّ?ف|تُ?عرَّ?ف|يعرف|تعرف)\s+(.{2,50}?)\s+(?:بأنه|بأنها|بانه|بانها|على أنه|على أنها|على انه|على انها)\s+(.{8,})$/,
    /^(?:يُ?قصد ب|يقصد ب|المقصود ب)(.{2,50}?)\s+(.{8,})$/,
    /^(.{2,50}?)\s+(?:هو|هي)\s+(.{8,})$/,
    /^(.{2,50}?)\s*[:：]\s+(.{8,})$/
  ];
  var DEF_EN = [/^(?:the |a |an )?(.{2,50}?)\s+(?:is defined as|refers to|is|are|means)\s+(.{8,})$/i, /^(.{2,50}?)\s*:\s+(.{8,})$/];
  var LIST_AR = /^(?:من\s+)?(أنواع|أقسام|مراحل|خطوات|شروط|خصائص|مصادر|أبعاد|طرق|عوامل|أهداف|مكونات|مستويات)\s+(.{2,60}?)\s*(?:هي|:|تشمل|تتضمن)\s*[:：]?\s*(.+)$/;
  var LIST_EN = /^(?:the\s+)?(types|kinds|stages|steps|conditions|features|sources|dimensions|methods|factors|levels|components)\s+of\s+(.{2,60}?)\s*(?:are|include|:)\s*:?\s*(.+)$/i;
  var CAUSE = /^(.{10,}?)\s+(?:لأن|لان|بسبب|نتيجة|because|due to|since)\s+(.{6,})$/i;
  function cleanTerm(t) { t = lead(t).replace(/^(و|ف)(?=ال)/, '').replace(/^(ال?مفهوم|مصطلح|the term|the concept of)\s+/i, ''); return t; }
  function facts(text, lang) {
    var defs = [], lists = [], causes = [], seen = {};
    sentences(text).forEach(function (s) {
      var x = s.replace(/[.。]+$/, '').trim(), m, i, R = lang === 'en' ? DEF_EN : DEF_AR;
      var lm = (lang === 'en' ? LIST_EN : LIST_AR).exec(x);
      if (lm) { var items = lm[3].split(/\s*[،,]\s*/).map(function (y, k) { y = lead(y).replace(/^and\s+/i, ''); return k ? y.replace(/^و(?=\S{2,})/, '') : y; }).filter(function (y) { return y && wc(y) <= 8; }); if (items.length >= 3) { lists.push({ head: (lang === 'en' ? lm[1] + ' of ' : lm[1] + ' ') + lm[2].trim(), items: items.slice(0, 8), src: x }); return; } }
      for (i = 0; i < R.length; i++) {
        m = R[i].exec(x);
        if (m) {
          var term = cleanTerm(m[1]), def = lead(m[2]);
          if (wc(term) >= 1 && wc(term) <= 6 && wc(def) >= 3 && !/[.؟?]/.test(term) && !seen[norm(term)]) {
            seen[norm(term)] = 1;
            defs.push({ term: term, def: def, cop: /(?:^| )هي /.test(' ' + x + ' ') && i === 2 ? 'هي' : /ة$/.test(term.split(' ')[0]) ? 'هي' : 'هو', src: x });
          }
          return;
        }
      }
      m = CAUSE.exec(x); if (m) causes.push({ effect: lead(m[1]), cause: lead(m[2]), src: x });
    });
    return { defs: defs, lists: lists, causes: causes };
  }
  var TPL = {
    ar: {
      mcqDef: 'أيُّ المصطلحات الآتية يدل على: «{def}»؟', mcqTerm: 'المقصود بـ«{term}»:', mcqCmp: 'أيُّ العبارات الآتية تميّز تمييزًا صحيحًا بين «{a}» و«{b}»؟', cmpOpt: '«{a}»: {da}؛ أما «{b}»: {db}.',
      tf: '«{term}» {cop} {def}.', tfJustT: 'كما في المادة: «{term}» {cop} {def}.', tfJustF: 'التصحيح: «{term}» {cop} {def}، أما ما ورد في العبارة فيصف «{other}».',
      match: 'صِل كل مصطلح في العمود (أ) بما يناسبه في العمود (ب). في العمود (ب) عبارة زائدة.', fill: '........................ {cop} {def}.',
      shortDef: 'عرِّف «{term}».', shortList: 'اذكر {head}.', shortCause: 'علِّل: {effect}.',
      e2: 'اشرح مفهوم «{a}» بأسلوبك، ووضّح أهميته، ثم قدّم مثالًا تطبيقيًا عليه.', e3: 'وظّف مفهوم «{a}» في تحليل موقف واقعي من مجال تخصصك، مع بيان خطوات التطبيق.',
      e4: 'قارن بين «{a}» و«{b}» من حيث المفهوم والاستخدام، موضحًا أوجه الشبه والاختلاف.', e5: 'ناقش «{a}»: ما نقاط قوته وحدوده عند التطبيق؟ ثم قدّم حكمًا مبرَّرًا بالأدلة.',
      e6: 'صمِّم نشاطًا أو إجراءً تطبيقيًا يوظّف «{a}»، مع تبرير كل خطوة من خطواته.',
      mDef: 'تعريف «{t}»: {d}.', mEx: 'مثال مناسب يقدّمه الطالب (يُقبل أي مثال صحيح).', mJudge: 'حكم واضح مدعوم بحجة أو دليل.', mSteps: 'خطوات مرتبة ومبرَّرة.', mCmp: 'أوجه شبه واختلاف محددة، لا وصف كل مفهوم منفصلًا.',
      crit: { acc: 'دقة المفاهيم والمصطلحات', org: 'التنظيم ووضوح اللغة', c2a: 'وضوح الشرح', c2b: 'المثال التطبيقي', c3a: 'ملاءمة الموقف', c3b: 'خطوات التطبيق', c4a: 'شمول المقارنة وعمقها', c4b: 'الأمثلة والأدلة', c5a: 'قوة الحجة والأدلة', c5b: 'التوازن بين المزايا والحدود', c6a: 'أصالة التصميم وملاءمته', c6b: 'تبرير الخطوات' },
      lv: ['ممتاز', 'جيد', 'مقبول', 'ضعيف'],
      ld: ['{c}: مكتمل ودقيق دون أخطاء.', '{c}: صحيح في معظمه مع نقص بسيط.', '{c}: جزئي أو فيه أخطاء واضحة.', '{c}: غائب تقريبًا أو غير صحيح.'],
      hol: ['إجابة مكتملة ودقيقة ومنظمة، بأمثلة أو أدلة مناسبة.', 'إجابة صحيحة في معظمها، مع نقص بسيط في العمق أو الأمثلة.', 'إجابة جزئية، فيها أخطاء أو نقص واضح.', 'إجابة ضعيفة أو خارج الموضوع.'],
      caseQ: 'اقرأ الموقف ثم أجب:'
    },
    en: {
      mcqDef: 'Which term refers to: “{def}”?', mcqTerm: '“{term}” means:', mcqCmp: 'Which statement correctly distinguishes “{a}” from “{b}”?', cmpOpt: '“{a}”: {da}; “{b}”: {db}.',
      tf: '{Term} is {def}.', tfJustT: 'As in the material: {term} is {def}.', tfJustF: 'Correction: {term} is {def}; the statement describes “{other}”.',
      match: 'Match each term in column A with its description in column B. Column B has one extra description.', fill: '________________ is {def}.',
      shortDef: 'Define “{term}”.', shortList: 'List the {head}.', shortCause: 'Explain why {effect}.',
      e2: 'Explain the concept of “{a}” in your own words, show why it matters, then give an applied example.', e3: 'Use the concept of “{a}” to analyse a real situation from your field, showing each step of the application.',
      e4: 'Compare “{a}” and “{b}” in meaning and use, showing their similarities and differences.', e5: 'Discuss “{a}”: what are its strengths and limits in practice? Give a judgement supported by evidence.',
      e6: 'Design an activity or procedure that uses “{a}”, and justify each of its steps.',
      mDef: 'Definition of “{t}”: {d}.', mEx: 'A suitable example from the student (any correct example is accepted).', mJudge: 'A clear judgement supported by an argument or evidence.', mSteps: 'Ordered, justified steps.', mCmp: 'Specific similarities and differences, not two separate descriptions.',
      crit: { acc: 'Accuracy of concepts and terms', org: 'Organisation and clear language', c2a: 'Clarity of explanation', c2b: 'Applied example', c3a: 'Fit of the situation', c3b: 'Steps of application', c4a: 'Scope and depth of the comparison', c4b: 'Examples and evidence', c5a: 'Strength of argument and evidence', c5b: 'Balance of strengths and limits', c6a: 'Originality and fit of the design', c6b: 'Justification of steps' },
      lv: ['Excellent', 'Good', 'Fair', 'Weak'],
      ld: ['{c}: complete and accurate, no errors.', '{c}: mostly correct with minor gaps.', '{c}: partial or with clear errors.', '{c}: nearly absent or incorrect.'],
      hol: ['Complete, accurate and well organised, with fitting examples or evidence.', 'Mostly correct, with minor gaps in depth or examples.', 'Partial, with clear errors or gaps.', 'Weak or off the question.'],
      caseQ: 'Read the situation, then answer:'
    }
  };
  function fill(s, v) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; }); }
  function cap1(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  function closeTo(target, pool, n, r, key) {
    var tw = wc(target), tl = String(target).length;
    return shuffle(pool, r).map(function (x) {
      var s = (wc(x) === tw ? 2 : 0) + (1 - Math.min(1, Math.abs(String(x).length - tl) / Math.max(tl, 1))) + (similarity(target, x) > 0 && norm(x) !== norm(target) ? 1 : 0);
      return [s, x];
    }).filter(function (p) { return norm(p[1]) !== norm(target) && norm(p[1]) !== norm(key || ''); }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, n).map(function (p) { return p[1]; });
  }
  function nid(prefix, r) { return prefix + Math.floor(r() * 1e9).toString(36); }
  function mkItem(o) { var it = { id: o.id, type: o.type, topic: o.topic || '', bloom: o.bloom, stem: o.stem, marks: o.marks || 1, src: o.src || 'template', lang: o.lang || 'ar', review: false }; for (var k in o) if (it[k] === undefined) it[k] = o[k]; it.steps = o.steps || stepsOf(o.stem, o.type); return it; }
  function rubric(level, marks, lang) {
    var L = TPL[lang] || TPL.ar, c = L.crit, names = level <= 2 ? [c.acc, c.c2a, c.c2b, c.org] : level === 3 ? [c.acc, c.c3a, c.c3b, c.org] : level === 4 ? [c.acc, c.c4a, c.c4b, c.org] : level === 5 ? [c.acc, c.c5a, c.c5b, c.org] : [c.acc, c.c6a, c.c6b, c.org];
    var mk = apportion(Math.round(marks), [3, 3, 2, 2]);
    var criteria = names.map(function (nm, i) { var mx = mk[i]; return { name: nm, max: mx, levels: [1, 0.75, 0.5, 0.25].map(function (f, j) { return { label: L.lv[j], marks: Math.round(mx * f * 2) / 2, desc: fill(L.ld[j], { c: nm }) }; }) }; });
    var hol = [1, 0.75, 0.5, 0.25].map(function (f, j) { return { label: L.lv[j], marks: Math.round(marks * f * 2) / 2, desc: L.hol[j] }; });
    return { mode: 'analytic', criteria: criteria, holistic: hol };
  }
  var WORDS = { 2: 150, 3: 200, 4: 250, 5: 300, 6: 350 };
  function essayItem(level, a, b, topic, lang, marks, r) {
    var L = TPL[lang] || TPL.ar, lv = clamp(level, 2, 6), stem = fill(L['e' + lv], { a: a.term, b: b ? b.term : '' });
    var model = [fill(L.mDef, { t: a.term, d: a.def })]; if (lv === 4 && b) { model.push(fill(L.mDef, { t: b.term, d: b.def })); model.push(L.mCmp); }
    if (lv === 2 || lv === 3) model.push(L.mEx); if (lv === 3 || lv === 6) model.push(L.mSteps); if (lv === 5 || lv === 6) model.push(L.mJudge);
    return mkItem({ id: nid('e', r), type: 'essay', topic: topic, bloom: lv, stem: stem, marks: marks || 10, lang: lang, model: model.map(function (x) { return '- ' + x; }).join('\n'), rubric: rubric(lv, marks || 10, lang), words: WORDS[lv] });
  }
  /* write: turns facts into draft items of the chosen formats. Every draft is marked "not reviewed". */
  function write(F, o) {
    var r = rng(o.seed || 11), lang = o.lang === 'en' ? 'en' : 'ar', L = TPL[lang], out = [], want = {}, topic = o.topic || '';
    (o.types || TYPES).forEach(function (y) { want[y] = true; });
    var defs = F.defs.slice(0, o.max || 40), terms = defs.map(function (d) { return d.term; }), dfs = defs.map(function (d) { return d.def; });
    var lim = o.per || 6, count = {};
    function room(y) { count[y] = count[y] || 0; return want[y] && count[y] < lim; }
    function add(it) { count[it.type] = (count[it.type] || 0) + 1; out.push(it); }
    shuffle(defs, r).forEach(function (d, i) {
      var others = defs.filter(function (x) { return x !== d; });
      if (room('mcq') && others.length >= 3) {
        var useDef = i % 2 === 0;
        if (useDef) { var ds = closeTo(d.term, terms, 3, r, d.term); if (ds.length === 3) { var opts = shuffle([d.term].concat(ds), r); add(mkItem({ id: nid('m', r), type: 'mcq', topic: topic, bloom: 1, stem: fill(L.mcqDef, { def: d.def }), options: opts, key: opts.indexOf(d.term), lang: lang, from: d.src })); } }
        else { var dd = closeTo(d.def, dfs, 3, r, d.def); if (dd.length === 3) { var o2 = shuffle([d.def].concat(dd), r); add(mkItem({ id: nid('m', r), type: 'mcq', topic: topic, bloom: 2, stem: fill(L.mcqTerm, { term: d.term }), options: o2, key: o2.indexOf(d.def), lang: lang, from: d.src })); } }
      }
      if (room('tf')) {
        var fals = others.length && r() < 0.5, o = fals ? pick(others, r) : null;
        var v = { term: d.term, Term: cap1(d.term), cop: d.cop, def: fals ? o.def : d.def, other: o ? o.term : '' };
        add(mkItem({ id: nid('t', r), type: 'tf', topic: topic, bloom: 1, stem: fill(L.tf, v), key: !fals, just: fals ? fill(L.tfJustF, { term: d.term, cop: d.cop, def: d.def, other: o.term }) : fill(L.tfJustT, { term: d.term, cop: d.cop, def: d.def }), lang: lang, from: d.src }));
      }
      if (room('fill')) add(mkItem({ id: nid('f', r), type: 'fill', topic: topic, bloom: 1, stem: fill(L.fill, { cop: d.cop, def: d.def }), answer: d.term, lang: lang, from: d.src }));
      if (room('short')) add(mkItem({ id: nid('s', r), type: 'short', topic: topic, bloom: 1, stem: fill(L.shortDef, { term: d.term }), answer: d.def, lang: lang, marks: 2, from: d.src }));
    });
    if (want.mcq && defs.length >= 3) {
      for (var q = 0; q + 2 < defs.length && q < 6; q += 3) {
        var A = defs[q], B = defs[q + 1], Cc = defs[q + 2];
        var ko = fill(L.cmpOpt, { a: A.term, b: B.term, da: A.def, db: B.def });
        var co = [ko, fill(L.cmpOpt, { a: A.term, b: B.term, da: B.def, db: A.def }), fill(L.cmpOpt, { a: A.term, b: B.term, da: A.def, db: Cc.def }), fill(L.cmpOpt, { a: A.term, b: B.term, da: Cc.def, db: B.def })];
        co = shuffle(co, r);
        add(mkItem({ id: nid('m', r), type: 'mcq', topic: topic, bloom: 4, stem: fill(L.mcqCmp, { a: A.term, b: B.term }), options: co, key: co.indexOf(ko), lang: lang }));
      }
    }
    if (want.match && defs.length >= 4) {
      for (var g = 0; g + 4 <= defs.length && (count.match || 0) < Math.max(1, Math.floor(lim / 2)); g += 4) {
        var grp = defs.slice(g, g + 4), extra = defs[(g + 4) % defs.length] !== grp[0] && defs.length > 4 ? defs[(g + 4) % defs.length].def : null;
        var right = shuffle(grp.map(function (x) { return x.def; }).concat(extra ? [extra] : []), r);
        add(mkItem({ id: nid('p', r), type: 'match', topic: topic, bloom: 1, stem: L.match, left: grp.map(function (x) { return x.term; }), right: right, pairs: grp.map(function (x) { return right.indexOf(x.def); }), marks: grp.length, lang: lang }));
      }
    }
    F.lists.forEach(function (l) { if (room('short')) add(mkItem({ id: nid('s', r), type: 'short', topic: topic, bloom: 1, stem: fill(L.shortList, { head: l.head }), answer: l.items.join(lang === 'en' ? ', ' : '، '), marks: Math.min(5, l.items.length), lang: lang, from: l.src })); });
    F.causes.forEach(function (c) { if (room('short')) add(mkItem({ id: nid('s', r), type: 'short', topic: topic, bloom: 2, stem: fill(L.shortCause, { effect: c.effect }), answer: c.cause, marks: 2, lang: lang, from: c.src })); });
    if (want.essay && defs.length) {
      var lv = o.essayLevels || [2, 4, 5, 6], k = 0;
      lv.forEach(function (level) { if (!room('essay')) return; var a = defs[k % defs.length], b = defs[(k + 1) % defs.length]; k++; add(essayItem(level, a, b !== a ? b : null, topic, lang, o.essayMarks || 10, r)); });
    }
    if (want.case) for (var cIdx = 0; cIdx < Math.min(lim, 3); cIdx++) add(caseItem(CASES[cIdx % CASES.length].id, rng(Math.floor(r() * 1e9)), lang, topic));
    if (want.stat) STATS_GEN.slice(0, Math.min(lim, STATS_GEN.length)).forEach(function (g2) { add(statItem(g2.id, Math.floor(r() * 1e9), lang, topic)); });
    return out;
  }

  /* ---------- statistics problems: numbers drawn at random, answers computed here, never typed ---------- */
  function fmtN(x, d) { return Number(x).toFixed(d == null ? 2 : d); }
  var STATS_GEN = [
    { id: 'sd', steps: 3, tol: 0.01, gen: function (r) { var n = ri(r, 5, 7), xs = []; for (var i = 0; i < n; i++) xs.push(ri(r, 4, 20)); var m = mean(xs), s = sd(xs); return { p: { xs: xs }, ans: r2(s), work: { m: r2(m), ss: r2(variance(xs) * (n - 1)), n: n } }; },
      ar: function (p, w) { return { q: 'حصل ' + p.xs.length + ' طلاب على الدرجات الآتية: ' + p.xs.join('، ') + '. احسب الانحراف المعياري للعينة (القسمة على n − 1) لأقرب منزلتين عشريتين.', sol: 'المتوسط = ' + fmtN(w.m) + '؛ مجموع مربعات الانحرافات = ' + fmtN(w.ss) + '؛ التباين = ' + fmtN(w.ss) + ' ÷ ' + (w.n - 1) + '؛ الانحراف المعياري = الجذر التربيعي.' }; },
      en: function (p, w) { return { q: p.xs.length + ' students scored: ' + p.xs.join(', ') + '. Calculate the sample standard deviation (dividing by n − 1) to two decimals.', sol: 'Mean = ' + fmtN(w.m) + '; sum of squared deviations = ' + fmtN(w.ss) + '; variance = ' + fmtN(w.ss) + ' / ' + (w.n - 1) + '; SD = square root.' }; } },
    { id: 'tscore', steps: 2, tol: 0.5, gen: function (r) { var M = ri(r, 20, 60), S = ri(r, 4, 12), z = ri(r, -4, 5) * 0.5; var x = M + z * S; return { p: { M: M, S: S, x: x }, ans: r2(50 + 10 * (x - M) / S), work: { z: r2((x - M) / S) } }; },
      ar: function (p, w) { return { q: 'متوسط درجات اختبار ' + p.M + ' وانحرافه المعياري ' + p.S + '. حصلت طالبة على ' + p.x + '. احسب درجتها التائية T.', sol: 'z = (' + p.x + ' − ' + p.M + ') ÷ ' + p.S + ' = ' + fmtN(w.z) + '؛ T = 50 + 10z.' }; },
      en: function (p, w) { return { q: 'A test has mean ' + p.M + ' and SD ' + p.S + '. A student scored ' + p.x + '. Calculate her T score.', sol: 'z = (' + p.x + ' − ' + p.M + ') / ' + p.S + ' = ' + fmtN(w.z) + '; T = 50 + 10z.' }; } },
    { id: 'kr20', steps: 2, tol: 0.01, gen: function (r) { var k = ri(r, 10, 30), spq = r2(k * (0.12 + r() * 0.08)), v = Math.round(spq * (3 + r() * 3) * 10) / 10; return { p: { k: k, spq: spq, v: v }, ans: r2((k / (k - 1)) * (1 - spq / v)), work: {} }; },
      ar: function (p) { return { q: 'اختبار من ' + p.k + ' فقرة ثنائية (صح/خطأ)، مجموع p × q لفقراته = ' + p.spq + '، وتباين الدرجات الكلية = ' + p.v + '. احسب معامل الثبات بمعادلة KR‑20.', sol: 'KR‑20 = [k ÷ (k − 1)] × [1 − (Σpq ÷ σ²)] = (' + p.k + ' ÷ ' + (p.k - 1) + ') × (1 − ' + p.spq + ' ÷ ' + p.v + ').' }; },
      en: function (p) { return { q: 'A test has ' + p.k + ' dichotomous items, Σpq = ' + p.spq + ' and total score variance = ' + p.v + '. Calculate KR-20.', sol: 'KR-20 = [k / (k − 1)] × [1 − (Σpq / σ²)] = (' + p.k + ' / ' + (p.k - 1) + ') × (1 − ' + p.spq + ' / ' + p.v + ').' }; } },
    { id: 'alpha', steps: 3, tol: 0.01, gen: function (r) { var k = ri(r, 4, 6), vs = []; for (var i = 0; i < k; i++) vs.push(Math.round((0.6 + r() * 0.8) * 10) / 10); var s = r2(sum(vs)), v = Math.round(s * (2.2 + r() * 1.8)); return { p: { vs: vs, v: v }, ans: r2((k / (k - 1)) * (1 - s / v)), work: { s: s, k: k } }; },
      ar: function (p, w) { return { q: 'مقياس من ' + p.vs.length + ' فقرات، تبايناتها: ' + p.vs.join('، ') + '، وتباين الدرجة الكلية ' + p.v + '. احسب معامل ألفا كرونباخ.', sol: 'مجموع تباينات الفقرات = ' + fmtN(w.s) + '؛ ألفا = (' + w.k + ' ÷ ' + (w.k - 1) + ') × (1 − ' + fmtN(w.s) + ' ÷ ' + p.v + ').' }; },
      en: function (p, w) { return { q: 'A scale has ' + p.vs.length + ' items with variances ' + p.vs.join(', ') + ' and total score variance ' + p.v + '. Calculate Cronbach’s alpha.', sol: 'Sum of item variances = ' + fmtN(w.s) + '; alpha = (' + w.k + ' / ' + (w.k - 1) + ') × (1 − ' + fmtN(w.s) + ' / ' + p.v + ').' }; } },
    { id: 'sb', steps: 1, tol: 0.01, gen: function (r) { var h = r2(0.4 + r() * 0.45); return { p: { h: h }, ans: r2(2 * h / (1 + h)), work: {} }; },
      ar: function (p) { return { q: 'بلغ معامل الارتباط بين نصفي اختبار ' + fmtN(p.h) + '. احسب معامل ثبات الاختبار كاملًا بمعادلة سبيرمان–براون.', sol: 'r = 2r½ ÷ (1 + r½) = 2(' + fmtN(p.h) + ') ÷ (1 + ' + fmtN(p.h) + ').' }; },
      en: function (p) { return { q: 'The correlation between the two halves of a test is ' + fmtN(p.h) + '. Calculate the full-test reliability with the Spearman–Brown formula.', sol: 'r = 2r½ / (1 + r½) = 2(' + fmtN(p.h) + ') / (1 + ' + fmtN(p.h) + ').' }; } },
    { id: 'sem', steps: 1, tol: 0.01, gen: function (r) { var S = ri(r, 5, 15), rel = r2(0.7 + r() * 0.25); return { p: { S: S, rel: rel }, ans: r2(S * Math.sqrt(1 - rel)), work: {} }; },
      ar: function (p) { return { q: 'اختبار انحرافه المعياري ' + p.S + ' ومعامل ثباته ' + fmtN(p.rel) + '. احسب الخطأ المعياري للقياس.', sol: 'SEM = SD × √(1 − r) = ' + p.S + ' × √(1 − ' + fmtN(p.rel) + ').' }; },
      en: function (p) { return { q: 'A test has SD ' + p.S + ' and reliability ' + fmtN(p.rel) + '. Calculate the standard error of measurement.', sol: 'SEM = SD × √(1 − r) = ' + p.S + ' × √(1 − ' + fmtN(p.rel) + ').' }; } },
    { id: 'disc', steps: 1, tol: 0.01, gen: function (r) { var g = ri(r, 10, 27), U = ri(r, Math.ceil(g * 0.5), g), L = ri(r, Math.floor(g * 0.1), U); return { p: { g: g, U: U, L: L }, ans: r2((U - L) / g), work: {} }; },
      ar: function (p) { return { q: 'في تحليل فقرة، أجاب عنها إجابة صحيحة ' + p.U + ' من المجموعة العليا و' + p.L + ' من المجموعة الدنيا، وعدد كل مجموعة ' + p.g + '. احسب معامل التمييز.', sol: 'D = (U − L) ÷ n = (' + p.U + ' − ' + p.L + ') ÷ ' + p.g + '.' }; },
      en: function (p) { return { q: 'In an item analysis, ' + p.U + ' students in the upper group and ' + p.L + ' in the lower group answered correctly; each group has ' + p.g + ' students. Calculate the discrimination index.', sol: 'D = (U − L) / n = (' + p.U + ' − ' + p.L + ') / ' + p.g + '.' }; } },
    { id: 'pearson', steps: 4, tol: 0.01, gen: function (r) { var n = 5, xs = [], ys = [], i; for (i = 0; i < n; i++) { var x = ri(r, 1, 10); xs.push(x); ys.push(clamp(Math.round(x * (0.5 + r()) + ri(r, -2, 3)), 0, 15)); } if (!(sd(xs) > 0 && sd(ys) > 0)) { xs = [2, 4, 5, 7, 9]; ys = [3, 5, 4, 8, 9]; } return { p: { xs: xs, ys: ys }, ans: r2(pearson(xs, ys)), work: {} }; },
      ar: function (p) { return { q: 'درجات ' + p.xs.length + ' طلاب في اختبارين: الأول (' + p.xs.join('، ') + ') والثاني (' + p.ys.join('، ') + ') بالترتيب نفسه. احسب معامل ارتباط بيرسون.', sol: 'r = Σ(x − x̄)(y − ȳ) ÷ √[Σ(x − x̄)² Σ(y − ȳ)²].' }; },
      en: function (p) { return { q: 'Scores of ' + p.xs.length + ' students on two tests: first (' + p.xs.join(', ') + ') and second (' + p.ys.join(', ') + ') in the same order. Calculate Pearson’s r.', sol: 'r = Σ(x − x̄)(y − ȳ) / √[Σ(x − x̄)² Σ(y − ȳ)²].' }; } },
    { id: 'cvr', steps: 1, tol: 0.01, gen: function (r) { var N = ri(r, 6, 14), ne = ri(r, Math.ceil(N / 2), N); return { p: { N: N, ne: ne }, ans: r2((ne - N / 2) / (N / 2)), work: {} }; },
      ar: function (p) { return { q: 'عُرضت فقرة على ' + p.N + ' محكمين، فعدّها ' + p.ne + ' منهم «أساسية». احسب نسبة صدق المحتوى CVR لـ«لوشي».', sol: 'CVR = (ne − N/2) ÷ (N/2) = (' + p.ne + ' − ' + (p.N / 2) + ') ÷ ' + (p.N / 2) + '.' }; },
      en: function (p) { return { q: 'An item was shown to ' + p.N + ' judges and ' + p.ne + ' rated it “essential”. Calculate Lawshe’s content validity ratio (CVR).', sol: 'CVR = (ne − N/2) / (N/2) = (' + p.ne + ' − ' + (p.N / 2) + ') / ' + (p.N / 2) + '.' }; } }
  ];
  var STAT_BY = {}; STATS_GEN.forEach(function (g) { STAT_BY[g.id] = g; });
  function statDraw(gid, seed, lang) {
    var g = STAT_BY[gid], d = g.gen(rng(seed)), t = g[lang === 'en' ? 'en' : 'ar'](d.p, d.work);
    return { stem: t.q, answer: d.ans, tol: g.tol, solution: t.sol, params: d.p };
  }
  function statItem(gid, seed, lang, topic) {
    var g = STAT_BY[gid], d = statDraw(gid, seed, lang);
    return mkItem({ id: 's' + gid + (seed >>> 0).toString(36), type: 'stat', gen: gid, seed: seed >>> 0, topic: topic, bloom: 3, stem: d.stem, answer: d.answer, tol: d.tol, solution: d.solution, steps: g.steps + 1, marks: 3, lang: lang === 'en' ? 'en' : 'ar' });
  }

  /* ---------- cases: short situations in measurement, with the key decided by the rule in each template ---------- */
  var CASES = [
    { id: 'rel', ar: { s: [['طبّقت باحثة مقياسًا على {n} طالبًا، ثم أعادت تطبيقه على الطلاب أنفسهم بعد أسبوعين، وحسبت معامل الارتباط بين التطبيقين ({r}).', 0], ['طبّق باحث اختبارًا مرة واحدة على {n} طالبًا، وحسب معامل ألفا كرونباخ من تباينات الفقرات ({r}).', 1], ['قسّم باحث اختبارًا إلى فقرات فردية وزوجية، وحسب الارتباط بين النصفين ثم صحّحه ({r}).', 2], ['صحّح مصححان مستقلان {n} ورقة إجابة مقالية، وحُسب الاتفاق بين درجاتهما ({r}).', 3]], q: 'أيّ أنواع الثبات قدّره الباحث في هذا الموقف؟', o: ['ثبات الاستقرار (إعادة الاختبار)', 'ثبات الاتساق الداخلي', 'ثبات التجزئة النصفية', 'الثبات بين المصححين'] },
      en: { s: [['A researcher gave a scale to {n} students, gave it again to the same students two weeks later, and correlated the two administrations ({r}).', 0], ['A researcher gave a test once to {n} students and computed Cronbach’s alpha from the item variances ({r}).', 1], ['A researcher split a test into odd and even items, correlated the halves and corrected the result ({r}).', 2], ['Two independent markers scored {n} essay answers and their agreement was computed ({r}).', 3]], q: 'Which kind of reliability did the researcher estimate?', o: ['Stability (test-retest)', 'Internal consistency', 'Split-half', 'Inter-rater'] } },
    { id: 'val', ar: { s: [['عرض أستاذ فقرات اختبار تحصيلي على {n} محكمين متخصصين ليحكموا على تمثيلها لمحتوى المقرر.', 0], ['حسب باحث الارتباط بين درجات اختبار القبول وتقديرات الطلاب في نهاية العام الدراسي ({r}).', 1], ['حسب باحث ارتباط مقياسه الجديد للقلق بمقياس معروف للقلق نفسه ({r}).', 2], ['أجرى باحث تحليلًا عامليًا توكيديًا ليتحقق من أن الفقرات تتشبع على الأبعاد التي افترضها.', 3]], q: 'أيّ أنواع الصدق يدعمه هذا الإجراء أساسًا؟', o: ['صدق المحتوى', 'الصدق التنبؤي', 'الصدق التقاربي', 'صدق البنية العاملية'] },
      en: { s: [['A lecturer asked {n} subject experts to judge how well the items of an achievement test represent the course content.', 0], ['A researcher correlated admission test scores with students’ end-of-year grades ({r}).', 1], ['A researcher correlated a new anxiety scale with an established measure of the same anxiety ({r}).', 2], ['A researcher ran a confirmatory factor analysis to check that items load on the dimensions proposed.', 3]], q: 'Which kind of validity evidence does this procedure mainly provide?', o: ['Content validity', 'Predictive validity', 'Convergent validity', 'Factorial (construct) validity'] } },
    { id: 'disc', ar: { s: null, q: 'وفق تصنيف إيبل لمعامل التمييز، ما القرار المناسب لهذه الفقرة؟', o: ['تُبقى كما هي (تمييز ممتاز)', 'تُبقى (تمييز جيد)', 'تُراجع وتُحسَّن (تمييز مقبول)', 'تُحذف أو يُعاد بناؤها (تمييز ضعيف)'] },
      en: { s: null, q: 'Under Ebel’s guideline for the discrimination index, what should be done with this item?', o: ['Keep as is (excellent)', 'Keep (good)', 'Revise (marginal)', 'Remove or rewrite (poor)'] } },
    { id: 'lvl', ar: { s: [['سجّلت أخصائية الحالة الاجتماعية لكل مراجع (أعزب، متزوج، مطلق).', 0], ['رتّب معلم طلابه حسب ترتيب وصولهم في سباق (الأول، الثاني، الثالث).', 1], ['سجّل باحث درجات الحرارة بالدرجات المئوية في أيام التجربة.', 2], ['سجّلت باحثة زمن الاستجابة بالثواني لكل مشارك.', 3]], q: 'ما مستوى القياس للمتغير في هذا الموقف؟', o: ['اسمي', 'رتبي', 'فئوي (فتري)', 'نسبي'] },
      en: { s: [['A specialist recorded each client’s marital status (single, married, divorced).', 0], ['A teacher ranked students by finishing order in a race (first, second, third).', 1], ['A researcher recorded temperatures in degrees Celsius on each day of a study.', 2], ['A researcher recorded each participant’s reaction time in seconds.', 3]], q: 'What is the level of measurement of the variable?', o: ['Nominal', 'Ordinal', 'Interval', 'Ratio'] } }
  ];
  var CASE_BY = {}; CASES.forEach(function (c) { CASE_BY[c.id] = c; });
  function caseDraw(cid, seed, lang) {
    var c = CASE_BY[cid], L = c[lang === 'en' ? 'en' : 'ar'], r = rng(seed), vign, key;
    if (cid === 'disc') {
      var g = ri(r, 12, 27), k = ri(r, 0, 3), lo = [0.40, 0.30, 0.20, -0.1][k], hi = [1, 0.39, 0.29, 0.19][k], D, U, Lw, tries = 0;
      do { U = ri(r, Math.ceil(g * 0.3), g); Lw = ri(r, 0, U); D = (U - Lw) / g; tries++; } while ((D < lo || D > hi + 1e-9) && tries < 500);
      key = D >= 0.40 ? 0 : D >= 0.30 ? 1 : D >= 0.20 ? 2 : 3;
      vign = lang === 'en' ? 'In an item analysis with ' + g + ' students in each extreme group, ' + U + ' upper-group and ' + Lw + ' lower-group students answered the item correctly.' : 'في تحليل فقرة، عدد كل من المجموعتين العليا والدنيا ' + g + ' طالبًا؛ أجاب عنها إجابة صحيحة ' + U + ' من العليا و' + Lw + ' من الدنيا.';
    } else { var s = pick(L.s, r); key = s[1]; vign = fill(s[0], { n: ri(r, 30, 120), r: fmtN(0.7 + r() * 0.2) }); }
    var order = shuffle([0, 1, 2, 3], r);
    return { vignette: vign, stem: L.q, options: order.map(function (i) { return L.o[i]; }), key: order.indexOf(key) };
  }
  function caseItem(cid, r, lang, topic) {
    var seed = Math.floor(r() * 1e9), d = caseDraw(cid, seed, lang);
    return mkItem({ id: 'c' + cid + seed.toString(36), type: 'case', gen: cid, seed: seed, topic: topic, bloom: cid === 'lvl' ? 3 : 3, stem: d.stem, vignette: d.vignette, options: d.options, key: d.key, lang: lang === 'en' ? 'en' : 'ar', marks: 2 });
  }

  /* ---------- quality checks ---------- */
  var W = {
    neg: ['لا', 'ليس', 'ليست', 'لم', 'لن', 'غير', 'عدم', 'not', 'no', 'never', 'none', 'cannot', 'except'],
    except: ['ما عدا', 'باستثناء', 'عدا', 'except'],
    allnone: ['جميع ما سبق', 'كل ما سبق', 'جميع ما ذكر', 'كل ما ذكر', 'جميع ما تقدم', 'لا شيء مما سبق', 'ليس مما سبق', 'لا شيء مما ذكر', 'لا شيء مما تقدم', 'كلاهما', 'all of the above', 'none of the above', 'all of these', 'none of these', 'both a and b'],
    absolute: ['دائما', 'ابدا', 'مطلقا', 'اطلاقا', 'always', 'never', 'only', 'all', 'none', 'every'],
    vague: ['غالبا', 'احيانا', 'عاده', 'ربما', 'نسبيا', 'كثيرا', 'قليلا', 'often', 'sometimes', 'usually', 'may', 'might', 'frequently', 'rarely', 'relatively', 'generally']
  };
  function countPhrases(n, list) { var c = 0, hits = []; list.forEach(function (w) { if (hasPhrase(n, w)) { c++; hits.push(w); } }); return { c: c, hits: hits }; }
  function negs(n) { var t = n.split(' '), c = 0; t.forEach(function (w) { if (W.neg.indexOf(w) > -1 || /n't$/.test(w)) c++; }); return c; }
  function qualityItem(it) {
    var f = [], n = norm(it.stem), L = it.lang === 'en' ? 'en' : 'ar';
    var ng = negs(n); if (ng >= 2) f.push({ code: 'double-neg', lvl: 'warn' }); else if (ng === 1 && (it.type === 'mcq' || it.type === 'case')) f.push({ code: 'neg-stem', lvl: 'info' });
    var ex = countPhrases(n, W.except); if (ex.c && ng === 0 && (it.type === 'mcq' || it.type === 'case')) f.push({ code: 'neg-stem', lvl: 'info' });
    if (it.type === 'tf') {
      var ab = countPhrases(n, W.absolute); if (ab.c) f.push({ code: 'absolute', lvl: 'warn', w: ab.hits.join('، ') });
      var vg = countPhrases(n, W.vague); if (vg.c) f.push({ code: 'vague', lvl: 'warn', w: vg.hits.join('، ') });
      if (ng >= 1 && it.key === false) f.push({ code: 'neg-false', lvl: 'info' });
    }
    if (it.type === 'mcq' || it.type === 'case') {
      var o = it.options || [];
      if (o.length < 3) f.push({ code: 'few-options', lvl: 'warn' });
      if (!(it.key >= 0 && it.key < o.length)) f.push({ code: 'no-key', lvl: 'bad' });
      var dup = {}, d2 = false; o.forEach(function (x) { var k = norm(x); if (dup[k]) d2 = true; dup[k] = 1; }); if (d2) f.push({ code: 'dup-option', lvl: 'bad' });
      var an = 0; o.forEach(function (x) { if (countPhrases(norm(x), W.allnone).c) an++; }); if (an) f.push({ code: 'allnone', lvl: 'warn' });
      var vgo = countPhrases(n, W.vague); if (vgo.c) f.push({ code: 'vague', lvl: 'info', w: vgo.hits.join('، ') });
      if (it.key >= 0 && o.length > 2) {
        var kl = String(o[it.key]).length, dl = mean(o.filter(function (x, i) { return i !== it.key; }).map(function (x) { return String(x).length; }));
        if (kl > 1.5 * dl && kl - dl > 10) f.push({ code: 'long-key', lvl: 'warn' });
        var sw = content(it.stem), kw = content(o[it.key]), dw = {}; o.forEach(function (x, i) { if (i !== it.key) content(x).forEach(function (w) { dw[w] = 1; }); });
        var clue = kw.filter(function (w) { return w.length > 3 && sw.indexOf(w) > -1 && !dw[w]; }); if (clue.length) f.push({ code: 'word-clue', lvl: 'warn', w: clue[0] });
        var abs = 0; o.forEach(function (x, i) { if (i !== it.key && countPhrases(norm(x), W.absolute.slice(0, 5)).c) abs++; }); if (abs) f.push({ code: 'absolute-option', lvl: 'info' });
        var cont = false; o.forEach(function (x, i) { o.forEach(function (y, j) { if (i !== j && norm(x).length > 3 && (' ' + norm(y) + ' ').indexOf(' ' + norm(x) + ' ') > -1) cont = true; }); }); if (cont) f.push({ code: 'overlap', lvl: 'warn' });
        if (L === 'en' && /\ban$/i.test(String(it.stem).trim()) ) f.push({ code: 'grammar-clue', lvl: 'warn' });
      }
      var ow = Math.max.apply(null, o.map(wc).concat([0])); if (ow > 20) f.push({ code: 'long-options', lvl: 'info', n: ow });
    }
    var sw2 = wc(it.stem) + wc(it.vignette || ''); if (sw2 > (it.type === 'essay' || it.type === 'case' ? 120 : 60)) f.push({ code: 'long-stem', lvl: 'info', n: sw2 });
    if (sw2 < 2) f.push({ code: 'short-stem', lvl: 'warn' });
    if (it.type === 'essay') {
      var rb = it.rubric || {};
      if (rb.mode !== 'holistic') { var tot = sum((rb.criteria || []).map(function (c) { return +c.max || 0; })); if (Math.abs(tot - (+it.marks || 0)) > 1e-9) f.push({ code: 'rubric-sum', lvl: 'bad', n: tot }); }
      if (!it.model) f.push({ code: 'no-model', lvl: 'warn' });
      if (!(it.words > 0)) f.push({ code: 'no-words', lvl: 'info' });
    }
    if (it.type === 'stat' && !isFinite(it.answer)) f.push({ code: 'no-key', lvl: 'bad' });
    if ((it.type === 'fill' || it.type === 'short') && !String(it.answer || '').trim()) f.push({ code: 'no-key', lvl: 'bad' });
    if (it.type === 'match') { if (!(it.left && it.right && it.pairs) || it.right.length <= it.left.length) f.push({ code: 'match-extra', lvl: 'info' }); }
    return f;
  }
  /* answering time per format (minutes), for the reading-load check: an editable rule of thumb, not a norm */
  var MINUTES = { tf: 0.5, mcq: 1, match: 2, fill: 0.75, short: 3, case: 2, stat: 5, essay: 0 };
  function qualityExam(items, keyRows, minutes, lang) {
    var f = [], wpm = lang === 'en' ? 180 : 130, wordsAll = 0, ans = 0;
    items.forEach(function (it) { wordsAll += wc(it.stem) + wc(it.vignette || '') + sum((it.options || []).map(wc)) + sum((it.left || []).map(wc)) + sum((it.right || []).map(wc)); ans += it.type === 'essay' ? (it.words || 250) / 12 : MINUTES[it.type] || 1; });
    var need = Math.round(wordsAll / wpm + ans);
    if (minutes > 0 && need > minutes) f.push({ code: 'time', lvl: 'warn', n: need, m: minutes }); else f.push({ code: 'time-ok', lvl: 'ok', n: need, m: minutes || 0 });
    var mc = keyRows.filter(function (k) { return k.type === 'mcq' || k.type === 'case'; }), pos = [0, 0, 0, 0, 0, 0];
    mc.forEach(function (k) { if (k.keyIndex >= 0) pos[k.keyIndex]++; });
    if (mc.length >= 8) {
      var mx = Math.max.apply(null, pos), kmax = Math.max.apply(null, mc.map(function (k) { return k.nOpt || 4; }));
      var zero = pos.slice(0, kmax).some(function (x) { return x === 0; });
      if (mx / mc.length > 0.40 || zero) f.push({ code: 'positions', lvl: 'warn', pos: pos.slice(0, kmax) }); else f.push({ code: 'positions-ok', lvl: 'ok', pos: pos.slice(0, kmax) });
      var run = 1, worst = 1; for (var i = 1; i < mc.length; i++) { run = mc[i].keyIndex === mc[i - 1].keyIndex ? run + 1 : 1; worst = Math.max(worst, run); } if (worst >= 4) f.push({ code: 'runs', lvl: 'warn', n: worst });
    }
    var tf = keyRows.filter(function (k) { return k.type === 'tf'; });
    if (tf.length >= 6) { var tr = tf.filter(function (k) { return k.tf === true; }).length / tf.length; if (tr < 0.35 || tr > 0.65) f.push({ code: 'tf-balance', lvl: 'warn', n: Math.round(tr * 100) }); else f.push({ code: 'tf-balance-ok', lvl: 'ok', n: Math.round(tr * 100) }); }
    /* an answer given away by another question's wording */
    items.forEach(function (a) {
      var ans2 = a.type === 'mcq' || a.type === 'case' ? (a.options || [])[a.key] : a.type === 'fill' ? a.answer : '';
      var aw = content(ans2); if (aw.length < 1 || norm(ans2).length < 5) return;
      items.forEach(function (b) { if (a === b) return; var bn = ' ' + norm(b.stem + ' ' + (b.vignette || '')) + ' '; if (bn.indexOf(' ' + norm(ans2) + ' ') > -1) f.push({ code: 'cross-clue', lvl: 'warn', a: a.id, b: b.id }); });
    });
    return f;
  }

  /* ---------- parallel versions, keys, exports ---------- */
  var VL = ['A', 'B', 'C', 'D'];
  function sectionOrder(items) { return items.slice().sort(function (a, b) { return TYPES.indexOf(a.type) - TYPES.indexOf(b.type); }); }
  function makeVersions(items, n, seed, o) {
    o = o || {}; var base = sectionOrder(items), out = [];
    for (var v = 0; v < Math.max(1, Math.min(4, n)); v++) {
      var r = rng((seed || 1) * 31 + v * 7919 + 1), order = [];
      TYPES.forEach(function (y) { var sec = base.filter(function (it) { return it.type === y; }); order = order.concat(v && o.shuffleQ !== false ? shuffle(sec, r) : sec); });
      var perm = {}, statV = {};
      order.forEach(function (it) {
        var k = (it.options || []).length;
        if ((it.type === 'mcq' || it.type === 'case') && k) perm[it.id] = v && o.shuffleO !== false && !(it.fixed) ? shuffle(range(k), r) : range(k);
        if (it.type === 'match') perm[it.id] = v && o.shuffleO !== false ? shuffle(range(it.right.length), r) : range(it.right.length);
        if (it.type === 'stat' && it.gen && v && o.newNumbers !== false) statV[it.id] = (it.seed + 1000003 * v) >>> 0;
      });
      out.push({ v: VL[v], order: order.map(function (it) { return it.id; }), perm: perm, stat: statV });
    }
    return out;
  }
  function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }
  /* the item as it appears in one version: options reordered, numbers redrawn for statistics problems */
  /* Spread the keys of multiple-choice items evenly over the positions (version A), moving the key and leaving the other
     options in order. Items whose options refer to each other ("both a and b", "all of the above") are left alone. */
  function balanceKeys(items, seed) {
    var r = rng((seed || 1) * 13 + 5), mc = sectionOrder(items).filter(function (it) { return (it.type === 'mcq' || it.type === 'case') && it.options && it.options.length >= 3 && it.key >= 0 && !it.options.some(function (o) { return countPhrases(norm(o), W.allnone).c; }); });
    var k = Math.min.apply(null, mc.map(function (it) { return it.options.length; }).concat([4])), slots = [], moved = 0;
    for (var i = 0; i < mc.length; i++) slots.push(i % k);
    slots = shuffle(slots, r);
    for (var j = 1; j < slots.length; j++) if (slots[j] === slots[j - 1]) { for (var q = j + 1; q < slots.length; q++) if (slots[q] !== slots[j - 1]) { var tmp = slots[j]; slots[j] = slots[q]; slots[q] = tmp; break; } }
    mc.forEach(function (it, i) {
      var to = slots[i]; if (to === it.key) return;
      var o = it.options.slice(), keyText = o.splice(it.key, 1)[0]; o.splice(to, 0, keyText);
      it.options = o; it.key = to; moved++;
    });
    return moved;
  }
  function view(it, ver) {
    var x = {}; for (var k in it) x[k] = it[k];
    var p = ver && ver.perm[it.id];
    if ((it.type === 'mcq' || it.type === 'case') && p) { x.options = p.map(function (i) { return it.options[i]; }); x.key = p.indexOf(it.key); }
    if (it.type === 'match' && p) { x.right = p.map(function (i) { return it.right[i]; }); x.pairs = it.pairs.map(function (j) { return p.indexOf(j); }); }
    if (it.type === 'stat' && it.gen && ver && ver.stat[it.id] != null) { var d = statDraw(it.gen, ver.stat[it.id], it.lang); x.stem = d.stem; x.answer = d.answer; x.solution = d.solution; x.params = d.params; }
    return x;
  }
  function keyRows(items, ver) {
    var by = {}; items.forEach(function (it) { by[it.id] = it; });
    return ver.order.map(function (id, i) {
      var x = view(by[id], ver), row = { no: i + 1, id: id, type: x.type, marks: x.marks };
      if (x.type === 'mcq' || x.type === 'case') { row.keyIndex = x.key; row.key = VL[x.key] || EN_LET[x.key]; row.nOpt = x.options.length; }
      else if (x.type === 'tf') { row.tf = !!x.key; row.key = x.key ? 'T' : 'F'; }
      else if (x.type === 'match') row.key = x.pairs.map(function (j) { return EN_LET[j]; }).join('');
      else if (x.type === 'fill' || x.type === 'short') row.key = x.answer;
      else if (x.type === 'stat') { row.key = x.answer; row.tol = x.tol; }
      else if (x.type === 'essay') row.key = '';
      return row;
    });
  }
  function giftEsc(s) { return String(s == null ? '' : s).replace(/([~=#{}:\\])/g, '\\$1').replace(/\n+/g, ' '); }
  function gift(items, ver, meta) {
    var by = {}; items.forEach(function (it) { by[it.id] = it; });
    var out = ['// ' + (meta.title || '') + ' — ' + (meta.code || '') + ' — ' + ver.v, '$CATEGORY: ' + giftEsc((meta.code || 'exam') + '/' + (meta.title || 'exam')).replace(/\\\//g, '/'), ''];
    ver.order.forEach(function (id, i) {
      var x = view(by[id], ver), name = '::Q' + (i + 1) + '::', st = giftEsc((x.vignette ? x.vignette + ' ' : '') + x.stem);
      if (x.type === 'mcq' || x.type === 'case') out.push(name + st + ' {' + x.options.map(function (o, j) { return (j === x.key ? '=' : '~') + giftEsc(o); }).join(' ') + '}');
      else if (x.type === 'tf') out.push(name + st + ' {' + (x.key ? 'TRUE' : 'FALSE') + '}');
      else if (x.type === 'match') out.push(name + st + ' {' + x.left.map(function (l, j) { return '=' + giftEsc(l) + ' -> ' + giftEsc(x.right[x.pairs[j]]); }).join(' ') + '}');
      else if (x.type === 'fill' || x.type === 'short') out.push(name + st + ' {' + String(x.answer || '').split(/\s*[|]\s*/).map(function (a) { return '=' + giftEsc(a); }).join(' ') + '}');
      else if (x.type === 'stat') out.push(name + st + ' {#' + x.answer + ':' + x.tol + '}');
      else out.push(name + st + ' {}');
      out.push('');
    });
    return out.join('\n');
  }
  function csvCell(v) { var s = String(v == null ? '' : v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function csv(rows) { return '﻿' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n'); }
  function parseCsv(text) {
    var rows = [], row = [], f = '', q = false, s = String(text || '').replace(/^﻿/, ''), i, c, sep = /;/.test(s.split('\n')[0]) && !/,/.test(s.split('\n')[0]) ? ';' : /\t/.test(s.split('\n')[0]) ? '\t' : ',';
    for (i = 0; i < s.length; i++) {
      c = s[i];
      if (q) { if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; continue; }
      if (c === '"') q = true; else if (c === sep) { row.push(f); f = ''; } else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; } else if (c !== '\r') f += c;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (x) { return String(x).trim() !== ''; }); });
  }

  /* ---------- scoring ---------- */
  function readLetter(ch) {
    var c = norm(ch).replace(/\s/g, ''); if (!c || c === '-' || c === '_') return -1;
    var a = { 'ا': 0, 'ب': 1, 'ج': 2, 'د': 3, 'ه': 4, 'و': 5, '1': 0, '2': 1, '3': 2, '4': 3, '5': 4 }; if (a[c] != null) return a[c];
    var k = c.toUpperCase().charCodeAt(0) - 65; return k >= 0 && k < 6 && c.length === 1 ? k : -1;
  }
  function readTF(ch) { var c = norm(ch).replace(/\s/g, ''); if (/^(t|true|ص|صح|صواب|نعم|1|✓)$/i.test(ch.trim()) || c === 'ص' || c === 'صح') return true; if (/^(f|false|خ|خطا|خطأ|لا|0|✗)$/i.test(ch.trim()) || c === 'خ' || c === 'خطا') return false; return null; }
  /* Objective answers typed as one string: letters (A-F or أ-و), T/F (or ص/خ), "-" for a blank; spaces and commas ignored. */
  function splitAnswers(s) {
    s = westDigits(String(s || '')).trim(); if (!s) return [];
    if (/[,،;\s]/.test(s) && s.split(/[,،;\s]+/).some(function (t) { return t.length > 1; })) return s.split(/[,،;\s]+/).filter(Boolean);
    var out = [], chars = Array.from(s.replace(/[,،;\s]+/g, ''));
    for (var i = 0; i < chars.length; i++) { if (chars[i] === 'ه' && chars[i + 1] === 'ـ') { out.push('هـ'); i++; } else out.push(chars[i]); }
    return out;
  }
  function numEq(a, b, tol) { var x = parseFloat(westDigits(String(a)).replace(',', '.').replace('٫', '.')); return isFinite(x) && Math.abs(x - b) <= tol + 1e-9; }
  function textEq(a, key) { var na = norm(a); if (!na) return false; return String(key || '').split(/\s*[|/]\s*/).some(function (k) { var nk = norm(k); return nk && (na === nk || na === 'ال' + nk || 'ال' + na === nk); }); }
  /* One student's record -> item scores in master order. rec: {v, a: {position: raw}, s: {itemId: marks given}, e: {itemId: [criterion marks] or number}} */
  function scoreRecord(rec, items, versions) {
    var ver = versions.filter(function (x) { return x.v === rec.v; })[0] || versions[0], by = {}, out = {}, choice = {};
    items.forEach(function (it) { by[it.id] = it; });
    ver.order.forEach(function (id, i) {
      var it = by[id]; if (!it) return; var x = view(it, ver), raw = rec.a ? rec.a[i + 1] : undefined, sc = 0, m = +it.marks || 1;
      if (rec.s && rec.s[id] != null && rec.s[id] !== '') { out[id] = clamp(+rec.s[id], 0, m); if (x.type === 'mcq' || x.type === 'case') { var li0 = raw == null ? -1 : readLetter(raw); choice[id] = li0 >= 0 && li0 < x.options.length ? ver.perm[id][li0] : -1; } return; }
      if (x.type === 'mcq' || x.type === 'case') { var li = raw == null ? -1 : readLetter(raw); var mi = li >= 0 && li < x.options.length ? ver.perm[id][li] : -1; choice[id] = mi; sc = mi === it.key ? m : 0; }
      else if (x.type === 'tf') { var t = raw == null ? null : readTF(String(raw)); sc = t !== null && t === !!x.key ? m : 0; choice[id] = t === null ? -1 : t ? 0 : 1; }
      else if (x.type === 'match') { var got = splitAnswers(raw || ''), ok = 0; x.pairs.forEach(function (j, q) { if (got[q] != null && readLetter(got[q]) === j) ok++; }); sc = m * ok / x.pairs.length; }
      else if (x.type === 'fill' || x.type === 'short') sc = raw != null && textEq(raw, x.answer) ? m : 0;
      else if (x.type === 'stat') sc = raw != null && numEq(raw, x.answer, x.tol) ? m : 0;
      else if (x.type === 'essay') { var e = rec.e && rec.e[id]; if (Array.isArray(e)) sc = sum(e.map(function (v) { return +v || 0; })); else if (e != null && e !== '') sc = +e; sc = clamp(sc || 0, 0, m); }
      out[id] = sc;
    });
    return { scores: out, choice: choice, version: ver.v };
  }

  /* ---------- item analysis (same formulas as the scales lab's psychometrics engine) ---------- */
  function analyze(items, recs, versions, opt) {
    opt = opt || {};
    var n = recs.length, k = items.length, X = [], choice = [], marks = items.map(function (it) { return +it.marks || 1; });
    recs.forEach(function (r) { var s = scoreRecord(r, items, versions); X.push(items.map(function (it) { return s.scores[it.id] || 0; })); choice.push(items.map(function (it) { return s.choice[it.id]; })); });
    var tot = X.map(function (row) { return sum(row); }), totalMarks = sum(marks);
    var res = { n: n, k: k, totalMarks: totalMarks, totals: tot, items: [], flags: [] };
    if (n < 2) return res;
    res.mean = mean(tot); res.sd = sd(tot); res.min = Math.min.apply(null, tot); res.max = Math.max.apply(null, tot); res.median = median(tot); res.meanPct = res.mean / totalMarks;
    /* alpha on the item scores (sample variances), KR-20 on the items scored right/wrong only */
    var iv = items.map(function (it, j) { return variance(X.map(function (r) { return r[j]; })); }), vt = variance(tot);
    res.alpha = k > 1 && vt > 0 ? (k / (k - 1)) * (1 - sum(iv) / vt) : NaN;
    var dich = items.map(function (it, j) { return X.every(function (r) { return r[j] === 0 || r[j] === marks[j]; }); }), dj = [];
    dich.forEach(function (d, j) { if (d) dj.push(j); });
    if (dj.length > 1) {
      var B = X.map(function (r) { return dj.map(function (j) { return r[j] > 0 ? 1 : 0; }); }), bt = B.map(function (r) { return sum(r); });
      var ps = dj.map(function (j, q) { return mean(B.map(function (r) { return r[q]; })); }), spq = sum(ps.map(function (p) { return p * (1 - p); })), vp = variance(bt) * (n - 1) / n;
      res.kr20 = vp > 0 ? (dj.length / (dj.length - 1)) * (1 - spq / vp) : NaN; res.krItems = dj.length; res.krSd = Math.sqrt(variance(bt));
    }
    res.rel = isFinite(res.alpha) ? res.alpha : res.kr20;
    res.sem = isFinite(res.rel) ? res.sd * Math.sqrt(1 - Math.max(0, res.rel)) : NaN;
    /* extreme groups: top and bottom 27% by total score (Kelley), at least one student each */
    var g = Math.max(1, Math.round(n * (opt.frac || 0.27))), idx = tot.map(function (t, i) { return [t, i]; }).sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; });
    var hi = idx.slice(0, g).map(function (x) { return x[1]; }), lo = idx.slice(n - g).map(function (x) { return x[1]; });
    res.g = g;
    items.forEach(function (it, j) {
      var col = X.map(function (r) { return r[j]; }), pr = col.map(function (v) { return v / marks[j]; }), rest = tot.map(function (t, i) { return t - col[i]; });
      var p = mean(pr), U = sum(hi.map(function (i) { return pr[i]; })), Lw = sum(lo.map(function (i) { return pr[i]; }));
      var row = { id: it.id, type: it.type, marks: marks[j], p: p, U: U, L: Lw, D: (U - Lw) / g, rpb: pearson(col, tot), rit: pearson(col, rest), dich: dich[j], mean: mean(col) };
      if (it.type === 'mcq' || it.type === 'case') {
        var ko = (it.options || []).length, opts = [];
        for (var o = 0; o < ko; o++) opts.push({ o: o, all: 0, hi: 0, lo: 0 });
        var omit = { all: 0, hi: 0, lo: 0 };
        choice.forEach(function (c, i) { var ch = c[j], t = ch >= 0 ? opts[ch] : omit; if (!t) t = omit; t.all++; if (hi.indexOf(i) > -1) t.hi++; if (lo.indexOf(i) > -1) t.lo++; });
        row.dist = opts.map(function (x) { return { o: x.o, key: x.o === it.key, all: x.all, pAll: x.all / n, hi: x.hi, lo: x.lo }; }); row.omit = omit;
        row.dist.forEach(function (d) { if (!d.key && d.pAll < 0.05) d.flag = 'dead'; if (!d.key && d.hi > d.lo) d.flag = 'pulls-high'; if (d.key && d.hi < d.lo) d.flag = 'key-low'; });
      }
      if (it.type === 'essay' && it.rubric && it.rubric.mode !== 'holistic') {
        row.crit = (it.rubric.criteria || []).map(function (c, q) {
          var vals = recs.map(function (r) { var e = r.e && r.e[it.id]; return Array.isArray(e) && e[q] != null && e[q] !== '' ? +e[q] : null; }).filter(function (v) { return v != null && isFinite(v); });
          return { name: c.name, max: c.max, n: vals.length, mean: vals.length ? mean(vals) : NaN, sd: vals.length > 1 ? sd(vals) : NaN, pct: vals.length && c.max ? mean(vals) / c.max : NaN };
        });
      }
      var fl = [];
      if (p < 0.20) fl.push('too-hard'); if (p > 0.90) fl.push('too-easy');
      if (isFinite(row.D) && row.D < 0) fl.push('neg-disc'); else if (isFinite(row.D) && row.D < 0.20) fl.push('low-disc');
      if (isFinite(row.rit) && row.rit < 0.15) fl.push('low-rit');
      if (row.dist && row.dist.some(function (d) { return d.flag === 'pulls-high' || d.flag === 'key-low'; })) fl.push('distractor');
      if (row.dist && row.dist.some(function (d) { return d.flag === 'dead'; })) fl.push('dead-distractor');
      row.flags = fl; res.items.push(row);
    });
    return res;
  }
  /* Ebel's guideline for D: .40 and above excellent, .30 to .39 good, .20 to .29 marginal, below .20 poor */
  function ebel(D) { return D >= 0.40 ? 'excellent' : D >= 0.30 ? 'good' : D >= 0.20 ? 'marginal' : 'poor'; }

  /* ---------- item bank: real statistics travel with the item from one exam to the next ---------- */
  function bankKey(it) { return it.type + ':' + hash(norm(it.stem) + '|' + norm((it.options || []).slice().sort().join('|')) + '|' + norm(it.vignette || '')); }
  function bankAdd(bank, items, an, meta) {
    var added = 0;
    items.forEach(function (it, j) {
      var row = an.items[j]; if (!row || !(an.n >= 2)) return;
      var k = bankKey(it), e = bank[k] = bank[k] || { item: null, adm: [] };
      e.item = strip(it);
      e.adm = e.adm.filter(function (a) { return a.exam !== meta.exam; });
      e.adm.push({ exam: meta.exam, d: meta.date, n: an.n, p: r3(row.p), D: r3(row.D), rit: isFinite(row.rit) ? r3(row.rit) : null });
      added++;
    });
    return added;
  }
  function strip(it) { var o = {}; for (var k in it) if (k !== 'review' && k !== 'off') o[k] = it[k]; return o; }

  var API = {
    rng: rng, shuffle: shuffle, apportion: apportion, norm: norm, words: words, wc: wc, hash: hash, mean: mean, variance: variance, sd: sd, pearson: pearson, median: median,
    TYPES: TYPES, OBJECTIVE: OBJECTIVE, RANGE: RANGE, VERBS: VERBS, BANDS: BANDS, TOL: TOL, tolProps: tolProps, MINUTES: MINUTES, VL: VL, AR_LET: AR_LET, EN_LET: EN_LET,
    classifyBloom: classifyBloom, classifyTopic: classifyTopic, parseQuestions: parseQuestions, stepsOf: stepsOf,
    band: band, estimate: estimate, pOf: pOf, optimum: optimum, similarity: similarity,
    bpCompute: bpCompute, bpFromPast: bpFromPast, pastDifficulty: pastDifficulty, assemble: assemble,
    facts: facts, write: write, rubric: rubric, essayItem: essayItem, mkItem: mkItem,
    STATS_GEN: STATS_GEN.map(function (g) { return g.id; }), statDraw: statDraw, statItem: statItem, CASES: CASES.map(function (c) { return c.id; }), caseDraw: caseDraw, caseItem: caseItem,
    qualityItem: qualityItem, qualityExam: qualityExam,
    makeVersions: makeVersions, view: view, balanceKeys: balanceKeys, keyRows: keyRows, gift: gift, csv: csv, parseCsv: parseCsv,
    splitAnswers: splitAnswers, readLetter: readLetter, readTF: readTF, scoreRecord: scoreRecord, analyze: analyze, ebel: ebel,
    bankKey: bankKey, bankAdd: bankAdd
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.HubExamsCore = API;
})(typeof window !== 'undefined' ? window : this);
