/* Pre-submission self-check: statistics reporting checks. No DOM.
   The distribution functions (lgamma, betacf, ibeta, gammaP) and the statcheck / GRIM logic are ported from
   psych-stats-lab/stats-thesis.js (its statcheck(), grim() and power() helpers, after Nuijten et al., 2016 and
   Brown & Heathers, 2017), with these changes: tails are computed directly (no 1 - cdf), the normal tail comes
   from the incomplete gamma function instead of a polynomial approximation, Arabic notation is read, rounding of the
   reported statistic and p are both taken into account, and every check reports where it found the numbers.
   GRIMMER here is the parity-and-integer form for single-item whole-number data (Anaya, 2016) and is labelled
   experimental in the interface. */
(function (root) {
  'use strict';
  var I = root.HubIntegrity = root.HubIntegrity || {}, C = I.core;

  /* ---------- distributions (ported) ---------- */
  function lgamma(x) { var c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5], y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); var s = 1.000000000190015; for (var j = 0; j < 6; j++) s += c[j] / ++y; return -t + Math.log(2.5066282746310005 * s / x); }
  function betacf(a, b, x) { var qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < 1e-30) d = 1e-30; d = 1 / d; var h = d; for (var m = 1; m <= 300; m++) { var m2 = 2 * m, aa = m * (b - m) * x / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; h *= d * c; aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; var del = d * c; h *= del; if (Math.abs(del - 1) < 3e-12) break; } return h; }
  function ibeta(x, a, b) { if (x <= 0) return 0; if (x >= 1) return 1; var bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b; }
  function gammaPQ(a, x) {
    if (x <= 0) return [0, 1];
    if (x < a + 1) { var ap = a, s = 1 / a, d = s; for (var n = 1; n < 500; n++) { ap++; d *= x / ap; s += d; if (Math.abs(d) < Math.abs(s) * 1e-15) break; } var P = s * Math.exp(-x + a * Math.log(x) - lgamma(a)); return [P, 1 - P]; }
    var b = x + 1 - a, c = 1e30, dd = 1 / b, h = dd; for (var i = 1; i < 500; i++) { var an = -i * (i - a); b += 2; dd = an * dd + b; if (Math.abs(dd) < 1e-30) dd = 1e-30; c = b + an / c; if (Math.abs(c) < 1e-30) c = 1e-30; dd = 1 / dd; var del = dd * c; h *= del; if (Math.abs(del - 1) < 1e-15) break; }
    var Q = Math.exp(-x + a * Math.log(x) - lgamma(a)) * h; return [1 - Q, Q];
  }
  /* upper tails, two-sided where the test is two-sided */
  function pT(t, df) { return ibeta(df / (df + t * t), df / 2, 0.5); }
  function pF(f, d1, d2) { return f <= 0 ? 1 : ibeta(d2 / (d2 + d1 * f), d2 / 2, d1 / 2); }
  function pChi(x, df) { return x <= 0 ? 1 : gammaPQ(df / 2, x / 2)[1]; }
  function pZ(z) { return gammaPQ(0.5, z * z / 2)[1]; }
  function pR(r, df) { if (Math.abs(r) >= 1) return 0; var t = r * Math.sqrt(df / (1 - r * r)); return pT(t, df); }
  function pOf(type, a, b, v) { v = Math.abs(v); return type === 't' ? pT(v, a) : type === 'F' ? pF(v, a, b) : type === 'r' ? pR(v, a) : type === 'chi' ? pChi(v, a) : pZ(v); }
  function ncdf(z) { var q = pZ(z) / 2; return z >= 0 ? 1 - q : q; }

  /* ---------- reading numbers in Arabic and English notation ---------- */
  var DROP = /[​-‏‪-‮⁠-⁩﻿؜ـً-ٰٟ]/;
  /* Char-for-char clean-up that keeps a map back to the original offsets. */
  function prep(s) {
    var out = '', map = [];
    for (var i = 0; i < s.length; i++) {
      var ch = s[i], c = ch.charCodeAt(0), o = ch;
      if (DROP.test(ch)) continue;
      if (c >= 0x0660 && c <= 0x0669) o = String(c - 0x0660);
      else if (c >= 0x06F0 && c <= 0x06F9) o = String(c - 0x06F0);
      else if (ch === '٫') o = '.'; else if (ch === '٬' || ch === '،') o = ','; else if (ch === '؛') o = ';'; else if (ch === '٪') o = '%';
      else if (ch === '−' || ch === '–' || ch === '—') o = '-'; else if (ch === '＝') o = '=';
      else if (c === 0xA0 || (c >= 0x2000 && c <= 0x200A) || c === 0x202F) o = ' ';
      out += o; map.push(i);
    }
    map.push(s.length);
    return { s: out, map: map };
  }
  function dec(s) { var m = String(s).split('.')[1]; return m ? m.replace(/\D.*$/, '').length : 0; }
  var NUM = '(-?\\s?\\d*\\.?\\d+)';
  var B = '(^|[^A-Za-z\\u0600-\\u06FF_])';
  var CHI = '(?:χ\\s*²|χ\\s*2|χ\\s*\\^\\s*2|[Cc]hi[- ]?squared?|[Cc]hi\\s*2|X\\s*²|X2|كا\\s*²|كا\\s*2|كاي\\s*تربيع|كا\\s*تربيع)';
  var STATS = [
    ['t', new RegExp(B + '(?:t|ت)\\s*[\\(\\[]\\s*(\\d+(?:\\.\\d+)?)\\s*[\\)\\]]\\s*=\\s*' + NUM, 'g')],
    ['F', new RegExp(B + '(?:F|ف)\\s*[\\(\\[]\\s*(\\d+(?:\\.\\d+)?)\\s*,\\s*(\\d+(?:\\.\\d+)?)\\s*[\\)\\]]\\s*=\\s*' + NUM, 'g')],
    ['r', new RegExp(B + '(?:r|ر)\\s*(?:[\\(\\[]\\s*(\\d+)\\s*[\\)\\]])?\\s*=\\s*' + NUM, 'g')],
    ['chi', new RegExp('()' + CHI + '\\s*[\\(\\[]\\s*(\\d+)\\s*(?:,\\s*(?:N|n|ن)\\s*=\\s*(\\d+)\\s*)?[\\)\\]]\\s*=\\s*' + NUM, 'g')],
    ['z', new RegExp(B + '(?:z|Z|ز)\\s*=\\s*' + NUM, 'g')]
  ];
  var PEXP = /^\s*[,;]?\s*(?:and\s+|و\s*)?(?:p|P|د|sig\.?|Sig\.?|الدلالة|مستوى الدلالة)\s*(<=|>=|=|<|>|≤|≥)\s*(\d*\.?\d+)/;
  var ESEXP = /^\s*[,;]\s*(Cohen'?s\s*d|d|g|r|ηp\s*2|ηp\s*²|η\s*²\s*p|η2p|partial\s*η\s*2|partial\s*η\s*²|η\s*2|η\s*²|ω\s*2|ω\s*²|φ|V|w)\s*=\s*(-?\d*\.?\d+)/;
  var ONE = /one[- ]?tailed|one[- ]?sided|1-tailed|ذيل واحد|أحادي الذيل|احادي الذيل|اتجاه واحد|أحادي الاتجاه|احادي الاتجاه/i;
  var ADJ = /bonferroni|holm|greenhouse|geisser|huynh|welch|corrected|adjusted|تصحيح|المعدل|المصحح|بونفيروني/i;
  var IND = /independent|between[- ]groups|two groups|مستقلتين|مستقلة|مجموعتين|المجموعتين/i, PAIRED = /paired|repeated|within|pre[- ]?test|post[- ]?test|مرتبطتين|مرتبطة|القبلي|البعدي|قبلي|بعدي/i;

  function esKind(k) { k = k.replace(/\s+/g, '').replace('²', '2').toLowerCase(); if (/^(cohen'?sd|d)$/.test(k)) return 'd'; if (k === 'g') return 'g'; if (k === 'r') return 'r'; if (/p|partial/.test(k)) return 'etap'; if (/^η2$/.test(k)) return 'eta'; if (/ω/.test(k)) return 'omega'; if (k === 'φ' || k === 'v' || k === 'w') return 'phi'; return k; }

  /* All test results in one paragraph. */
  function parseResults(text) {
    var P = prep(text), T = P.s, out = [], taken = [];
    STATS.forEach(function (st) {
      var re = st[1], m; re.lastIndex = 0;
      while ((m = re.exec(T))) {
        var type = st[0], s = m.index + m[1].length, a = null, b = null, n = null, vs;
        if (type === 'F') { a = +m[2]; b = +m[3]; vs = m[4]; }
        else if (type === 'chi') { a = +m[2]; n = m[3] ? +m[3] : null; vs = m[4]; }
        else if (type === 'z') vs = m[2];
        else { a = m[2] != null ? +m[2] : null; vs = m[3]; }
        vs = vs.replace(/\s/g, '');
        var e = m.index + m[0].length;
        if (taken.some(function (x) { return s < x[1] && e > x[0]; })) continue;
        var rest = T.slice(e, e + 80), pm = PEXP.exec(rest), p = null, es = null, e2 = e;
        if (pm) { p = { op: pm[1].replace('<=', '≤').replace('>=', '≥'), s: pm[2], v: +pm[2] }; e2 = e + pm[0].length; var em = ESEXP.exec(T.slice(e2, e2 + 60)); if (em) { es = { k: esKind(em[1]), raw: em[1], s: em[2], v: +em[2] }; e2 += em[0].length; } }
        if (type === 'r' && a == null && !p) continue;
        if (type === 'z' && !p) continue;
        taken.push([s, e2]);
        out.push({ type: type, df1: a, df2: b, N: n, vs: vs, v: +vs, p: p, es: es, start: P.map[s], end: P.map[e2], raw: text.slice(P.map[s], P.map[e2]), ctx: T });
      }
    });
    out.sort(function (x, y) { return x.start - y.start; });
    return out;
  }

  var ALPHA = 0.05;
  /* statcheck-style consistency for one result. */
  function check(r, alpha) {
    alpha = alpha || ALPHA;
    var res = { checkable: false, impossible: '', pc: null, lo: null, hi: null, consistent: null, decision: false, oneTailedFits: false };
    if (r.type === 'r' && Math.abs(r.v) > 1) { res.impossible = 'معامل الارتباط ' + r.vs + ' أكبر من 1 في القيمة المطلقة، ودي قيمة مستحيلة'; return res; }
    if ((r.type === 'F' || r.type === 'chi') && r.v < 0) { res.impossible = 'قيمة ' + (r.type === 'F' ? 'F' : 'χ²') + ' سالبة، ودي مستحيلة'; return res; }
    if (r.p && r.p.v > 1) { res.impossible = 'قيمة p أكبر من 1، ودي مستحيلة'; return res; }
    if ((r.type === 't' || r.type === 'r' || r.type === 'chi' || r.type === 'F') && !(r.df1 > 0)) return res;
    if (r.type === 'F' && !(r.df2 > 0)) return res;
    var h = 0.5 * Math.pow(10, -dec(r.vs)), av = Math.abs(r.v), lowV = Math.max(0, av - h), highV = av + h;
    if (r.type === 'r') highV = Math.min(0.999999, highV);
    res.pc = pOf(r.type, r.df1, r.df2, av); res.hi = pOf(r.type, r.df1, r.df2, lowV); res.lo = pOf(r.type, r.df1, r.df2, highV);
    if (!r.p) return res;
    res.checkable = true;
    function fits(lo, hi) {
      var pr = r.p.v, hp = 0.5 * Math.pow(10, -dec(r.p.s));
      if (r.p.op === '=') return hi >= pr - hp && lo <= pr + hp;
      if (r.p.op === '<') return lo < pr;
      if (r.p.op === '≤') return lo <= pr;
      if (r.p.op === '>') return hi > pr;
      return hi >= pr;
    }
    res.consistent = fits(res.lo, res.hi);
    var twoSided = r.type === 't' || r.type === 'z' || r.type === 'r';
    if (!res.consistent && twoSided) res.oneTailedFits = fits(res.lo / 2, res.hi / 2);
    var repSig = r.p.op === '<' || r.p.op === '≤' ? r.p.v <= alpha : r.p.op === '=' ? r.p.v <= alpha : false;
    var repNon = r.p.op === '>' || r.p.op === '≥' ? r.p.v >= alpha : r.p.op === '=' ? r.p.v > alpha : false;
    if (!res.consistent && !(res.oneTailedFits && ONE.test(r.ctx))) {
      if (repSig && res.lo >= alpha) res.decision = true;
      if (repNon && res.hi < alpha) res.decision = true;
    }
    return res;
  }
  function fmtP(p) { if (p == null || !isFinite(p)) return '—'; if (p < 0.0001) return '< .0001'; return p.toFixed(4).replace(/^0/, ''); }

  /* ---------- GRIM and GRIMMER ---------- */
  function grim(meanStr, n, items) {
    var d = dec(meanStr), L = items || 1, N = Math.round(n * L), M = +meanStr, h = 0.5 * Math.pow(10, -d);
    if (!(N > 0) || !isFinite(M)) return { testable: false, ok: true, N: N };
    var testable = N < Math.pow(10, d), k = Math.round(M * N), ok = false, near = [];
    for (var j = k - 2; j <= k + 2; j++) { var q = j / N; near.push(q); if (Math.abs(q - M) <= h + 1e-9) ok = true; }
    return { testable: testable, ok: ok || !testable, N: N, near: near.filter(function (q) { return Math.abs(q - M) < 5.5 * Math.pow(10, -d); }).map(function (q) { return +q.toFixed(d); }) };
  }
  /* Whole-number single-item data: sum S and sum of squares Q are integers and Q has the parity of S. */
  function grimmer(meanStr, sdStr, n) {
    var g = grim(meanStr, n, 1);
    if (!g.testable || !g.ok || !(n >= 2)) return { testable: false, ok: true, grimOk: g.ok };
    var M = +meanStr, SD = +sdStr, hM = 0.5 * Math.pow(10, -dec(meanStr)), hS = 0.5 * Math.pow(10, -dec(sdStr));
    var lo = Math.max(0, SD - hS), hi = SD + hS, found = false, sums = [], widest = 0;
    for (var S = Math.ceil((M - hM) * n - 1e-9); S <= Math.floor((M + hM) * n + 1e-9); S++) {
      if (Math.abs(S / n - M) > hM + 1e-9) continue;
      sums.push(S);
      var qLo = (n - 1) * lo * lo + S * S / n, qHi = (n - 1) * hi * hi + S * S / n;
      widest = Math.max(widest, qHi - qLo);
      for (var Q = Math.ceil(qLo - 1e-9); Q <= Math.floor(qHi + 1e-9); Q++) { if (((Q - S) % 2 + 2) % 2 === 0) { found = true; break; } }
      if (found) break;
    }
    return { testable: widest < 2, ok: found, grimOk: true, sums: sums };
  }
  function pctOk(k, N, pStr) { var d = dec(pStr), h = 0.5 * Math.pow(10, -d), v = 100 * k / N; return Math.abs(v - +pStr) <= h + 1e-9; }
  function pctPossible(N, pStr) { var d = dec(pStr), h = 0.5 * Math.pow(10, -d), k = Math.round(+pStr * N / 100); for (var j = k - 1; j <= k + 1; j++) if (j >= 0 && j <= N && Math.abs(100 * j / N - +pStr) <= h + 1e-9) return true; return false; }

  /* ---------- effect sizes recomputed from the test ---------- */
  function esFrom(r) {
    var t = Math.abs(r.v), df = r.df1, o = {};
    if (r.type === 't' && df > 0) { o.dMinInd = 2 * t / Math.sqrt(df + 2); o.dz = t / Math.sqrt(df + 1); o.r = Math.sqrt(t * t / (t * t + df)); o.eta = t * t / (t * t + df); o.J = 1 - 3 / (4 * df - 1); }
    if (r.type === 'F' && r.df1 > 0 && r.df2 > 0) o.etap = r.v * r.df1 / (r.v * r.df1 + r.df2);
    if (r.type === 'chi' && r.N) { o.phi = Math.sqrt(r.v / r.N); o.chiDf = r.df1; }
    return o;
  }

  /* ---------- sample sizes in the text ---------- */
  var NPAT = [/(?:^|[^A-Za-z؀-ۿ])(?:N|n|ن)\s*=\s*(\d{1,6})/g,
    /(?:sample|العينة|عينة)[^.;]{0,40}?(?:of|من|قوامها|قدرها|مكونة من|مكوّنة من|تكونت من|بلغت|عددها|حجمها)\s*\(?\s*(\d{1,6})/g,
    /(\d{1,6})\s*(?:participants|students|subjects|respondents|adults|children|مشارك|مشاركًا|مشاركا|طالب|طالبًا|طالبا|طالبة|فردًا|فردا|مفحوص|مستجيب|تلميذ|تلميذًا|تلميذا)/g];
  function sizesIn(T) {
    var out = [];
    NPAT.forEach(function (re, k) { re.lastIndex = 0; var m; while ((m = re.exec(T))) out.push({ n: +m[1], at: m.index, kind: k === 0 ? 'eq' : 'words' }); });
    return out.sort(function (a, b) { return a.at - b.at; });
  }

  var ITEMS = /(\d{1,3})\s*(?:-?\s*items?|بنود|بندًا|بندا|بند|عبارة|عبارات|فقرة|فقرات|مفردة|مفردات|سؤال|أسئلة)/;
  var NOT_INT = /\b(?:age|ages|aged|years|ms|msec|seconds|sec|minutes|kg|cm|BMI|RT|reaction time)\b|العمر|عمر|أعمار|سن |سنة|سنوات|زمن|ثانية|ثواني|دقيقة|دقائق|ملي|كجم|سم|%/i;
  var MSD = [/(?:^|[^A-Za-z])M\s*=\s*(-?\d*\.?\d+)/g, /(?:^|[^؀-ۿ])(?:م|المتوسط|متوسط|متوسطها|بمتوسط)\s*=?\s*(-?\d+\.\d+)/g];
  var SDX = /(?:SD|S\.D\.|ع|الانحراف المعياري|انحراف معياري|وانحراف معياري)\s*=?\s*(\d*\.?\d+)/;

  var REL = /cronbach|alpha|α|omega|ω|reliab|internal consistency|ألفا|الفا|كرونباخ|كرونباك|أوميجا|اوميجا|أوميغا|ماكدونالد|الثبات|ثبات|الاتساق الداخلي/i;
  var RELV = /(?:α|ω|alpha|omega|ألفا|الفا|أوميجا|اوميجا|أوميغا)[^0-9=<>]{0,30}?(?:=|:|بلغ|قدره|قيمته)?\s*(-?\d*\.\d+|-?\d+(?:\.\d+)?)/gi;

  /* ---------- the whole document ---------- */
  function scan(doc, opts) {
    opts = opts || {}; var alpha = opts.alpha || ALPHA;
    var results = [], means = [], pcts = [], rels = [], F = [];
    var docN = null;
    doc.paras.forEach(function (p, pi) {
      var Pp = prep(p.text), T = Pp.s;
      var sizes = sizesIn(T);
      if (docN == null) { var s0 = sizes.filter(function (x) { return x.kind === 'words' || /عينة|sample|participants|مشارك/.test(T); })[0]; if (s0) docN = s0.n; }
      parseResults(p.text).forEach(function (r) {
        r.para = pi; r.page = p.page || 0;
        var pre = sizes.filter(function (x) { return Pp.map[x.at] < r.start; }), local = pre.length ? pre[pre.length - 1].n : null;
        r.localN = local; r.chk = check(r, alpha); r.one = ONE.test(r.ctx); r.adj = ADJ.test(r.ctx); r.es2 = esFrom(r);
        results.push(r);
      });
      /* means */
      MSD.forEach(function (re) {
        re.lastIndex = 0; var m;
        while ((m = re.exec(T))) {
          var ms = m[1], at = m.index + m[0].length - ms.length, after = T.slice(at + ms.length, at + ms.length + 60), sd = SDX.exec(after);
          if (dec(ms) === 0) continue;
          var near = sizes.filter(function (x) { return Math.abs(x.at - at) < 160 && x.kind === 'eq'; }).sort(function (a, b) { return Math.abs(a.at - at) - Math.abs(b.at - at); })[0];
          var win = T.slice(Math.max(0, at - 120), at + 120), it = ITEMS.exec(T), items = it && +ms <= 7 && +it[1] > 1 ? +it[1] : 1;
          if (means.some(function (x) { return x.para === pi && x.at === at; })) continue;
          means.push({ para: pi, page: p.page || 0, at: at, start: Pp.map[at], end: Pp.map[at + ms.length], ms: ms, sd: sd ? sd[1] : null, n: near ? near.n : null, items: items, itemsGuess: items > 1, cont: NOT_INT.test(win) });
        }
      });
      /* percentages */
      var re1 = /(\d{1,6})\s*(?:of|من أصل|من|\/)\s*(\d{1,6})\s*\(\s*(\d*\.?\d+)\s*%\s*\)/g, m1;
      while ((m1 = re1.exec(T))) pcts.push({ para: pi, k: +m1[1], N: +m1[2], ps: m1[3], start: Pp.map[m1.index], end: Pp.map[m1.index + m1[0].length], how: 'explicit' });
      var re2 = /(?:^|[^\d.\/])(\d{1,6})\s*\(\s*(\d*\.?\d+)\s*%\s*\)/g, m2;
      while ((m2 = re2.exec(T))) {
        var st2 = m2.index + m2[0].indexOf(m2[1]);
        if (pcts.some(function (x) { return x.para === pi && x.end >= Pp.map[st2] && x.start <= Pp.map[st2]; })) continue;
        var pre2 = sizes.filter(function (x) { return x.at < st2 && x.kind === 'eq'; });
        if (pre2.length) pcts.push({ para: pi, k: +m2[1], N: pre2[pre2.length - 1].n, ps: m2[2], start: Pp.map[st2], end: Pp.map[m2.index + m2[0].length], how: 'context' });
      }
      /* reliability */
      if (REL.test(T) && /ثبات|reliab|cronbach|كرونباخ|كرونباك|omega|أوميجا|اوميجا|ماكدونالد|consistency|الاتساق/i.test(T)) {
        var vals = [], mv; RELV.lastIndex = 0;
        while ((mv = RELV.exec(T))) { var v = +mv[1]; if (!(v === 0.05 || v === 0.01 || v === 0.001)) vals.push({ v: v, s: mv[1], at: mv.index }); }
        rels.push({ para: pi, vals: vals, items: ITEMS.test(T), n: sizes.length > 0 });
      }
    });

    /* ---- findings ---- */
    function loc(pi, page) { return { p: pi, page: page || 0 }; }
    function pass(r) { return C.snippet(doc, r.para, r.start, r.end); }
    var TN = { t: 't', F: 'F', r: 'r', chi: 'χ²', z: 'z' };
    results.forEach(function (r) {
      var k = r.chk, key = r.raw;
      if (k.impossible) { F.push(C.finding({ mod: 'stats', cat: 'impossible', key: key, loc: loc(r.para, r.page), passage: pass(r), title: 'قيمة مستحيلة إحصائيًا', evidence: [k.impossible], conf: 'high', confWhy: 'القيمة برّه المدى الممكن رياضيًا', innocent: ['خطأ كتابة (رقم ناقص أو علامة عشرية في مكان غلط)'], action: 'ارجع لمخرجات البرنامج الإحصائي وصحّح الرقم.' })); return; }
      if (!k.checkable || k.consistent) return;
      var pr = r.p.op + ' ' + r.p.s, rng = 'من ' + fmtP(k.lo) + ' لـ ' + fmtP(k.hi);
      var ev = ['المكتوب: p ' + pr, 'المحسوب من ' + TN[r.type] + (r.df1 != null ? '(' + r.df1 + (r.df2 != null ? '، ' + r.df2 : '') + ')' : '') + ' = ' + r.vs + (r.type === 'F' || r.type === 'chi' ? ' (الطرف الأعلى من التوزيع)' : ' (اختبار بذيلين)') + ': p ≈ ' + fmtP(k.pc) + '، ومع تقريب الإحصائي المكتوب ' + rng];
      if (k.oneTailedFits) ev.push(r.one ? 'النص بيقول إن الاختبار بذيل واحد، ومحسوبه بيطابق: p ≈ ' + fmtP(k.pc / 2) : 'لو الاختبار بذيل واحد، p ≈ ' + fmtP(k.pc / 2) + ' وده بيطابق المكتوب، بس النص مش بيقول كده');
      var inn = ['خطأ نقل من جدول المخرجات (رقم اتنقل غلط أو اتبدّل مع رقم تاني)', 'الاختبار بذيل واحد ومش مكتوب', 'درجات الحرية مصححة (Welch أو Greenhouse-Geisser) والمكتوب قيمة غير المصححة', 'قيمة p معدّلة لمقارنات متعددة (Bonferroni مثلاً)'];
      if (r.ctx && /[؀-ۿ]/.test(r.ctx) && (r.p.op === '<' || r.p.op === '>')) inn.push('علامة < أو > ممكن تكون اتقلبت مع اتجاه الكتابة من اليمين للشمال');
      if (k.decision) F.push(C.finding({ mod: 'stats', cat: 'decision', key: key, loc: loc(r.para, r.page), passage: pass(r), title: 'الدلالة بتتقلب: المكتوب والمحسوب على جانبين مختلفين من ' + alpha,
        evidence: ev.concat(['المكتوب ' + (r.p.op === '>' || (r.p.op === '=' && r.p.v > alpha) ? 'غير دال' : 'دال') + '، والمحسوب ' + (k.lo >= alpha ? 'غير دال' : 'دال') + ' عند ' + alpha]),
        conf: r.adj ? 'mid' : 'high', confWhy: r.adj ? 'إعادة الحساب واضحة، بس في الجملة إشارة لتصحيح ممكن يفسّر الفرق' : 'إعادة حساب p من الإحصائي ودرجات الحرية نفسها، مع حساب التقريب',
        innocent: inn, action: 'ارجع للمخرجات وقارن الإحصائي ودرجات الحرية وp. لو الخطأ في p، راجع الاستنتاج المبني عليها.' }));
      else F.push(C.finding({ mod: 'stats', cat: 'inconsistent', key: key, loc: loc(r.para, r.page), passage: pass(r), title: 'قيمة p مش متسقة مع الإحصائي',
        evidence: ev, conf: k.oneTailedFits ? 'low' : 'mid', confWhy: k.oneTailedFits ? 'بتطابق لو الاختبار بذيل واحد' : 'إعادة حساب من نفس الأرقام، بس الاستنتاج (دال أو غير دال) مش بيتغيّر',
        innocent: inn, action: 'راجع الرقم في جدول المخرجات وصحّحه، أو اكتب إن الاختبار بذيل واحد لو ده الحاصل.' }));
    });
    /* df against the sample size */
    results.forEach(function (r) {
      if (r.chk.impossible || !(r.df1 > 0)) return;
      var N = r.localN || docN, isLocal = !!r.localN;
      if (!N) return;
      var used = r.type === 'F' ? r.df1 + r.df2 + 1 : r.type === 't' || r.type === 'r' ? r.df1 + 1 : 0;
      if (!used) return;
      if (used > N) F.push(C.finding({ mod: 'stats', cat: 'df', key: 'df' + r.raw, loc: loc(r.para, r.page), passage: pass(r), title: 'درجات الحرية أكبر من اللي العينة تسمح بيه',
        evidence: ['العينة المذكورة ' + (isLocal ? 'في نفس الفقرة' : 'في الملف') + ': ' + N, 'الاختبار ده محتاج على الأقل ' + used + ' مشارك علشان تطلع درجات الحرية دي'],
        conf: isLocal ? 'high' : 'mid', confWhy: isLocal ? 'العدد مذكور قبل النتيجة في نفس الفقرة' : 'العدد مذكور في مكان تاني في الملف وممكن يكون لعينة تانية',
        innocent: ['العدد المذكور لمجموعة فرعية مش للعينة كلها', 'تحليل متكرر القياس (كل مشارك بيدّي أكتر من قيمة)'], action: 'راجع حجم العينة ودرجات الحرية في المخرجات.' }));
      else if (isLocal && (r.type === 't' || r.type === 'r') && r.df1 % 1 === 0 && r.df1 < N - 2) F.push(C.finding({ mod: 'stats', cat: 'df-low', key: 'dl' + r.raw, loc: loc(r.para, r.page), passage: pass(r), title: 'درجات الحرية أقل من المتوقع للعينة المذكورة',
        evidence: ['العينة ' + N + '، والمتوقع لـ ' + r.type + ' إن درجات الحرية تبقى ' + (N - 1) + ' أو ' + (N - 2) + '، والمكتوب ' + r.df1], conf: 'low', confWhy: 'فروق زي دي ليها أسباب كتير طبيعية',
        innocent: ['بيانات ناقصة لبعض المشاركين', 'التحليل على جزء من العينة'], action: 'لو في بيانات ناقصة، اذكر عددها وسببها.' }));
    });
    /* effect sizes */
    results.forEach(function (r) {
      if (!r.es || r.chk.impossible) return;
      var e = r.es, x = r.es2, h = 0.5 * Math.pow(10, -dec(e.s)), msg = null, conf = 'low';
      if (r.type === 'F' && x.etap != null && (e.k === 'etap' || e.k === 'eta')) {
        if (e.v > 1) msg = 'η² أكبر من 1، ودي قيمة مستحيلة';
        else if (e.k === 'etap' && Math.abs(e.v - x.etap) > h + 0.005) { msg = 'ηp² المحسوب من F(' + r.df1 + '، ' + r.df2 + ') = ' + r.vs + ' هو ' + x.etap.toFixed(3) + '، والمكتوب ' + e.s; conf = 'mid'; }
        else if (e.k === 'eta' && e.v > x.etap + h + 0.005) { msg = 'η² المكتوب (' + e.s + ') أكبر من ηp² المحسوب (' + x.etap.toFixed(3) + ')، وη² مينفعش يبقى أكبر منه'; conf = 'mid'; }
      } else if (r.type === 't' && (e.k === 'd' || e.k === 'g')) {
        var ind = IND.test(r.ctx) && !PAIRED.test(r.ctx), min = x.dMinInd * (e.k === 'g' ? x.J : 1);
        if (ind && Math.abs(e.v) < min - h - 0.01) msg = 'لمجموعتين مستقلتين أقل d ممكن مع t(' + r.df1 + ') = ' + r.vs + ' هو ' + min.toFixed(2) + ' (لو المجموعتين متساويتين)، والمكتوب ' + e.s;
      } else if (r.type === 't' && e.k === 'r') {
        if (Math.abs(Math.abs(e.v) - x.r) > h + 0.01) msg = 'r المحسوب من t هو ' + x.r.toFixed(3) + '، والمكتوب ' + e.s;
      } else if (r.type === 'chi' && e.k === 'phi' && x.phi != null && x.chiDf === 1) {
        if (Math.abs(e.v - x.phi) > h + 0.005) { msg = 'φ المحسوب من χ²(1، N = ' + r.N + ') = ' + r.vs + ' هو ' + x.phi.toFixed(3) + '، والمكتوب ' + e.s; conf = 'mid'; }
      }
      if (msg) F.push(C.finding({ mod: 'stats', cat: 'effect', key: 'es' + r.raw, loc: loc(r.para, r.page), passage: pass(r), title: 'حجم الأثر مش متسق مع الاختبار', evidence: [msg],
        conf: conf, confWhy: conf === 'mid' ? 'العلاقة بين الاتنين معادلة ثابتة' : 'المعادلة بتعتمد على التصميم ونوع الانحراف المعياري المستخدم',
        innocent: ['حجم الأثر محسوب بانحراف معياري مختلف (مجموعة ضابطة مثلاً) أو مصحح', 'التصميم مختلف عن اللي افترضناه', 'حجم الأثر من نموذج تاني غير الاختبار المكتوب'], action: 'راجع طريقة حساب حجم الأثر واذكرها في النص.' }));
    });
    /* GRIM / GRIMMER */
    means.forEach(function (m) {
      if (!m.n || m.cont) return;
      var items = (opts.items && opts.items[m.para + ':' + m.at]) || m.items;
      var g = grim(m.ms, m.n, items);
      m.grim = g; m.itemsUsed = items;
      var pas = C.snippet(doc, m.para, m.start, m.end);
      if (g.testable && !g.ok) F.push(C.finding({ mod: 'stats', cat: 'grim', key: 'g' + m.para + ':' + m.at, loc: loc(m.para, m.page), passage: pas, title: 'متوسط مش ممكن مع حجم العينة (GRIM)',
        evidence: ['المتوسط ' + m.ms + ' مع n = ' + m.n + (items > 1 ? ' و' + items + ' بند (N × البنود = ' + g.N + ')' : ''), 'لو الدرجات أعداد صحيحة، أقرب متوسطات ممكنة: ' + g.near.join('، ')],
        conf: 'low', confWhy: 'بيفترض إن كل درجة عدد صحيح' + (items > 1 ? ' وإن المتوسط متوسط بنود' : ' على سؤال واحد أو درجة كلية') + '، وده مش مؤكد من النص',
        innocent: ['الدرجات مش أعداد صحيحة (زمن، عمر بالشهور، درجات معيارية)', 'المتوسط لعدد مختلف من المشاركين (بيانات ناقصة)', 'المتوسط لعدد بنود غير اللي افترضناه'],
        action: 'لو الدرجات أعداد صحيحة، راجع المتوسط وn في المخرجات. تقدر تحدد عدد البنود من لوحة GRIM تحت.' }));
      else if (g.testable && m.sd && items === 1) {
        var gm = grimmer(m.ms, m.sd, m.n); m.grimmer = gm;
        if (gm.testable && !gm.ok) F.push(C.finding({ mod: 'stats', cat: 'grimmer', key: 'gm' + m.para + ':' + m.at, loc: loc(m.para, m.page), passage: pas, title: 'انحراف معياري مش ممكن مع المتوسط وn (GRIMMER، تجريبي)',
          evidence: ['M = ' + m.ms + '، SD = ' + m.sd + '، n = ' + m.n, 'مفيش مجموع مربعات صحيح بنفس زوجية المجموع يدّي الانحراف ده'], conf: 'low', confWhy: 'اختبار تجريبي، وبيفترض درجات صحيحة على سؤال واحد',
          innocent: ['الدرجات مش أعداد صحيحة', 'الانحراف محسوب بالقسمة على n مش n − 1', 'خطأ نقل'], action: 'راجع الانحراف المعياري في المخرجات.' }));
      }
    });
    /* percentages */
    pcts.forEach(function (x) {
      var ok = pctOk(x.k, x.N, x.ps); x.ok = ok;
      if (!ok) F.push(C.finding({ mod: 'stats', cat: 'percent', key: 'pc' + x.para + ':' + x.start, loc: loc(x.para, doc.paras[x.para].page), passage: C.snippet(doc, x.para, x.start, x.end), title: 'النسبة المئوية مش مطابقة للعدد',
        evidence: [x.k + ' من ' + x.N + ' = ' + (100 * x.k / x.N).toFixed(Math.max(1, dec(x.ps) + 1)) + '%، والمكتوب ' + x.ps + '%'], conf: x.how === 'explicit' ? 'mid' : 'low',
        confWhy: x.how === 'explicit' ? 'العدد والإجمالي والنسبة مكتوبين جنب بعض' : 'الإجمالي مأخوذ من N المذكور قبلها في الفقرة وممكن يكون لمجموعة تانية',
        innocent: ['النسبة من عدد غير اللي افترضناه (بعد استبعاد بيانات ناقصة)', 'تقريب في خطوتين'], action: 'احسب النسبة تاني من العدد والإجمالي.' }));
    });
    /* reliability reporting */
    rels.forEach(function (r) {
      var bad = r.vals.filter(function (v) { return v.v > 1 || v.v < 0; });
      var pass2 = C.snippet(doc, r.para, 0, Math.min(40, doc.paras[r.para].text.length), 0);
      if (bad.length) F.push(C.finding({ mod: 'stats', cat: 'reliability', key: 'rb' + r.para, loc: loc(r.para, doc.paras[r.para].page), passage: pass2, title: 'معامل ثبات برّه المدى',
        evidence: ['القيمة ' + bad[0].s + ' برّه المدى من 0 لـ 1'], conf: 'high', confWhy: 'ألفا وأوميجا مش بيعدّوا 1', innocent: ['خطأ كتابة'], action: 'صحّح القيمة من المخرجات.' }));
      else if (r.vals.length && (!r.items || !r.n)) F.push(C.finding({ mod: 'stats', cat: 'reliability', key: 'rm' + r.para, loc: loc(r.para, doc.paras[r.para].page), passage: pass2, title: 'معامل الثبات مكتوب من غير كل تفاصيله',
        evidence: ['لقينا ' + r.vals.map(function (v) { return v.s; }).join('، ') + (r.items ? '' : '، ومش لاقيين عدد البنود في نفس الفقرة') + (r.n ? '' : '، ومش لاقيين حجم العينة اللي اتحسب عليها')],
        conf: 'low', confWhy: 'ممكن التفاصيل مذكورة في فقرة تانية', innocent: ['التفاصيل في فقرة وصف الأداة'], action: 'اكتب جنب معامل الثبات عدد البنود وحجم العينة اللي اتحسب منها.' }));
    });
    return { results: results, means: means, pcts: pcts, rels: rels, docN: docN, findings: C.uniqueIds(F) };
  }

  I.stats = { lgamma: lgamma, ibeta: ibeta, pT: pT, pF: pF, pChi: pChi, pZ: pZ, pR: pR, pOf: pOf, ncdf: ncdf, prep: prep, dec: dec, parseResults: parseResults, check: check,
    grim: grim, grimmer: grimmer, pctOk: pctOk, pctPossible: pctPossible, esFrom: esFrom, sizesIn: sizesIn, scan: scan, fmtP: fmtP };
  if (typeof module !== 'undefined' && module.exports) module.exports = I;
})(typeof window !== 'undefined' ? window : globalThis);
