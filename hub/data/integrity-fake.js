/* «كاشف التزييف»: signals worth a second look in reported numbers and in the user's own data file. No DOM, no network.
   Every function returns structured results (numbers, ranges, codes); the interface words them, with cautions and
   innocent explanations. Nothing here is a verdict.
   Reported statistics:
   - GRIM (Brown & Heathers, 2017, SPPS 8(4):363-369): a mean of n integer scores (or of n x items) is a whole number
     divided by n x items; the reported mean, unrounded either way, must contain one. Also for percentages.
   - GRIMMER (Anaya, 2016, PeerJ Preprints 2400) in the analytic form of Allard (2018): for each sum GRIM allows, the
     sum of squares (n - 1) SD^2 + S^2 / n must contain an integer that has the parity of the sum and is not below the
     smallest sum of squares n integers with that sum can have (the extra test the scrutiny package adds); n <= 4 is
     settled by enumeration. Sample SD by default, population SD on request.
   - Bounds on a bounded scale: the smallest and largest SD a mean allows (clustered sample against the two extremes),
     as in Hussey's strait package (sd_bounds / brimmer).
   - Exact feasibility on a bounded integer scale: an exhaustive constructive search over how many people chose each
     value. It returns one sample that fits, or proves that none does, or stops at a work limit and says so. This is
     the question CLOSURE and strait's brimmest() answer; this search is our own implementation.
   - SPRITE (Heathers, Anaya, van der Zee & Brown, 2018, PeerJ Preprints 26968): example samples that match a mean and
     SD, found by moving pairs of values, to show what the data could look like (never which one is real).
   - Percentages against N, degrees of freedom against N for a stated design, effect sizes against the test statistic.
   Uploaded data:
   - exact duplicate rows; near-duplicate response patterns with the "percent match" idea of Kuriakose & Robbins (2016,
     Statistical Journal of the IAOS 32(3)) and the caution of Simmons, Mercer, Schwarzer & Kennedy (Pew, 2016) that
     high matches are normal with few items, few options or homogeneous groups;
   - straight-lining and the longest run of identical answers (Johnson, 2005, JRP 39:103-129; Curran, 2016, JESP 66:4-19);
   - values outside the scale or not whole numbers;
   - terminal digits against a uniform distribution (Mosimann, Wiseman & Edelman, 1995, Accountability in Research
     4:31-55; ORI statistical forensics), only for free measurements with at least 50 values; never Benford's law,
     and never on bounded rating scales. */
(function (root) {
  'use strict';
  var I = root.HubIntegrity = root.HubIntegrity || {};
  var EPS = 1e-7;

  /* ---------- reading reported numbers ---------- */
  function clean(s) {
    s = String(s == null ? '' : s).trim().replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); }).replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); });
    s = s.replace(/[٫]/g, '.').replace(/[−–—]/g, '-').replace(/\s+/g, '');
    if (s.indexOf('.') < 0 && /^-?\d*,\d+$/.test(s)) s = s.replace(',', '.');
    return s;
  }
  function isNum(s) { return /^-?\d*\.?\d+$/.test(s); }
  function dec(s) { var m = String(s).split('.')[1]; return m ? m.replace(/\D.*$/, '').length : 0; }
  /* The interval a reported number could have had before rounding, rounding up or down (both accepted). */
  function unround(s) { var d = dec(s), h = 0.5 * Math.pow(10, -d), v = +s; return { v: v, d: d, h: h, lo: v - h, hi: v + h }; }
  function minSq(n, S) { var q = Math.floor(S / n), r = S - q * n; return (n - r) * q * q + r * (q + 1) * (q + 1); }
  /* Largest sum of squares of r integers in [a, b] with sum s: as many as possible at b, one in between, the rest at a. */
  function maxSqB(r, s, a, b) {
    if (r <= 0) return 0;
    var w = b - a; if (w <= 0) return r * a * a;
    var x = s - r * a, k = Math.floor(x / w), t = x - k * w;
    if (k >= r) { k = r; t = 0; }
    var mid = t > 0 ? 1 : 0;
    return k * b * b + (mid ? (a + t) * (a + t) : 0) + (r - k - mid) * a * a;
  }
  function sdOf(Q, S, n, den, L) { var v = (Q - S * S / n) / den; return Math.sqrt(Math.max(0, v)) / L; }

  /* ---------- GRIM ---------- */
  /* x: the mean as written (string); n; o.items: items averaged per person; o.pct: x is a percentage of n people. */
  function grim(x, n, o) {
    o = o || {};
    var xs = clean(x), L = Math.max(1, Math.round(o.items || 1));
    if (!isNum(xs) || !(n >= 1)) return { ok: null, err: 'input' };
    var d = dec(xs) + (o.pct ? 2 : 0), v = +xs / (o.pct ? 100 : 1), h = 0.5 * Math.pow(10, -d), N = Math.round(n) * L;
    if (o.pct && (v < 0 || v > 1)) return { ok: false, err: 'pct-range', N: N, d: d, sums: [], testable: true, pct: true };
    var lo = (v - h) * N, hi = (v + h) * N, sums = [];
    for (var S = Math.ceil(lo - EPS); S <= Math.floor(hi + EPS) && sums.length < 50; S++) sums.push(S);
    var below = Math.floor(v * N + EPS), near = [];
    [below - 1, below, below + 1, below + 2].forEach(function (k) { if (k >= 0 || !o.pct) { var m = k / N; if (Math.abs(m - v) < 3 * Math.pow(10, -d) + 1 / N) near.push({ sum: k, mean: +(m * (o.pct ? 100 : 1)).toFixed(Math.max(0, d - (o.pct ? 2 : 0))), exact: m * (o.pct ? 100 : 1) }); } });
    return { ok: sums.length > 0, testable: N < Math.pow(10, d), N: N, n: Math.round(n), items: L, d: d, v: v, lo: lo, hi: hi, sums: sums, near: near, pct: !!o.pct };
  }

  /* ---------- GRIMMER ---------- */
  /* Is there a multiset of n integers with sum S and sum of squares Q? Only used for n <= 4, where the parity and
     minimum tests are not enough; values are bounded by sqrt(Q). */
  function smallExact(n, S, Q) {
    var m = Math.floor(Math.sqrt(Q) + EPS); if (m > 80) return true;
    function go(k, from, s, q) {
      if (k === 1) { return s >= from && s * s === q; }
      for (var y = from; y <= m; y++) { if (y * y > q) break; if (go(k - 1, y, s - y, q - y * y)) return true; }
      return false;
    }
    return go(n, -m, S, Q);
  }
  function grimmer(x, sd, n, o) {
    o = o || {};
    var L = Math.max(1, Math.round(o.items || 1)), g = grim(x, n, { items: L });
    if (g.ok === null) return { ok: null, err: 'input' };
    var sds = clean(sd); if (!isNum(sds) || +sds < 0) return { ok: null, err: 'input' };
    n = Math.round(n); if (n < 2) return { ok: null, err: 'n' };
    if (!g.ok) return { ok: false, reason: 'grim', grim: g, testable: true };
    var u = unround(sds), sLo = Math.max(0, u.lo) * L, sHi = u.hi * L, den = o.pop ? n : n - 1;
    var why = { window: 0, parity: 0, min: 0, small: 0 }, testable = false, hit = null, nn = n * L;
    for (var i = 0; i < g.sums.length && !hit; i++) {
      var S = g.sums[i];
      /* sums of person scores: with items, each person's score is a whole number out of L items */
      var Sp = S, np = n;
      var qLo = den * sLo * sLo + Sp * Sp / np, qHi = den * sHi * sHi + Sp * Sp / np;
      if (qHi - qLo < 2) testable = true;
      var qmin = minSq(np, Sp), any = false;
      for (var Q = Math.ceil(qLo - EPS); Q <= Math.floor(qHi + EPS); Q++) {
        any = true;
        if (Q < qmin) { why.min++; continue; }
        if (((Q - Sp) % 2 + 2) % 2 !== 0) { why.parity++; continue; }
        if (np <= 4 && !smallExact(np, Sp, Q)) { why.small++; continue; }
        hit = { sum: Sp, sumsq: Q, mean: Sp / nn, sd: sdOf(Q, Sp, np, den, L) }; break;
      }
      if (!any) why.window++;
    }
    var reason = hit ? '' : why.parity ? 'parity' : why.min ? 'min' : why.small ? 'small' : 'window';
    return { ok: !!hit, testable: testable || !hit, reason: reason, why: why, witness: hit, grim: g, items: L, pop: !!o.pop, nn: nn };
  }

  /* ---------- a bounded scale ---------- */
  function scaleArgs(n, lo, hi, L) { return { a: Math.round(lo) * L, b: Math.round(hi) * L, n: Math.round(n) }; }
  /* The SD range a reported mean allows on [lo, hi] with n people (and items averaged). */
  function bounds(x, n, lo, hi, o) {
    o = o || {};
    var L = Math.max(1, Math.round(o.items || 1)), xs = clean(x);
    if (!isNum(xs) || !(n >= 2) || !(hi > lo)) return { ok: null, err: 'input' };
    var A = scaleArgs(n, lo, hi, L), u = unround(xs), den = o.pop ? A.n : A.n - 1;
    var meanIn = u.hi >= lo - EPS && u.lo <= hi + EPS;
    var g = grim(xs, n, { items: L }), per = [];
    g.sums.forEach(function (S) {
      if (S < A.n * A.a || S > A.n * A.b) return;
      per.push({ sum: S, sdMin: sdOf(minSq(A.n, S), S, A.n, den, L), sdMax: sdOf(maxSqB(A.n, S, A.a, A.b), S, A.n, den, L) });
    });
    /* For a mean that is not GRIM-possible we still report the continuous bounds at the reported mean. */
    var m = Math.min(hi, Math.max(lo, u.v)), contMax = Math.sqrt(Math.max(0, (m - lo) * (hi - m)) * A.n / den);
    var sdMin = per.length ? Math.min.apply(null, per.map(function (p) { return p.sdMin; })) : 0;
    var sdMax = per.length ? Math.max.apply(null, per.map(function (p) { return p.sdMax; })) : contMax;
    var absMax = (hi - lo) / 2 * Math.sqrt(A.n / den);
    return { ok: meanIn && (per.length > 0 || !g.ok), meanIn: meanIn, grimOk: g.ok, per: per, sdMin: sdMin, sdMax: sdMax, absMax: absMax, items: L };
  }
  /* Does the reported SD fall inside what the scale allows for this mean? */
  function sdInBounds(x, sd, n, lo, hi, o) {
    var b = bounds(x, n, lo, hi, o); if (b.ok === null) return b;
    var sds = clean(sd); if (!isNum(sds)) return { ok: null, err: 'input' };
    var u = unround(sds);
    if (!b.meanIn) return { ok: false, reason: 'mean-range', bounds: b };
    if (u.lo > b.absMax + EPS) return { ok: false, reason: 'sd-high', abs: true, bounds: b };
    if (!b.per.length) return { ok: u.lo <= b.sdMax + EPS, reason: u.lo <= b.sdMax + EPS ? '' : 'sd-high', bounds: b, continuous: true };
    var fits = b.per.some(function (p) { return u.hi >= p.sdMin - EPS && u.lo <= p.sdMax + EPS; });
    return { ok: fits, reason: fits ? '' : u.lo > b.sdMax ? 'sd-high' : 'sd-low', bounds: b };
  }

  /* Exact: is there any sample of n whole-number scores in [lo, hi] (person scores out of `items` items) whose mean and SD
     round to the reported ones? Returns { status: 'possible' | 'impossible' | 'unknown', witness: { value: count } }. */
  function exact(x, sd, n, lo, hi, o) {
    o = o || {};
    var L = Math.max(1, Math.round(o.items || 1)), xs = clean(x), sds = clean(sd);
    if (!isNum(xs) || !isNum(sds) || !(n >= 1) || !(hi > lo) || +sds < 0) return { status: 'error', err: 'input' };
    var A = scaleArgs(n, lo, hi, L), den = o.pop ? A.n : Math.max(1, A.n - 1), budget = o.budget || 3e6, nodes = 0;
    var g = grim(xs, n, { items: L }); if (!g.ok) return { status: 'impossible', reason: 'grim', nodes: 0 };
    var u = unround(sds), sLo = Math.max(0, u.lo) * L, sHi = u.hi * L, counts = {}, found = null;
    function stop() { var e = new Error('budget'); e.budget = true; return e; }
    function feasible(r, s, a, v, qlo, qhi) {
      if (s < r * a || s > r * v) return false;
      if (r === 0) return qlo <= 0 && qhi >= 0;
      return minSq(r, s) <= qhi && maxSqB(r, s, a, v) >= qlo;
    }
    function dfs(v, r, s, qlo, qhi) {
      if (++nodes > budget) throw stop();
      if (r === 0) return s === 0 && qlo <= 0 && qhi >= 0;
      var a = A.a;
      if (v === a) { if (s !== r * a) return false; var q = r * a * a; if (q >= qlo && q <= qhi) { counts[a] = r; return true; } return false; }
      if (!feasible(r, s, a, v, qlo, qhi)) return false;
      var maxC = Math.min(r, Math.floor((s - r * a) / (v - a)));
      for (var c = maxC; c >= 0; c--) {
        var rest = r - c, s2 = s - c * v, q2 = c * v * v;
        if (!feasible(rest, s2, a, v - 1, qlo - q2, qhi - q2)) continue;
        counts[v] = c;
        if (dfs(v - 1, rest, s2, qlo - q2, qhi - q2)) return true;
      }
      delete counts[v];
      return false;
    }
    try {
      for (var i = 0; i < g.sums.length && !found; i++) {
        var S = g.sums[i]; if (S < A.n * A.a || S > A.n * A.b) continue;
        var qLo = Math.ceil(den * sLo * sLo + S * S / A.n - EPS), qHi = Math.floor(den * sHi * sHi + S * S / A.n + EPS);
        if (qHi < qLo) continue;
        counts = {};
        if (dfs(A.b, A.n, S, qLo, qHi)) found = { sum: S, counts: counts };
      }
    } catch (e) { if (e.budget) return { status: 'unknown', reason: 'budget', nodes: nodes }; throw e; }
    if (!found) return { status: 'impossible', reason: 'search', nodes: nodes };
    var w = {}, sum = 0, sq = 0;
    Object.keys(found.counts).forEach(function (k) { var c = found.counts[k]; if (c) { w[(+k) / L] = c; sum += c * (+k); sq += c * (+k) * (+k); } });
    return { status: 'possible', witness: w, mean: sum / (A.n * L), sd: sdOf(sq, sum, A.n, den, L), nodes: nodes, items: L };
  }

  /* SPRITE: up to k different samples (as counts per value) matching the mean and SD; seeded so results repeat. */
  function rng(seed) { var t = seed >>> 0; return function () { t = (t + 0x6D2B79F5) >>> 0; var r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
  function sprite(x, sd, n, lo, hi, o) {
    o = o || {};
    var L = Math.max(1, Math.round(o.items || 1)), xs = clean(x), sds = clean(sd), K = o.k || 3, R = rng(o.seed || 20180501);
    if (!isNum(xs) || !isNum(sds) || !(n >= 2) || !(hi > lo)) return { samples: [], err: 'input' };
    var A = scaleArgs(n, lo, hi, L), den = o.pop ? A.n : A.n - 1, g = grim(xs, n, { items: L });
    var sums = g.sums.filter(function (S) { return S >= A.n * A.a && S <= A.n * A.b; }); if (!sums.length) return { samples: [] };
    var u = unround(sds), sLo = Math.max(0, u.lo) * L, sHi = u.hi * L, out = [], seen = {}, tries = 0;
    while (out.length < K && tries < K * 12) {
      tries++;
      var S = sums[Math.floor(R() * sums.length)], qLo = den * sLo * sLo + S * S / A.n, qHi = den * sHi * sHi + S * S / A.n;
      var base = Math.floor(S / A.n), rem = S - base * A.n, v = [];
      for (var i = 0; i < A.n; i++) v.push(base + (i < rem ? 1 : 0));
      var Q = v.reduce(function (s, y) { return s + y * y; }, 0), steps = 0, limit = 400 * A.n;
      while ((Q < qLo - EPS || Q > qHi + EPS) && steps++ < limit) {
        var p = Math.floor(R() * A.n), q = Math.floor(R() * A.n); if (p === q) continue;
        if (Q < qLo) { if (v[p] <= A.a || v[q] >= A.b || v[q] < v[p]) continue; var d1 = 2 * (v[q] - v[p]) + 2; if (Q + d1 > qHi + EPS && R() < 0.8) continue; v[p]--; v[q]++; Q += d1; }
        else { if (v[p] >= A.b || v[q] <= A.a || v[q] < v[p] + 2) continue; var d2 = 2 * (v[p] - v[q]) + 2; if (Q + d2 < qLo - EPS && R() < 0.8) continue; v[p]++; v[q]--; Q += d2; }
      }
      if (Q < qLo - EPS || Q > qHi + EPS) continue;
      var c = {}; v.forEach(function (y) { c[y / L] = (c[y / L] || 0) + 1; });
      var key = Object.keys(c).sort(function (a, b) { return a - b; }).map(function (k) { return k + ':' + c[k]; }).join(',');
      if (seen[key]) continue; seen[key] = 1;
      out.push({ counts: c, mean: S / (A.n * L), sd: sdOf(Q, S, A.n, den, L) });
    }
    return { samples: out };
  }

  /* All checks for one mean / SD / n on a scale, in the order the interface shows them. */
  function descriptives(o) {
    var r = { input: o };
    r.grim = grim(o.mean, o.n, { items: o.items });
    if (o.sd != null && o.sd !== '') r.grimmer = grimmer(o.mean, o.sd, o.n, { items: o.items, pop: o.pop });
    if (o.lo != null && o.hi != null && o.lo !== '' && o.hi !== '' && +o.hi > +o.lo) {
      r.bounds = bounds(o.mean, o.n, +o.lo, +o.hi, { items: o.items, pop: o.pop });
      if (o.sd != null && o.sd !== '') {
        r.range = sdInBounds(o.mean, o.sd, o.n, +o.lo, +o.hi, { items: o.items, pop: o.pop });
        r.exact = exact(o.mean, o.sd, o.n, +o.lo, +o.hi, { items: o.items, pop: o.pop, budget: o.budget });
        if (r.exact.status === 'possible') r.sprite = sprite(o.mean, o.sd, o.n, +o.lo, +o.hi, { items: o.items, pop: o.pop, k: o.k || 3 });
      }
    }
    return r;
  }

  /* ---------- degrees of freedom and effect sizes against the design ---------- */
  /* design: 't-ind' | 't-paired' | 't-one' | 'r' | 'anova' (one-way, between) | 'reg' ; df1 (and df2 for F), N, k groups */
  function dfCheck(o) {
    var N = +o.N, d1 = +o.df1, d2 = o.df2 === '' || o.df2 == null ? null : +o.df2, res = { design: o.design };
    if (!(N >= 2) || !(d1 > 0)) return { ok: null, err: 'input' };
    var df = o.design === 'anova' || o.design === 'reg' ? d2 : d1;
    if (df == null || !(df > 0)) return { ok: null, err: 'input' };
    var exp = { 't-ind': N - 2, 't-paired': N - 1, 't-one': N - 1, r: N - 2 }[o.design];
    if (o.design === 'anova') { exp = o.k ? N - +o.k : N - (d1 + 1); res.df1Exp = o.k ? +o.k - 1 : null; }
    if (o.design === 'reg') exp = N - d1 - 1;
    res.expected = exp; res.df = df;
    res.fraction = Math.abs(df - Math.round(df)) > 1e-9;
    res.status = df > exp + 1e-9 ? 'higher' : res.fraction ? 'fraction' : df < exp - 1e-9 ? 'lower' : 'match';
    if (res.df1Exp != null && Math.abs(d1 - res.df1Exp) > 1e-9) res.df1Status = 'mismatch';
    res.ok = res.status === 'match' || res.status === 'fraction' && !(df > exp);
    return res;
  }
  /* type 't' | 'F' | 'chi'; stat as written; es { k: 'd'|'g'|'dz'|'r'|'etap'|'phi', v: string }; design 'ind'|'paired'; n1, n2, N */
  function esCheck(o) {
    var ts = clean(o.stat), es = o.es || {}, vs = clean(es.v);
    if (!isNum(ts) || !isNum(vs)) return { ok: null, err: 'input' };
    var t = unround(ts), e = unround(vs), d1 = +o.df1, d2 = +o.df2, lo, hi, how = '';
    var a = Math.abs(t.lo), b = Math.abs(t.hi); if (t.lo < 0 && t.hi > 0) a = 0; var tl = Math.min(a, b), th = Math.max(a, b);
    function both(f) { var x = f(tl), y = f(th); lo = Math.min(x, y); hi = Math.max(x, y); }
    if (o.type === 't' && (es.k === 'd' || es.k === 'g')) {
      var J = es.k === 'g' ? 1 - 3 / (4 * d1 - 1) : 1;
      if (o.design === 'paired') { both(function (x) { return J * x / Math.sqrt(d1 + 1); }); how = 'dz'; }
      else if (+o.n1 > 0 && +o.n2 > 0) { both(function (x) { return J * x * Math.sqrt(1 / +o.n1 + 1 / +o.n2); }); how = 'n1n2'; }
      else { both(function (x) { return J * 2 * x / Math.sqrt(d1 + 2); }); hi = Infinity; how = 'min'; }
    } else if (o.type === 't' && es.k === 'dz') { both(function (x) { return x / Math.sqrt(d1 + 1); }); how = 'dz'; }
    else if (o.type === 't' && es.k === 'r') { both(function (x) { return Math.sqrt(x * x / (x * x + d1)); }); how = 'r'; }
    else if (o.type === 'F' && es.k === 'etap') { both(function (x) { return x * d1 / (x * d1 + d2); }); how = 'etap'; }
    else if (o.type === 'chi' && es.k === 'phi' && +o.N > 0) { both(function (x) { return Math.sqrt(x / +o.N); }); how = 'phi'; }
    else return { ok: null, err: 'pair' };
    var ev = Math.abs(e.v), elo = Math.abs(e.v) - e.h, ehi = Math.abs(e.v) + e.h, tol = 0.005;
    var ok = ehi >= lo - tol && elo <= hi + tol;
    return { ok: ok, expected: [lo, hi], reported: ev, how: how, below: ehi < lo - tol, above: elo > hi + tol };
  }

  /* ---------- the user's data file ---------- */
  function decodeDigits(s) { return String(s).replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); }).replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); }); }
  function parseCSV(text, delim) {
    text = String(text || '').replace(/^﻿/, '').replace(/\r\n?/g, '\n');
    if (!delim) {
      var head = text.split('\n').slice(0, 8).join('\n'), best = ',', bc = -1;
      [',', ';', '\t', '|'].forEach(function (c) { var inq = false, k = 0; for (var i = 0; i < head.length; i++) { var ch = head[i]; if (ch === '"') inq = !inq; else if (!inq && ch === c) k++; } if (k > bc) { bc = k; best = c; } });
      delim = best;
    }
    var rows = [], row = [], cell = '', q = false, i = 0, n = text.length;
    while (i < n) {
      var ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i += 2; continue; } q = false; i++; continue; } cell += ch; i++; continue; }
      if (ch === '"' && cell === '') { q = true; i++; continue; }
      if (ch === delim) { row.push(cell); cell = ''; i++; continue; }
      if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; i++; continue; }
      cell += ch; i++;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    rows = rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); });
    return { rows: rows, delim: delim };
  }
  function xmlText(s) { return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, function (m, d) { return String.fromCodePoint(+d); }).replace(/&#x([0-9a-f]+);/gi, function (m, h) { return String.fromCodePoint(parseInt(h, 16)); }).replace(/&amp;/g, '&'); }
  function colIndex(ref) { var m = /^([A-Z]+)/.exec(ref || ''); if (!m) return -1; var k = 0; for (var i = 0; i < m[1].length; i++) k = k * 26 + (m[1].charCodeAt(i) - 64); return k - 1; }
  /* First worksheet of an .xlsx, through the integrity section's capped unzip. */
  function readXLSX(bytes, fflate) {
    var z = I.docx.unzip(bytes, fflate, { maxEntry: 60e6, maxTotal: 150e6 });
    var wb = z.text('xl/workbook.xml'); if (!wb) { var e = new Error('noxlsx'); e.code = 'noxlsx'; throw e; }
    var sheets = [], m, re = /<sheet\b[^>]*?name="([^"]*)"[^>]*?r:id="([^"]*)"/g;
    while ((m = re.exec(wb))) sheets.push({ name: xmlText(m[1]), rid: m[2] });
    var rels = z.text('xl/_rels/workbook.xml.rels') || '', target = 'worksheets/sheet1.xml';
    if (sheets.length) { var rm = new RegExp('<Relationship\\b[^>]*Id="' + sheets[0].rid + '"[^>]*Target="([^"]*)"').exec(rels) || new RegExp('<Relationship\\b[^>]*Target="([^"]*)"[^>]*Id="' + sheets[0].rid + '"').exec(rels); if (rm) target = rm[1]; }
    target = target.replace(/^\/?xl\//, '').replace(/^\//, '');
    var sst = [], ss = z.text('xl/sharedStrings.xml') || '', sm, sre = /<si>([\s\S]*?)<\/si>/g;
    while ((sm = sre.exec(ss))) { var t = '', tm, tre = /<t\b[^>]*>([\s\S]*?)<\/t>/g; while ((tm = tre.exec(sm[1]))) t += xmlText(tm[1]); sst.push(t); }
    var xml = z.text('xl/' + target); if (!xml) { var e2 = new Error('noxlsx'); e2.code = 'noxlsx'; throw e2; }
    var rows = [], rr = /<row\b[^>]*>([\s\S]*?)<\/row>/g, r;
    while ((r = rr.exec(xml))) {
      var row = [], cr = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, c, col = 0;
      while ((c = cr.exec(r[1]))) {
        var at = c[1], ref = /\br="([A-Z]+\d+)"/.exec(at), ty = /\bt="([^"]+)"/.exec(at), body = c[2] || '';
        var k = ref ? colIndex(ref[1]) : col; while (row.length < k) row.push('');
        var vm = /<v>([\s\S]*?)<\/v>/.exec(body), val = vm ? xmlText(vm[1]) : '';
        if (ty && ty[1] === 's') val = sst[+val] != null ? sst[+val] : '';
        else if (ty && ty[1] === 'inlineStr') { var im = /<t\b[^>]*>([\s\S]*?)<\/t>/.exec(body); val = im ? xmlText(im[1]) : ''; }
        else if (ty && ty[1] === 'b') val = val === '1' ? 'TRUE' : 'FALSE';
        row[k] = val; col = k + 1;
      }
      rows.push(row);
    }
    rows = rows.filter(function (x) { return x.some(function (v) { return String(v).trim() !== ''; }); });
    return { rows: rows, sheet: sheets[0] ? sheets[0].name : '', sheets: sheets.length };
  }
  var ID_NAME = /^(?:id|code|no\.?|number|serial|respondent|participant|subject|case|record|row|uid|رقم|الرقم|كود|الكود|م|مسلسل|المسلسل|رقم المفحوص|رقم الحالة)$|(?:^|[_\s])id$/i;
  var TIME_NAME = /time|date|timestamp|duration|start|end|submitted|تاريخ|وقت|الوقت|التاريخ|مدة|المدة/i;
  var FREE_NAME = /^(?:age|ages|years|weight|height|bmi|income|score|total|sum|rt|ms|العمر|عمر|السن|الوزن|الطول|الدخل|الدرجة الكلية|المجموع)\b/i;
  function cellNum(s) {
    var t = decodeDigits(String(s == null ? '' : s)).trim().replace(/[٫]/g, '.').replace(/[−–]/g, '-');
    if (/^-?\d+,\d+$/.test(t)) t = t.replace(',', '.');
    return /^-?\d*\.?\d+(?:[eE][-+]?\d+)?$/.test(t) ? { v: +t, s: t } : null;
  }
  /* Header row (if the first row is not numbers), body rows, and a profile and a role guess for every column. */
  function table(rows) {
    rows = rows || [];
    var first = rows[0] || [], numFirst = first.filter(function (c) { return cellNum(c); }).length;
    var hasHead = rows.length > 1 && numFirst < Math.max(1, first.filter(function (c) { return String(c).trim(); }).length / 2);
    var head = hasHead ? first.map(function (c, i) { return String(c).trim() || ('#' + (i + 1)); }) : [], body = hasHead ? rows.slice(1) : rows.slice();
    var w = Math.max(head.length, body.reduce(function (m, r) { return Math.max(m, r.length); }, 0));
    for (var i = 0; i < w; i++) if (head[i] == null) head[i] = '#' + (i + 1);
    var cols = head.map(function (name, ci) {
      var p = { i: ci, name: name, filled: 0, num: 0, int: 0, min: Infinity, max: -Infinity, distinct: 0, dec: 0, uniq: true };
      var seen = {}, prev = null, inc = true;
      body.forEach(function (r) {
        var raw = r[ci] == null ? '' : String(r[ci]).trim(); if (!raw) return;
        p.filled++; if (seen[raw]) p.uniq = false; else { seen[raw] = 1; p.distinct++; }
        var x = cellNum(raw); if (!x) return;
        p.num++; if (Math.abs(x.v - Math.round(x.v)) < 1e-12) p.int++; p.min = Math.min(p.min, x.v); p.max = Math.max(p.max, x.v); p.dec = Math.max(p.dec, dec(x.s));
        if (prev != null && x.v <= prev) inc = false; prev = x.v;
      });
      var numeric = p.filled > 0 && p.num >= 0.9 * p.filled, integer = numeric && p.int === p.num;
      p.role = ID_NAME.test(name) || (integer && p.uniq && inc && p.filled === body.length && body.length > 5) ? 'id' : TIME_NAME.test(name) ? 'time' :
        integer && !FREE_NAME.test(name) && p.min >= -5 && p.max <= 11 && p.max - p.min <= 10 && p.distinct <= 11 ? 'item' : numeric ? 'num' : 'text';
      return p;
    });
    return { head: head, body: body, hasHead: hasHead, cols: cols, rowOffset: hasHead ? 2 : 1 };
  }
  /* Suggested scale for the item columns: the lowest and highest values seen. */
  function guessScale(T) {
    var it = T.cols.filter(function (c) { return c.role === 'item' && c.num; });
    if (!it.length) return null;
    return { lo: Math.min.apply(null, it.map(function (c) { return c.min; })), hi: Math.max.apply(null, it.map(function (c) { return c.max; })) };
  }
  var MISSING = { 9: 1, 99: 1, 999: 1, '-9': 1, '-99': 1, '-999': 1, '-1': 1, 0: 1 };
  function chiUniform(counts) {
    var n = counts.reduce(function (a, b) { return a + b; }, 0), e = n / counts.length, x = 0;
    counts.forEach(function (c) { x += (c - e) * (c - e) / e; });
    var p = I.stats && I.stats.pChi ? I.stats.pChi(x, counts.length - 1) : null;
    return { n: n, chi2: x, df: counts.length - 1, p: p };
  }
  /* cfg: { items: [col], num: [col], lo, hi, near: 0.95, minItems: 10 } */
  function dataChecks(T, cfg) {
    cfg = cfg || {};
    var items = (cfg.items || []).slice(), numCols = (cfg.num || []).slice(), lo = cfg.lo, hi = cfg.hi, B = T.body, off = T.rowOffset, out = { rows: B.length, items: items.length };
    function val(r, c) { var x = B[r][c]; return x == null ? '' : String(x).trim(); }
    /* exact duplicates on the item columns (or on every column but IDs and times when no items are chosen) */
    var keyCols = items.length ? items : T.cols.filter(function (c) { return c.role !== 'id' && c.role !== 'time'; }).map(function (c) { return c.i; });
    var groups = {}, dups = [];
    B.forEach(function (r, ri) { var vals = keyCols.map(function (c) { return val(ri, c); }); if (vals.filter(Boolean).length < Math.min(3, keyCols.length)) return; var k = vals.join('\u0001'); (groups[k] = groups[k] || []).push(ri); });
    Object.keys(groups).forEach(function (k) { if (groups[k].length > 1) dups.push(groups[k].map(function (ri) { return ri + off; })); });
    out.dup = { cols: keyCols.length, groups: dups, rows: dups.reduce(function (a, g) { return a + g.length; }, 0) };
    /* near duplicates: share of items with the same answer, for each pair of rows (only with enough items) */
    var m = items.length, thr = cfg.near || 0.95;
    if (m >= (cfg.minItems || 10) && B.length <= 3000 && B.length >= 2) {
      var V = B.map(function (r, ri) { return items.map(function (c) { return val(ri, c); }); }), best = B.map(function () { return 0; }), pairs = [], at85 = 0;
      for (var a = 0; a < V.length; a++) for (var b2 = a + 1; b2 < V.length; b2++) {
        var same = 0, both = 0;
        for (var k2 = 0; k2 < m; k2++) { var x = V[a][k2], y = V[b2][k2]; if (x === '' || y === '') continue; both++; if (x === y) same++; }
        if (both < m * 0.8) continue;
        var s = same / m; if (s > best[a]) best[a] = s; if (s > best[b2]) best[b2] = s;
        if (s >= 0.85 && s < 1) at85++;
        if (s >= thr && s < 1) pairs.push({ a: a + off, b: b2 + off, share: s, same: same, of: m });
      }
      var hist = [0, 0, 0, 0, 0, 0]; best.forEach(function (s) { var i2 = s >= 1 ? 5 : s >= 0.95 ? 4 : s >= 0.85 ? 3 : s >= 0.7 ? 2 : s >= 0.5 ? 1 : 0; hist[i2]++; });
      pairs.sort(function (p, q) { return q.share - p.share; });
      out.near = { ran: true, thr: thr, pairs: pairs.slice(0, 200), total: pairs.length, at85: at85, hist: hist, of: m };
    } else out.near = { ran: false, why: m < (cfg.minItems || 10) ? 'items' : 'rows', of: m };
    /* straight-lining and the longest run of the same answer, in the order of the chosen items */
    if (m >= 5) {
      var flat = [], runs = [];
      B.forEach(function (r, ri) {
        var vals = items.map(function (c) { return val(ri, c); }), answered = vals.filter(Boolean);
        if (answered.length < Math.max(5, m * 0.8)) return;
        var long = 1, cur = 1; for (var k3 = 1; k3 < vals.length; k3++) { if (vals[k3] !== '' && vals[k3] === vals[k3 - 1]) { cur++; if (cur > long) long = cur; } else cur = 1; }
        if (answered.every(function (v) { return v === answered[0]; })) flat.push({ row: ri + off, value: answered[0], of: answered.length });
        else if (long >= Math.max(6, Math.ceil(0.6 * m))) runs.push({ row: ri + off, run: long, of: m });
      });
      runs.sort(function (p, q) { return q.run - p.run; });
      out.flat = { ran: true, rows: flat, runs: runs.slice(0, 100), runsTotal: runs.length, of: m };
    } else out.flat = { ran: false, of: m };
    /* values outside the scale, or not whole numbers, on the item columns */
    if (items.length && lo != null && hi != null && hi > lo) {
      var bad = [], codes = {};
      B.forEach(function (r, ri) { items.forEach(function (c) { var raw = val(ri, c); if (!raw) return; var x2 = cellNum(raw); var why = !x2 ? 'text' : x2.v < lo || x2.v > hi ? 'range' : Math.abs(x2.v - Math.round(x2.v)) > 1e-12 ? 'fraction' : ''; if (why) { bad.push({ row: ri + off, col: T.head[c], value: raw, why: why }); if (x2 && MISSING[String(x2.v)]) codes[String(x2.v)] = (codes[String(x2.v)] || 0) + 1; } }); });
      out.range = { ran: true, lo: lo, hi: hi, cells: bad.slice(0, 300), total: bad.length, codes: codes };
    } else out.range = { ran: false };
    /* terminal digits of free measurements (not items, not IDs or times) */
    out.digits = numCols.map(function (c) {
      var counts = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], used = 0, skipped = 0;
      B.forEach(function (r, ri) { var raw = val(ri, c); var x3 = cellNum(raw); if (!x3) return; var digits = x3.s.replace(/^-/, '').replace('.', '').replace(/^0+/, ''); if (digits.length < 2 || /e/i.test(x3.s)) { skipped++; return; } counts[+digits[digits.length - 1]]++; used++; });
      var res = { col: T.head[c], counts: counts, n: used, skipped: skipped, ran: used >= 50 };
      if (res.ran) { var ch = chiUniform(counts); res.chi2 = ch.chi2; res.df = ch.df; res.p = ch.p; res.small = used < 100; res.zeroLow = counts[0] < used / 10 * 0.5; }
      return res;
    });
    return out;
  }

  I.fake = { clean: clean, dec: dec, unround: unround, grim: grim, grimmer: grimmer, bounds: bounds, sdInBounds: sdInBounds, exact: exact, sprite: sprite, descriptives: descriptives,
    dfCheck: dfCheck, esCheck: esCheck, parseCSV: parseCSV, readXLSX: readXLSX, table: table, guessScale: guessScale, dataChecks: dataChecks, cellNum: cellNum, minSq: minSq, maxSqB: maxSqB, chiUniform: chiUniform };
  if (typeof module !== 'undefined' && module.exports) module.exports = I;
})(typeof window !== 'undefined' ? window : globalThis);
