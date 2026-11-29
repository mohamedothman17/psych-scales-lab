/* OSOM for schools: the timetable engine. Pure, deterministic (seeded), runs in a Web Worker in the browser and in
   Node for the tests. School timetabling is NP-complete (Even, Itai and Shamir 1976), so this promises a valid,
   explainable, editable timetable, not a proven optimum: «صالح، وليس بالضرورة الأفضل الممكن».

   1. precheck(M): counting checks that name the problem («مطلوب منه 26 حصة، والمتاح له 22»), before any search.
   2. solve(M, opts): construction by fewest-options-first with forward checks and bounded ejection chains, then an
      improvement pass (simulated annealing over moves and same-class swaps) that never adds a hard violation.
   3. validate(M, placements): a separate, simple recount of every hard and soft rule. The solver's own score is never
      trusted by the tests or the publish step.
   4. slots(M, placements, ref) and repairs(...): green/amber/red for a manual move, with reasons and up to three fixes.

   Model M: { days: D, periods: P, dayPeriods?: [P per day], breaks?: [period index followed by a break],
     doubleAcrossBreak?: false, heavyBy?: 4,
     teachers: [{ id, name, unavail?: ['d-p'], dayMax?, loadMax?, avoidFirst?, avoidLast?, freeDay? }],
     classes: [{ id, name, size?, shift? }], rooms: [{ id, name, kind, cap? }], subjects: [{ id, name, heavy?, noLast? }],
     lessons: [{ id, cls, subj, staff: [ids], perWeek, length: 1|2, room?, roomKind?, parallel?, spread?: 'oneADay'|'free', avoid?: ['d-p'] }],
     shifts?: { name: [periods] }, locked?: [{ l, k }], ref?: [{ l, k, d, p }], weights?: {...} }
   Placements: [{ l, k, d, p, r }] (r = room id or null), one per lesson occurrence. */
(function (root) {
  'use strict';

  var W0 = { gaps: 3, balance: 0.2, prefs: 4, spread: 6, oneADay: 30, heavy: 1, classBalance: 0.1, pe: 3, stability: 2, avoid: 4 };
  function rng(seed) { var a = (seed >>> 0) || 1; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function slotKey(d, p) { return d + '-' + p; }
  function parseSlots(list) { var o = {}; (list || []).forEach(function (x) { if (Array.isArray(x)) o[slotKey(x[0], x[1])] = 1; else o[String(x)] = 1; }); return o; }

  /* ---------- shared reading of the model ---------- */
  function shape(M) {
    var D = M.days | 0, P = M.periods | 0, dp = [], br = {};
    for (var d = 0; d < D; d++) dp.push(M.dayPeriods && M.dayPeriods[d] != null ? Math.min(P, M.dayPeriods[d] | 0) : P);
    (M.breaks || []).forEach(function (p) { br[p] = 1; });
    return { D: D, P: P, S: D * P, dp: dp, br: br, heavyBy: M.heavyBy == null ? 4 : M.heavyBy, w: Object.assign({}, W0, M.weights || {}) };
  }
  function index(list) { var o = {}; (list || []).forEach(function (x, i) { o[x.id] = i; }); return o; }

  /* ---------- 1. the pre-check ---------- */
  function precheck(M) {
    var sh = shape(M), out = [], tI = index(M.teachers), cI = index(M.classes), sI = index(M.subjects), rI = index(M.rooms);
    var need = {}, cls = {}, kinds = {}, groups = {};
    (M.lessons || []).forEach(function (l) {
      var n = (l.perWeek | 0) * (l.length || 1);
      if (cI[l.cls] == null) out.push({ k: 'unknown', l: l.id, what: 'cls' });
      if (l.subj != null && sI[l.subj] == null) out.push({ k: 'unknown', l: l.id, what: 'subj' });
      if (!l.staff || !l.staff.length) out.push({ k: 'noTeacher', l: l.id, c: l.cls, s: l.subj });
      (l.staff || []).forEach(function (t) { if (tI[t] == null) out.push({ k: 'unknown', l: l.id, what: 'staff' }); else need[t] = (need[t] || 0) + n; });
      if (l.room && rI[l.room] == null) out.push({ k: 'unknown', l: l.id, what: 'room' });
      var kind = l.room && rI[l.room] != null ? '#' + l.room : l.roomKind;
      if (kind) kinds[kind] = (kinds[kind] || 0) + n;
      if (l.parallel) (groups[l.parallel] = groups[l.parallel] || []).push(l);
      else cls[l.cls] = (cls[l.cls] || 0) + n;
    });
    Object.keys(groups).forEach(function (g) {
      var ls = groups[g], a = ls[0];
      if (ls.some(function (l) { return (l.perWeek | 0) !== (a.perWeek | 0) || (l.length || 1) !== (a.length || 1); })) out.push({ k: 'parallel', g: g, lessons: ls.map(function (l) { return l.id; }) });
      var seen = {}; ls.forEach(function (l) { (l.staff || []).forEach(function (t) { if (seen[t]) out.push({ k: 'parallelTeacher', g: g, t: t, name: nameOf(M.teachers, t) }); seen[t] = 1; }); });
      var byC = {}; ls.forEach(function (l) { byC[l.cls] = Math.max(byC[l.cls] || 0, (a.perWeek | 0) * (a.length || 1)); });
      Object.keys(byC).forEach(function (c) { cls[c] = (cls[c] || 0) + byC[c]; });
    });
    /* teachers: demand against the slots they can teach, their maximum load, and their daily maximum */
    (M.teachers || []).forEach(function (t) {
      var n = need[t.id] || 0; if (!n) return;
      var un = parseSlots(t.unavail), have = 0, haveDay = 0;
      for (var d = 0; d < sh.D; d++) { var c = 0; for (var p = 0; p < sh.dp[d]; p++) if (!un[slotKey(d, p)]) c++; have += c; haveDay += t.dayMax ? Math.min(c, t.dayMax) : c; }
      if (n > have) out.push({ k: 'teacherOver', t: t.id, name: t.name, need: n, have: have });
      else if (t.loadMax && n > t.loadMax) out.push({ k: 'teacherMax', t: t.id, name: t.name, need: n, max: t.loadMax });
      else if (n > haveDay) out.push({ k: 'teacherDayMax', t: t.id, name: t.name, need: n, have: haveDay, dayMax: t.dayMax });
    });
    /* classes: demand against the slots of their shift */
    (M.classes || []).forEach(function (c) {
      var n = cls[c.id] || 0; if (!n) return;
      var allow = c.shift && M.shifts && M.shifts[c.shift] ? M.shifts[c.shift] : null, have = 0;
      for (var d = 0; d < sh.D; d++) for (var p = 0; p < sh.dp[d]; p++) if (!allow || allow.indexOf(p) > -1) have++;
      if (n > have) out.push({ k: 'classOver', c: c.id, name: c.name, need: n, have: have });
    });
    /* rooms: a kind nobody has, or more periods than its rooms can hold */
    Object.keys(kinds).forEach(function (k) {
      var n = kinds[k];
      if (k[0] === '#') { if (n > sh.S) out.push({ k: 'roomOver', r: k.slice(1), name: nameOf(M.rooms, k.slice(1)), need: n, have: sh.S }); return; }
      var rooms = (M.rooms || []).filter(function (r) { return r.kind === k; }).length;
      if (!rooms) out.push({ k: 'roomNone', kind: k, need: n });
      else if (n > rooms * sh.S) out.push({ k: 'roomKind', kind: k, need: n, have: rooms * sh.S });
    });
    /* doubles: enough consecutive pairs (no break inside) when the teachers are free */
    (M.lessons || []).forEach(function (l) {
      if ((l.length || 1) < 2) return;
      var starts = 0, days = 0;
      for (var d = 0; d < sh.D; d++) {
        var any = false;
        for (var p = 0; p + 1 < sh.dp[d]; p++) {
          if (sh.br[p] && !M.doubleAcrossBreak) continue;
          var free = (l.staff || []).every(function (t) { var tt = (M.teachers || [])[tI[t]], un = tt ? parseSlots(tt.unavail) : {}; return !un[slotKey(d, p)] && !un[slotKey(d, p + 1)]; });
          if (free) { starts++; any = true; }
        }
        if (any) days++;
      }
      if (starts < (l.perWeek | 0) || (l.spread === 'oneADay' && days < (l.perWeek | 0))) out.push({ k: 'double', l: l.id, c: l.cls, s: l.subj, need: l.perWeek | 0, have: l.spread === 'oneADay' ? days : starts });
    });
    return out;
  }
  function nameOf(list, id) { for (var i = 0; i < (list || []).length; i++) if (list[i].id === id) return list[i].name || id; return id; }

  /* ---------- 2. the solver's compiled form ---------- */
  function compile(M) {
    var sh = shape(M), D = sh.D, P = sh.P, S = sh.S, tI = index(M.teachers), cI = index(M.classes), rI = index(M.rooms), sI = index(M.subjects);
    var T = (M.teachers || []).length, C = (M.classes || []).length, R = (M.rooms || []).length;
    var valid = new Uint8Array(S); for (var d = 0; d < D; d++) for (var p = 0; p < sh.dp[d]; p++) valid[d * P + p] = 1;
    var tUn = new Uint8Array(T * S), dayMax = new Int16Array(T), wt = [];
    (M.teachers || []).forEach(function (t, i) { var un = parseSlots(t.unavail); for (var s = 0; s < S; s++) if (un[slotKey(Math.floor(s / P), s % P)]) tUn[i * S + s] = 1; dayMax[i] = t.dayMax || 999; wt.push(t); });
    var cAllow = []; (M.classes || []).forEach(function (c) { var a = c.shift && M.shifts && M.shifts[c.shift] ? M.shifts[c.shift] : null; cAllow.push(a ? parseSlots(a.map(function (p) { return 'p' + p; })) : null); });
    var groups = {}, order = [];
    (M.lessons || []).forEach(function (l, li) { var g = l.parallel ? 'g:' + l.parallel : 'l:' + l.id; if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(li); });
    var meetings = [], byLK = {};
    order.forEach(function (g) {
      var ls = groups[g], a = M.lessons[ls[0]], n = a.perWeek | 0, len = a.length || 1;
      for (var k = 0; k < n; k++) {
        var res = [], ts = [], cs = [], needs = [];
        ls.forEach(function (li) {
          var l = M.lessons[li];
          (l.staff || []).forEach(function (t) { var x = tI[t]; if (x != null && ts.indexOf(x) < 0) { ts.push(x); res.push(x); } });
          var c = cI[l.cls]; if (c != null && cs.indexOf(c) < 0) { cs.push(c); res.push(T + c); }
          if (l.room && rI[l.room] != null) needs.push({ li: li, opts: [rI[l.room]] });
          else if (l.roomKind) needs.push({ li: li, opts: (M.rooms || []).map(function (r, ri) { return r.kind === l.roomKind && !(r.cap && M.classes[cI[l.cls]] && M.classes[cI[l.cls]].size > r.cap) ? ri : -1; }).filter(function (x) { return x > -1; }) });
        });
        var m = { i: meetings.length, ls: ls, k: k, len: len, res: res, ts: ts, cs: cs, needs: needs, lock: -1, avoid: {} };
        ls.forEach(function (li) { byLK[M.lessons[li].id + '#' + k] = m.i; Object.assign(m.avoid, parseSlots(M.lessons[li].avoid)); });
        meetings.push(m);
      }
    });
    /* static domains */
    meetings.forEach(function (m) {
      var dom = new Uint8Array(S), n = 0;
      for (var s = 0; s < S; s++) {
        var d = Math.floor(s / P), p = s % P, ok = p + m.len - 1 < sh.dp[d];
        for (var q = 0; ok && q < m.len; q++) {
          if (!valid[s + q]) ok = false;
          if (q < m.len - 1 && sh.br[p + q] && !M.doubleAcrossBreak) ok = false;
          for (var a = 0; ok && a < m.ts.length; a++) if (tUn[m.ts[a] * S + s + q]) ok = false;
          for (var b = 0; ok && b < m.cs.length; b++) if (cAllow[m.cs[b]] && !cAllow[m.cs[b]]['p' + (p + q)]) ok = false;
        }
        for (var e = 0; ok && e < m.needs.length; e++) if (!m.needs[e].opts.length) ok = false;
        if (ok) { dom[s] = 1; n++; }
      }
      m.dom = dom; m.domN = n;
    });
    (M.locked || []).forEach(function (x) { var mi = byLK[x.l + '#' + x.k]; if (mi != null && x.d != null) meetings[mi].lock = x.d * P + x.p; });
    /* teacher and class of each lesson, for the soft costs */
    var lSubj = (M.lessons || []).map(function (l) { return sI[l.subj] == null ? -1 : sI[l.subj]; });
    var resMeet = []; for (var r = 0; r < T + C; r++) resMeet.push([]);
    meetings.forEach(function (m) { m.res.forEach(function (r) { resMeet[r].push(m.i); }); });
    var kindMeet = {}; meetings.forEach(function (m) { m.needs.forEach(function (nd) { var key = nd.opts.join(','); (kindMeet[key] = kindMeet[key] || []).push(m.i); m.nkeys = (m.nkeys || []).concat([key]); }); });
    return { M: M, sh: sh, D: D, P: P, S: S, T: T, C: C, R: R, valid: valid, tUn: tUn, dayMax: dayMax, wt: wt, meetings: meetings, byLK: byLK, lSubj: lSubj, resMeet: resMeet, kindMeet: kindMeet, cI: cI, tI: tI, rI: rI };
  }

  /* ---------- state: who is where ---------- */
  function State(X) {
    this.X = X; var n = X.meetings.length;
    this.start = new Int32Array(n).fill(-1);
    this.occ = new Int32Array((X.T + X.C) * X.S).fill(-1);
    this.rocc = new Int32Array(Math.max(1, X.R) * X.S).fill(-1);
    this.rooms = X.meetings.map(function (m) { return m.needs.map(function () { return -1; }); });
    this.tDay = new Int16Array(Math.max(1, X.T) * X.D);
  }
  State.prototype.fits = function (mi, s) {
    var X = this.X, m = X.meetings[mi], S = X.S, d = Math.floor(s / X.P);
    if (m.lock > -1 ? s !== m.lock : !m.dom[s]) return null;
    for (var q = 0; q < m.len; q++) for (var a = 0; a < m.res.length; a++) { var o = this.occ[m.res[a] * S + s + q]; if (o !== -1 && o !== mi) return null; }
    for (var b = 0; b < m.ts.length; b++) if (this.tDay[m.ts[b] * X.D + d] + m.len > X.dayMax[m.ts[b]]) return null;
    var used = [];
    for (var e = 0; e < m.needs.length; e++) {
      var got = -1, opts = m.needs[e].opts;
      for (var f = 0; f < opts.length && got < 0; f++) {
        var r = opts[f]; if (used.indexOf(r) > -1) continue;
        var free = true; for (q = 0; q < m.len; q++) { var ro = this.rocc[r * S + s + q]; if (ro !== -1 && ro !== mi) { free = false; break; } }
        if (free) got = r;
      }
      if (got < 0) return null; used.push(got);
    }
    return used;
  };
  State.prototype.put = function (mi, s, rooms) {
    var X = this.X, m = X.meetings[mi], S = X.S, d = Math.floor(s / X.P);
    this.start[mi] = s;
    for (var q = 0; q < m.len; q++) { for (var a = 0; a < m.res.length; a++) this.occ[m.res[a] * S + s + q] = mi; for (var e = 0; e < rooms.length; e++) this.rocc[rooms[e] * S + s + q] = mi; }
    for (var b = 0; b < m.ts.length; b++) this.tDay[m.ts[b] * X.D + d] += m.len;
    this.rooms[mi] = rooms.slice();
  };
  State.prototype.take = function (mi) {
    var X = this.X, m = X.meetings[mi], S = X.S, s = this.start[mi]; if (s < 0) return;
    var d = Math.floor(s / X.P), rooms = this.rooms[mi];
    for (var q = 0; q < m.len; q++) { for (var a = 0; a < m.res.length; a++) if (this.occ[m.res[a] * S + s + q] === mi) this.occ[m.res[a] * S + s + q] = -1; for (var e = 0; e < rooms.length; e++) if (rooms[e] > -1 && this.rocc[rooms[e] * S + s + q] === mi) this.rocc[rooms[e] * S + s + q] = -1; }
    for (var b = 0; b < m.ts.length; b++) this.tDay[m.ts[b] * X.D + d] -= m.len;
    this.start[mi] = -1; this.rooms[mi] = m.needs.map(function () { return -1; });
  };
  /* the meetings that stop mi from starting at s (null if a locked meeting is in the way or the slot is closed) */
  State.prototype.blockers = function (mi, s) {
    var X = this.X, m = X.meetings[mi], S = X.S, d = Math.floor(s / X.P), set = {}, list = [];
    if (m.lock > -1 ? s !== m.lock : !m.dom[s]) return null;
    function add(o) { if (o > -1 && o !== mi && !set[o]) { set[o] = 1; list.push(o); } }
    for (var q = 0; q < m.len; q++) for (var a = 0; a < m.res.length; a++) add(this.occ[m.res[a] * S + s + q]);
    for (var b = 0; b < m.ts.length; b++) {
      var t = m.ts[b], over = this.tDay[t * X.D + d] + m.len - X.dayMax[t];
      if (over > 0) { for (var p = 0; p < X.P && over > 0; p++) { var o = this.occ[t * S + d * X.P + p]; if (o > -1 && !set[o]) { add(o); over -= X.meetings[o].len; } } }
    }
    var used = [];
    for (var e = 0; e < m.needs.length; e++) {
      var best = null, opts = m.needs[e].opts;
      for (var f = 0; f < opts.length; f++) {
        var r = opts[f]; if (used.indexOf(r) > -1) continue; var bl = [];
        for (q = 0; q < m.len; q++) { var ro = this.rocc[r * S + s + q]; if (ro > -1 && ro !== mi && bl.indexOf(ro) < 0 && !set[ro]) bl.push(ro); }
        if (!best || bl.length < best.bl.length) best = { r: r, bl: bl };
      }
      if (!best) return null; used.push(best.r); best.bl.forEach(add);
    }
    for (var i = 0; i < list.length; i++) if (X.meetings[list[i]].lock > -1) return null;
    return list;
  };

  /* ---------- soft costs (the validator recomputes these independently) ---------- */
  function teacherDay(X, st, t, d) {
    var w = X.sh.w, P = X.P, S = X.S, base = t * S + d * P, first = -1, last = -1, n = 0, c = 0, tr = X.wt[t], dpd = X.sh.dp[d];
    for (var p = 0; p < dpd; p++) if (st.occ[base + p] > -1) { if (first < 0) first = p; last = p; n++; }
    if (!n) return 0;
    c += w.gaps * (last - first + 1 - n) + w.balance * n * n;
    if (tr.avoidFirst && st.occ[base] > -1) c += w.prefs;
    if (tr.avoidLast && st.occ[base + dpd - 1] > -1) c += w.prefs;
    if (tr.freeDay != null && tr.freeDay !== '' && +tr.freeDay === d) c += w.prefs * 2;
    return c;
  }
  function classDay(X, st, c, d) {
    var w = X.sh.w, P = X.P, S = X.S, base = (X.T + c) * S + d * P, n = 0, cost = 0, seen = {}, dpd = X.sh.dp[d], M = X.M;
    for (var p = 0; p < dpd; p++) {
      var mi = st.occ[base + p]; if (mi < 0) continue; n++;
      var m = X.meetings[mi], isStart = st.start[mi] === d * P + p;
      for (var j = 0; j < m.ls.length; j++) {
        var l = M.lessons[m.ls[j]]; if (X.cI[l.cls] !== c) continue;
        var sj = X.lSubj[m.ls[j]], subj = sj > -1 ? M.subjects[sj] : null;
        if (subj && subj.heavy && p >= X.sh.heavyBy) cost += w.heavy;
        if (subj && subj.noLast && p === dpd - 1) cost += w.pe;
        if (isStart) { var key = 's' + sj; if (seen[key]) cost += l.spread === 'oneADay' ? w.oneADay : w.spread; seen[key] = 1; }
      }
    }
    return cost + w.classBalance * n * n;
  }
  function meetCost(X, st, mi) {
    var m = X.meetings[mi], s = st.start[mi], w = X.sh.w, c = 0; if (s < 0) return 0;
    var d = Math.floor(s / X.P), p = s % X.P;
    for (var q = 0; q < m.len; q++) if (m.avoid[slotKey(d, p + q)]) c += w.avoid;
    if (X.ref && X.ref[mi] != null && X.ref[mi] !== s) c += w.stability;
    return c;
  }
  function totalSoft(X, st) {
    var c = 0, t, d, i;
    for (t = 0; t < X.T; t++) for (d = 0; d < X.D; d++) c += teacherDay(X, st, t, d);
    for (i = 0; i < X.C; i++) for (d = 0; d < X.D; d++) c += classDay(X, st, i, d);
    for (i = 0; i < X.meetings.length; i++) c += meetCost(X, st, i);
    return c;
  }
  /* cost of the teacher-days, class-days and meetings touched by the given meetings on the given days */
  function localCost(X, st, mis, days) {
    var c = 0, tdone = {}, cdone = {};
    mis.forEach(function (mi) { var m = X.meetings[mi]; days.forEach(function (d) {
      m.ts.forEach(function (t) { var k = t * 64 + d; if (!tdone[k]) { tdone[k] = 1; c += teacherDay(X, st, t, d); } });
      m.cs.forEach(function (cc) { var k = cc * 64 + d; if (!cdone[k]) { cdone[k] = 1; c += classDay(X, st, cc, d); } });
    }); c += meetCost(X, st, mi); });
    return c;
  }

  function setRef(X, M) {
    if (!M.ref || !M.ref.length) { X.ref = null; return; }
    X.ref = {}; M.ref.forEach(function (r) { var mi = X.byLK[r.l + '#' + r.k]; if (mi != null && r.d != null) X.ref[mi] = r.d * X.P + r.p; });
  }
  function loadPlacements(X, st, list) {
    var M = X.M, lI = index(M.lessons), seen = {};
    (list || []).forEach(function (pl) {
      var mi = X.byLK[pl.l + '#' + pl.k]; if (mi == null || seen[mi] || pl.d == null) return; seen[mi] = 1;
      var s = pl.d * X.P + pl.p, m = X.meetings[mi], rooms = st.fits(mi, s);
      if (!rooms) { rooms = m.needs.map(function (nd) { var mine = (list || []).filter(function (x) { return x.l === M.lessons[nd.li].id && x.k === pl.k; })[0]; return mine && mine.r != null && X.rI[mine.r] != null ? X.rI[mine.r] : (nd.opts[0] != null ? nd.opts[0] : -1); }); }
      st.put(mi, s, rooms.filter(function (r) { return r > -1; }).length === rooms.length ? rooms : rooms.map(function (r) { return r < 0 ? 0 : r; }));
    });
  }
  function toPlacements(X, st) {
    var out = [], M = X.M;
    X.meetings.forEach(function (m, mi) {
      var s = st.start[mi]; if (s < 0) return;
      m.ls.forEach(function (li) {
        var l = M.lessons[li], r = null;
        m.needs.forEach(function (nd, e) { if (nd.li === li && st.rooms[mi][e] > -1) r = M.rooms[st.rooms[mi][e]].id; });
        out.push({ l: l.id, k: m.k, d: Math.floor(s / X.P), p: s % X.P, r: r });
      });
    });
    out.sort(function (a, b) { return a.l < b.l ? -1 : a.l > b.l ? 1 : a.k - b.k; });
    return out;
  }

  /* ---------- the solver ---------- */
  function solve(M, opts) {
    opts = opts || {};
    var X = compile(M), st = new State(X), R = rng(opts.seed == null ? 1 : opts.seed), n = X.meetings.length, S = X.S;
    setRef(X, M);
    var progress = opts.progress || function () {}, until = opts.until || 0, cancel = opts.cancel || function () { return false; };
    var unplaced = [], isU = new Uint8Array(n), count = new Int32Array(n), dirty = new Uint8Array(n).fill(1), ejected = new Int32Array(n);
    /* locked meetings first; then, when repairing, every meeting that still fits where it was (opts.start) */
    X.meetings.forEach(function (m, mi) { if (m.lock > -1) { var rr = st.fits(mi, m.lock); if (rr) st.put(mi, m.lock, rr); } });
    if (opts.start) {
      var seenS = {};
      opts.start.forEach(function (pl) {
        var mi = X.byLK[pl.l + '#' + pl.k]; if (mi == null || seenS[mi] || pl.d == null || st.start[mi] > -1) return; seenS[mi] = 1;
        var rr = st.fits(mi, pl.d * X.P + pl.p); if (rr) st.put(mi, pl.d * X.P + pl.p, rr);
      });
    }
    X.meetings.forEach(function (m, mi) { if (st.start[mi] < 0) { unplaced.push(mi); isU[mi] = 1; } });
    function countOf(mi) { var m = X.meetings[mi], c = 0; if (m.lock > -1) return st.fits(mi, m.lock) ? 1 : 0; for (var s = 0; s < S; s++) if (m.dom[s] && st.fits(mi, s)) c++; return c; }
    function touch(mi) { var m = X.meetings[mi]; m.res.forEach(function (r) { X.resMeet[r].forEach(function (o) { dirty[o] = 1; }); }); (m.nkeys || []).forEach(function (k) { X.kindMeet[k].forEach(function (o) { dirty[o] = 1; }); }); }
    function remove(list, mi) { var i = list.indexOf(mi); if (i > -1) { list[i] = list[list.length - 1]; list.pop(); } }
    var steps = 0, ejections = 0, maxEject = opts.maxEject || Math.max(2000, n * 60);
    while (unplaced.length) {
      if (cancel() || (until && Date.now() > until)) break;
      if ((++steps & 63) === 0) progress({ phase: 'build', placed: n - unplaced.length, total: n });
      /* fewest options first; ties: longer meetings, more resources, then the seeded coin */
      var pick = -1, pc = 1e9, pt = 0;
      for (var i = 0; i < unplaced.length; i++) {
        var mi = unplaced[i]; if (dirty[mi]) { count[mi] = countOf(mi); dirty[mi] = 0; }
        var m = X.meetings[mi], tie = m.len * 10 + m.res.length + R() * 0.5;
        if (count[mi] < pc || (count[mi] === pc && tie > pt)) { pick = mi; pc = count[mi]; pt = tie; }
      }
      var M0 = X.meetings[pick];
      if (pc > 0) {
        var best = -1, bc = 1e18, br = null, cands = M0.lock > -1 ? [M0.lock] : null;
        for (var s = 0; s < S; s++) {
          if (cands ? s !== M0.lock : !M0.dom[s]) continue;
          var rooms = st.fits(pick, s); if (!rooms) continue;
          var d = Math.floor(s / X.P), before = localCost(X, st, [pick], [d]);
          st.put(pick, s, rooms); var after = localCost(X, st, [pick], [d]); st.take(pick);
          var c = after - before + R() * 0.5;
          if (c < bc) { bc = c; best = s; br = rooms; }
        }
        st.put(pick, best, br); remove(unplaced, pick); isU[pick] = 0; touch(pick);
        continue;
      }
      /* no free start: eject the cheapest blockers (never a locked meeting), place this one, re-queue them */
      if (ejections > maxEject || M0.lock > -1) { break; }
      var bestS = -1, bestB = null, bestScore = 1e18;
      for (s = 0; s < S; s++) {
        if (!M0.dom[s]) continue;
        var bl = st.blockers(pick, s); if (!bl || !bl.length) continue;
        var score = 0; bl.forEach(function (b) { score += 1 + ejected[b] * 2; }); score += R() * 0.9;
        if (score < bestScore) { bestScore = score; bestS = s; bestB = bl; }
      }
      if (bestS < 0) break;
      bestB.forEach(function (b) { st.take(b); unplaced.push(b); isU[b] = 1; ejected[b]++; ejections++; touch(b); dirty[b] = 1; });
      var rr = st.fits(pick, bestS);
      if (rr) { st.put(pick, bestS, rr); remove(unplaced, pick); isU[pick] = 0; touch(pick); }
      else { ejected[pick]++; dirty[pick] = 1; }
    }
    /* improvement: simulated annealing over moves and same-class swaps, hard feasibility kept by construction */
    var iters = opts.iters == null ? 20000 : opts.iters, movable = [];
    X.meetings.forEach(function (m, mi) { if (m.lock < 0 && st.start[mi] > -1) movable.push(mi); });
    var cur = totalSoft(X, st), bestCost = cur, bestStart = st.start.slice(), bestRooms = st.rooms.map(function (r) { return r.slice(); });
    var T0 = opts.temp == null ? 2 : opts.temp, classMeet = [];
    for (var cc = 0; cc < X.C; cc++) classMeet.push(X.resMeet[X.T + cc].filter(function (mi) { return X.meetings[mi].lock < 0; }));
    for (var it = 0; it < iters && movable.length; it++) {
      if ((it & 1023) === 0) { if (cancel() || (until && Date.now() > until)) break; progress({ phase: 'improve', it: it, iters: iters, soft: Math.round(bestCost * 10) / 10, unplaced: unplaced.length }); }
      var temp = T0 * (1 - it / iters) + 0.01, a = movable[Math.floor(R() * movable.length)], ma = X.meetings[a], sa = st.start[a];
      if (sa < 0) continue;
      if (R() < 0.7 || !ma.cs.length) {
        var ns = Math.floor(R() * S); if (!ma.dom[ns] || ns === sa) continue;
        var da = Math.floor(sa / X.P), dn = Math.floor(ns / X.P), days = da === dn ? [da] : [da, dn], ra = st.rooms[a].slice();
        var b0 = localCost(X, st, [a], days); st.take(a);
        var nr = st.fits(a, ns); if (!nr) { st.put(a, sa, ra); continue; }
        st.put(a, ns, nr); var delta = localCost(X, st, [a], days) - b0;
        if (delta <= 0 || R() < Math.exp(-delta / temp)) { cur += delta; } else { st.take(a); st.put(a, sa, ra); }
      } else {
        var pool = classMeet[ma.cs[0]], b = pool[Math.floor(R() * pool.length)], mb = X.meetings[b], sb = st.start[b];
        if (b === a || sb < 0 || mb.len !== ma.len || sb === sa) continue;
        var d1 = Math.floor(sa / X.P), d2 = Math.floor(sb / X.P), dd = d1 === d2 ? [d1] : [d1, d2], rA = st.rooms[a].slice(), rB = st.rooms[b].slice();
        var c0 = localCost(X, st, [a, b], dd); st.take(a); st.take(b);
        var fa = st.fits(a, sb); if (fa) st.put(a, sb, fa);
        var fb = fa ? st.fits(b, sa) : null;
        if (!fa || !fb) { if (fa) st.take(a); st.put(a, sa, rA); st.put(b, sb, rB); continue; }
        st.put(b, sa, fb); var dl = localCost(X, st, [a, b], dd) - c0;
        if (dl <= 0 || R() < Math.exp(-dl / temp)) { cur += dl; } else { st.take(a); st.take(b); st.put(a, sa, rA); st.put(b, sb, rB); }
      }
      if (cur < bestCost - 1e-9) { bestCost = cur; bestStart = st.start.slice(); bestRooms = st.rooms.map(function (r) { return r.slice(); }); }
      /* a snapshot of the best so far, so that "cancel" keeps it */
      if (opts.onBest && (it & 4095) === 4095) opts.onBest(fromArrays(X, bestStart, bestRooms), Math.round(bestCost * 10) / 10);
    }
    /* back to the best state found */
    for (var x = 0; x < n; x++) st.take(x);
    for (x = 0; x < n; x++) if (bestStart[x] > -1) st.put(x, bestStart[x], bestRooms[x]);
    var placements = toPlacements(X, st), left = [];
    for (x = 0; x < n; x++) if (st.start[x] < 0) X.meetings[x].ls.forEach(function (li) { left.push({ l: M.lessons[li].id, k: X.meetings[x].k }); });
    var v = validate(M, placements);
    progress({ phase: 'done', soft: v.soft, hard: v.hard });
    return { placements: placements, unplaced: left, score: { hard: v.hard, soft: v.soft, parts: v.parts }, steps: steps, ejections: ejections, seed: opts.seed == null ? 1 : opts.seed };
  }

  function fromArrays(X, starts, rooms) {
    var out = [], M = X.M;
    X.meetings.forEach(function (m, mi) {
      var s = starts[mi]; if (s < 0) return;
      m.ls.forEach(function (li) { var r = null; m.needs.forEach(function (nd, e) { if (nd.li === li && rooms[mi][e] > -1) r = M.rooms[rooms[mi][e]].id; }); out.push({ l: M.lessons[li].id, k: m.k, d: Math.floor(s / X.P), p: s % X.P, r: r }); });
    });
    return out;
  }

  /* ---------- 3. the validator: a separate, simple recount ---------- */
  function validate(M, placements) {
    var sh = shape(M), w = sh.w, parts = { H1: 0, H2: 0, H3: 0, H4: 0, H5: 0, H6: 0, H7: 0, H8: 0, H9: 0, H10: 0, H11: 0, H12: 0, S1: 0, S2: 0, S3: 0, S4: 0, S5: 0, S6: 0, S8: 0, S10: 0, avoid: 0 }, issues = [];
    var L = {}, T = {}, Cl = {}, Rm = {}, Sb = {};
    (M.lessons || []).forEach(function (l) { L[l.id] = l; });
    (M.teachers || []).forEach(function (t) { T[t.id] = t; });
    (M.classes || []).forEach(function (c) { Cl[c.id] = c; });
    (M.rooms || []).forEach(function (r) { Rm[r.id] = r; });
    (M.subjects || []).forEach(function (s) { Sb[s.id] = s; });
    var occT = {}, occC = {}, occR = {}, count = {}, tDay = {}, cDay = {}, at = {}, soft = 0;
    function push(map, key, v) { (map[key] = map[key] || []).push(v); }
    (placements || []).forEach(function (pl) {
      var l = L[pl.l]; if (!l) { parts.H7++; issues.push({ h: 'H7', l: pl.l, why: 'unknown' }); return; }
      var len = l.length || 1, ck = pl.l + '#' + pl.k;
      if (at[ck]) { parts.H7++; issues.push({ h: 'H7', l: pl.l, k: pl.k, why: 'twice' }); return; }
      at[ck] = pl; count[pl.l] = (count[pl.l] || 0) + 1;
      if (!(pl.k >= 0 && pl.k < (l.perWeek | 0))) { parts.H7++; issues.push({ h: 'H7', l: pl.l, k: pl.k, why: 'extra' }); }
      if (!(pl.d >= 0 && pl.d < sh.D) || !(pl.p >= 0) || pl.p + len - 1 >= sh.dp[pl.d]) { parts.H8++; issues.push({ h: 'H8', l: pl.l, k: pl.k, why: 'outside' }); return; }
      for (var q = 0; q < len - 1; q++) if (sh.br[pl.p + q] && !M.doubleAcrossBreak) { parts.H8++; issues.push({ h: 'H8', l: pl.l, k: pl.k, why: 'break' }); }
      var room = pl.r != null ? Rm[pl.r] : null, cls = Cl[l.cls];
      if (l.room && pl.r !== l.room) { parts.H5++; issues.push({ h: 'H5', l: pl.l, k: pl.k }); }
      else if (l.roomKind && (!room || room.kind !== l.roomKind)) { parts.H5++; issues.push({ h: 'H5', l: pl.l, k: pl.k }); }
      if (room && room.cap && cls && cls.size && cls.size > room.cap) { parts.H4++; issues.push({ h: 'H4', l: pl.l, k: pl.k }); }
      var allow = cls && cls.shift && M.shifts && M.shifts[cls.shift] ? M.shifts[cls.shift] : null;
      for (q = 0; q < len; q++) {
        var p = pl.p + q, key = pl.d + '-' + p;
        (l.staff || []).forEach(function (t) {
          push(occT, t + '|' + key, pl);
          var tt = T[t]; if (tt && (tt.unavail || []).some(function (u) { return (Array.isArray(u) ? u[0] + '-' + u[1] : String(u)) === key; })) { parts.H6++; issues.push({ h: 'H6', l: pl.l, k: pl.k, t: t }); }
          tDay[t + '|' + pl.d] = (tDay[t + '|' + pl.d] || 0) + 1;
        });
        push(occC, l.cls + '|' + key, pl);
        if (pl.r != null) push(occR, pl.r + '|' + key, pl);
        if (allow && allow.indexOf(p) < 0) { parts.H11++; issues.push({ h: 'H11', l: pl.l, k: pl.k }); }
        (cDay[l.cls + '|' + pl.d] = cDay[l.cls + '|' + pl.d] || []).push({ p: p, l: l, start: q === 0, k: pl.k });
      }
      (l.avoid || []).forEach(function (u) { for (var qq = 0; qq < len; qq++) if ((Array.isArray(u) ? u[0] + '-' + u[1] : String(u)) === pl.d + '-' + (pl.p + qq)) parts.avoid++; });
    });
    Object.keys(L).forEach(function (id) { var miss = (L[id].perWeek | 0) - (count[id] || 0); if (miss > 0) { parts.H7 += miss; issues.push({ h: 'H7', l: id, why: 'missing', n: miss }); } });
    Object.keys(occT).forEach(function (k) { var n = occT[k].length; if (n > 1) { parts.H1 += n - 1; issues.push({ h: 'H1', t: k.split('|')[0], at: k.split('|')[1] }); } });
    Object.keys(occC).forEach(function (k) {
      var list = occC[k]; if (list.length < 2) return;
      var g = list[0] && L[list[0].l].parallel, allPar = g && list.every(function (x) { return L[x.l].parallel === g; });
      var ks = {}; list.forEach(function (x) { ks[x.k] = 1; });
      if (!allPar) { parts.H2 += list.length - 1; issues.push({ h: 'H2', c: k.split('|')[0], at: k.split('|')[1] }); }
    });
    Object.keys(occR).forEach(function (k) { var n = occR[k].length; if (n > 1) { parts.H3 += n - 1; issues.push({ h: 'H3', r: k.split('|')[0], at: k.split('|')[1] }); } });
    Object.keys(tDay).forEach(function (k) { var t = T[k.split('|')[0]]; if (t && t.dayMax && tDay[k] > t.dayMax) { parts.H12 += tDay[k] - t.dayMax; issues.push({ h: 'H12', t: t.id, d: +k.split('|')[1] }); } });
    var groups = {}; Object.keys(L).forEach(function (id) { if (L[id].parallel) (groups[L[id].parallel] = groups[L[id].parallel] || []).push(id); });
    Object.keys(groups).forEach(function (g) {
      var ids = groups[g], n = L[ids[0]].perWeek | 0;
      for (var k = 0; k < n; k++) { var ref = at[ids[0] + '#' + k]; ids.forEach(function (id) { var x = at[id + '#' + k]; if (ref && x && (x.d !== ref.d || x.p !== ref.p)) { parts.H9++; issues.push({ h: 'H9', g: g, k: k }); } }); }
    });
    (M.locked || []).forEach(function (x) { var pl = at[x.l + '#' + x.k]; if (x.d != null && (!pl || pl.d !== x.d || pl.p !== x.p)) { parts.H10++; issues.push({ h: 'H10', l: x.l, k: x.k }); } });
    /* soft parts, in the same units the solver uses */
    (M.teachers || []).forEach(function (t) {
      for (var d = 0; d < sh.D; d++) {
        var busy = []; for (var p = 0; p < sh.dp[d]; p++) busy.push(!!occT[t.id + '|' + d + '-' + p]);
        var n = busy.filter(Boolean).length; if (!n) continue;
        var first = busy.indexOf(true), last = busy.lastIndexOf(true), gaps = last - first + 1 - n;
        parts.S1 += gaps; parts.S2 += n * n; soft += w.gaps * gaps + w.balance * n * n;
        if (t.avoidFirst && busy[0]) { parts.S3++; soft += w.prefs; }
        if (t.avoidLast && busy[sh.dp[d] - 1]) { parts.S3++; soft += w.prefs; }
        if (t.freeDay != null && t.freeDay !== '' && +t.freeDay === d) { parts.S3 += 2; soft += w.prefs * 2; }
      }
    });
    Object.keys(cDay).forEach(function (k) {
      var list = cDay[k], d = +k.split('|')[1], seen = {}, periods = {};
      list.forEach(function (x) {
        periods[x.p] = 1; var subj = Sb[x.l.subj];
        if (subj && subj.heavy && x.p >= sh.heavyBy) { parts.S5++; soft += w.heavy; }
        if (subj && subj.noLast && x.p === sh.dp[d] - 1) { parts.S8++; soft += w.pe; }
      });
      list.filter(function (x) { return x.start; }).sort(function (a, b) { return a.p - b.p; }).forEach(function (x) {
        var key = 's' + ((M.subjects || []).map(function (s) { return s.id; }).indexOf(x.l.subj));
        if (seen[key]) { parts.S4++; soft += x.l.spread === 'oneADay' ? w.oneADay : w.spread; } seen[key] = 1;
      });
      var n = Object.keys(periods).length; parts.S6 += n * n; soft += w.classBalance * n * n;
    });
    soft += w.avoid * parts.avoid;
    if (M.ref && M.ref.length) {
      var refAt = {}; M.ref.forEach(function (r) { refAt[r.l + '#' + r.k] = r; });
      var counted = {};
      /* stability counts meetings, so parallel lessons moved together count once */
      Object.keys(at).forEach(function (ck) { var pl = at[ck], r = refAt[ck], l = L[pl.l], mk = (l.parallel ? 'g' + l.parallel : 'l' + pl.l) + '#' + pl.k; if (r && (r.d !== pl.d || r.p !== pl.p) && !counted[mk]) { counted[mk] = 1; parts.S10++; soft += w.stability; } });
    }
    var hard = 0; ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'H8', 'H9', 'H10', 'H11', 'H12'].forEach(function (h) { hard += parts[h]; });
    return { hard: hard, soft: Math.round(soft * 1000) / 1000, parts: parts, issues: issues };
  }

  /* ---------- 4. manual edits: every slot's colour and reasons, and suggested repairs ---------- */
  function withState(M, placements) { var X = compile(M), st = new State(X); setRef(X, M); loadPlacements(X, st, placements); return { X: X, st: st }; }
  function who(X, mi) { var m = X.meetings[mi], l = X.M.lessons[m.ls[0]]; return { l: l.id, k: m.k, c: l.cls, s: l.subj }; }
  /* ref: { l, k }. Returns { d-p: { st: 'ok'|'soft'|'hard'|'here', why: [...], cost, soft: [...] } } */
  function slots(M, placements, ref) {
    var W = withState(M, placements), X = W.X, st = W.st, mi = X.byLK[ref.l + '#' + ref.k], out = {};
    if (mi == null) return out;
    var m = X.meetings[mi], cur = st.start[mi], curRooms = st.rooms[mi].slice(), S = X.S, P = X.P;
    var base = totalSoft(X, st);
    st.take(mi);
    var without = totalSoft(X, st);
    for (var s = 0; s < S; s++) {
      var d = Math.floor(s / P), p = s % P; if (p >= X.sh.dp[d]) continue;
      var key = d + '-' + p, why = [];
      if (s === cur) { out[key] = { st: 'here', why: [], cost: 0 }; continue; }
      if (m.lock > -1) why.push({ k: 'locked' });
      if (p + m.len - 1 >= X.sh.dp[d]) why.push({ k: 'len' });
      for (var q = 0; q < m.len && p + q < X.sh.dp[d]; q++) {
        if (q < m.len - 1 && X.sh.br[p + q] && !M.doubleAcrossBreak) why.push({ k: 'break' });
        m.ts.forEach(function (t) {
          if (X.tUn[t * S + s + q]) why.push({ k: 'unavail', t: X.M.teachers[t].id });
          var o = st.occ[t * S + s + q]; if (o > -1) why.push({ k: 'tBusy', t: X.M.teachers[t].id, other: who(X, o) });
        });
        m.cs.forEach(function (c) { var o = st.occ[(X.T + c) * S + s + q]; if (o > -1) why.push({ k: 'cBusy', c: X.M.classes[c].id, other: who(X, o) }); });
      }
      if (!why.length && m.dom[s] === 0) why.push({ k: 'shift' });
      if (!why.length) {
        m.ts.forEach(function (t) { if (st.tDay[t * X.D + d] + m.len > X.dayMax[t]) why.push({ k: 'dayMax', t: X.M.teachers[t].id, max: X.dayMax[t] }); });
        if (!why.length && !st.fits(mi, s)) why.push({ k: 'rBusy' });
      }
      if (why.length) { out[key] = { st: 'hard', why: dedupe(why) }; continue; }
      var rooms = st.fits(mi, s); st.put(mi, s, rooms);
      var after = totalSoft(X, st), parts = softWhy(X, st, mi, [d, cur > -1 ? Math.floor(cur / P) : d], cur);
      st.take(mi);
      var delta = Math.round((after - base) * 10) / 10;
      out[key] = { st: delta > 0.05 ? 'soft' : 'ok', why: [], cost: delta, soft: parts };
    }
    if (cur > -1) st.put(mi, cur, curRooms);
    void without;
    return out;
  }
  function dedupe(list) { var seen = {}; return list.filter(function (w) { var k = JSON.stringify(w); if (seen[k]) return false; seen[k] = 1; return true; }); }
  /* the soft reasons for the meeting at its new place, compared with its old place: new gaps for a teacher, a subject
     twice that day, a heavy subject late, a preference broken */
  function softWhy(X, st, mi, days, oldStart) {
    var m = X.meetings[mi], out = [], P = X.P, S = X.S, s = st.start[mi], d = Math.floor(s / P), p = s % P;
    m.ts.forEach(function (t) {
      var base = t * S + d * P, first = -1, last = -1, n = 0;
      for (var q = 0; q < X.sh.dp[d]; q++) if (st.occ[base + q] > -1) { if (first < 0) first = q; last = q; n++; }
      var gaps = last - first + 1 - n; if (gaps > 0) out.push({ k: 'gap', t: X.M.teachers[t].id, n: gaps });
      var tr = X.wt[t];
      if (tr.avoidFirst && p === 0) out.push({ k: 'pref', t: tr.id, what: 'first' });
      if (tr.avoidLast && p + m.len - 1 === X.sh.dp[d] - 1) out.push({ k: 'pref', t: tr.id, what: 'last' });
      if (tr.freeDay != null && tr.freeDay !== '' && +tr.freeDay === d) out.push({ k: 'pref', t: tr.id, what: 'day' });
    });
    m.ls.forEach(function (li) {
      var l = X.M.lessons[li], sj = X.lSubj[li], subj = sj > -1 ? X.M.subjects[sj] : null, c = X.cI[l.cls], twice = false;
      for (var q = 0; q < X.sh.dp[d]; q++) { var o = st.occ[(X.T + c) * S + d * P + q]; if (o > -1 && o !== mi && X.meetings[o].ls.some(function (x) { return X.lSubj[x] === sj; })) twice = true; }
      if (twice) out.push({ k: 'twice', s: l.subj, c: l.cls });
      if (subj && subj.heavy && p >= X.sh.heavyBy) out.push({ k: 'late', s: l.subj });
      if (subj && subj.noLast && p + m.len - 1 === X.sh.dp[d] - 1) out.push({ k: 'pe', s: l.subj });
    });
    if (m.avoid[slotKey(d, p)]) out.push({ k: 'avoid' });
    void days; void oldStart;
    return out;
  }
  /* Up to three cheapest repairs for putting ref at (d, p): move each blocking lesson to a valid slot, then place it. */
  function repairs(M, placements, ref, d, p) {
    var W = withState(M, placements), X = W.X, st = W.st, mi = X.byLK[ref.l + '#' + ref.k];
    if (mi == null) return [];
    var s = d * X.P + p, cur = st.start[mi], curRooms = st.rooms[mi].slice();
    st.take(mi);
    var bl = st.blockers(mi, s);
    if (!bl || !bl.length) { if (cur > -1) st.put(mi, cur, curRooms); return []; }
    if (bl.length > 3) { if (cur > -1) st.put(mi, cur, curRooms); return []; }
    var base = totalSoft(X, st), saved = bl.map(function (b) { return { b: b, s: st.start[b], r: st.rooms[b].slice() }; }), out = [];
    bl.forEach(function (b) { st.take(b); });
    var rr = st.fits(mi, s);
    if (!rr) { saved.forEach(function (x) { st.put(x.b, x.s, x.r); }); if (cur > -1) st.put(mi, cur, curRooms); return []; }
    st.put(mi, s, rr);
    /* the first blocker tries each of its valid slots; the others take their cheapest */
    var first = bl[0], tries = [];
    for (var s1 = 0; s1 < X.S; s1++) {
      var f1 = st.fits(first, s1); if (!f1) continue;
      st.put(first, s1, f1);
      var moves = [{ b: first, s: s1 }], ok = true;
      for (var j = 1; j < bl.length && ok; j++) {
        var bb = bl[j], bs = -1, bc = 1e18, bR = null;
        for (var s2 = 0; s2 < X.S; s2++) { var f2 = st.fits(bb, s2); if (!f2) continue; st.put(bb, s2, f2); var c2 = totalSoft(X, st); st.take(bb); if (c2 < bc) { bc = c2; bs = s2; bR = f2; } }
        if (bs < 0) ok = false; else { st.put(bb, bs, bR); moves.push({ b: bb, s: bs }); }
      }
      if (ok) tries.push({ cost: totalSoft(X, st) - base, moves: moves.map(function (x) { var w = who(X, x.b), o = saved.filter(function (y) { return y.b === x.b; })[0]; return { l: w.l, k: w.k, c: w.c, s: w.s, from: { d: Math.floor(o.s / X.P), p: o.s % X.P }, to: { d: Math.floor(x.s / X.P), p: x.s % X.P } }; }) });
      for (j = moves.length - 1; j >= 0; j--) st.take(moves[j].b);
    }
    tries.sort(function (a, b) { return a.cost - b.cost || JSON.stringify(a.moves).localeCompare(JSON.stringify(b.moves)); });
    tries.slice(0, 3).forEach(function (t) { out.push({ cost: Math.round(t.cost * 10) / 10, moves: t.moves, place: { l: ref.l, k: ref.k, d: d, p: p } }); });
    return out;
  }
  /* Apply a manual move (and an optional repair) to a placement list; returns a new list. */
  function applyMove(M, placements, ref, d, p, repair) {
    var list = placements.map(function (x) { return Object.assign({}, x); }), L = index(M.lessons), groupOf = {};
    (M.lessons || []).forEach(function (l) { if (l.parallel) (groupOf[l.parallel] = groupOf[l.parallel] || []).push(l.id); });
    function move(l, k, d2, p2) { var lesson = M.lessons[L[l]], ids = lesson && lesson.parallel ? groupOf[lesson.parallel] : [l]; list.forEach(function (x) { if (ids.indexOf(x.l) > -1 && x.k === k) { x.d = d2; x.p = p2; } }); }
    (repair ? repair.moves : []).forEach(function (mv) { move(mv.l, mv.k, mv.to.d, mv.to.p); });
    move(ref.l, ref.k, d, p);
    /* rooms follow the new times: re-pick a free room of the right kind where needed */
    var W = withState(M, []), X = W.X, st = W.st;
    loadPlacements(X, st, list.filter(function (x) { return true; }));
    return toPlacements(X, st).map(function (x) { var old = list.filter(function (y) { return y.l === x.l && y.k === x.k; })[0]; return old && old.r && x.r === old.r ? x : x; });
  }
  /* Teacher loads from the plan (assigned periods vs target), for the live load bars. */
  function loads(M) { var o = {}; (M.lessons || []).forEach(function (l) { (l.staff || []).forEach(function (t) { o[t] = (o[t] || 0) + (l.perWeek | 0) * (l.length || 1); }); }); return o; }

  var API = { precheck: precheck, solve: solve, validate: validate, slots: slots, repairs: repairs, applyMove: applyMove, loads: loads, compile: compile, rng: rng, W0: W0 };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.HubSchoolsTT = API;
})(typeof self !== 'undefined' ? self : this);
