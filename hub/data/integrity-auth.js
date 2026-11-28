/* Pre-submission self-check: authorship workspace. No DOM.
   Snapshots are the user's own saved versions with the time the browser saved them (never typed in, never invented).
   The word diff splits text into words, punctuation and spaces, keeping Arabic diacritics, tatweel and joiners inside
   words; it diffs paragraphs first and then words inside changed paragraphs (Myers' O(ND) algorithm), so long theses
   stay fast. The disclosure builder writes a statement in the general shape journals ask for: which tools, for which
   tasks, where, who checked the output, and that the authors take responsibility. */
(function (root) {
  'use strict';
  var I = root.HubIntegrity = root.HubIntegrity || {}, C = I.core;

  /* ---------- snapshots ---------- */
  function words(text) { return (String(text || '').match(/[\p{L}\p{N}]+/gu) || []).length; }
  function snapshot(text, label, at, id) {
    text = String(text || '');
    return { id: id || ('s' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), at: at, label: String(label || '').slice(0, 120), text: text, words: words(text), chars: text.length, hash: C.hid(text) };
  }
  function timeline(snaps) { return (snaps || []).slice().sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; }); }
  function paraKey(t) { return 'p' + C.hid(C.foldAr(String(t || '').replace(/\s+/g, ' ').trim()).slice(0, 600)); }
  function paras(text) { return String(text || '').replace(/\r\n?/g, '\n').split(/\n/).map(function (s) { return s.trim(); }).filter(Boolean); }

  /* ---------- tokens and diff ---------- */
  var TOKEN = /[\p{L}\p{M}\p{N}ـ‌‍]+|\s+|[^\s\p{L}\p{M}\p{N}]/gu;
  function tokenize(s) { return String(s || '').match(TOKEN) || []; }
  /* Myers' shortest edit script between arrays a and b (compared with ===). Returns [{op, i, j}] in order.
     The trace keeps only the diagonals reached at each step, so memory grows with the square of the edit distance. */
  function myers(a, b) {
    var n = a.length, m = b.length, max = n + m, off = max + 1, v = new Int32Array(2 * max + 3), trace = [];
    if (!max) return [];
    for (var d = 0; d <= max; d++) {
      trace.push(v.slice(off - d - 1, off + d + 2));
      for (var k = -d; k <= d; k += 2) {
        var x = (k === -d || (k !== d && v[off + k - 1] < v[off + k + 1])) ? v[off + k + 1] : v[off + k - 1] + 1, y = x - k;
        while (x < n && y < m && a[x] === b[y]) { x++; y++; }
        v[off + k] = x;
        if (x >= n && y >= m) return back(trace, a, b, d);
      }
    }
    return [];
  }
  function back(trace, a, b, D) {
    var x = a.length, y = b.length, ops = [];
    for (var d = D; d > 0; d--) {
      var t = trace[d], o = d + 1, k = x - y;
      var pk = (k === -d || (k !== d && t[o + k - 1] < t[o + k + 1])) ? k + 1 : k - 1, px = t[o + pk], py = px - pk;
      while (x > px && y > py) { ops.push({ op: '=', i: x - 1, j: y - 1 }); x--; y--; }
      if (x === px) ops.push({ op: '+', j: y - 1 }); else ops.push({ op: '-', i: x - 1 });
      x = px; y = py;
    }
    while (x > 0 && y > 0) { ops.push({ op: '=', i: x - 1, j: y - 1 }); x--; y--; }
    return ops.reverse();
  }
  var MAXTOK = 3000, MAXPARA = 2400;
  /* Word-level diff of two strings. Segments: [{ op: '=' | '+' | '-', text }]. */
  function diffWords(A, B) {
    var a = tokenize(A), b = tokenize(B), segs = [];
    var p = 0; while (p < a.length && p < b.length && a[p] === b[p]) p++;
    var s = 0; while (s < a.length - p && s < b.length - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
    if (p) segs.push({ op: '=', text: a.slice(0, p).join('') });
    var am = a.slice(p, a.length - s), bm = b.slice(p, b.length - s);
    if (am.length + bm.length > MAXTOK) { if (am.length) segs.push({ op: '-', text: am.join('') }); if (bm.length) segs.push({ op: '+', text: bm.join('') }); }
    else myers(am, bm).forEach(function (o) { var t = o.op === '+' ? bm[o.j] : am[o.i], last = segs[segs.length - 1]; if (last && last.op === o.op) last.text += t; else segs.push({ op: o.op, text: t }); });
    if (s) { var tail = a.slice(a.length - s).join(''), l2 = segs[segs.length - 1]; if (l2 && l2.op === '=') l2.text += tail; else segs.push({ op: '=', text: tail }); }
    return tidy(segs);
  }
  /* Whitespace-only changes between two changed words read better as part of the change. */
  function tidy(segs) {
    var out = [];
    segs.forEach(function (sg) { var l = out[out.length - 1]; if (l && l.op === sg.op) l.text += sg.text; else out.push({ op: sg.op, text: sg.text }); });
    return out;
  }
  /* Paragraphs first, then words inside paragraphs that changed. Returns { paras: [{ op, segs }], stats }. */
  function diff(A, B) {
    var pa = paras(A), pb = paras(B), out = [], st = { added: 0, removed: 0, same: 0, parasChanged: 0 };
    var p0 = 0; while (p0 < pa.length && p0 < pb.length && pa[p0] === pb[p0]) p0++;
    var s0 = 0; while (s0 < pa.length - p0 && s0 < pb.length - p0 && pa[pa.length - 1 - s0] === pb[pb.length - 1 - s0]) s0++;
    var ma = pa.length - s0 - p0, mb = pb.length - s0 - p0, ops = [], q;
    for (q = 0; q < p0; q++) ops.push({ op: '=', i: q, j: q });
    if (ma + mb > MAXPARA) { for (q = 0; q < ma; q++) ops.push({ op: '-', i: p0 + q }); for (q = 0; q < mb; q++) ops.push({ op: '+', j: p0 + q }); }
    else myers(pa.slice(p0, p0 + ma), pb.slice(p0, p0 + mb)).forEach(function (o) { ops.push({ op: o.op, i: o.i != null ? o.i + p0 : null, j: o.j != null ? o.j + p0 : null }); });
    for (q = 0; q < s0; q++) ops.push({ op: '=', i: pa.length - s0 + q, j: pb.length - s0 + q });
    var i = 0;
    while (i < ops.length) {
      var o = ops[i];
      if (o.op === '=') { out.push({ op: '=', segs: [{ op: '=', text: pa[o.i] }] }); st.same += words(pa[o.i]); i++; continue; }
      var del = [], add = [];
      while (i < ops.length && ops[i].op !== '=') { if (ops[i].op === '-') del.push(pa[ops[i].i]); else add.push(pb[ops[i].j]); i++; }
      var n = Math.max(del.length, add.length);
      for (var k = 0; k < n; k++) {
        st.parasChanged++;
        if (del[k] != null && add[k] != null) { var sg = diffWords(del[k], add[k]); sg.forEach(function (x) { var w = words(x.text); if (x.op === '+') st.added += w; else if (x.op === '-') st.removed += w; else st.same += w; }); out.push({ op: '~', segs: sg }); }
        else if (del[k] != null) { st.removed += words(del[k]); out.push({ op: '-', segs: [{ op: '-', text: del[k] }] }); }
        else { st.added += words(add[k]); out.push({ op: '+', segs: [{ op: '+', text: add[k] }] }); }
      }
    }
    return { paras: out, stats: st };
  }

  /* ---------- disclosure statement ---------- */
  var TASKS = [
    ['lang', 'تدقيق لغوي وتحسين صياغة', 'التدقيق اللغوي وتحسين الصياغة', 'language editing (grammar and wording)'],
    ['translate', 'ترجمة', 'الترجمة', 'translation'],
    ['ideas', 'توليد أفكار', 'توليد الأفكار', 'generating ideas'],
    ['code', 'كتابة كود أو مراجعته', 'كتابة شيفرة التحليل أو مراجعتها', 'writing or checking analysis code'],
    ['analysis', 'مساعدة في التحليل', 'المساعدة في تحليل البيانات', 'assisting with data analysis']
  ];
  var CHECK = {
    self: ['وقد راجع المؤلف/المؤلفون جميع المخرجات وعدّلوها حسب الحاجة.', 'The author(s) reviewed and edited all output as needed.'],
    sup: ['وقد راجع المؤلف/المؤلفون والمشرف جميع المخرجات وعدّلوها حسب الحاجة.', 'The author(s) and the supervisor reviewed and edited all output as needed.']
  };
  function listAr(xs) { return xs.length <= 1 ? (xs[0] || '') : xs.slice(0, -1).join('، ') + ' و' + xs[xs.length - 1]; }
  function listEn(xs) { return xs.length <= 1 ? (xs[0] || '') : xs.length === 2 ? xs[0] + ' and ' + xs[1] : xs.slice(0, -1).join(', ') + ', and ' + xs[xs.length - 1]; }
  /* o: { none, tools: [{ name, version }], tasks: [keys], other, sections, checker: 'self' | 'sup' | 'other', checkerText } */
  function disclosure(o) {
    o = o || {};
    var headAr = 'إفصاح عن استخدام أدوات الذكاء الاصطناعي التوليدي: ', headEn = 'Statement on the use of generative AI tools: ';
    var tools = (o.tools || []).filter(function (t) { return t && String(t.name || '').trim(); }).map(function (t) { return String(t.name).trim() + (t.version && String(t.version).trim() ? ' (' + String(t.version).trim() + ')' : ''); });
    if (o.none || !tools.length) return {
      ok: !!o.none, ar: headAr + 'لم يستخدم المؤلف/المؤلفون أي أدوات ذكاء اصطناعي توليدي أو أدوات مساعدة قائمة عليه في إعداد هذا العمل.',
      en: headEn + 'The author(s) did not use generative AI or AI-assisted tools in preparing this work.'
    };
    var picked = TASKS.filter(function (t) { return (o.tasks || []).indexOf(t[0]) > -1; });
    var tAr = picked.map(function (t) { return t[2]; }), tEn = picked.map(function (t) { return t[3]; });
    if (o.other && String(o.other).trim()) { tAr.push(String(o.other).trim()); tEn.push(String(o.otherEn || o.other).trim()); }
    if (!tAr.length) { tAr.push('مهام لم تُحدَّد'); tEn.push('unspecified tasks'); }
    var sec = String(o.sections || '').trim(), secEn = String(o.sectionsEn || o.sections || '').trim();
    var ch = o.checker === 'other' && o.checkerText ? ['وقد راجع ' + String(o.checkerText).trim() + ' جميع المخرجات وعدّلها حسب الحاجة.', String(o.checkerTextEn || o.checkerText).trim() + ' reviewed and edited all output as needed.'] : CHECK[o.checker] || CHECK.self;
    return {
      ok: true,
      ar: headAr + 'استخدم المؤلف/المؤلفون أثناء إعداد هذا العمل ' + listAr(tools) + ' في ' + listAr(tAr) + (sec ? ' في ' + sec : '') + '. ' + ch[0] + ' ويتحمّل المؤلف/المؤلفون المسؤولية الكاملة عن محتوى العمل، ولم تُدرَج هذه الأدوات ضمن المؤلفين.',
      en: headEn + 'During the preparation of this work, the author(s) used ' + listEn(tools) + ' for ' + listEn(tEn) + (secEn ? ' in ' + secEn : '') + '. ' + ch[1] + ' The author(s) take full responsibility for the content of this work. These tools are not listed as authors.'
    };
  }

  I.auth = { snapshot: snapshot, timeline: timeline, paraKey: paraKey, paras: paras, tokenize: tokenize, myers: myers, diffWords: diffWords, diff: diff, disclosure: disclosure, TASKS: TASKS, words: words };
  if (typeof module !== 'undefined' && module.exports) module.exports = I;
})(typeof window !== 'undefined' ? window : globalThis);
