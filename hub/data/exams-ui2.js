/* Exam studio, second part: parallel versions, printing (paper, bubble answer sheet with QR, lined essay pages, keys),
   exports (Moodle GIFT, CSV), entering answers, item analysis, per-student reports and the item bank.
   Shares helpers with mod-exams.js through window.HubExams. */
(function () {
  'use strict';
  var X = window.HubExams, H = X.H, C = window.HubExamsCore, esc = H.esc, $ = H.$, $$ = H.$$, ic = H.ic;
  var t = X.t, tt = X.tt, num = X.num, fx = X.fx, nb = X.nb, pc = X.pc, note = X.note;

  /* ---------- versions: frozen once answers are entered, so scoring always matches what students saw ---------- */
  function versions(ex) { return ex.frozen && ex.frozen.versions ? ex.frozen.versions : C.makeVersions(ex.items, ex.ver.n, ex.ver.seed, ex.ver); }
  X.versions = versions;
  function byId(ex) { var o = {}; ex.items.forEach(function (it) { o[it.id] = it; }); return o; }
  function letters(lang) { return lang === 'en' ? C.EN_LET : C.AR_LET; }
  function P(ex, k, v) { var L = ex.meta.lang === 'en' ? 'en' : 'ar', s = (X.PAPER[L] || X.PAPER.ar)[k]; return s == null ? k : String(s).replace(/\{(\w+)\}/g, function (m, q) { return v && v[q] != null ? v[q] : m; }); }
  function vLabel(ex, v) { return ex.meta.lang === 'en' ? v : { A: 'أ', B: 'ب', C: 'ج', D: 'د' }[v]; }

  /* ---------- 6. versions, printing and exports ---------- */
  X.printStep = function (pane, ex) {
    if (!ex.items.length) { pane.innerHTML = X.head('print') + '<div class="mexams-empty">' + X.sheetArt('mexams-empty-art') + '<div><p class="mexams-empty-t">' + tt('rev.empty') + '</p><p><a class="btn primary" href="#exams/' + esc(ex.id) + '/assemble">' + tt('st.assemble') + '</a></p></div></div>'; return; }
    var V = versions(ex), vv = ex.ver, frozen = !!ex.frozen, notRev = ex.items.filter(function (it) { return !it.review; }).length, S = X.stu(ex.id);
    var h = X.head('print') + (notRev ? note('warn', esc(t('print.unreviewed', { n: notRev })) + ' <a href="#exams/' + esc(ex.id) + '/review">' + tt('st.review') + '</a>') : '') + (frozen ? note('warn', tt('frozen.print')) : '');
    h += '<div class="mexams-printgrid"><section class="mexams-card" aria-labelledby="pv-h"><h3 id="pv-h">' + tt('ver.h') + '</h3><div class="mexams-grid two">' +
      X.pick('v-n', t('ver.n'), [1, 2, 3, 4].map(function (n) { return [String(n), String(n)]; }), String(vv.n), { k: 'n' }) + '</div>' +
      ['shuffleQ', 'shuffleO', 'newNumbers', 'sheet'].map(function (k) { return '<label class="check"><input type="checkbox" data-k="' + k + '"' + (vv[k] !== false ? ' checked' : '') + (frozen && k !== 'sheet' ? ' disabled' : '') + '><span>' + tt('ver.' + k) + '</span></label>'; }).join('') +
      '<p class="row"><button class="btn" type="button" id="v-reseed"' + (frozen ? ' disabled' : '') + '>' + tt('ver.reseed') + '</button></p></section>' +
      '<section class="mexams-card" aria-labelledby="pp-h"><h3 id="pp-h">' + tt('print.h') + '</h3><p class="small muted">' + tt('print.say') + '</p><div class="mexams-printbtns">' +
      ['paper', 'sheet', 'essay', 'key'].map(function (w) { return '<div class="mexams-pb"><strong>' + tt('pw.' + w) + '</strong><span class="row">' + V.map(function (v) { return '<a class="btn" href="#exams/' + esc(ex.id) + '/print-' + w + '-' + v.v + '">' + ic('print') + esc(t('ver.label', { v: v.v })) + '</a>'; }).join('') + '</span></div>'; }).join('') +
      '</div><p class="row"><a class="btn primary" href="#exams/' + esc(ex.id) + '/print-all-all">' + ic('print') + tt('pw.all') + '</a></p></section>' +
      '<section class="mexams-card" aria-labelledby="pr-h"><h3 id="pr-h">' + tt('roster.h') + '</h3>' + (X.dataMode() === 'ask' ? X.consentCard() : '<p class="small muted">' + tt(X.mk('roster.say')) + '</p><label class="sr" for="roster">' + tt('roster.h') + '</label><textarea id="roster" rows="5" dir="ltr" placeholder="20231001, …">' + esc((S.roster || []).map(function (r) { return r.no + (r.name ? ', ' + r.name : ''); }).join('\n')) + '</textarea><p class="small muted" id="roster-n"></p>' + X.syncLine()) + '</section>' +
      '<section class="mexams-card" aria-labelledby="px-h"><h3 id="px-h">' + tt('export.h') + '</h3><p class="small muted">' + tt('export.say') + '</p><div class="row mexams-exp">' +
      V.map(function (v) { return '<button class="btn" type="button" data-gift="' + v.v + '">' + ic('download') + esc(t('export.gift', { v: v.v })) + '</button>'; }).join('') +
      '<button class="btn" type="button" id="x-csv">' + ic('download') + tt('export.csv') + '</button><button class="btn" type="button" id="x-tpl">' + ic('download') + tt('export.tpl') + '</button><button class="btn" type="button" id="x-json">' + ic('download') + tt('export.json') + '</button></div></section></div>';
    /* key preview and position balance per version */
    var rowsV = V.map(function (v) { return C.keyRows(ex.items, v); });
    h += '<section class="mexams-card wide" aria-labelledby="pk-h"><h3 id="pk-h">' + tt('keys.h') + '</h3><div class="tablewrap mexams-tw"><table class="mexams-keys"><thead><tr><th scope="col">#</th><th scope="col">' + tt('format') + '</th>' + V.map(function (v) { return '<th scope="col">' + esc(t('ver.label', { v: v.v })) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rowsV[0].map(function (r, i) { return '<tr><th scope="row" class="num">' + r.no + '</th><td>' + esc(X.typeName(r.type)) + '</td>' + rowsV.map(function (rs) { var k = rs[i]; return '<td class="num" dir="ltr">' + esc(keyShow(ex, k)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    h += '<ul class="mexams-flags">' + V.map(function (v, i) { return C.qualityExam(ex.items, rowsV[i], 0, ex.meta.lang).filter(function (f) { return /^positions|^runs|^tf-balance/.test(f.code); }).map(function (f) { return '<li class="lv-' + f.lvl + '">' + ic(f.lvl === 'ok' ? 'check' : 'clock') + '<span><b>' + esc(t('ver.label', { v: v.v })) + ':</b> ' + esc(X.flagText(f, ex)) + '</span></li>'; }).join(''); }).join('') + '</ul></section>';
    pane.innerHTML = h;
    X.bind($('.mexams-printgrid', pane), ex, function (k, v) { if (k === 'n') vv.n = +v; else vv[k] = !!v; X.editor($('#main'), ex, 'print'); });
    $('#v-reseed', pane).addEventListener('click', function () { vv.seed = 1 + Math.floor(Math.random() * 1e6); X.touch(ex); X.editor($('#main'), ex, 'print'); H.toast(t('t.reseeded')); });
    var ro = $('#roster', pane);
    function rosterN() { var r = parseRoster(ro.value); $('#roster-n', pane).textContent = r.length ? t('roster.n', { n: r.length }) : ''; return r; }
    if (ro) { ro.addEventListener('input', function () { var s = X.stu(ex.id); s.roster = rosterN(); X.stuSave(ex.id, s); }); rosterN(); }
    X.bindConsent(pane, function () { X.editor($('#main'), ex, 'print'); });
    $$('[data-gift]', pane).forEach(function (b) { b.addEventListener('click', function () { var v = V.filter(function (x) { return x.v === b.getAttribute('data-gift'); })[0]; X.download(X.fileName(ex, 'moodle-gift-' + v.v, 'txt'), C.gift(ex.items, v, ex.meta)); done(ex); }); });
    $('#x-csv', pane).addEventListener('click', function () { X.download(X.fileName(ex, 'items-keys', 'csv'), itemsCsv(ex, V), 'text/csv'); done(ex); });
    $('#x-tpl', pane).addEventListener('click', function () { X.download(X.fileName(ex, 'answers-template', 'csv'), C.csv([csvHead(ex, V)]), 'text/csv'); });
    $('#x-json', pane).addEventListener('click', function () { var c = X.clone(ex); X.download(X.fileName(ex, 'exam-backup', 'json'), JSON.stringify({ osomExam: 1, exam: c }, null, 1), 'application/json'); });
  };
  function done(ex) { if (!ex.done.print) { ex.done.print = true; X.touch(ex); } }
  function keyShow(ex, k) {
    if (k.type === 'mcq' || k.type === 'case') return k.key + (ex.meta.lang === 'ar' ? ' (' + C.AR_LET[k.keyIndex] + ')' : '');
    if (k.type === 'tf') return ex.meta.lang === 'ar' ? (k.tf ? '✓' : '✗') : k.key;
    if (k.type === 'stat') return fx(k.key) + ' ± ' + k.tol;
    if (k.type === 'essay') return '—';
    return String(k.key || '').slice(0, 28);
  }
  function parseRoster(s) {
    return String(s || '').split('\n').map(function (l) { var p = l.split(/[,،\t;]/); return { no: String(p[0] || '').replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/\s/g, ''), name: (p.slice(1).join(' ') || '').trim() }; }).filter(function (r) { return /^[0-9A-Za-z-]{1,16}$/.test(r.no); });
  }
  function itemsCsv(ex, V) {
    var rows = [['version', 'no', 'item_id', 'format', 'topic', 'bloom_level', 'marks', 'p', 'p_source', 'stem', 'options', 'key']], by = byId(ex), bank = X.D().bank;
    V.forEach(function (v) {
      C.keyRows(ex.items, v).forEach(function (r) {
        var it = C.view(by[r.id], v), p = C.pOf(by[r.id], bank[C.bankKey(by[r.id])]);
        rows.push([v.v, r.no, r.id, r.type, X.topicName(ex, it.topic), it.bloom, it.marks, fx(p.p), p.src === 'bank' ? 'item bank (n=' + p.n + ')' : p.src === 'over' ? 'lecturer' : 'estimate', (it.vignette ? it.vignette + ' ' : '') + it.stem, (it.options || it.right || []).map(function (o, i) { return C.EN_LET[i] + ') ' + o; }).join(' | '), r.type === 'essay' ? 'rubric' : keyShow(ex, r)]);
      });
    });
    return C.csv(rows);
  }
  function csvHead(ex, V) {
    var head = ['student_no', 'name', 'version'], n = V[0].order.length, by = byId(ex);
    for (var i = 1; i <= n; i++) head.push('Q' + i);
    V[0].order.forEach(function (id, i) { var it = by[id]; if (it.type === 'essay') { if (it.rubric && it.rubric.mode !== 'holistic') it.rubric.criteria.forEach(function (c, k) { head.push('E' + (i + 1) + '_C' + (k + 1)); }); } });
    return head;
  }
  /* note: essay columns follow version A's numbering of essay items; essays keep their place in every version (last section) */

  /* ---------- QR (exam id + version + student number + page) ---------- */
  function qrReady(fn) { if (window.qrcode) return fn(); X.script('data/exams-qr.js', fn); }
  function payload(ex, v, no, page) { return 'OSOM-EX1|' + ex.id + '|' + v + '|' + (no || '-') + '|' + page; }
  function qrSvg(text) {
    var q = window.qrcode(0, 'M'); q.addData(text); q.make();
    var n = q.getModuleCount(), d = '';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + c + ' ' + r + 'h1v1h-1z';
    return '<svg class="mexams-qr" viewBox="-3 -3 ' + (n + 6) + ' ' + (n + 6) + '" shape-rendering="crispEdges" role="img" aria-label="' + esc('QR: ' + text) + '"><rect class="qr-bg" x="-3" y="-3" width="' + (n + 6) + '" height="' + (n + 6) + '"/><path class="qr-m" d="' + d + '"/></svg>';
  }
  X.qrSvg = qrSvg; X.qrReady = qrReady; X.payload = payload;
  var CORNERS = '<i class="ps-c c1" aria-hidden="true"></i><i class="ps-c c2" aria-hidden="true"></i><i class="ps-c c3" aria-hidden="true"></i><i class="ps-c c4" aria-hidden="true"></i>';

  /* ---------- the print view ---------- */
  X.printView = function (main, ex, b) {
    var m = /^print-(paper|sheet|essay|key|all|reports)-(A|B|C|D|all)$/.exec(b);
    if (!m || !ex.items.length) { H.go('#exams/' + ex.id + '/print'); return; }
    var what = m[1], V = versions(ex), want = m[2] === 'all' ? V : V.filter(function (v) { return v.v === m[2]; });
    if (!want.length) want = V.slice(0, 1);
    main.innerHTML = '<p role="status" class="lead">' + tt('loading') + '</p>';
    qrReady(function () {
      var L = ex.meta.lang === 'en' ? 'en' : 'ar', h = '';
      var tool = '<div class="mexams-ptool"><a class="btn" href="#exams/' + esc(ex.id) + '/' + (what === 'reports' ? 'analysis' : 'print') + '">' + ic('back') + tt('back.step') + '</a>' +
        '<label><span class="sr">' + tt('print.what') + '</span><select id="pt-what">' + H.opts(['paper', 'sheet', 'essay', 'key', 'all', 'reports'].map(function (w) { return [w, t('pw.' + w)]; }), what) + '</select></label>' +
        '<label><span class="sr">' + tt('ver.h') + '</span><select id="pt-ver">' + H.opts([['all', t('ver.all')]].concat(V.map(function (v) { return [v.v, t('ver.label', { v: v.v })]; })), m[2]) + '</select></label>' +
        '<button class="btn primary" type="button" id="pt-print">' + ic('print') + tt('print.now') + '</button><p class="small muted">' + tt('print.pdf') + '</p></div>';
      if (what === 'reports') h = X.reportPages(ex);
      else want.forEach(function (v) {
        if (what === 'paper' || what === 'all') h += paper(ex, v);
        if (what === 'sheet' || what === 'all') h += sheets(ex, v, V);
        if (what === 'essay' || what === 'all') h += essayPages(ex, v);
        if (what === 'key' || what === 'all') h += keyPage(ex, v);
      });
      main.innerHTML = tool + '<div class="mexams-print" lang="' + (L === 'en' ? 'en' : 'ar') + '" dir="' + (L === 'en' ? 'ltr' : 'rtl') + '">' + (h || '<p class="lead">' + tt('print.nothing') + '</p>') + '</div>';
      document.body.classList.add('mexams-printing');
      $('#pt-print').addEventListener('click', function () { done(ex); window.print(); });
      $('#pt-what').addEventListener('change', function () { H.go('#exams/' + ex.id + '/print-' + this.value + '-' + $('#pt-ver').value); });
      $('#pt-ver').addEventListener('change', function () { H.go('#exams/' + ex.id + '/print-' + $('#pt-what').value + '-' + this.value); });
      var off = function () { if (!/print-/.test(location.hash)) { document.body.classList.remove('mexams-printing'); window.removeEventListener('hashchange', off); } };
      window.addEventListener('hashchange', off);
    });
  };
  function psHead(ex, v, kind, no, name) {
    var M = ex.meta;
    return '<header class="ps-head"><div class="ps-inst"><b dir="auto">' + esc(M.inst || '') + '</b><span dir="auto">' + esc(M.dept || '') + '</span></div>' +
      '<div class="ps-title"><p class="ps-kind">' + esc(P(ex, kind)) + '</p><h2 dir="auto">' + esc(M.title || M.course || '') + '</h2><p dir="auto">' + esc([M.course, M.code].filter(Boolean).join(' — ')) + (M.section ? ' · ' + esc(P(ex, 'section', { s: M.section })) : '') + '</p></div>' +
      '<div class="ps-ver"><span>' + esc(P(ex, 'version')) + '</span><b>' + esc(vLabel(ex, v.v)) + '</b></div></header>' +
      (M.practice ? '<p class="ps-practice">' + esc(P(ex, 'practice')) + '</p>' : '');
  }
  function totalMarks(ex) { return ex.items.reduce(function (s, it) { return s + (+it.marks || 0); }, 0); }
  var ORD = { ar: ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن'] };
  function paper(ex, v) {
    var M = ex.meta, by = byId(ex), L = letters(M.lang), h = '<article class="mexams-sheet paper">' + psHead(ex, v, 'paper');
    h += '<dl class="ps-meta">' + [['term', M.term], ['date', M.date ? M.date.split('-').reverse().join('/') : ''], ['time', M.minutes ? P(ex, 'minutes', { n: M.minutes }) : ''], ['total', P(ex, 'marks', { n: totalMarks(ex) })], ['lecturer', M.lecturer]].filter(function (x) { return x[1]; }).map(function (x) { return '<div><dt>' + esc(P(ex, x[0])) + '</dt><dd dir="auto">' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>';
    h += '<div class="ps-who"><span>' + esc(P(ex, 'name')) + '<i class="ps-line"></i></span><span>' + esc(P(ex, 'number')) + '<i class="ps-boxes">' + new Array((+M.digits || 8) + 1).join('<b></b>') + '</i></span></div>';
    h += '<div class="ps-instr" dir="auto">' + esc(M.instr || P(ex, 'instr')).replace(/\n/g, '<br>') + '</div>';
    var sec = -1, cur = '', n = 0, rows = C.keyRows(ex.items, v), useSheet = ex.ver.sheet !== false;
    v.order.forEach(function (id, i) {
      var it = C.view(by[id], v); n = i + 1;
      if (it.type !== cur) {
        if (cur) h += '</ol></section>';
        cur = it.type; sec++;
        var secMarks = v.order.filter(function (x) { return by[x].type === cur; }).reduce(function (s, x) { return s + (+by[x].marks || 0); }, 0);
        h += '<section class="ps-sec"><h3>' + esc(M.lang === 'en' ? P(ex, 'q.n', { n: sec + 1 }) : 'السؤال ' + (ORD.ar[sec] || sec + 1)) + ' <small>(' + esc(P(ex, 'marks', { n: secMarks })) + ')</small></h3><p class="ps-sec-i">' + esc(P(ex, 'sec.' + cur + (useSheet && (cur === 'tf' || cur === 'mcq' || cur === 'case') ? '.sheet' : ''))) + '</p><ol class="ps-items">';
      }
      h += '<li class="ps-it t-' + it.type + '"><span class="ps-n num">' + n + '</span><div class="ps-b">';
      if (it.vignette) h += '<p class="ps-vig" dir="auto">' + esc(it.vignette) + '</p>';
      if (it.type === 'fill') h += '<p dir="auto">' + esc(it.stem).replace(/(\.{4,}|_{3,}|…+)/g, '<span class="ps-blank"></span>') + '</p>';
      else h += '<p dir="auto">' + esc(it.stem) + (it.type === 'tf' && !useSheet ? ' <span class="ps-paren">(&#8195;&#8195;)</span>' : '') + '</p>';
      if (it.type === 'mcq' || it.type === 'case') { var longO = it.options.some(function (o) { return o.length > 34; }); h += '<ol class="ps-opts' + (longO ? ' long' : '') + '">' + it.options.map(function (o, k) { return '<li><b>' + L[k] + '</b><span dir="auto">' + esc(o) + '</span></li>'; }).join('') + '</ol>'; }
      if (it.type === 'match') h += '<div class="ps-match"><ol>' + it.left.map(function (l, k) { return '<li><span class="ps-mb"></span><span dir="auto">' + esc(l) + '</span></li>'; }).join('') + '</ol><ol class="lettered">' + it.right.map(function (r, k) { return '<li><b>' + L[k] + '</b><span dir="auto">' + esc(r) + '</span></li>'; }).join('') + '</ol></div>';
      if (it.type === 'short') h += '<div class="ps-lines">' + new Array(Math.max(2, Math.min(8, Math.round((+it.marks || 1) * 2))) + 1).join('<i></i>') + '</div>';
      if (it.type === 'stat') h += '<div class="ps-work"><span>' + esc(P(ex, 'work')) + '</span></div><p class="ps-ans">' + esc(P(ex, 'result')) + ' <i class="ps-line short"></i></p>';
      if (it.type === 'essay') h += '<p class="ps-note">' + esc(P(ex, 'essay.note', { w: it.words || '—', n: n })) + '</p>';
      h += '</div><span class="ps-m num">(' + esc(it.marks) + ')</span></li>';
    });
    if (cur) h += '</ol></section>';
    h += '<p class="ps-end">' + esc(P(ex, 'end')) + '</p></article>';
    return h;
  }
  function sheets(ex, v, V) {
    var roster = X.stu(ex.id).roster || [], vi = V.indexOf(v);
    if (!roster.length) return sheet(ex, v, null);
    var mine = roster.filter(function (r, i) { return V.length === 1 || i % V.length === vi; });
    return mine.map(function (r) { return sheet(ex, v, r); }).join('');
  }
  function sheet(ex, v, who) {
    var M = ex.meta, by = byId(ex), L = letters(M.lang), digits = Math.max(3, Math.min(12, +M.digits || 8)), no = who ? who.no : '';
    var h = '<article class="mexams-sheet answer">' + CORNERS + '<header class="as-head">' + qrSvg(payload(ex, v.v, no, 'S1')) + '<div class="as-t"><p class="ps-kind">' + esc(P(ex, 'sheet')) + '</p><h2 dir="auto">' + esc(M.title || M.course || '') + '</h2><p dir="auto">' + esc([M.course, M.code, M.section ? P(ex, 'section', { s: M.section }) : ''].filter(Boolean).join(' · ')) + '</p><p class="as-pay num" dir="ltr">' + esc(payload(ex, v.v, no, 'S1')) + '</p></div><div class="ps-ver"><span>' + esc(P(ex, 'version')) + '</span><b>' + esc(vLabel(ex, v.v)) + '</b></div></header>';
    h += '<section class="as-id"><div class="as-name"><span>' + esc(P(ex, 'name')) + '</span><i class="ps-line">' + (who && who.name ? '<b dir="auto">' + esc(who.name) + '</b>' : '') + '</i></div><div class="as-num"><span>' + esc(P(ex, 'number')) + '</span><div class="as-grid" dir="ltr">';
    for (var c = 0; c < digits; c++) {
      var dg = no ? no.charAt(c) : '';
      h += '<div class="as-col"><b class="as-dbox">' + esc(dg) + '</b>' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (d) { return '<i class="bub' + (dg !== '' && +dg === d ? ' on' : '') + '">' + d + '</i>'; }).join('') + '</div>';
    }
    h += '</div></div></section><p class="as-how">' + esc(P(ex, 'shade')) + ' <span class="as-eg"><i class="bub on"></i>' + esc(P(ex, 'shade.ok')) + '</span> <span class="as-eg"><i class="bub x">✓</i><i class="bub dot">·</i>' + esc(P(ex, 'shade.no')) + '</span></p>';
    var obj = '', wr = '';
    v.order.forEach(function (id, i) {
      var it = C.view(by[id], v), n = i + 1;
      if (it.type === 'mcq' || it.type === 'case') obj += '<li><span class="num">' + n + '</span>' + it.options.map(function (o, k) { return '<i class="bub">' + L[k] + '</i>'; }).join('') + '</li>';
      else if (it.type === 'tf') obj += '<li><span class="num">' + n + '</span><i class="bub">' + (M.lang === 'en' ? 'T' : '✓') + '</i><i class="bub">' + (M.lang === 'en' ? 'F' : '✗') + '</i></li>';
      else if (it.type === 'match') it.left.forEach(function (l, k) { obj += '<li><span class="num">' + n + '.' + (k + 1) + '</span>' + it.right.map(function (r, j) { return '<i class="bub">' + L[j] + '</i>'; }).join('') + '</li>'; });
      else if (it.type === 'fill' || it.type === 'stat' || it.type === 'short') wr += '<li class="' + (it.type === 'short' ? 'wide' : '') + '"><span class="num">' + n + '</span><i class="as-box"></i></li>';
    });
    if (obj) h += '<section class="as-sec"><h3>' + esc(P(ex, 'obj')) + '</h3><ol class="as-obj">' + obj + '</ol></section>';
    if (wr) h += '<section class="as-sec"><h3>' + esc(P(ex, 'written')) + '</h3><ol class="as-wr">' + wr + '</ol></section>';
    h += '<footer class="as-foot"><span>' + esc(P(ex, 'for.marker')) + '</span><i class="as-score"></i></footer></article>';
    return h;
  }
  function essayPages(ex, v) {
    var by = byId(ex), M = ex.meta, h = '';
    v.order.forEach(function (id, i) {
      var it = by[id]; if (it.type !== 'essay') return;
      var pay = payload(ex, v.v, '', 'E' + (i + 1));
      h += '<article class="mexams-sheet essay">' + CORNERS + '<header class="as-head">' + qrSvg(pay) + '<div class="as-t"><p class="ps-kind">' + esc(P(ex, 'essay.page', { n: i + 1 })) + '</p><h2 dir="auto">' + esc(M.course || M.title || '') + ' <small dir="auto">' + esc(M.code || '') + '</small></h2><p class="as-pay num" dir="ltr">' + esc(pay) + '</p></div><div class="ps-ver"><span>' + esc(P(ex, 'version')) + '</span><b>' + esc(vLabel(ex, v.v)) + '</b></div></header>' +
        '<div class="ps-who"><span>' + esc(P(ex, 'number')) + '<i class="ps-boxes">' + new Array((+M.digits || 8) + 1).join('<b></b>') + '</i></span><span>' + esc(P(ex, 'words.limit', { n: it.words || '—' })) + '</span></div>' +
        '<p class="es-q" dir="auto"><b class="num">' + (i + 1) + '.</b> ' + esc(it.stem) + '</p><div class="es-lines">' + new Array(23).join('<i></i>') + '</div><footer class="as-foot"><span>' + esc(P(ex, 'for.marker')) + '</span>' + (it.rubric && it.rubric.mode !== 'holistic' ? it.rubric.criteria.map(function (c) { return '<span class="es-crit" dir="auto">' + esc(c.name) + ' <i class="as-score sm"></i>/' + esc(c.max) + '</span>'; }).join('') : '<i class="as-score"></i>') + '</footer></article>';
    });
    return h;
  }
  function keyPage(ex, v) {
    var by = byId(ex), rows = C.keyRows(ex.items, v), M = ex.meta;
    var h = '<article class="mexams-sheet key">' + psHead(ex, v, 'key') + '<p class="ps-conf">' + esc(P(ex, 'key.conf')) + '</p><table class="ps-keyt"><thead><tr><th>#</th><th>' + esc(P(ex, 'format')) + '</th><th>' + esc(P(ex, 'answer')) + '</th><th>' + esc(P(ex, 'marks.h')) + '</th></tr></thead><tbody>' +
      rows.map(function (r) { var it = C.view(by[r.id], v); return '<tr><td class="num">' + r.no + '</td><td>' + esc(P(ex, 'type.' + r.type)) + '</td><td dir="auto">' + (r.type === 'tf' ? esc(M.lang === 'en' ? r.key : r.tf ? '✓' : '✗') + (it.just ? ' <small>' + esc(it.just) + '</small>' : '') : r.type === 'mcq' || r.type === 'case' ? '<b>' + esc(letters(M.lang)[r.keyIndex]) + '</b> <small>' + esc(it.options[it.key]) + '</small>' : r.type === 'match' ? esc(it.pairs.map(function (j, k) { return (k + 1) + '→' + letters(M.lang)[j]; }).join('  ')) : r.type === 'stat' ? '<b class="num">' + fx(r.key) + '</b> ± ' + esc(r.tol) + (it.solution ? '<small>' + esc(it.solution) + '</small>' : '') : r.type === 'essay' ? esc(P(ex, 'see.rubric')) : esc(r.key)) + '</td><td class="num">' + esc(it.marks) + '</td></tr>'; }).join('') + '</tbody></table>';
    v.order.forEach(function (id, i) { var it = by[id]; if (it.type === 'essay') h += '<section class="ps-rub"><h3>' + esc(P(ex, 'essay.page', { n: i + 1 })) + '</h3><p dir="auto">' + esc(it.stem) + '</p>' + X.essayBox(it).replace('<details>', '<details open>') + '</section>'; });
    return h + '</article>';
  }

  /* ---------- 7. entering answers ---------- */
  X.gradeStep = function (pane, ex) {
    if (!ex.items.length) { pane.innerHTML = X.head('grade') + '<div class="mexams-empty">' + X.sheetArt('mexams-empty-art') + '<div><p class="mexams-empty-t">' + tt('rev.empty') + '</p></div></div>'; return; }
    var V = versions(ex), S = X.stu(ex.id), by = byId(ex), edit = ex._edit ? S.recs.filter(function (r) { return r.id === ex._edit; })[0] : null, mode = X.dataMode();
    var cons = X.AX() && mode === 'acct' ? X.AX().state().consentAt : 0;
    var h = X.head('grade') + (mode === 'ask' ? X.consentCard() : '<aside class="mexams-privacy" data-where="' + mode + '">' + ic('admin') + '<div><strong>' + tt(X.mk('priv.h')) + '</strong><p>' + tt(X.mk('priv.say')) + '</p>' + (cons ? '<p class="small muted">' + esc(t('cons.done', { d: '\u0001' })).replace('\u0001', H.fmtDate(new Date(cons).toISOString().slice(0, 10))) + '</p>' : '') + X.syncLine() + '</div><button class="btn danger" type="button" id="g-wipe"' + (S.recs.length ? '' : ' disabled') + '>' + tt('priv.wipe') + '</button></aside>');
    if (mode === 'ask') {
      h += S.recs.length ? '<section class="mexams-recs" aria-labelledby="gr-h"><h3 id="gr-h">' + esc(t('g.list', { n: S.recs.length })) + '</h3>' + recTable(ex, S, V, true) + '</section>' : '';
      pane.innerHTML = h;
      X.bindConsent(pane, function () { X.editor($('#main'), ex, 'grade'); });
      return;
    }
    h += '<div class="mexams-gradegrid"><form class="mexams-card" id="g-form" novalidate aria-labelledby="g-h"><h3 id="g-h">' + tt(edit ? 'g.edit' : 'g.type') + '</h3><div class="mexams-grid three">' +
      X.inp('g-no', t('g.no'), edit ? edit.no : '', { k: 'no', num: true }) + X.inp('g-name', t('g.name'), edit ? edit.name : '', { k: 'name', hint: t('optional') }) +
      X.pick('g-v', t('g.v'), V.map(function (v) { return [v.v, t('ver.label', { v: v.v })]; }), edit ? edit.v : V[0].v, { k: 'v' }) + '</div><div id="g-items"></div><p class="err small" id="g-err" role="alert"></p><p class="row"><button class="btn primary" type="submit">' + tt(edit ? 'g.save' : 'g.add') + '</button>' + (edit ? '<button class="btn" type="button" id="g-cancel">' + tt('cancel') + '</button>' : '') + '</p></form>' +
      '<section class="mexams-card" aria-labelledby="gi-h"><h3 id="gi-h">' + tt('g.import') + '</h3><p class="small muted">' + tt('g.import.say') + '</p><label class="sr" for="g-csv">' + tt('g.import') + '</label><textarea id="g-csv" rows="6" dir="ltr" placeholder="student_no,name,version,Q1,Q2,…"></textarea><p class="row"><label class="btn"><input type="file" id="g-file" accept=".csv,text/csv,.txt" class="sr">' + ic('download') + tt('g.file') + '</label><button class="btn" type="button" id="g-imp">' + tt('g.import.go') + '</button><button class="btn ghost" type="button" id="g-tpl">' + tt('export.tpl') + '</button></p><p class="small" id="g-out" aria-live="polite"></p>' +
      '<p class="small muted">' + tt('g.photo.soon') + '</p></section></div>';
    h += '<section class="mexams-recs" aria-labelledby="gr-h"><h3 id="gr-h">' + esc(t('g.list', { n: S.recs.length })) + '</h3>' + (S.recs.length ? recTable(ex, S, V) : '<p class="muted">' + tt('g.none') + '</p>') + '</section>';
    h += '<p class="row mexams-end"><a class="btn" href="#exams/' + esc(ex.id) + '/analysis">' + tt('to.analysis') + ic('fwd') + '</a></p>';
    pane.innerHTML = h;
    var form = $('#g-form', pane);
    function drawItems() {
      var v = V.filter(function (x) { return x.v === $('#g-v', form).value; })[0] || V[0], objN = [], g = '';
      v.order.forEach(function (id, i) { var it = by[id]; if (it.type === 'tf' || it.type === 'mcq' || it.type === 'case') objN.push(i + 1); });
      if (objN.length) {
        var cur = edit && edit.v === v.v ? objN.map(function (n) { return edit.a[n] == null || edit.a[n] === '' ? '-' : edit.a[n]; }).join('') : '';
        g += X.inp('g-obj', t('g.obj', { n: objN.length }), cur, { k: 'obj', hint: t('g.obj.h') }) + '<p class="small mexams-objprev" id="g-prev" dir="ltr"></p>';
      }
      var rest = v.order.map(function (id, i) { return [by[id], i + 1]; }).filter(function (p) { return !(p[0].type === 'tf' || p[0].type === 'mcq' || p[0].type === 'case'); });
      if (rest.length) g += '<div class="mexams-constr">' + rest.map(function (p) {
        var it = p[0], n = p[1], val = edit && edit.v === v.v ? edit.a[n] : '';
        if (it.type === 'essay') {
          var e = edit && edit.e ? edit.e[it.id] : null;
          if (it.rubric && it.rubric.mode !== 'holistic') return '<fieldset class="mexams-ess"><legend>' + esc(t('g.essay', { n: n, m: it.marks })) + '</legend>' + it.rubric.criteria.map(function (c, k) { return '<label><span dir="auto">' + esc(c.name) + ' <small class="num">/' + esc(c.max) + '</small></span><input type="text" class="num" dir="ltr" inputmode="decimal" data-ec="' + esc(it.id) + '" data-ci="' + k + '" data-max="' + esc(c.max) + '" value="' + esc(e && e[k] != null ? e[k] : '') + '"></label>'; }).join('') + '</fieldset>';
          return '<label class="mexams-cin"><span>' + esc(t('g.essay', { n: n, m: it.marks })) + '</span><input type="text" class="num" dir="ltr" inputmode="decimal" data-eh="' + esc(it.id) + '" data-max="' + esc(it.marks) + '" value="' + esc(e != null && !Array.isArray(e) ? e : '') + '"></label>';
        }
        var ov = edit && edit.s && edit.s[it.id] != null ? edit.s[it.id] : '';
        return '<div class="mexams-cin"><label><span>' + esc(t('g.item', { n: n, f: X.typeName(it.type) })) + '</span><input type="text" data-pos="' + n + '" dir="auto" value="' + esc(val == null ? '' : val) + '"' + (it.type === 'stat' ? ' inputmode="decimal"' : '') + '></label>' + (it.type === 'short' || it.type === 'fill' || it.type === 'match' ? '<label class="mexams-ovr"><span>' + esc(t('g.override', { m: it.marks })) + '</span><input type="text" class="num" dir="ltr" inputmode="decimal" data-ovr="' + esc(it.id) + '" value="' + esc(ov) + '"></label>' : '') + '</div>';
      }).join('') + '</div>';
      $('#g-items', form).innerHTML = g;
      var o = $('#g-obj', form); if (o) { var prev = function () { var a = C.splitAnswers(o.value), out = objN.map(function (n, k) { return n + ':' + (a[k] == null ? '·' : a[k]); }); $('#g-prev', form).textContent = out.join('  ') + (a.length > objN.length ? '  (+' + (a.length - objN.length) + ')' : ''); }; o.addEventListener('input', prev); prev(); }
      return { v: v, objN: objN };
    }
    var cur = drawItems();
    $('#g-v', form).addEventListener('change', function () { cur = drawItems(); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var no = String($('#g-no', form).value || '').trim().replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }), err = $('#g-err', form);
      if (!/^[0-9A-Za-z-]{1,16}$/.test(no)) { err.textContent = t('g.e.no'); return; }
      var dup = S.recs.filter(function (r) { return r.no === no && (!edit || r.id !== edit.id); })[0]; if (dup) { err.textContent = t('g.e.dup'); return; }
      var rec = edit || { id: 'r' + H.uid() }; rec.no = no; rec.name = String($('#g-name', form).value || '').trim().slice(0, 80); rec.v = cur.v.v; rec.a = {}; rec.s = {}; rec.e = {}; rec.at = Date.now();
      var o = $('#g-obj', form); if (o) { var a = C.splitAnswers(o.value); if (a.length > cur.objN.length) { err.textContent = t('g.e.long', { n: cur.objN.length }); return; } cur.objN.forEach(function (n, k) { if (a[k] != null && a[k] !== '-' && a[k] !== '_') rec.a[n] = a[k]; }); }
      $$('[data-pos]', form).forEach(function (el) { if (el.value.trim()) rec.a[+el.getAttribute('data-pos')] = el.value.trim(); });
      var bad = '';
      $$('[data-ovr]', form).forEach(function (el) { if (el.value.trim() === '') return; var x = num(el.value), it = by[el.getAttribute('data-ovr')]; if (!(x >= 0 && x <= it.marks)) bad = t('g.e.range'); else rec.s[it.id] = x; });
      $$('[data-ec]', form).forEach(function (el) { if (el.value.trim() === '') return; var x = num(el.value), mx = num(el.getAttribute('data-max')), id = el.getAttribute('data-ec'); if (!(x >= 0 && x <= mx)) bad = t('g.e.range'); (rec.e[id] = rec.e[id] || [])[+el.getAttribute('data-ci')] = x; });
      $$('[data-eh]', form).forEach(function (el) { if (el.value.trim() === '') return; var x = num(el.value), mx = num(el.getAttribute('data-max')); if (!(x >= 0 && x <= mx)) bad = t('g.e.range'); rec.e[el.getAttribute('data-eh')] = x; });
      if (bad) { err.textContent = bad; return; }
      if (!edit) S.recs.push(rec);
      freeze(ex, V); ex._edit = null;
      if (X.stuSave(ex.id, S)) { X.touch(ex); H.toast(t('t.saved.student')); X.editor($('#main'), ex, 'grade'); var f = $('#g-no'); if (f) f.focus(); }
    });
    var cn = $('#g-cancel', pane); if (cn) cn.addEventListener('click', function () { ex._edit = null; X.editor($('#main'), ex, 'grade'); });
    $$('[data-redit]', pane).forEach(function (b) { b.addEventListener('click', function () { ex._edit = b.getAttribute('data-redit'); X.editor($('#main'), ex, 'grade'); $('#g-no').focus(); }); });
    $$('[data-rdel]', pane).forEach(function (b) { b.addEventListener('click', function () { var id = b.getAttribute('data-rdel'); S.recs = S.recs.filter(function (r) { return r.id !== id; }); X.stuSave(ex.id, S); X.editor($('#main'), ex, 'grade'); H.toast(t('t.deleted')); }); });
    $('#g-wipe', pane).addEventListener('click', function () { if (!window.confirm(t(X.mk('priv.wipe.ask')))) return; X.stuSave(ex.id, null); delete ex.frozen; ex.done.bank = false; X.touch(ex); X.editor($('#main'), ex, 'grade'); H.toast(t('t.wiped')); });
    $('#g-tpl', pane).addEventListener('click', function () { X.download(X.fileName(ex, 'answers-template', 'csv'), C.csv([csvHead(ex, V)]), 'text/csv'); });
    $('#g-file', pane).addEventListener('change', function () { var f = this.files && this.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { $('#g-csv', pane).value = String(r.result || ''); }; r.readAsText(f); });
    $('#g-imp', pane).addEventListener('click', function () {
      var res = importCsv(ex, V, S, $('#g-csv', pane).value);
      if (res.added || res.updated) { freeze(ex, V); X.stuSave(ex.id, S); X.touch(ex); }
      var msg = t('g.import.res', { a: res.added, u: res.updated, e: res.errors.length }) + (res.errors.length ? ' ' + res.errors.slice(0, 4).join(' · ') : '');
      if (res.added || res.updated) { X.editor($('#main'), ex, 'grade'); H.toast(msg); } else $('#g-out', pane).textContent = msg;
    });
  };
  function freeze(ex, V) { if (!ex.frozen) ex.frozen = { versions: X.clone(V), at: H.today() }; }
  function importCsv(ex, V, S, text) {
    var rows = C.parseCsv(text), out = { added: 0, updated: 0, errors: [] }, by = byId(ex);
    if (rows.length < 2) { out.errors.push(t('g.e.empty')); return out; }
    var head = rows[0].map(function (h) { return String(h).trim().toLowerCase(); }), col = {};
    head.forEach(function (h, i) { col[h] = i; });
    var ci = function (names) { for (var i = 0; i < names.length; i++) if (col[names[i]] != null) return col[names[i]]; return -1; };
    var cNo = ci(['student_no', 'student', 'no', 'id', 'رقم', 'رقم الطالب', 'الرقم']), cName = ci(['name', 'الاسم']), cV = ci(['version', 'النموذج', 'v']);
    if (cNo < 0) { out.errors.push(t('g.e.nohead')); return out; }
    rows.slice(1).forEach(function (r, k) {
      var no = String(r[cNo] || '').trim().replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); });
      if (!/^[0-9A-Za-z-]{1,16}$/.test(no)) { out.errors.push(t('g.e.row', { n: k + 2 })); return; }
      var vv = String(cV > -1 ? r[cV] || '' : '').trim().toUpperCase().replace('أ', 'A').replace('ب', 'B').replace('ج', 'C').replace('د', 'D') || V[0].v, v = V.filter(function (x) { return x.v === vv; })[0];
      if (!v) { out.errors.push(t('g.e.rowv', { n: k + 2 })); return; }
      var rec = S.recs.filter(function (x) { return x.no === no; })[0], isNew = !rec;
      rec = rec || { id: 'r' + H.uid(), no: no }; rec.name = cName > -1 ? String(r[cName] || '').trim().slice(0, 80) : rec.name || ''; rec.v = v.v; rec.a = {}; rec.s = {}; rec.e = {}; rec.at = Date.now();
      v.order.forEach(function (id, i) { var c = col['q' + (i + 1)]; if (c != null && String(r[c] || '').trim() !== '') rec.a[i + 1] = String(r[c]).trim(); });
      V[0].order.forEach(function (idA, i) {
        var it = by[idA]; if (it.type !== 'essay') return;
        if (it.rubric && it.rubric.mode !== 'holistic') it.rubric.criteria.forEach(function (c, q) { var cc = col[('e' + (i + 1) + '_c' + (q + 1))]; if (cc != null && String(r[cc] || '').trim() !== '') { var x = num(r[cc]); if (isFinite(x)) (rec.e[it.id] = rec.e[it.id] || [])[q] = Math.max(0, Math.min(+c.max, x)); } });
        else { var ch = col['e' + (i + 1)]; if (ch != null && String(r[ch] || '').trim() !== '') { var y = num(r[ch]); if (isFinite(y)) rec.e[it.id] = Math.max(0, Math.min(+it.marks, y)); } }
      });
      if (isNew) { S.recs.push(rec); out.added++; } else out.updated++;
    });
    return out;
  }
  X.importCsv = importCsv;
  function recTable(ex, S, V, ro) {
    var tm = totalMarks(ex);
    return '<div class="tablewrap mexams-tw"><table class="mexams-rect"><thead><tr><th scope="col">' + tt('g.no') + '</th><th scope="col">' + tt('g.name') + '</th><th scope="col">' + tt('g.v') + '</th><th scope="col">' + tt('score') + '</th><th scope="col">%</th><th scope="col"><span class="sr">' + tt('actions') + '</span></th></tr></thead><tbody>' +
      S.recs.map(function (r) {
        var sc = C.scoreRecord(r, ex.items, V), tot = Object.keys(sc.scores).reduce(function (s, k) { return s + sc.scores[k]; }, 0);
        return '<tr><td class="num" dir="ltr">' + esc(r.no) + '</td><td dir="auto">' + esc(r.name || '—') + '</td><td>' + esc(r.v) + '</td><td class="num">' + fx(tot, 1) + ' / ' + tm + '</td><td class="num">' + pc(tm ? tot / tm : 0) + '</td><td class="mexams-ract">' + (ro ? '' : '<button class="btn ghost" type="button" data-redit="' + esc(r.id) + '">' + tt('edit') + '</button><button class="btn icon" type="button" data-rdel="' + esc(r.id) + '" aria-label="' + esc(t('g.del', { n: r.no })) + '">' + ic('trash') + '</button>') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  /* ---------- 8. item analysis ---------- */
  function numbering(ex, V) { var o = {}; V[0].order.forEach(function (id, i) { o[id] = i + 1; }); return o; }
  /* opts (admin console): { S: the students' data to analyse, readOnly: true } — no item bank, links or downloads */
  X.analysisStep = function (pane, ex, opts) {
    var ro = !!(opts && opts.readOnly), S = opts && opts.S ? opts.S : X.stu(ex.id), V = versions(ex);
    if (!Array.isArray(S.recs)) S.recs = [];
    if (!ex.items.length || S.recs.length < 2) { pane.innerHTML = X.head('analysis') + '<div class="mexams-empty">' + X.sheetArt('mexams-empty-art') + '<div><p class="mexams-empty-t">' + tt('an.empty') + '</p><p class="muted small">' + tt('an.empty.say') + '</p>' + (ro ? '' : '<p><a class="btn primary" href="#exams/' + esc(ex.id) + '/grade">' + tt('st.grade') + '</a></p>') + '</div></div>'; return; }
    var an = C.analyze(ex.items, S.recs, V), NO = numbering(ex, V), by = byId(ex), tm = an.totalMarks, pass = (+ex.meta.pass || 50) / 100;
    var passN = an.totals.filter(function (x) { return x / tm >= pass - 1e-9; }).length;
    var h = X.head('analysis') + (an.n < 30 ? X.note('warn', esc(t('an.small', { n: an.n }))) : '');
    h += '<dl class="mexams-tiles">' + [
      ['an.n', '<span class="num">' + an.n + '</span>'], ['an.mean', nb(an.mean, 2) + '<small>' + esc(t('an.of', { n: tm })) + ' · ' + pc(an.meanPct, 1) + '</small>'], ['an.sd', nb(an.sd, 2)], ['an.median', nb(an.median, 1)],
      ['an.range', '<bdi class="num" dir="ltr">' + fx(an.min, 1) + '–' + fx(an.max, 1) + '</bdi>'], ['an.kr20', an.kr20 != null ? nb(an.kr20, 3) + '<small>' + esc(t('an.kr20.k', { k: an.krItems })) + '</small>' : '<span class="muted">—</span>'],
      ['an.alpha', nb(an.alpha, 3)], ['an.sem', nb(an.sem, 2)], ['an.pass', '<span class="num">' + passN + '</span><small>' + pc(passN / an.n) + ' · ' + esc(t('an.pass.at', { p: Math.round(pass * 100) })) + '</small>']
    ].map(function (x) { return '<div><dt>' + tt(x[0]) + '</dt><dd>' + x[1] + '</dd></div>'; }).join('') + '</dl>';
    /* distribution of percentage scores in tenths */
    var bins = []; for (var b = 0; b < 10; b++) bins.push({ label: (b * 10) + '–' + (b * 10 + 9) + '%', n: 0, tick: String(b * 10) });
    bins[9].label = '90–100%';
    an.totals.forEach(function (x) { bins[Math.min(9, Math.floor(x / tm * 10 + 1e-9))].n++; });
    h += '<div class="mexams-chartgrid"><figure class="mexams-card"><figcaption><h3>' + tt('an.dist') + '</h3><p class="small muted">' + tt('an.dist.say') + '</p></figcaption>' + H.charts.bars({ bars: bins, label: t('an.dist'), whatWord: t('an.bin'), valueWord: t('an.students') }) + '</figure>' +
      '<figure class="mexams-card"><figcaption><h3>' + tt('an.map') + '</h3><p class="small muted">' + tt('an.map.say') + '</p></figcaption>' + scatter(an, NO) + '</figure></div>';
    /* item table */
    h += '<section class="mexams-card wide" aria-labelledby="an-it"><h3 id="an-it">' + tt('an.items') + '</h3><p class="small muted">' + esc(t('an.items.say', { g: an.g })) + '</p><div class="tablewrap mexams-tw"><table class="mexams-ant"><thead><tr><th scope="col">#</th><th scope="col">' + tt('format') + '</th><th scope="col"><abbr title="' + tt('p.long') + '">p</abbr></th><th scope="col"><abbr title="' + tt('D.long') + '">D</abbr></th><th scope="col"><abbr title="' + tt('rpb.long') + '">r<sub>pb</sub></abbr></th><th scope="col"><abbr title="' + tt('rit.long') + '">r<sub>it</sub></abbr></th><th scope="col">' + tt('an.ebel') + '</th><th scope="col">' + tt('an.flags') + '</th></tr></thead><tbody>' +
      an.items.slice().sort(function (a, c) { return NO[a.id] - NO[c.id]; }).map(function (r) { return '<tr class="' + (r.flags.length ? 'flag' : '') + '"><th scope="row" class="num">' + NO[r.id] + '</th><td>' + esc(X.typeName(r.type)) + '</td><td class="num">' + fx(r.p) + '</td><td class="num">' + fx(r.D) + '</td><td class="num">' + fx(r.rpb) + '</td><td class="num">' + fx(r.rit) + '</td><td>' + esc(t('ebel.' + C.ebel(r.D))) + '</td><td>' + (r.flags.length ? r.flags.map(function (f) { return '<span class="mexams-fl">' + ic('clock') + esc(t('af.' + f)) + '</span>'; }).join('') : '<span class="mexams-ok">' + ic('check') + tt('af.none') + '</span>') + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
    /* distractors */
    var mc = an.items.filter(function (r) { return r.dist; }).sort(function (a, c) { return NO[a.id] - NO[c.id]; });
    if (mc.length) h += '<section class="mexams-card wide" aria-labelledby="an-ds"><h3 id="an-ds">' + tt('an.dist.h') + '</h3><p class="small muted">' + tt('an.dist.h.say') + '</p><div class="mexams-dgrid">' + mc.map(function (r) {
      var it = by[r.id], L = letters(ex.meta.lang);
      return '<details class="mexams-dis"' + (r.flags.indexOf('distractor') > -1 ? ' open' : '') + '><summary><b class="num">' + NO[r.id] + '</b> <span dir="auto">' + esc(it.stem.slice(0, 70)) + '</span>' + (r.flags.indexOf('distractor') > -1 || r.flags.indexOf('dead-distractor') > -1 ? ' <span class="mexams-fl">' + ic('clock') + tt('an.check') + '</span>' : '') + '</summary><table><thead><tr><th scope="col">' + tt('an.opt') + '</th><th scope="col">' + tt('an.all') + '</th><th scope="col">' + tt('an.hi') + '</th><th scope="col">' + tt('an.lo') + '</th><th scope="col"><span class="sr">' + tt('an.flags') + '</span></th></tr></thead><tbody>' +
        r.dist.map(function (d) { return '<tr class="' + (d.key ? 'key' : '') + '"><th scope="row">' + L[d.o] + (d.key ? ' ' + ic('check') + '<span class="sr">' + tt('key') + '</span>' : '') + ' <small dir="auto">' + esc(String(it.options[d.o]).slice(0, 40)) + '</small></th><td class="num">' + pc(d.pAll) + '</td><td class="num">' + d.hi + '</td><td class="num">' + d.lo + '</td><td>' + (d.flag ? '<span class="mexams-fl">' + esc(t('df.' + d.flag)) + '</span>' : '') + '</td></tr>'; }).join('') +
        '<tr><th scope="row">' + tt('an.omit') + '</th><td class="num">' + pc(r.omit.all / an.n) + '</td><td class="num">' + r.omit.hi + '</td><td class="num">' + r.omit.lo + '</td><td></td></tr></tbody></table></details>';
    }).join('') + '</div></section>';
    /* essays */
    var es = an.items.filter(function (r) { return r.crit; });
    if (es.length) h += '<section class="mexams-card wide" aria-labelledby="an-es"><h3 id="an-es">' + tt('an.essays') + '</h3>' + es.map(function (r) {
      return '<div class="tablewrap"><table class="mexams-crit"><caption>' + esc(t('an.essay.cap', { n: NO[r.id] })) + '</caption><thead><tr><th scope="col">' + tt('rub.crit') + '</th><th scope="col">' + tt('an.mean') + '</th><th scope="col">' + tt('an.sd') + '</th><th scope="col">% </th><th scope="col">n</th></tr></thead><tbody>' + r.crit.map(function (c) { return '<tr><th scope="row" dir="auto">' + esc(c.name) + ' <small class="num">/' + esc(c.max) + '</small></th><td class="num">' + fx(c.mean) + '</td><td class="num">' + fx(c.sd) + '</td><td><span class="mexams-meter"><i data-w="' + (isFinite(c.pct) ? Math.round(c.pct * 100) : 0) + '"></i></span> ' + pc(c.pct) + '</td><td class="num">' + c.n + '</td></tr>'; }).join('') + '</tbody></table></div>';
    }).join('') + '</section>';
    /* students */
    h += '<section class="mexams-card wide" aria-labelledby="an-st"><h3 id="an-st">' + tt('an.students.h') + '</h3>' + (ro ? '' : '<p class="row"><a class="btn" href="#exams/' + esc(ex.id) + '/print-reports-all">' + ic('print') + tt('an.reports') + '</a><button class="btn" type="button" id="an-grades">' + ic('download') + tt('an.grades') + '</button><button class="btn" type="button" id="an-csv">' + ic('download') + tt('an.csv') + '</button></p>') +
      '<div class="tablewrap mexams-tw"><table class="mexams-rect"><thead><tr><th scope="col">' + tt('g.no') + '</th><th scope="col">' + tt('g.name') + '</th><th scope="col">' + tt('score') + '</th><th scope="col">%</th><th scope="col">' + tt('an.result') + '</th></tr></thead><tbody>' +
      S.recs.map(function (r, i) { var x = an.totals[i]; return '<tr><td class="num" dir="ltr">' + esc(r.no) + '</td><td dir="auto">' + esc(r.name || '—') + '</td><td class="num">' + fx(x, 1) + '</td><td class="num">' + pc(x / tm) + '</td><td>' + (x / tm >= pass - 1e-9 ? '<span class="mexams-ok">' + ic('check') + tt('an.passed') + '</span>' : '<span class="mexams-fl">' + ic('clock') + tt('an.below') + '</span>') + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
    if (!ro) h += '<section class="mexams-bankbox"><div><h3>' + tt('an.bank.h') + '</h3><p>' + tt('an.bank.say') + '</p>' + (ex.done.bank ? '<p class="mexams-ok">' + ic('check') + tt('an.bank.done') + '</p>' : '') + '</div><button class="btn primary big" type="button" id="an-bank">' + tt(ex.done.bank ? 'an.bank.again' : 'an.bank.go') + '</button></section>';
    pane.innerHTML = h;
    $$('.mexams-meter i[data-w]', pane).forEach(function (i) { i.style.setProperty('inline-size', i.getAttribute('data-w') + '%'); });
    if (ro) return an;
    $('#an-bank', pane).addEventListener('click', function () {
      var B = X.D().bank, items = ex.items.map(function (it) { var c = X.clone(it); c.topicName = X.topicName(ex, it.topic); return c; });
      var n = C.bankAdd(B, items, an, { exam: ex.id, date: H.today() });
      ex.done.bank = true; X.touch(ex); H.toast(t('t.banked', { n: n })); X.editor($('#main'), ex, 'analysis');
    });
    $('#an-grades', pane).addEventListener('click', function () {
      var rows = [['student_no', 'name', 'version', 'score', 'out_of', 'percent', 'result']];
      S.recs.forEach(function (r, i) { var x = an.totals[i]; rows.push([r.no, r.name || '', r.v, fx(x, 2), tm, fx(x / tm * 100, 1), x / tm >= pass - 1e-9 ? 'pass' : 'below']); });
      X.download(X.fileName(ex, 'grades', 'csv'), C.csv(rows), 'text/csv');
    });
    $('#an-csv', pane).addEventListener('click', function () {
      var rows = [['no_version_A', 'item_id', 'format', 'marks', 'p', 'D', 'r_pb', 'r_item_rest', 'ebel', 'flags']];
      an.items.forEach(function (r) { rows.push([NO[r.id], r.id, r.type, r.marks, fx(r.p, 3), fx(r.D, 3), fx(r.rpb, 3), fx(r.rit, 3), C.ebel(r.D), r.flags.join(' ')]); });
      rows.push([]); rows.push(['n', an.n, 'mean', fx(an.mean, 3), 'sd', fx(an.sd, 3), 'kr20', an.kr20 != null ? fx(an.kr20, 3) : '', 'alpha', fx(an.alpha, 3), 'sem', fx(an.sem, 3)]);
      X.download(X.fileName(ex, 'item-analysis', 'csv'), C.csv(rows), 'text/csv');
    });
  };
  /* difficulty (x) against discrimination (y), one square per item with its number; Ebel's .20 and .40 lines */
  function scatter(an, NO) {
    var W = 420, Hh = 300, L = 42, R = 14, T = 14, B = 40, pw = W - L - R, ph = Hh - T - B, rtl = H.rtl();
    function sx(p) { var u = Math.max(0, Math.min(1, p)); return rtl ? W - L - u * pw : L + u * pw; }
    function sy(d) { var u = (Math.max(-0.4, Math.min(1, d)) + 0.4) / 1.4; return T + (1 - u) * ph; }
    var g = '';
    [-0.2, 0, 0.2, 0.4, 0.6, 0.8, 1].forEach(function (d) { g += '<line class="hc-grid' + (d === 0 ? ' zero' : '') + (d === 0.2 || d === 0.4 ? ' ebel' : '') + '" x1="' + (rtl ? R : L) + '" x2="' + (rtl ? W - L : W - R) + '" y1="' + sy(d).toFixed(1) + '" y2="' + sy(d).toFixed(1) + '"/><text class="hc-tick" x="' + (rtl ? W - L + 6 : L - 6) + '" y="' + (sy(d) + 4).toFixed(1) + '" text-anchor="' + (rtl ? 'start' : 'end') + '">' + d.toFixed(1) + '</text>'; });
    [0, 0.2, 0.4, 0.6, 0.8, 1].forEach(function (p) { g += '<text class="hc-tick" x="' + sx(p).toFixed(1) + '" y="' + (Hh - B + 18) + '" text-anchor="middle">' + p.toFixed(1) + '</text>'; });
    g += '<text class="mx-axl" x="' + (W / 2) + '" y="' + (Hh - 6) + '" text-anchor="middle">' + esc(t('an.map.x')) + '</text>';
    an.items.forEach(function (r) {
      if (!isFinite(r.p) || !isFinite(r.D)) return;
      var x = sx(r.p), y = sy(r.D), f = r.flags.length;
      g += '<g class="mx-pt' + (f ? ' flag' : '') + '"><rect x="' + (x - 9).toFixed(1) + '" y="' + (y - 9).toFixed(1) + '" width="18" height="18"/><text x="' + x.toFixed(1) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="middle">' + NO[r.id] + '</text><title>' + esc(t('an.pt', { n: NO[r.id], p: fx(r.p), d: fx(r.D) })) + '</title></g>';
    });
    var label = t('an.map') + '. ' + an.items.map(function (r) { return '#' + NO[r.id] + ': p ' + fx(r.p) + ', D ' + fx(r.D); }).join('؛ ');
    return '<svg class="mexams-scatter mx-svg" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="' + esc(label) + '">' + g + '</svg><ul class="hc-legend"><li><i class="hc-sw mx-sw" aria-hidden="true"></i>' + tt('an.leg.ok') + '</li><li><i class="hc-sw mx-sw flag" aria-hidden="true"></i>' + tt('an.leg.flag') + '</li></ul>' +
      H.charts.table(t('an.map'), ['#', 'p', 'D', t('an.flags')], an.items.slice().sort(function (a, c) { return NO[a.id] - NO[c.id]; }).map(function (r) { return [String(NO[r.id]), fx(r.p), fx(r.D), esc(r.flags.map(function (f) { return t('af.' + f); }).join('، ') || t('af.none'))]; }));
  }
  /* per-student feedback: scores by topic and Bloom level, and the questions to revisit with their keys */
  X.reportPages = function (ex) {
    var S = X.stu(ex.id), V = versions(ex), by = byId(ex), tm = totalMarks(ex), pass = (+ex.meta.pass || 50) / 100, M = ex.meta;
    if (!S.recs.length) return '<p class="lead">' + tt('g.none') + '</p>';
    var tps = X.topicsOf(ex);
    return S.recs.map(function (r) {
      var sc = C.scoreRecord(r, ex.items, V), v = V.filter(function (x) { return x.v === r.v; })[0] || V[0], tot = 0, byT = {}, byL = {};
      ex.items.forEach(function (it) { var s = sc.scores[it.id] || 0; tot += s; var a = byT[it.topic] = byT[it.topic] || [0, 0]; a[0] += s; a[1] += +it.marks; var b = byL[it.bloom] = byL[it.bloom] || [0, 0]; b[0] += s; b[1] += +it.marks; });
      var miss = v.order.map(function (id, i) { return [by[id], i + 1]; }).filter(function (p) { return (p[0].type === 'tf' || p[0].type === 'mcq' || p[0].type === 'case') && (sc.scores[p[0].id] || 0) < p[0].marks; });
      var rows = C.keyRows(ex.items, v), keyOf = {}; rows.forEach(function (k) { keyOf[k.id] = k; });
      return '<article class="mexams-sheet report">' + psHead(ex, v, 'report') +
        '<div class="rp-top"><p><span>' + esc(P(ex, 'number')) + '</span> <b class="num" dir="ltr">' + esc(r.no) + '</b>' + (r.name ? ' — <b dir="auto">' + esc(r.name) + '</b>' : '') + '</p><p class="rp-score"><b class="num">' + fx(tot, 1) + '</b> / ' + tm + ' <span class="num">(' + Math.round(tot / tm * 100) + '%)</span> — ' + esc(P(ex, tot / tm >= pass - 1e-9 ? 'passed' : 'below')) + '</p></div>' +
        '<table class="ps-keyt"><caption>' + esc(P(ex, 'by.topic')) + '</caption><tbody>' + tps.filter(function (tp) { return byT[tp.id]; }).map(function (tp) { var a = byT[tp.id], f = a[1] ? a[0] / a[1] : 0; return '<tr><th scope="row" dir="auto">' + esc(tp.name) + '</th><td class="num">' + fx(a[0], 1) + ' / ' + a[1] + '</td><td>' + esc(P(ex, f >= 0.75 ? 'strong' : f < 0.5 ? 'revisit' : 'fair')) + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<table class="ps-keyt"><caption>' + esc(P(ex, 'by.level')) + '</caption><tbody>' + [1, 2, 3, 4, 5, 6].filter(function (l) { return byL[l]; }).map(function (l) { var a = byL[l]; return '<tr><th scope="row">' + esc(P(ex, 'lv.' + l)) + '</th><td class="num">' + fx(a[0], 1) + ' / ' + a[1] + '</td></tr>'; }).join('') + '</tbody></table>' +
        (miss.length ? '<h3 class="rp-h">' + esc(P(ex, 'missed')) + '</h3><ul class="rp-miss">' + miss.map(function (p) { var it = C.view(p[0], v), k = keyOf[p[0].id]; return '<li><b class="num">' + p[1] + '.</b> <span dir="auto">' + esc(it.stem.slice(0, 120)) + '</span> — ' + esc(P(ex, 'right')) + ': <b dir="auto">' + esc(it.type === 'tf' ? (M.lang === 'en' ? k.key : k.tf ? '✓' : '✗') : letters(M.lang)[k.keyIndex] + ') ' + it.options[it.key]) + '</b>' + (it.just ? '<small dir="auto">' + esc(it.just) + '</small>' : '') + '</li>'; }).join('') + '</ul>' : '') +
        '<p class="rp-note">' + esc(P(ex, 'report.note')) + '</p></article>';
    }).join('');
  };

  /* ---------- the item bank ---------- */
  X.bankView = function (main) {
    var B = X.D().bank, keys = Object.keys(B), q = X.bankQ || '';
    var list = keys.map(function (k) { return { k: k, e: B[k] }; }).filter(function (x) { return x.e.item && (!q || C.norm(x.e.item.stem).indexOf(C.norm(q)) > -1); });
    var h = '<header class="head"><p class="mexams-crumb"><a href="#exams">' + tt('kicker') + '</a></p><h1 class="mega">' + t('bank.h1') + '</h1><p class="lead">' + tt('bank.lead') + '</p></header>';
    if (!keys.length) h += '<div class="mexams-empty">' + X.sheetArt('mexams-empty-art') + '<div><p class="mexams-empty-t">' + tt('bank.empty') + '</p><p class="muted small">' + tt('bank.empty.say') + '</p></div></div>';
    else {
      h += '<p class="row"><label class="mexams-search"><span class="sr">' + tt('bank.search') + '</span><input type="search" id="bk-q" value="' + esc(q) + '" placeholder="' + tt('bank.search') + '"></label><button class="btn" type="button" id="bk-csv">' + ic('download') + tt('bank.csv') + '</button></p>';
      h += '<div class="tablewrap mexams-tw"><table class="mexams-bankt"><thead><tr><th scope="col">' + tt('q') + '</th><th scope="col">' + tt('format') + '</th><th scope="col">' + tt('bp.topic') + '</th><th scope="col">' + tt('bank.times') + '</th><th scope="col">n</th><th scope="col">p</th><th scope="col">D</th><th scope="col"><span class="sr">' + tt('actions') + '</span></th></tr></thead><tbody>' +
        list.map(function (x) { var it = x.e.item, p = C.pOf(it, x.e), last = x.e.adm[x.e.adm.length - 1] || {}; return '<tr><td dir="auto">' + esc(it.stem.slice(0, 110)) + '</td><td>' + esc(X.typeName(it.type)) + '</td><td dir="auto">' + esc(it.topicName || '') + '</td><td class="num">' + x.e.adm.length + '</td><td class="num">' + (p.n || 0) + '</td><td class="num">' + fx(p.p) + '</td><td class="num">' + fx(last.D) + '</td><td><button class="btn icon" type="button" data-bdel="' + esc(x.k) + '" aria-label="' + tt('delete.item') + '">' + ic('trash') + '</button></td></tr>'; }).join('') + '</tbody></table></div>';
    }
    main.innerHTML = h;
    var s = $('#bk-q'); if (s) s.addEventListener('change', function () { X.bankQ = s.value; X.bankView(main); });
    $$('[data-bdel]', main).forEach(function (b) { b.addEventListener('click', function () { delete B[b.getAttribute('data-bdel')]; H.save(); X.bankView(main); H.toast(t('t.deleted')); }); });
    var c = $('#bk-csv'); if (c) c.addEventListener('click', function () {
      var rows = [['format', 'topic', 'stem', 'administrations', 'n', 'p_pooled', 'last_D']];
      list.forEach(function (x) { var p = C.pOf(x.e.item, x.e), last = x.e.adm[x.e.adm.length - 1] || {}; rows.push([x.e.item.type, x.e.item.topicName || '', x.e.item.stem, x.e.adm.length, p.n || 0, fx(p.p, 3), fx(last.D, 3)]); });
      X.download('item-bank.csv', C.csv(rows), 'text/csv');
    });
  };
})();
