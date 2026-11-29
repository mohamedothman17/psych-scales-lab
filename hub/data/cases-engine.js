/* Reasoning engine for the case workbench. Pure functions, no DOM, nothing sent anywhere.
   1. Evidence strength for each candidate diagnosis, from the case elements, with the rule that decided it.
   2. Exclusion rules between candidates (for example DMDD before ODD).
   3. The next most informative question, and what would change each label.
   4. Pattern counts across dated records (weekday, time, activity, setting, person, before, after).
   The browser reads window.HubCasesEngine; the Node tests read module.exports. */
(function (root) {
  'use strict';
  var LABELS = ['strong', 'mid', 'weak', 'insuf', 'out'];
  var RANK = { strong: 4, mid: 3, weak: 2, insuf: 1, out: 0 };

  /* ---------- feature states ----------
     elements: [{k, inf, neg}] what each informant reported (neg = said it is not there).
     marks: {k: 'y' | 'n'} the specialist's own decision, which overrides what was told.
     Result: {k: {v: 'y' | 'n', src: [informants who report it], neg: [informants who deny it], how: 'told' | 'mark'}} */
  function states(elements, marks) {
    var acc = {}, out = {};
    (elements || []).forEach(function (e) {
      if (!e || !e.k) return;
      var s = acc[e.k] || (acc[e.k] = { pos: [], neg: [] }), inf = e.inf || 'spec';
      if (e.neg) { if (s.neg.indexOf(inf) < 0) s.neg.push(inf); } else if (s.pos.indexOf(inf) < 0) s.pos.push(inf);
    });
    Object.keys(acc).forEach(function (k) { out[k] = { v: acc[k].pos.length ? 'y' : 'n', src: acc[k].pos.slice(), neg: acc[k].neg.slice(), how: 'told' }; });
    Object.keys(marks || {}).forEach(function (k) {
      var m = marks[k]; if (m !== 'y' && m !== 'n') return;
      var o = out[k] || (out[k] = { v: m, src: [], neg: [], how: 'mark' });
      o.v = m; o.how = 'mark';
      if (m === 'y' && o.src.indexOf('spec') < 0) o.src.push('spec');
      if (m === 'n') o.src = [];
    });
    return out;
  }
  function val(S, k) { return S[k] ? S[k].v : '?'; }
  function gateVal(g, S, ctx) {
    if (g[0] === '@age') { var a = ctx && ctx.age != null && ctx.age !== '' ? +ctx.age : NaN; if (isNaN(a)) return '?'; return a >= g[3][0] && a <= g[3][1] ? 'y' : 'n'; }
    if (g[0].charAt(0) === '!') { var v = val(S, g[0].slice(1)); return v === 'y' ? 'n' : v === 'n' ? 'y' : '?'; }
    return val(S, g[0]);
  }

  /* ---------- evidence for one candidate ----------
     dx: {id, key: [[k, label]], need, gates: [[k, label, hard, range]], against: [[k, label]]} */
  function evaluate(dx, S, ctx) {
    var key = (dx.key || []).map(function (f) { var s = S[f[0]]; return { k: f[0], v: val(S, f[0]), src: s ? s.src.slice() : [], neg: s ? s.neg.slice() : [] }; });
    var gates = (dx.gates || []).map(function (g) { return { k: g[0], hard: !!g[2], v: gateVal(g, S, ctx) }; });
    var against = (dx.against || []).map(function (f) { return { k: f[0], v: val(S, f[0]) }; });
    var src = {};
    key.forEach(function (x) { if (x.v === 'y') x.src.forEach(function (i) { src[i] = 1; }); });
    var r = {
      id: dx.id, key: key, gates: gates, against: against, need: dx.need || 1,
      k: key.filter(function (x) { return x.v === 'y'; }).length, K: key.length,
      nsrc: Object.keys(src).length, srcs: Object.keys(src),
      gMet: count(gates, 'y'), gUnmet: count(gates, 'n'), gUnk: count(gates, '?'),
      a: count(against, 'y'), hard: gates.filter(function (g) { return g.hard && g.v === 'n'; }).map(function (g) { return g.k; }),
      core: (dx.core || []).slice(), coreMiss: (dx.core || []).filter(function (k) { return val(S, k) !== 'y'; }),
      excl: []
    };
    decide(r);
    return r;
  }
  function count(list, v) { return list.filter(function (x) { return x.v === v; }).length; }

  /* The rule, in order. The first line that applies gives the label; the reason code says which line it was.
     out    : an exclusion rule applies, or a required condition is confirmed absent.
     insuf  : no key feature; or one key feature only when the threshold is two or more; or fewer than two pieces of
              evidence in all (key features + conditions met); or below the threshold without the core feature.
     strong : key features at or above the threshold, every condition met, nothing against, two sources or more.
     mid    : key features at or above the threshold, no condition refused, at least one condition met (when the
              candidate has conditions), at most one finding against.
     weak   : anything else (below the threshold, a condition refused, no condition met yet, or two findings against).
     core   : a candidate whose core feature (dx.core) is not present cannot rise above weak, whatever the count. */
  function decide(r) {
    var why = [];
    if (r.excl.length) { r.label = 'out'; r.why = 'excl'; return r; }
    if (r.hard.length) { r.label = 'out'; r.why = 'hard'; return r; }
    if (r.k === 0 || r.k < Math.min(2, r.need) || r.k + r.gMet < 2) { r.label = 'insuf'; r.why = 'few'; return r; }
    if (r.k < r.need && r.coreMiss && r.coreMiss.length) { r.label = 'insuf'; r.why = 'nocore'; return r; }
    var met = r.gMet > 0 || !r.gates.length, high = r.k >= r.need && !r.gUnmet && r.a <= 1 && met;
    if (high && r.coreMiss && r.coreMiss.length) { r.label = 'weak'; r.why = 'part'; r.short = ['core']; return r; }
    if (r.k >= r.need && !r.gUnmet && !r.gUnk && !r.a && r.nsrc >= 2) { r.label = 'strong'; r.why = 'all'; return r; }
    if (high) {
      if (r.gUnk) why.push('unknown'); if (r.nsrc < 2) why.push('onesource'); if (r.a) why.push('against');
      r.label = 'mid'; r.why = 'most'; r.short = why; return r;
    }
    if (r.k < r.need) why.push('below'); if (r.gUnmet) why.push('refused'); if (r.a >= 2) why.push('against2');
    if (r.k >= r.need && !r.gUnmet && !met) why.push('nogate');
    r.label = 'weak'; r.why = 'part'; r.short = why; return r;
  }

  /* ---------- all candidates with the exclusion rules ----------
     rules: [{if: id, min: label, feat: optional feature key that must be 'y', then: id, why: text}]
     A rule fires when its "if" candidate is at least "min" after the first pass (its own hard conditions included). */
  function assess(cands, S, ctx, rules) {
    var res = cands.map(function (d) { return evaluate(d, S, ctx); }), by = {};
    res.forEach(function (r) { by[r.id] = r; });
    var first = {}; res.forEach(function (r) { first[r.id] = r.label; });
    (rules || []).forEach(function (rule, i) {
      var a = by[rule['if']], b = by[rule.then];
      if (!a || !b) return;
      if (RANK[first[a.id]] < RANK[rule.min]) return;
      if (rule.feat && val(S, rule.feat) !== 'y') return;
      b.excl.push({ rule: i, by: a.id, why: rule.why });
    });
    res.forEach(function (r) { if (r.excl.length) decide(r); });
    return res;
  }

  function withValue(S, k, v) {
    var o = {}; Object.keys(S).forEach(function (x) { o[x] = S[x]; });
    o[k] = v === '?' ? undefined : { v: v, src: v === 'y' ? ['spec'] : [], neg: [], how: 'what-if' };
    if (v === '?') delete o[k];
    return o;
  }
  function relevant(r) { return r.key.concat(r.gates, r.against, (r.core || []).map(function (k) { return { k: k }; })).map(function (x) { return x.k.replace(/^!/, ''); }).filter(function (k) { return k.charAt(0) !== '@'; }); }

  /* ---------- the next most informative question ----------
     For each unknown feature that bears on a live candidate (not excluded, at least one key feature), answer it
     "yes" and then "no" and count how many candidate labels would change. The question with the most changes comes
     first; ties go to the feature that more live candidates share, then to the order in the knowledge base. */
  function nextQuestions(cands, S, ctx, rules, n) {
    var base = assess(cands, S, ctx, rules), live = base.filter(function (r) { return r.label !== 'out' && r.k > 0; }), pool = [], seen = {};
    live.forEach(function (r) { relevant(r).forEach(function (k) { if (!seen[k] && val(S, k) === '?') { seen[k] = 1; pool.push(k); } }); });
    var scored = pool.map(function (k, order) {
      var ch = 0, who = {};
      ['y', 'n'].forEach(function (v) {
        assess(cands, withValue(S, k, v), ctx, rules).forEach(function (r, i) { if (r.label !== base[i].label) { ch++; who[r.id] = 1; } });
      });
      var share = live.filter(function (r) { return relevant(r).indexOf(k) > -1; }).length;
      return { k: k, changes: ch, ids: Object.keys(who), share: share, order: order };
    }).filter(function (x) { return x.changes > 0; });
    scored.sort(function (a, b) { return b.changes - a.changes || b.share - a.share || a.order - b.order; });
    return scored.slice(0, n || 3);
  }

  /* ---------- what would change my mind ----------
     For one candidate: each relevant feature, set the other way (unknown -> yes and no; yes -> no; no -> yes),
     and report the ones that move this candidate's label, with the label it would move to. */
  function mindChangers(cands, S, ctx, rules, id, n) {
    var base = assess(cands, S, ctx, rules), idx = -1, out = [];
    base.forEach(function (r, i) { if (r.id === id) idx = i; });
    if (idx < 0) return out;
    var me = base[idx], ks = relevant(me);
    /* features of other candidates that can exclude this one also count */
    (rules || []).forEach(function (rule) { if (rule.then === id) { if (rule.feat) ks.push(rule.feat); base.forEach(function (r) { if (r.id === rule['if']) ks = ks.concat(relevant(r)); }); } });
    var seen = {};
    ks.forEach(function (k) {
      if (seen[k]) return; seen[k] = 1;
      var cur = val(S, k), tries = cur === '?' ? ['y', 'n'] : [cur === 'y' ? 'n' : 'y'];
      tries.forEach(function (v) {
        var r = assess(cands, withValue(S, k, v), ctx, rules)[idx];
        if (r.label !== me.label) out.push({ k: k, from: cur, to: v, label: r.label, up: RANK[r.label] > RANK[me.label] });
      });
    });
    out.sort(function (a, b) { return Math.abs(RANK[b.label] - RANK[me.label]) - Math.abs(RANK[a.label] - RANK[me.label]); });
    return out.slice(0, n || 4);
  }

  /* ---------- patterns across dated records ----------
     incidents: [{d: 'YYYY-MM-DD', t: 'HH:MM', act, p, who, a, c}] (empty fields are "not recorded").
     For each dimension: counts per value, the share expected if incidents were spread evenly over k options, and a
     flag when a value is worth testing. The flag rule, shown to the user as is:
       at least 5 incidents with this field recorded, the value seen 3 times or more,
       and at least twice the even share (count >= 2 x recorded / k).
     k is fixed for weekday (7) and time of day (4); for the other fields it is the number of different values
     recorded, at least 2, unless the caller gives the size of a closed list (opt.k = {a: 6, c: 7}). Confounds: two flagged values in different fields that share 80% or more of their
     incidents (counted against the smaller of the two) cannot be told apart from these records. */
  var DIMS = [['wd', 7], ['tb', 4], ['act', 0], ['p', 0], ['who', 0], ['a', 0], ['c', 0]];
  function weekday(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); if (!m) return ''; return String(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay()); }
  function band(t) { var m = /^(\d{1,2}):(\d{2})/.exec(String(t || '')); if (!m) return ''; var h = +m[1]; return h < 12 ? 'am' : h < 15 ? 'noon' : h < 19 ? 'pm' : 'night'; }
  function field(e, id) { if (id === 'wd') return weekday(e.d); if (id === 'tb') return band(e.t); var v = e[id]; return v == null ? '' : String(v).trim(); }
  function patterns(list, opt) {
    opt = opt || {};
    var inc = (list || []).filter(function (e) { return e && /^\d{4}-\d{2}-\d{2}/.test(String(e.d || '')); }), n = inc.length, dims = [], flagged = [];
    DIMS.forEach(function (D) {
      var id = D[0], counts = {}, order = [], idx = {}, known = 0;
      inc.forEach(function (e, i) {
        var v = field(e, id); if (!v) return; known++;
        if (!counts[v]) { counts[v] = 0; order.push(v); idx[v] = []; }
        counts[v]++; idx[v].push(i);
      });
      var k = (opt.k && opt.k[id]) || D[1] || Math.max(2, order.length), exp = known / k;
      var values = order.map(function (v) {
        var c = counts[v], flag = known >= 5 && c >= 3 && c >= 2 * exp;
        var o = { v: v, n: c, share: known ? c / known : 0, flag: flag, idx: idx[v] };
        if (flag) flagged.push({ dim: id, v: v, idx: idx[v] });
        return o;
      }).sort(function (a, b) { return b.n - a.n; });
      dims.push({ id: id, known: known, k: k, expected: exp, values: values, top: values[0] || null });
    });
    /* antecedent -> consequence pairs (both recorded) */
    var pairs = {}, pn = 0;
    inc.forEach(function (e) { var a = field(e, 'a'), c = field(e, 'c'); if (!a || !c) return; pn++; var key = a + '\u0001' + c; pairs[key] = (pairs[key] || 0) + 1; });
    var plist = Object.keys(pairs).map(function (key) { var p = key.split('\u0001'); return { a: p[0], c: p[1], n: pairs[key], share: pn ? pairs[key] / pn : 0 }; }).sort(function (a, b) { return b.n - a.n; });
    var confounds = [];
    for (var i = 0; i < flagged.length; i++) for (var j = i + 1; j < flagged.length; j++) {
      var A = flagged[i], B = flagged[j]; if (A.dim === B.dim) continue;
      var both = A.idx.filter(function (x) { return B.idx.indexOf(x) > -1; }).length, small = Math.min(A.idx.length, B.idx.length);
      if (small && both / small >= 0.8) confounds.push({ a: { dim: A.dim, v: A.v }, b: { dim: B.dim, v: B.v }, both: both, small: small });
    }
    var cautions = [];
    if (n < 10) cautions.push('small');
    if (n && dims.some(function (d) { return d.known < n; })) cautions.push('missing');
    if (confounds.length) cautions.push('confound');
    cautions.push('exposure');
    return { n: n, dims: dims, pairs: plist, pairN: pn, flagged: flagged.map(function (f) { return { dim: f.dim, v: f.v, n: f.idx.length }; }), confounds: confounds, cautions: cautions };
  }

  var E = { LABELS: LABELS, RANK: RANK, states: states, val: val, evaluate: evaluate, decide: decide, assess: assess, nextQuestions: nextQuestions, mindChangers: mindChangers, patterns: patterns, weekday: weekday, band: band, withValue: withValue };
  if (typeof module !== 'undefined' && module.exports) module.exports = E;
  if (root) root.HubCasesEngine = E;
})(typeof window !== 'undefined' ? window : null);
