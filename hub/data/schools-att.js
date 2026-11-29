/* OSOM for schools: attendance rules and patterns. Pure (module.exports for Node).
   Marks are stored per class per day, exceptions only: m = { studentId: 'A' } in day mode, or a string with one
   character per period ('.' present, A absent, L late, E excused, O left early) in period mode; x = { studentId:
   excuse type } for a whole day excused by student affairs. Rules count actual school days only: weekends,
   holidays and closures neither count nor break a run; an excused day breaks a run of unexcused days and is not
   counted. Output is facts against each rule (the count, the limit, what is left, the date at the current pace),
   never a risk score. */
(function (root) {
  'use strict';
  function iso(d) { return d.toISOString().slice(0, 10); }
  function parse(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null; }
  function addDays(s, n) { var d = parse(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); }
  function weekday(s) { var d = parse(s); return d ? d.getUTCDay() : -1; }

  /* cal: { start, end, days: [weekdays], closed: [{ from, to, kind: 'holiday'|'closure', name }] } */
  function isSchoolDay(cal, s) {
    if (!cal || !s || s < cal.start || s > cal.end) return false;
    if ((cal.days || []).indexOf(weekday(s)) < 0) return false;
    return !(cal.closed || []).some(function (c) { return s >= c.from && s <= (c.to || c.from); });
  }
  function schoolDays(cal, from, to) {
    var out = [], s = from < cal.start ? cal.start : from, end = to > cal.end ? cal.end : to, guard = 0;
    while (s <= end && guard++ < 1000) { if (isSchoolDay(cal, s)) out.push(s); s = addDays(s, 1); }
    return out;
  }
  function nextSchoolDays(cal, after, n) { var out = [], s = after, guard = 0; while (out.length < n && guard++ < 800) { s = addDays(s, 1); if (s > cal.end) break; if (isSchoolDay(cal, s)) out.push(s); } return out; }

  /* index: { sid: { date: { code, excused, periods } } } from the class-day records */
  function index(atts) {
    var ix = {};
    (atts || []).forEach(function (r) {
      Object.keys(r.m || {}).forEach(function (sid) { (ix[sid] = ix[sid] || {})[r.date] = { v: r.m[sid], mode: r.mode }; });
      Object.keys(r.x || {}).forEach(function (sid) { var e = (ix[sid] = ix[sid] || {})[r.date] = (ix[sid] || {})[r.date] || { v: '', mode: r.mode }; e.excused = r.x[sid]; });
    });
    return ix;
  }
  /* A day's state for one student: 'A' absent all day, 'E' excused all day, 'L' late, 'O' left early, 'P' part of the
     day absent (period mode), '' present. */
  function dayState(e) {
    if (!e) return '';
    if (e.excused) return 'E';
    var v = String(e.v || '');
    if (!v) return '';
    if (v.length === 1) return v === '.' ? '' : v;
    var a = 0, ex = 0, l = 0, o = 0, rec = 0;
    for (var i = 0; i < v.length; i++) { var c = v[i]; if (c === ' ' || c === '-') continue; rec++; if (c === 'A') a++; else if (c === 'E') ex++; else if (c === 'L') l++; else if (c === 'O') o++; }
    if (rec && a + ex === rec) return a ? 'A' : 'E';
    if (a) return 'P'; if (l) return 'L'; if (o) return 'O'; return '';
  }

  /* rules: { consec: 15, separate: 30, pct: 85, pctCountsExcused: true } — any of them 0 or empty is off. */
  function check(cal, student, ix, upTo, rules) {
    var from = student.since && student.since > cal.start ? student.since : cal.start, to = student.until && student.until < upTo ? student.until : upTo;
    var days = to >= from ? schoolDays(cal, from, to) : [], e = ix[student.id] || {}, run = 0, maxRun = 0, metOn = '', unex = 0, absent = 0, excused = 0, runStart = '';
    days.forEach(function (d) {
      var s = dayState(e[d]);
      if (s === 'A') { if (!run) runStart = d; run++; unex++; absent++; if (run > maxRun) maxRun = run; if (rules.consec && run === rules.consec && !metOn) metOn = d; }
      else { if (s === 'E') { excused++; absent++; } run = 0; }
    });
    var elapsed = days.length, out = { sid: student.id, days: elapsed, absent: absent, unexcused: unex, excused: excused, rules: [] };
    var left = [];
    if (rules.consec) {
      var met = maxRun >= rules.consec, l = met ? 0 : rules.consec - run, date = '';
      if (!met && run > 0) { var nx = nextSchoolDays(cal, to, l); date = nx.length === l ? nx[l - 1] : ''; }
      out.rules.push({ k: 'consec', n: run, max: maxRun, limit: rules.consec, left: l, met: met, metOn: metOn, date: date, since: run ? runStart : '' });
      if (run > 0 || met) left.push(l);
    }
    if (rules.separate) {
      var met2 = unex >= rules.separate, l2 = met2 ? 0 : rules.separate - unex, date2 = '';
      if (!met2 && unex > 0) { var need = Math.ceil(l2 / (unex / elapsed)), nx2 = nextSchoolDays(cal, to, need); date2 = nx2.length === need ? nx2[need - 1] : ''; }
      out.rules.push({ k: 'separate', n: unex, limit: rules.separate, left: l2, met: met2, date: date2 });
      if (unex > 0) left.push(l2);
    }
    if (rules.pct) {
      var total = schoolDays(cal, from, student.until && student.until < cal.end ? student.until : cal.end).length;
      var counted = rules.pctCountsExcused === false ? unex : absent, allowed = Math.floor(total * (1 - rules.pct / 100) + 1e-9);
      var l3 = allowed - counted, met3 = l3 < 0, date3 = '', value = elapsed ? Math.round((elapsed - counted) / elapsed * 1000) / 10 : 100;
      if (!met3 && counted > 0) { var need3 = Math.ceil((l3 + 1) / (counted / elapsed)), nx3 = nextSchoolDays(cal, to, need3); date3 = nx3.length === need3 ? nx3[need3 - 1] : ''; }
      out.rules.push({ k: 'pct', value: value, limit: rules.pct, allowed: allowed, n: counted, left: Math.max(0, l3), met: met3, date: date3, total: total });
      if (counted > 0) left.push(Math.max(0, l3));
    }
    out.left = left.length ? Math.min.apply(null, left) : null;
    return out;
  }
  /* Students near a rule, fewest days left first. */
  function near(results, within) { return results.filter(function (r) { return r.left != null && r.left <= (within == null ? 5 : within); }).sort(function (a, b) { return a.left - b.left || (a.sid < b.sid ? -1 : 1); }); }

  /* ---------- patterns ---------- */
  /* heat: weekday x period counts of A and L for the given class-day records. P periods. */
  function heat(atts, P) {
    var g = {};
    (atts || []).forEach(function (r) {
      var wd = weekday(r.date);
      Object.keys(r.m || {}).forEach(function (sid) {
        var v = String(r.m[sid] || '');
        if (v.length === 1) { if (v === 'A' || v === 'L') for (var p = 0; p < (v === 'L' ? 1 : P); p++) bump(wd, p, v); return; }
        for (var i = 0; i < v.length && i < P; i++) if (v[i] === 'A' || v[i] === 'L') bump(wd, i, v[i]);
      });
    });
    function bump(wd, p, c) { var k = wd + '|' + p; var e = g[k] = g[k] || { A: 0, L: 0 }; e[c]++; }
    return g;
  }
  /* by subject (period mode): which subject was on at each marked period, from the timetable for that class */
  function bySubject(atts, subjAt) {
    var o = {};
    (atts || []).forEach(function (r) {
      if (r.mode !== 'period') return;
      var wd = weekday(r.date);
      Object.keys(r.m || {}).forEach(function (sid) { var v = String(r.m[sid] || ''); for (var i = 0; i < v.length; i++) if (v[i] === 'A' || v[i] === 'L') { var s = subjAt(r.cls, wd, i); if (!s) continue; var e = o[s] = o[s] || { A: 0, L: 0 }; e[v[i]]++; } });
    });
    return o;
  }
  /* incidents for one student, for the pattern explorer engine (HubCasesEngine.patterns): { d, t, act, p, b } */
  function incidents(atts, sid, info) {
    var out = [];
    (atts || []).forEach(function (r) {
      var v = String((r.m || {})[sid] || ''); if (!v) return;
      if (v.length === 1) { if (v === 'A' || v === 'L') out.push({ d: r.date, t: info.start(r.cls, r.date, 0), act: '', p: '', b: v === 'A' ? 'absent' : 'late' }); return; }
      for (var i = 0; i < v.length; i++) if (v[i] === 'A' || v[i] === 'L') out.push({ d: r.date, t: info.start(r.cls, r.date, i), act: info.subject(r.cls, r.date, i) || '', p: info.room(r.cls, r.date, i) || '', b: v[i] === 'A' ? 'absent' : 'late' });
    });
    return out;
  }
  /* rate for a set of records: present periods (late counts as present) / marked periods; excused separately */
  function rate(atts, roster, P) {
    var present = 0, total = 0, excused = 0;
    (atts || []).forEach(function (r) {
      var ids = roster(r.cls) || [], per = r.mode === 'period' ? P : 1;
      ids.forEach(function (sid) {
        var v = String((r.m || {})[sid] || ''), ex = r.x && r.x[sid];
        for (var i = 0; i < per; i++) { var c = ex ? 'E' : v.length === 1 ? v : (v[i] || '.'); total++; if (c === 'E') excused++; else if (c !== 'A') present++; }
      });
    });
    return { present: present, total: total, excused: excused, rate: total ? present / total : null };
  }

  var API = { isSchoolDay: isSchoolDay, schoolDays: schoolDays, nextSchoolDays: nextSchoolDays, index: index, dayState: dayState, check: check, near: near, heat: heat, bySubject: bySubject, incidents: incidents, rate: rate, addDays: addDays, weekday: weekday };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.HubSchoolsAtt = API;
})(typeof self !== 'undefined' ? self : this);
