/* OSOM for schools: the day's organisation. Pure (module.exports for Node).
   - gaps(): every period of an absent teacher that is now uncovered;
   - candidates(): who can cover it, filtered by hard rules and ranked lexicographically, each step a reason chip:
     same subject for this grade, knows the class, the fairness ledger (cover periods per 10 teaching periods this
     term, then this week), fewest periods today, no run of more than 3 periods in a row;
   - fairness(): the ledger panel (rate per teacher, median, spread, anyone carrying more than twice the median);
   - fillDuties(): "fill fairly" by fewest duties per free period, never during the teacher's own lesson;
   - board(): the live leadership board, layer 1 only: derived from the timetable, duties, absences, cover and
     meetings, «حسب الجدول والإشراف والغياب المسجّل، وليس تتبعًا». No location tracking of any kind. */
(function (root) {
  'use strict';

  /* ctx: { P, teachers:[{id,name,subjects,dayMax,loadTarget,unavail}], lessons:[...], placements:[...], classes:[{id,name,grade}],
            d (day index in the week), absences:[{staff, periods:'all'|[p], type}], subs:[{p, l, k, absent, sub}],
            duties:[{staff, p | b, place, kind}], meetings:[{who:[ids], from, to, title, place}], ledger:{id:{term, week}}, rules:{} } */
  function prep(ctx) {
    if (ctx._prep) return ctx._prep;
    var L = {}, teach = {}, at = {}, gradeOf = {}, X = { L: L, teach: teach, at: at, gradeOf: gradeOf };
    (ctx.classes || []).forEach(function (c) { gradeOf[c.id] = c.grade || ''; });
    (ctx.lessons || []).forEach(function (l) { L[l.id] = l; });
    (ctx.placements || []).forEach(function (pl) {
      var l = L[pl.l]; if (!l) return;
      for (var q = 0; q < (l.length || 1); q++) {
        var p = pl.p + q;
        (l.staff || []).forEach(function (t) { (teach[t + '|' + pl.d + '|' + p] = teach[t + '|' + pl.d + '|' + p] || []).push({ l: l, k: pl.k, r: pl.r, p: p, start: pl.p }); });
        (at[pl.d + '|' + p] = at[pl.d + '|' + p] || []).push({ l: l, k: pl.k, r: pl.r });
      }
    });
    /* who teaches which subject to which grade, and which classes */
    X.subjGrade = {}; X.knows = {}; X.load = {};
    (ctx.lessons || []).forEach(function (l) {
      (l.staff || []).forEach(function (t) {
        X.subjGrade[t + '|' + l.subj + '|' + (gradeOf[l.cls] || '')] = 1; X.knows[t + '|' + l.cls] = 1;
        X.load[t] = (X.load[t] || 0) + (l.perWeek | 0) * (l.length || 1);
      });
    });
    ctx._prep = X; return X;
  }
  function absentAt(ctx, t, p) { return (ctx.absences || []).some(function (a) { return a.staff === t && (a.periods === 'all' || (a.periods || []).indexOf(p) > -1); }); }
  function coverOf(ctx, p, l, k) { var s = null; (ctx.subs || []).forEach(function (x) { if (x.p === p && x.l === l && x.k === k) s = x; }); return s; }
  function teachingAt(ctx, t, p) { return (prep(ctx).teach[t + '|' + ctx.d + '|' + p] || []).length > 0; }
  function coveringAt(ctx, t, p) { return (ctx.subs || []).some(function (x) { return x.sub === t && x.p === p; }); }
  function dutyAt(ctx, t, p) { return (ctx.duties || []).some(function (x) { return x.staff === t && x.p === p; }); }
  function meetingAt(ctx, t, p) { return (ctx.meetings || []).some(function (m) { return (m.who || []).indexOf(t) > -1 && p >= m.from && p <= (m.to == null ? m.from : m.to); }); }
  function unavailAt(ctx, t, p) { var T = (ctx.teachers || []).filter(function (x) { return x.id === t; })[0]; return !!(T && (T.unavail || []).indexOf(ctx.d + '-' + p) > -1); }

  /* uncovered periods today: [{ p, l, k, cls, subj, absent, room, cover }] (cover set when confirmed) */
  function gaps(ctx) {
    var X = prep(ctx), out = [], seen = {};
    (ctx.absences || []).forEach(function (a) {
      for (var p = 0; p < ctx.P; p++) {
        if (!(a.periods === 'all' || (a.periods || []).indexOf(p) > -1)) continue;
        (X.teach[a.staff + '|' + ctx.d + '|' + p] || []).forEach(function (x) {
          var key = x.l.id + '#' + x.k + '#' + p; if (seen[key]) return; seen[key] = 1;
          var c = coverOf(ctx, p, x.l.id, x.k);
          out.push({ p: p, l: x.l.id, k: x.k, cls: x.l.cls, subj: x.l.subj, absent: a.staff, room: x.r, cover: c ? c.sub : null, open: !c || !c.sub });
        });
      }
    });
    out.sort(function (a, b) { return a.p - b.p || (a.cls < b.cls ? -1 : 1); });
    return out;
  }
  function periodsToday(ctx, t) { var n = 0; for (var p = 0; p < ctx.P; p++) if ((teachingAt(ctx, t, p) && !absentAt(ctx, t, p)) || coveringAt(ctx, t, p)) n++; return n; }
  function busyAt(ctx, t, p) { return (teachingAt(ctx, t, p) && !absentAt(ctx, t, p)) || coveringAt(ctx, t, p); }
  function median(a) { if (!a.length) return 0; var s = a.slice().sort(function (x, y) { return x - y; }), m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  function rate(ctx, t) { var X = prep(ctx), l = ctx.ledger && ctx.ledger[t] ? ctx.ledger[t].term || 0 : 0, load = X.load[t] || 0; return load ? l / (load / 10) : l; }

  /* Candidates for one gap, best first. Each: { t, name, keys:[...], reasons:[{k,...}] } */
  function candidates(ctx, gap) {
    var X = prep(ctx), p = gap.p, out = [], cls = gap.cls, grade = X.gradeOf[cls] || '', rules = ctx.rules || {};
    var rates = (ctx.teachers || []).map(function (t) { return rate(ctx, t.id); }), avg = rates.length ? rates.reduce(function (a, b) { return a + b; }, 0) / rates.length : 0;
    (ctx.teachers || []).forEach(function (T) {
      var t = T.id;
      if (t === gap.absent || (T.roles && T.roles.length && T.roles.indexOf('teacher') < 0)) return;
      if (absentAt(ctx, t, p) || unavailAt(ctx, t, p)) return;
      if (teachingAt(ctx, t, p) || coveringAt(ctx, t, p) || dutyAt(ctx, t, p) || meetingAt(ctx, t, p)) return;
      var today = periodsToday(ctx, t);
      if (T.dayMax && today + 1 > T.dayMax) return;
      if (rules.keepOnlyFree) {
        var free = 0; for (var q = 0; q < ctx.P; q++) if (!busyAt(ctx, t, q) && !dutyAt(ctx, t, q) && !absentAt(ctx, t, q)) free++;
        if (free <= 1) return;
      }
      var same = X.subjGrade[t + '|' + gap.subj + '|' + grade] ? 2 : (T.subjects || []).indexOf(gap.subj) > -1 ? 1 : 0;
      var knows = X.knows[t + '|' + cls] ? 1 : 0, r = rate(ctx, t), week = ctx.ledger && ctx.ledger[t] ? ctx.ledger[t].week || 0 : 0;
      var run = 1, q2; for (q2 = p - 1; q2 >= 0 && busyAt(ctx, t, q2); q2--) run++; for (q2 = p + 1; q2 < ctx.P && busyAt(ctx, t, q2); q2++) run++;
      var longRun = run > 3 ? 1 : 0, nextFree = p + 1 < ctx.P && !busyAt(ctx, t, p + 1) && !dutyAt(ctx, t, p + 1);
      var reasons = [];
      if (same === 2) reasons.push({ k: 'same' }); else if (same === 1) reasons.push({ k: 'subject' });
      if (knows) reasons.push({ k: 'knows' });
      reasons.push({ k: 'ledger', n: ctx.ledger && ctx.ledger[t] ? ctx.ledger[t].term || 0 : 0, rate: Math.round(r * 10) / 10, avg: Math.round(avg * 10) / 10 });
      reasons.push({ k: 'today', n: today });
      reasons.push({ k: nextFree ? 'freeNext' : 'free' });
      if (longRun) reasons.push({ k: 'run', n: run });
      out.push({ t: t, name: T.name, keys: [-same, -knows, Math.round(r * 1000), week, today, longRun], reasons: reasons });
    });
    out.sort(function (a, b) { for (var i = 0; i < a.keys.length; i++) if (a.keys[i] !== b.keys[i]) return a.keys[i] - b.keys[i]; return a.t < b.t ? -1 : a.t > b.t ? 1 : 0; });
    return out;
  }
  /* Substitute ledger: count cover periods per teacher across the stored days (term and the given week). */
  function ledger(days, from, weekFrom) {
    var o = {};
    (days || []).forEach(function (day) {
      if (from && day.id < from) return;
      (day.subs || []).forEach(function (s) { if (!s.sub) return; var e = o[s.sub] = o[s.sub] || { term: 0, week: 0 }; e.term++; if (weekFrom && day.id >= weekFrom) e.week++; });
    });
    return o;
  }
  function fairness(ctx) {
    var X = prep(ctx), rows = (ctx.teachers || []).filter(function (t) { return (X.load[t.id] || 0) > 0; }).map(function (t) { var l = ctx.ledger && ctx.ledger[t.id] ? ctx.ledger[t.id].term || 0 : 0; return { t: t.id, name: t.name, subs: l, load: X.load[t.id] || 0, rate: Math.round(rate(ctx, t.id) * 100) / 100 }; });
    var rs = rows.map(function (r) { return r.rate; }), med = median(rs), max = rs.length ? Math.max.apply(null, rs) : 0, min = rs.length ? Math.min.apply(null, rs) : 0;
    rows.forEach(function (r) { r.heavy = med > 0 && r.rate > 2 * med; });
    return { rows: rows, median: Math.round(med * 100) / 100, spread: Math.round((max - min) * 100) / 100, heavy: rows.filter(function (r) { return r.heavy; }) };
  }

  /* Duties: [{ id, kind, place, d, p | b }] (p = during period p; b = the break after period b). Returns assignments
     { dutyId: staffId } by fewest duties per free period, never during the teacher's own lesson or unavailability. */
  function fillDuties(duties, teachers, lessons, placements, P, D, keep) {
    var L = {}, busy = {}, free = {}, count = {}, out = {};
    (lessons || []).forEach(function (l) { L[l.id] = l; });
    (placements || []).forEach(function (pl) { var l = L[pl.l]; if (!l) return; for (var q = 0; q < (l.length || 1); q++) (l.staff || []).forEach(function (t) { busy[t + '|' + pl.d + '|' + (pl.p + q)] = 1; }); });
    var pool = (teachers || []).filter(function (t) { return !t.roles || !t.roles.length || t.roles.indexOf('teacher') > -1; });
    pool.forEach(function (t) { var f = 0; for (var d = 0; d < D; d++) for (var p = 0; p < P; p++) if (!busy[t.id + '|' + d + '|' + p] && (t.unavail || []).indexOf(d + '-' + p) < 0) f++; free[t.id] = f; count[t.id] = 0; });
    Object.keys(keep || {}).forEach(function (id) { if (count[keep[id]] != null) { count[keep[id]]++; out[id] = keep[id]; } });
    var taken = {};
    Object.keys(out).forEach(function (id) { var du = duties.filter(function (x) { return x.id === id; })[0]; if (du) taken[out[id] + '|' + du.d + '|' + (du.p != null ? 'p' + du.p : 'b' + du.b)] = 1; });
    duties.slice().sort(function (a, b) { return a.d - b.d || (a.p != null ? a.p : a.b + 0.5) - (b.p != null ? b.p : b.b + 0.5) || (a.id < b.id ? -1 : 1); }).forEach(function (du) {
      if (out[du.id]) return;
      var best = null, bs = 1e9;
      pool.forEach(function (t) {
        var when = du.p != null ? 'p' + du.p : 'b' + du.b;
        if (taken[t.id + '|' + du.d + '|' + when]) return;
        if (du.p != null && (busy[t.id + '|' + du.d + '|' + du.p] || (t.unavail || []).indexOf(du.d + '-' + du.p) > -1)) return;
        if (du.b != null) {
          /* at school around the break: not unavailable on both sides of it */
          var u = t.unavail || []; if (u.indexOf(du.d + '-' + du.b) > -1 && u.indexOf(du.d + '-' + (du.b + 1)) > -1) return;
        }
        var s = (count[t.id] + 1) / (free[t.id] + 1);
        if (s < bs - 1e-12 || (Math.abs(s - bs) < 1e-12 && best && t.id < best.id)) { bs = s; best = t; }
      });
      if (best) { out[du.id] = best.id; count[best.id]++; taken[best.id + '|' + du.d + '|' + (du.p != null ? 'p' + du.p : 'b' + du.b)] = 1; }
    });
    return out;
  }

  /* ---------- the live board, layer 1 ---------- */
  /* bells: [{ n (period index) | null, start: 'HH:MM', end: 'HH:MM', kind: 'lesson'|'break'|'assembly' }]
     Returns { cur: period index or -1, inBreak: bool, next: period index or -1, label } for a minute of the day. */
  function toMin(hm) { var m = /^(\d{1,2}):(\d{2})/.exec(String(hm || '')); return m ? +m[1] * 60 + +m[2] : -1; }
  function nowSlot(bells, minute) {
    var cur = -1, next = -1, inBreak = false, before = true, after = true, lessons = (bells || []).filter(function (b) { return b.kind === 'lesson'; });
    (bells || []).forEach(function (b) {
      var s = toMin(b.start), e = toMin(b.end); if (s < 0 || e < 0) return;
      if (minute >= s) before = false; if (minute < e) after = false;
      if (minute >= s && minute < e) { if (b.kind === 'lesson') cur = b.n; else inBreak = true; }
    });
    for (var i = 0; i < lessons.length; i++) if (toMin(lessons[i].start) > minute) { next = lessons[i].n; break; }
    if (cur > -1) { next = -1; for (i = 0; i < lessons.length; i++) if (lessons[i].n > cur) { next = lessons[i].n; break; } }
    return { cur: cur, next: next, inBreak: inBreak, before: before, after: after };
  }
  function endOf(bells, p) { var e = ''; (bells || []).forEach(function (b) { if (b.kind === 'lesson' && b.n === p) e = b.end; }); return e; }
  /* status of each person at period p: teaching | sub | duty | meeting | free | absent | off */
  function statusAt(ctx, t, p) {
    var X = prep(ctx), T = (ctx.teachers || []).filter(function (x) { return x.id === t; })[0] || {};
    if (p < 0) return { st: 'none' };
    if (absentAt(ctx, t, p)) {
      var cov = [];
      (X.teach[t + '|' + ctx.d + '|' + p] || []).forEach(function (x) { var c = coverOf(ctx, p, x.l.id, x.k); cov.push({ cls: x.l.cls, sub: c ? c.sub : null }); });
      return { st: 'absent', cover: cov };
    }
    var sub = (ctx.subs || []).filter(function (x) { return x.sub === t && x.p === p; })[0];
    if (sub) { var sl = X.L[sub.l]; return { st: 'sub', cls: sl ? sl.cls : '', subj: sl ? sl.subj : '', for: sub.absent, room: sub.room || null }; }
    var tl = X.teach[t + '|' + ctx.d + '|' + p];
    if (tl && tl.length) return { st: 'teaching', cls: tl[0].l.cls, subj: tl[0].l.subj, room: tl[0].r, l: tl[0].l.id, k: tl[0].k };
    var du = (ctx.duties || []).filter(function (x) { return x.staff === t && x.p === p; })[0];
    if (du) return { st: 'duty', kind: du.kind, place: du.place };
    var mt = (ctx.meetings || []).filter(function (m) { return (m.who || []).indexOf(t) > -1 && p >= m.from && p <= (m.to == null ? m.from : m.to); })[0];
    if (mt) return { st: 'meeting', title: mt.title, place: mt.place };
    if ((T.unavail || []).indexOf(ctx.d + '-' + p) > -1) return { st: 'off' };
    /* a teacher with no lesson at all today is outside their day (part-time, other school) */
    var any = false; for (var q = 0; q < ctx.P; q++) if ((X.teach[t + '|' + ctx.d + '|' + q] || []).length) any = true;
    if (!any && !(ctx.subs || []).some(function (x) { return x.sub === t; }) && !(ctx.duties || []).some(function (x) { return x.staff === t; })) return { st: 'off' };
    return { st: 'free' };
  }
  /* The board for a moment: { now:{...}, people:[{t,name,now,next}], counts:{...}, gaps:[by period] } */
  function board(ctx, bells, minute) {
    var ns = nowSlot(bells, minute), p = ns.cur, nx = ns.cur > -1 ? ns.next : ns.next;
    var people = (ctx.teachers || []).map(function (T) { return { t: T.id, name: T.name, now: statusAt(ctx, T.id, p), next: nx > -1 ? statusAt(ctx, T.id, nx) : { st: 'none' } }; });
    var counts = { teaching: 0, sub: 0, duty: 0, meeting: 0, free: 0, absent: 0, off: 0 };
    people.forEach(function (x) { if (counts[x.now.st] != null) counts[x.now.st]++; });
    var g = gaps(ctx), byP = {}; g.forEach(function (x) { if (x.open) byP[x.p] = (byP[x.p] || 0) + 1; });
    counts.gaps = p > -1 ? (byP[p] || 0) : 0;
    return { slot: ns, p: p, next: nx, until: p > -1 ? endOf(bells, p) : '', people: people, counts: counts, gapsByPeriod: byP, gaps: g };
  }
  /* A person's day as rows of blocks (timeline) */
  function timeline(ctx, t) { var out = []; for (var p = 0; p < ctx.P; p++) out.push(statusAt(ctx, t, p)); return out; }

  var API = { gaps: gaps, candidates: candidates, ledger: ledger, fairness: fairness, fillDuties: fillDuties, nowSlot: nowSlot, statusAt: statusAt, board: board, timeline: timeline, toMin: toMin, median: median };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.HubSchoolsSubs = API;
})(typeof self !== 'undefined' ? self : this);
