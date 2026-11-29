/* Runs the timetable solver off the main thread. Messages in: { M, opts }. Out: { type: 'progress' | 'best' | 'done' | 'error', ... }.
   The page stops a run by terminating this worker; the last 'best' snapshot is what "cancel" keeps. */
/* global importScripts, HubSchoolsTT */
importScripts('schools-tt.js');
self.onmessage = function (e) {
  var d = e.data || {}, last = 0;
  try {
    var pre = HubSchoolsTT.precheck(d.M);
    if (pre.length) { self.postMessage({ type: 'done', pre: pre }); return; }
    var opts = d.opts || {};
    opts.progress = function (p) { var now = Date.now(); if (now - last > 150 || p.phase === 'done') { last = now; self.postMessage({ type: 'progress', p: p }); } };
    opts.onBest = function (pl, soft) { self.postMessage({ type: 'best', placements: pl, soft: soft }); };
    if (opts.budget) opts.until = Date.now() + opts.budget;
    var r = HubSchoolsTT.solve(d.M, opts);
    self.postMessage({ type: 'done', result: r });
  } catch (err) { self.postMessage({ type: 'error', message: String(err && err.message || err) }); }
};
