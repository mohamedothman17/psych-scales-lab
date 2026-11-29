/* Shared progress and analysis charts for the hub. Inline SVG or HTML, no dependencies, CSP-safe (presentation
   attributes and classes only). Every chart ships a text summary (aria-label) and a "show as table" view, and draws only
   the numbers it is given: callers pass stored data, never estimates. Colours come from hub.css (.hc-k1 to .hc-k5 for
   categories, brand for progress, gold for "you are here"). Direction follows the page: time runs right to left in Arabic. */
(function () {
  'use strict';
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function t(k, v) { return window.HubI18n ? window.HubI18n.t(k, v) : k; }
  function rtl() { return (document.documentElement.getAttribute('dir') || 'rtl') === 'rtl'; }
  function f1(n) { return Math.round(n * 10) / 10; }
  function day(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5 : NaN; }
  function fmt(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? m[3] + '/' + m[2] + '/' + m[1] : esc(iso); }
  function dmy(iso) { return '<bdi class="num" dir="ltr">' + fmt(iso) + '</bdi>'; }

  /* A data table behind a disclosure: the text alternative for every chart. */
  function table(caption, head, rows) {
    return '<details class="hc-tab"><summary>' + esc(t('c.table')) + '</summary><table><caption class="sr">' + esc(caption) + '</caption><thead><tr>' +
      head.map(function (h) { return '<th scope="col">' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return i ? '<td>' + c + '</td>' : '<th scope="row">' + c + '</th>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></details>';
  }

  /* Stage cells: one square per stage. Done = brand fill; the first open stage = gold with an ink outline and a centre
     dot ("you are here"); the rest are outlines. Labels sit under the cells; state is also given in words for readers. */
  function cells(o) {
    var items = o.items || [], here = -1, n = 0, i;
    for (i = 0; i < items.length; i++) { if (items[i].done) n++; else if (here < 0) here = i; }
    var label = o.label || '';
    var h = '<ol class="hc-cells' + (o.compact ? ' compact' : '') + '" aria-label="' + esc(label) + '">';
    items.forEach(function (it, k) {
      var st = it.done ? 'hc-done' : k === here ? 'hc-here' : 'hc-todo';
      var say = it.done ? (o.doneWord || '') : k === here ? (o.hereWord || '') : (o.todoWord || '');
      var inner = '<span class="hc-sq" aria-hidden="true"></span><span class="hc-lab">' + esc(it.label) + '</span>' + (say ? '<span class="sr">: ' + esc(say) + '</span>' : '');
      h += '<li class="hc-cell ' + st + '">' + (it.href ? '<a href="' + esc(it.href) + '">' + inner + '</a>' : inner) + '</li>';
    });
    return h + '</ol>';
  }

  /* Timeline of dated events on one horizontal axis. events: [{d:'YYYY-MM-DD', label, kind:'start'|'done'|'edit'|'here'}].
     Events on the same day stack. The axis spans first to last date (at least 7 days so a single day is not a point). */
  function timeline(o) {
    var ev = (o.events || []).filter(function (e) { return !isNaN(day(e.d)); }).sort(function (a, b) { return day(a.d) - day(b.d); });
    if (!ev.length) return '';
    var d0 = day(ev[0].d), d1 = Math.max(day(ev[ev.length - 1].d), d0 + 1), R = rtl(), summary = ev.map(function (e) { return fmt(e.d) + ': ' + e.label; });
    /* drawn twice: a wide strip and a narrow one; the container picks (see .hc-tl in hub.css) */
    function draw(W, cls, hidden) {
      var pad = 12, stack = {}, marks = '';
      function x(d) { var u = (day(d) - d0) / (d1 - d0); return f1(R ? W - pad - u * (W - 2 * pad) : pad + u * (W - 2 * pad)); }
      ev.forEach(function (e) {
        var s = stack[e.d] = (stack[e.d] || 0) + 1, cx = +x(e.d), cy = 46 - (s - 1) * 14, sz = e.kind === 'here' ? 13 : 11;
        marks += '<rect class="hc-tm ' + (e.kind || 'done') + '" x="' + f1(cx - sz / 2) + '" y="' + f1(cy - sz / 2) + '" width="' + sz + '" height="' + sz + '"><title>' + esc(fmt(e.d) + ' — ' + e.label) + '</title></rect>';
      });
      return '<svg class="hc-time ' + cls + '" viewBox="0 0 ' + W + ' 56"' + (hidden ? ' aria-hidden="true" focusable="false"' : ' role="img" aria-label="' + esc((o.label || '') + '. ' + summary.join('، ')) + '"') + '><line class="hc-axis" x1="' + pad + '" x2="' + (W - pad) + '" y1="46" y2="46"/>' + marks + '</svg>';
    }
    var end = new Date(d1 * 864e5).toISOString().slice(0, 10);
    return '<div class="hc-tl">' + draw(640, 'wide') + draw(320, 'narrow') +
      '<p class="hc-time-ends" aria-hidden="true"><span class="num" dir="ltr">' + fmt(ev[0].d) + '</span><span class="num" dir="ltr">' + fmt(end) + '</span></p></div>' +
      (o.table === false ? '' : table(o.label || '', [t('c.date'), o.what || ''], ev.map(function (e) { return [dmy(e.d), esc(e.label)]; })));
  }

  /* Growth rings: one ring per week from the first recorded week to the last, innermost = first week (a cut trunk).
     Each ring is split into arcs, one per recorded session, coloured by activity. A week with no sessions is a thin
     dashed ring, so gaps stay visible. weeks: [{label, sessions:[{k: categoryIndex 1..5, title}]}] */
  function rings(o) {
    var weeks = o.weeks || [], N = weeks.length;
    if (!N) return '<p class="hc-empty">' + esc(t('c.none')) + '</p>';
    var S = 260, c = S / 2, r0 = 22, maxR = c - 8, band = Math.min(16, (maxR - r0) / N), gap = Math.min(3, band * 0.25), h = '', total = 0;
    weeks.forEach(function (w, i) {
      var rIn = r0 + i * band, rOut = rIn + band - gap, rm = (rIn + rOut) / 2, sw = rOut - rIn, ss = w.sessions || [];
      total += ss.length;
      if (!ss.length) { h += '<circle class="hc-ring-empty" cx="' + c + '" cy="' + c + '" r="' + f1(rm) + '"><title>' + esc(w.label) + ': 0</title></circle>'; return; }
      var n = ss.length, circ = 2 * Math.PI * rm, seg = circ / n, gapLen = n > 1 ? Math.min(3, seg * 0.2) : 0;
      ss.forEach(function (s, j) {
        h += '<circle class="hc-arc hc-k' + (s.k || 1) + '" cx="' + c + '" cy="' + c + '" r="' + f1(rm) + '" stroke-width="' + f1(sw) + '" stroke-dasharray="' + f1(seg - gapLen) + ' ' + f1(circ - seg + gapLen) + '" stroke-dashoffset="' + f1(-j * seg) + '" transform="rotate(-90 ' + c + ' ' + c + ')" data-d="' + (i * 60) + '"><title>' + esc(w.label + ' — ' + (s.title || '')) + '</title></circle>';
      });
    });
    var label = (o.label || '') + '. ' + weeks.map(function (w) { return w.label + ': ' + (w.sessions || []).length; }).join('، ');
    var core = '<circle class="hc-core" cx="' + c + '" cy="' + c + '" r="' + (r0 - 3) + '"/><text class="hc-core-n" x="' + c + '" y="' + (c + 7) + '" text-anchor="middle">' + total + '</text>';
    var legend = (o.keys || []).filter(function (k) { return k.used; }).map(function (k) { return '<li><i class="hc-sw hc-k' + k.k + '" aria-hidden="true"></i>' + esc(k.label) + '</li>'; }).join('');
    return '<figure class="hc-rings"><svg viewBox="0 0 ' + S + ' ' + S + '" role="img" aria-label="' + esc(label) + '">' + h + core + '</svg>' +
      (legend ? '<ul class="hc-legend">' + legend + '</ul>' : '') + (o.caption ? '<figcaption class="hc-cap">' + esc(o.caption) + '</figcaption>' : '') + '</figure>' +
      (o.table === false ? '' : table(o.label || '', [o.weekWord || '', t('c.sessions')].concat((o.keys || []).filter(function (k) { return k.used; }).map(function (k) { return k.label; })),
        weeks.map(function (w) { var row = [esc(w.label), String((w.sessions || []).length)]; (o.keys || []).filter(function (k) { return k.used; }).forEach(function (k) { row.push(String((w.sessions || []).filter(function (s) { return s.k === k.k; }).length)); }); return row; })));
  }

  /* Before and after on one scale (dumbbell): hollow square = before, filled = after, a line between them.
     rows: [{label, before, after, nb, na}] on [min,max]; higherBetter decides the arrow word given by the caller. */
  function dumbbell(o) {
    var rows = (o.rows || []).filter(function (r) { return r.before != null && r.after != null && !isNaN(r.before) && !isNaN(r.after); });
    if (!rows.length) return '<p class="hc-empty">' + esc(o.empty || t('c.none')) + '</p>';
    var W = 400, rowH = 54, top = 34, H = top + rows.length * rowH + 8, L = 14, Rr = 14, R = rtl(), min = o.min, max = o.max;
    function x(v) { var u = (v - min) / (max - min); return f1(R ? W - Rr - u * (W - L - Rr) : L + u * (W - L - Rr)); }
    var h = '', ticks = o.ticks || [min, (min + max) / 2, max];
    ticks.forEach(function (v) { h += '<line class="hc-grid' + (v === 0 ? ' zero' : '') + '" x1="' + x(v) + '" x2="' + x(v) + '" y1="' + (top - 8) + '" y2="' + (H - 6) + '"/><text class="hc-tick" x="' + x(v) + '" y="' + (top - 14) + '" text-anchor="middle">' + (v > 0 ? '+' : '') + v + '</text>'; });
    rows.forEach(function (r, i) {
      var y = top + i * rowH + 32, a = x(r.before), b = x(r.after);
      h += '<text class="hc-rowlab" x="' + (R ? W - Rr : L) + '" y="' + (y - 15) + '" text-anchor="' + (R ? 'end' : 'start') + '">' + esc(r.label) + '</text>' +
        '<line class="hc-dumb" x1="' + a + '" x2="' + b + '" y1="' + y + '" y2="' + y + '"/>' +
        '<rect class="hc-before" x="' + (a - 7) + '" y="' + (y - 7) + '" width="14" height="14"><title>' + esc(o.beforeWord + ': ' + f1(r.before)) + '</title></rect>' +
        '<rect class="hc-after" x="' + (b - 7) + '" y="' + (y - 7) + '" width="14" height="14"><title>' + esc(o.afterWord + ': ' + f1(r.after)) + '</title></rect>';
    });
    var label = (o.label || '') + '. ' + rows.map(function (r) { return r.label + ': ' + f1(r.before) + ' ← ' + f1(r.after); }).join('، ');
    return '<figure class="hc-dumbbell"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(label) + '">' + h + '</svg>' +
      '<ul class="hc-legend"><li><i class="hc-sw hc-before" aria-hidden="true"></i>' + esc(o.beforeWord) + '</li><li><i class="hc-sw hc-after" aria-hidden="true"></i>' + esc(o.afterWord) + '</li></ul></figure>' +
      table(o.label || '', [o.whatWord || '', o.beforeWord, o.afterWord], rows.map(function (r) { return [esc(r.label), '<span class="num">' + f1(r.before) + '</span>' + (r.nb != null ? ' <small>(n=' + r.nb + ')</small>' : ''), '<span class="num">' + f1(r.after) + '</span>' + (r.na != null ? ' <small>(n=' + r.na + ')</small>' : '')]; }));
  }

  /* Weekly bars: count per week, thin marks, value labels on the bars that have one. bars: [{label, n}] */
  function bars(o) {
    var bs = o.bars || []; if (!bs.length) return '<p class="hc-empty">' + esc(t('c.none')) + '</p>';
    var W = 400, H = 170, top = 24, base = 132, L = 8, Rr = 8, R = rtl(), max = Math.max.apply(null, bs.map(function (b) { return b.n; }).concat([1])), step = (W - L - Rr) / bs.length, bw = Math.min(34, step * 0.56), h = '';
    h += '<line class="hc-axis" x1="' + L + '" x2="' + (W - Rr) + '" y1="' + base + '" y2="' + base + '"/>';
    bs.forEach(function (b, i) {
      var cx = R ? W - Rr - (i + 0.5) * step : L + (i + 0.5) * step, bh = b.n ? Math.max(4, (base - top) * b.n / max) : 0;
      if (b.n) h += '<path class="hc-bar' + (b.hi ? ' hi' : '') + '" d="M' + f1(cx - bw / 2) + ' ' + base + 'V' + f1(base - bh + 4) + 'q0 -4 4 -4h' + f1(bw - 8) + 'q4 0 4 4V' + base + 'Z"><title>' + esc(b.label + ': ' + b.n) + '</title></path><text class="hc-val" x="' + f1(cx) + '" y="' + f1(base - bh - 6) + '" text-anchor="middle">' + b.n + '</text>';
      else h += '<rect class="hc-bar-zero" x="' + f1(cx - bw / 2) + '" y="' + (base - 2) + '" width="' + f1(bw) + '" height="2"/>';
      if (b.tick) h += '<text class="hc-tick" x="' + f1(cx) + '" y="' + (base + 20) + '" text-anchor="middle">' + esc(b.tick) + '</text>';
    });
    return '<svg class="hc-bars" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc((o.label || '') + '. ' + bs.map(function (b) { return b.label + ': ' + b.n; }).join('، ')) + '">' + h + '</svg>' +
      table(o.label || '', [o.whatWord || '', o.valueWord || ''], bs.map(function (b) { return [esc(b.label), String(b.n)]; }));
  }

  /* Monday-based week index from a date, for grouping sessions into weeks. */
  function weekOf(iso) { var d = day(iso); if (isNaN(d)) return NaN; return Math.floor((d + 3) / 7); }
  function weekStart(w) { var d = new Date((w * 7 - 3) * 864e5); return d.toISOString().slice(0, 10); }

  window.HubCharts = { cells: cells, timeline: timeline, rings: rings, dumbbell: dumbbell, bars: bars, table: table, weekOf: weekOf, weekStart: weekStart, day: day, fmt: fmt };
})();
