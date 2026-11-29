/* Exam studio «صانع الامتحانات» (#exams): blueprint, difficulty, item writing, quality checks, parallel versions,
   printing and exports, grading and item analysis. Logic lives in data/exams-core.js; printing, grading and analysis
   screens in data/exams-ui2.js; interface text in data/exams-i18n.js. Student names and answers are kept in their own
   key on this device, never in the hub state that the general account sync copies. With an account, and only after
   the teacher's one-time confirmation, accounts.js also saves each exam with its students in the account
   (hubData/{uid}/exams), where the platform owner can read them with every view logged. The studio says which. */
(function () {
  'use strict';
  var H = window.Hub; if (!H) return;
  var esc = H.esc, $ = H.$, $$ = H.$$, ic = H.ic;
  var X = window.HubExams = { H: H }, C = null;
  var DEPS = ['data/exams-i18n.js', 'data/exams-core.js', 'data/exams-ui2.js'], loading = null;

  function script(src, done) { var s = document.createElement('script'); s.src = src; s.onload = function () { done(true); }; s.onerror = function () { done(false); }; document.head.appendChild(s); }
  function ready(fn) {
    if (C) return fn(true);
    if (loading) { loading.push(fn); return; }
    loading = [fn];
    (function next(i) {
      if (i === DEPS.length) { C = X.C = window.HubExamsCore; var q = loading; loading = null; q.forEach(function (f) { f(!!C); }); return; }
      script(DEPS[i], function () { next(i + 1); });
    })(0);
  }
  X.script = script; X.ready = ready;

  /* ---------- text and numbers ---------- */
  function t(k, v) { return H.t('ex.' + k, v); }
  function tt(k, v) { return esc(t(k, v)); }
  var AR = '٠١٢٣٤٥٦٧٨٩';
  function num(v) { v = String(v == null ? '' : v).trim().replace(/[٠-٩]/g, function (d) { return AR.indexOf(d); }).replace(/[٫،,]/g, '.').replace(/\s/g, ''); if (v === '') return NaN; var x = Number(v); return isFinite(x) ? x : NaN; }
  function fx(x, d) { return x == null || !isFinite(x) ? '—' : Number(x).toFixed(d == null ? 2 : d); }
  function nb(x, d) { return '<bdi class="num" dir="ltr">' + fx(x, d) + '</bdi>'; }
  function pc(x, d) { return x == null || !isFinite(x) ? '—' : '<bdi class="num" dir="ltr">' + (x * 100).toFixed(d == null ? 0 : d) + '%</bdi>'; }
  function ni(n) { return '<bdi class="num" dir="ltr">' + esc(n) + '</bdi>'; }
  function typeName(y) { return t('type.' + y); }
  function lvName(l) { return t('lv.' + l); }
  function bandName(b) { return t('band.' + b); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  X.t = t; X.tt = tt; X.num = num; X.fx = fx; X.nb = nb; X.pc = pc; X.ni = ni; X.typeName = typeName; X.lvName = lvName; X.bandName = bandName; X.clone = clone;

  /* ---------- stored data: exams and the item bank (no student data here) ---------- */
  function D() {
    var d = H.data('exams');
    if (d.v !== 1) d.v = 1;
    if (!Array.isArray(d.exams)) d.exams = [];
    if (!d.bank || typeof d.bank !== 'object') d.bank = {};
    return d;
  }
  function find(id) { var l = D().exams; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function touch(ex) { if (ex) ex.updated = H.today(); H.save(); }
  X.D = D; X.find = find; X.touch = touch;
  /* Student names and answers: one key in this browser, outside the hub state. With an account and the confirmation,
     accounts.js saves them in the account as well (debounced after each change). */
  var SKEY = 'osom-exams-students-v1';
  function AX() { var A = window.HubAccounts; return A && A.exams ? A.exams : null; }
  /* 'local' (no account: this device only), 'ask' (signed in, not confirmed: nothing leaves), 'acct' (saved in the account) */
  function dataMode() { var a = AX(); return a ? a.mode() : 'local'; }
  function stuAll() { try { var o = JSON.parse(localStorage.getItem(SKEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function stu(id) { var o = stuAll(), s = o[id] || {}; if (!Array.isArray(s.recs)) s.recs = []; return s; }
  function stuSave(id, s) {
    var o = stuAll(); if (s) o[id] = s; else delete o[id];
    try { localStorage.setItem(SKEY, JSON.stringify(o)); } catch (e) { H.toast(t('t.nospace')); return false; }
    var a = AX(); if (a) a.changed();
    return true;
  }
  /* the sentence for the current mode: key + '.acct' with an account, the plain key without one */
  function mk(k) { return dataMode() === 'acct' && H.i18n.has('ex.' + k + '.acct') ? k + '.acct' : k; }
  X.stu = stu; X.stuSave = stuSave; X.SKEY = SKEY; X.dataMode = dataMode; X.mk = mk; X.AX = AX;
  /* the account's save state for students' data, as one short line (empty without an account) */
  function syncLine() {
    var a = AX(); if (!a || dataMode() !== 'acct') return '';
    var s = a.state(), k = H.i18n.has('ex.sync.' + s.sync) ? 'sync.' + s.sync : '';
    return k ? '<p class="mexams-sync small s-' + esc(s.sync) + '" role="status">' + ic(s.sync === 'ok' ? 'check' : 'clock') + '<span>' + tt(k) + '</span></p>' : '';
  }
  X.syncLine = syncLine;
  /* First use with an account: the teacher confirms once that they may enter these students' data. */
  function consentCard() {
    var a = AX(), wait = a ? a.state().waiting : 0;
    return '<section class="mexams-consent" aria-labelledby="mx-cons-h"><h3 id="mx-cons-h">' + ic('admin') + tt('cons.h') + '</h3><p>' + tt('cons.p1') + '</p><p>' + tt('cons.p2') + '</p>' +
      (wait ? '<p class="mexams-note warn">' + ic('clock') + '<span>' + esc(t('cons.wait', { n: wait })) + '</span></p>' : '') +
      '<label class="check mexams-check" for="mx-cons-ok"><input type="checkbox" id="mx-cons-ok"><span>' + tt('cons.check') + '</span></label><p class="err small" id="mx-cons-e" role="alert"></p>' +
      '<p class="row"><button class="btn primary" type="button" id="mx-cons-go">' + tt('cons.go') + '</button></p><p class="small muted">' + tt('cons.p3') + '</p></section>';
  }
  function bindConsent(root, after) {
    var b = $('#mx-cons-go', root); if (!b) return;
    b.addEventListener('click', function () {
      if (!$('#mx-cons-ok', root).checked) { $('#mx-cons-e', root).textContent = t('cons.e'); return; }
      b.disabled = true;
      AX().consent().then(function () { H.toast(t('t.cons')); after(); }, function (e) { b.disabled = false; $('#mx-cons-e', root).textContent = window.HubAccounts.msg(e); });
    });
  }
  X.consentCard = consentCard; X.bindConsent = bindConsent;

  var LEVELS_PRESET = { balanced: [20, 25, 25, 15, 10, 5], basic: [35, 35, 20, 10, 0, 0], higher: [10, 20, 25, 20, 15, 10] };
  function newExam(o) {
    var en = H.lang() === 'en';
    var ex = {
      id: 'x' + H.uid(), created: H.today(), updated: H.today(),
      meta: { title: '', kind: 'final', inst: '', dept: '', course: '', code: '', section: '', term: '', date: '', minutes: 120, lecturer: '', lang: en ? 'en' : 'ar', instr: '', digits: 8, practice: false, pass: 50 },
      bp: { topics: [], levels: LEVELS_PRESET.balanced.slice(), types: { tf: { n: 10, m: 1 }, mcq: { n: 15, m: 1 }, match: { n: 0, m: 4 }, fill: { n: 0, m: 1 }, short: { n: 4, m: 2 }, case: { n: 2, m: 2 }, stat: { n: 2, m: 3 }, essay: { n: 2, m: 10 } } },
      past: { text: '', qs: [] }, bpTab: 'manual',
      diff: { mode: 'auto', kind: 'props', e: 30, m: 50, h: 20, mean: 65, flex: true },
      lab: false, pool: [], items: [], slots: [], picks: [], report: null,
      ver: { n: 2, seed: 1 + Math.floor(Math.random() * 1e6), shuffleQ: true, shuffleO: true, newNumbers: true }, done: {}
    };
    if (o) for (var k in o) ex[k] = o[k];
    return ex;
  }
  X.newExam = newExam;

  /* ---------- the lab bank (lessons and question bank of the scales lab), fetched once when asked for ---------- */
  var LAB = null, labWait = null;
  function lab(done) {
    if (LAB) return done(LAB);
    if (labWait) { labWait.push(done); return; }
    labWait = [done];
    fetch('data/exams-bank.json', { cache: 'force-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { LAB = j; }, function () { LAB = null; }).then(function () { var q = labWait; labWait = null; q.forEach(function (f) { f(LAB); }); });
  }
  X.lab = lab;
  function topicsOf(ex) { return (ex.bp.topics || []).filter(function (x) { return x.name; }); }
  function topicName(ex, id) { var tp = topicsOf(ex).filter(function (x) { return x.id === id; })[0]; return tp ? tp.name : t('topic.none'); }
  X.topicName = topicName; X.topicsOf = topicsOf;
  /* Everything the assembler may choose from: this exam's own items, the lab bank (when switched on), and banked items
     whose topic matches one of this exam's topics. Items from elsewhere are matched to topics by the keyword rule. */
  function pool(ex, done) {
    var tps = topicsOf(ex), ids = {}, out = [], seen = {};
    tps.forEach(function (x) { ids[x.id] = 1; });
    function put(it) { var k = C.bankKey(it); if (seen[k]) return; seen[k] = 1; out.push(it); }
    ex.pool.forEach(put);
    function rest(L) {
      if (L && ex.lab) L.items.forEach(function (it) {
        var x = it;
        if (!ids[it.topic]) { var c = C.classifyTopic(it.stem + ' ' + (it.options || []).join(' '), tps); if (!c.id) return; x = clone(it); x.topic = c.id; }
        put(x);
      });
      var B = D().bank;
      Object.keys(B).forEach(function (k) {
        var e = B[k]; if (!e.item) return;
        var x = e.item, tn = e.item.topicName ? C.norm(e.item.topicName) : '', m = tps.filter(function (tp) { return C.norm(tp.name) === tn; })[0];
        if (m) { x = clone(e.item); x.topic = m.id; } else if (!ids[x.topic]) { var c2 = C.classifyTopic(x.stem, tps); if (!c2.id) return; x = clone(x); x.topic = c2.id; }
        put(x);
      });
      done(out);
    }
    if (ex.lab) lab(rest); else rest(null);
  }
  X.pool = pool;

  /* ---------- small UI pieces ---------- */
  function seg(name, list, cur) { return '<div class="mexams-seg" role="radiogroup">' + list.map(function (o) { return '<label class="mexams-segi"><input type="radio" name="' + name + '" value="' + esc(o[0]) + '"' + (o[0] === cur ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>'; }).join('') + '</div>'; }
  function inp(id, label, val, o) {
    o = o || {};
    var at = ' id="' + id + '" data-k="' + (o.k || id) + '"' + (o.num ? ' inputmode="decimal" dir="ltr" class="num"' : '') + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.max ? ' maxlength="' + o.max + '"' : '');
    var f = o.area ? '<textarea' + at + ' rows="' + (o.rows || 4) + '">' + esc(val == null ? '' : val) + '</textarea>' : '<input type="' + (o.type || 'text') + '"' + at + ' value="' + esc(val == null ? '' : val) + '" autocomplete="off">';
    return '<div class="fld' + (o.cls ? ' ' + o.cls : '') + '"><label for="' + id + '">' + esc(label) + (o.hint ? '<span class="hint">' + esc(o.hint) + '</span>' : '') + '</label>' + f + '</div>';
  }
  function pick(id, label, list, cur, o) { o = o || {}; return '<div class="fld' + (o.cls ? ' ' + o.cls : '') + '"><label for="' + id + '">' + esc(label) + (o.hint ? '<span class="hint">' + esc(o.hint) + '</span>' : '') + '</label><select id="' + id + '" data-k="' + (o.k || id) + '">' + H.opts(list, cur) + '</select></div>'; }
  function note(kind, html) { return '<p class="mexams-note ' + kind + '">' + ic(kind === 'ok' ? 'check' : kind === 'bad' ? 'close' : 'clock') + '<span>' + html + '</span></p>'; }
  function download(name, text, type) {
    var b = new Blob([text], { type: (type || 'text/plain') + ';charset=utf-8' }), u = URL.createObjectURL(b), a = document.createElement('a');
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 400);
    H.toast(t('t.downloaded'));
  }
  function fileName(ex, what, ext) { return (String(ex.meta.code || 'exam').replace(/[^\w؀-ۿ-]+/g, '-') + '-' + what + '.' + ext).replace(/-+/g, '-'); }
  X.seg = seg; X.inp = inp; X.pick = pick; X.note = note; X.download = download; X.fileName = fileName;
  /* One illustration for the section: an answer sheet built from the Kufic unit, with alignment corners and a QR block. */
  function sheetArt(cls) {
    var g = '', r, c;
    for (r = 0; r < 6; r++) for (c = 0; c < 4; c++) {
      var on = (r * 3 + c * 5) % 4 === 0, here = r === 3 && c === 2;
      g += '<rect class="sa-b' + (here ? ' here' : on ? ' on' : '') + '" x="' + (74 + c * 20) + '" y="' + (40 + r * 20) + '" width="12" height="12"/>';
    }
    var q = ''; [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2], [4, 0], [4, 2], [3, 3], [5, 4], [4, 4], [0, 4], [1, 5], [2, 4], [5, 1], [3, 5]].forEach(function (p) { q += '<rect class="sa-q" x="' + (16 + p[0] * 6) + '" y="' + (16 + p[1] * 6) + '" width="6" height="6"/>'; });
    for (r = 0; r < 6; r++) g += '<text class="sa-n" x="64" y="' + (50 + r * 20) + '" text-anchor="end">' + (r + 1) + '</text>';
    return '<svg class="mexams-art' + (cls ? ' ' + cls : '') + '" viewBox="0 0 170 180" aria-hidden="true" focusable="false"><rect class="sa-page" x="4" y="4" width="162" height="172" rx="3"/>' +
      '<rect class="sa-c" x="8" y="8" width="7" height="7"/><rect class="sa-c" x="155" y="8" width="7" height="7"/><rect class="sa-c" x="8" y="165" width="7" height="7"/><rect class="sa-c" x="155" y="165" width="7" height="7"/>' + q +
      '<path class="sa-l" d="M70 20h80M70 28h56"/>' + g + '<path class="sa-l" d="M20 164h60"/></svg>';
  }
  X.sheetArt = sheetArt;

  /* ---------- steps ---------- */
  var STEPS = ['info', 'blueprint', 'pool', 'assemble', 'review', 'print', 'grade', 'analysis'];
  X.STEPS = STEPS;
  function stepDone(ex, s) {
    if (s === 'info') return !!(ex.meta.title || ex.meta.course);
    if (s === 'blueprint') return C.bpCompute(ex.bp).slots.length > 0;
    if (s === 'pool') return ex.pool.length > 0 || ex.lab;
    if (s === 'assemble') return ex.items.length > 0;
    if (s === 'review') return ex.items.length > 0 && ex.items.every(function (it) { return it.review; });
    if (s === 'print') return !!ex.done.print;
    if (s === 'grade') return stu(ex.id).recs.length >= 2;
    if (s === 'analysis') return !!ex.done.bank;
    return false;
  }
  X.stepDone = stepDone;
  function stepper(ex, cur) {
    return '<nav class="mexams-steps" aria-label="' + tt('steps') + '"><ol>' + STEPS.map(function (s, i) {
      var d = stepDone(ex, s), on = s === cur;
      return '<li class="' + (on ? 'mx-here' : d ? 'mx-done' : 'mx-todo') + '"><a href="#exams/' + esc(ex.id) + '/' + s + '"' + (on ? ' aria-current="step"' : '') + '><span class="mexams-sq" aria-hidden="true"></span><span class="mexams-sl"><b class="num">0' + (i + 1) + '</b>' + tt('st.' + s) + '</span>' + (d && !on ? '<span class="sr">' + tt('done') + '</span>' : '') + '</a></li>';
    }).join('') + '</ol></nav>';
  }

  /* ---------- home ---------- */
  function home(main) {
    var d = D(), list = d.exams.slice().sort(function (a, b) { return a.updated < b.updated ? 1 : a.updated > b.updated ? -1 : 0; });
    var banked = Object.keys(d.bank).length;
    var h = '<header class="head mexams-hero"><div class="mexams-hero-t"><p class="mexams-kicker">' + tt('kicker') + '</p><h1 class="mega" data-reveal="words">' + t('h1') + '</h1><p class="lead">' + tt('lead') + '</p>' +
      '<p class="row mexams-cta"><button class="btn primary big" type="button" id="mx-new">' + ic('plus') + tt('new') + '</button><button class="btn big" type="button" id="mx-practice">' + tt('new.practice') + '</button></p></div>' + sheetArt('mexams-hero-art') + '</header>';
    h += '<div class="mexams-home">';
    h += '<section class="mexams-mine" aria-labelledby="mx-mine-h"><h2 class="sec-t" id="mx-mine-h">' + tt('mine') + '</h2>';
    if (!list.length) h += '<div class="mexams-empty">' + sheetArt('mexams-empty-art') + '<div><p class="mexams-empty-t">' + tt('mine.empty') + '</p><p class="muted small">' + tt('mine.empty.say') + '</p></div></div>';
    else h += '<ul class="mexams-list">' + list.map(function (ex) {
      var n = STEPS.filter(function (s) { return stepDone(ex, s); }).length, B = C.bpCompute(ex.bp), recs = stu(ex.id).recs.length;
      return '<li><a class="mexams-row" href="#exams/' + esc(ex.id) + '"><span class="mexams-row-t"><strong dir="auto">' + esc(ex.meta.title || ex.meta.course || t('untitled')) + '</strong><small><bdi dir="auto">' + esc([ex.meta.course, ex.meta.code, ex.meta.section ? t('section.short', { s: ex.meta.section }) : ''].filter(Boolean).join(' · ')) + '</bdi></small></span>' +
        '<span class="mexams-mini" role="img" aria-label="' + esc(t('progress', { n: n, t: STEPS.length })) + '">' + STEPS.map(function (s) { return '<i class="' + (stepDone(ex, s) ? 'on' : '') + '"></i>'; }).join('') + '<b class="num" aria-hidden="true">' + n + '/' + STEPS.length + '</b></span>' +
        '<span class="mexams-row-n small muted">' + esc(t('row.items', { n: ex.items.length || B.N, m: B.totalMarks })) + (recs ? ' · ' + esc(t('row.students', { n: recs })) : '') + (ex.meta.practice ? ' · ' + tt('practice.tag') : '') + '</span>' + ic('fwd', 'mod-go') + '</a></li>';
    }).join('') + '</ul>';
    h += '<p class="row mexams-bankrow"><a class="btn" href="#exams/bank">' + ic('library') + esc(t('bank.link', { n: banked })) + '</a></p></section>';
    h += '<aside class="mexams-kohl" aria-labelledby="mx-promise"><h2 id="mx-promise">' + tt('promise.h') + '</h2><ul>' +
      [dataMode(), 'original', 'practice', 'numbers'].map(function (k) { return '<li' + (k === 'local' || k === 'ask' || k === 'acct' ? ' class="mexams-where" data-where="' + k + '"' : '') + '><strong>' + tt('promise.' + k) + '</strong><span>' + tt('promise.' + k + '.say') + '</span></li>'; }).join('') + '</ul>' + syncLine() + '</aside></div>';
    if (d.exams.length || Object.keys(stuAll()).length) h += '<p class="row mexams-alldel"><button class="btn danger ghost" type="button" id="mx-alldel">' + ic('trash') + tt('all.del') + '</button></p>';
    h += '<section class="mexams-flow" aria-labelledby="mx-flow-h"><h2 class="sec-t" id="mx-flow-h">' + tt('flow.h') + '</h2><ol>' + STEPS.map(function (s, i) { return '<li><span class="num">' + (i < 9 ? '0' : '') + (i + 1) + '</span><strong>' + tt('st.' + s) + '</strong><small>' + tt('st.' + s + '.say') + '</small></li>'; }).join('') + '</ol></section>';
    h += '<section class="mexams-soon" aria-labelledby="mx-soon-h"><h2 class="sec-t" id="mx-soon-h">' + tt('soon.h') + '</h2><ul>' + ['omr', 'photo', 'hand', 'double', 'qti'].map(function (k) { return '<li><span class="tag quiet">' + tt('soon') + '</span><strong>' + tt('soon.' + k) + '</strong></li>'; }).join('') + '</ul></section>';
    main.innerHTML = h;
    $('#mx-new').addEventListener('click', function () { var ex = newExam(); D().exams.push(ex); touch(ex); H.go('#exams/' + ex.id + '/info'); });
    $('#mx-practice').addEventListener('click', function () { var ex = newExam({ bpTab: 'past' }); ex.meta.practice = true; ex.meta.kind = 'practice'; ex.diff.mode = 'past'; D().exams.push(ex); touch(ex); H.go('#exams/' + ex.id + '/blueprint'); });
    var ad = $('#mx-alldel'); if (ad) ad.addEventListener('click', function () {
      if (!window.confirm(t(mk('all.del.ask')))) return;
      ad.disabled = true;
      var a = AX(), done = function () { H.toast(t('t.all.del')); home(main); };
      if (a) a.dropAll().then(done, function (e) { ad.disabled = false; H.toast(window.HubAccounts.msg(e)); });
      else { var dd = D(); dd.exams = []; dd.bank = {}; try { localStorage.setItem(SKEY, '{}'); } catch (e) {} H.save(); done(); }
    });
  }

  /* ---------- the editor shell ---------- */
  function editor(main, ex, step) {
    if (STEPS.indexOf(step) < 0) { step = STEPS.filter(function (s) { return !stepDone(ex, s); })[0] || 'analysis'; }
    var B = C.bpCompute(ex.bp), m = ex.meta;
    main.innerHTML = '<header class="mexams-ed"><p class="mexams-crumb"><a href="#exams">' + tt('kicker') + '</a><span aria-hidden="true">/</span><bdi dir="auto">' + esc(m.code || '') + '</bdi></p>' +
      '<h1 dir="auto">' + esc(m.title || m.course || t('untitled')) + '</h1><p class="mexams-ed-meta small muted">' + esc([m.course, m.section ? t('section.short', { s: m.section }) : '', m.term].filter(Boolean).join(' · ')) + (B.slots.length ? ' · ' + esc(t('row.items', { n: ex.items.length || B.N, m: B.totalMarks })) : '') + (m.practice ? ' · <b class="mexams-prac">' + tt('practice.tag') + '</b>' : '') + '</p></header>' +
      stepper(ex, step) + '<section class="mexams-pane" id="mx-pane" aria-labelledby="mx-step-h"></section>' + nav(ex, step);
    var pane = $('#mx-pane');
    var fn = { info: info, blueprint: blueprint, pool: poolStep, assemble: assembleStep, review: review, print: X.printStep, grade: X.gradeStep, analysis: X.analysisStep }[step];
    fn(pane, ex);
  }
  function nav(ex, step) {
    var i = STEPS.indexOf(step), prev = STEPS[i - 1], next = STEPS[i + 1];
    return '<nav class="mexams-nav" aria-label="' + tt('steps') + '">' + (prev ? '<a class="btn ghost" href="#exams/' + esc(ex.id) + '/' + prev + '">' + ic('back') + tt('st.' + prev) + '</a>' : '<span></span>') + (next ? '<a class="btn ghost" href="#exams/' + esc(ex.id) + '/' + next + '">' + tt('st.' + next) + ic('fwd') + '</a>' : '') + '</nav>';
  }
  function head(step, extra) { return '<div class="mexams-ph"><h2 id="mx-step-h">' + tt('st.' + step) + '</h2><p class="muted">' + tt('st.' + step + '.lead') + '</p>' + (extra || '') + '</div>'; }
  X.head = head; X.editor = editor;
  function bind(root, ex, after) {
    $$('[data-k]', root).forEach(function (el) {
      var ev = el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'radio' ? 'change' : 'input';
      el.addEventListener(ev, function () { after(el.getAttribute('data-k'), el.type === 'checkbox' ? el.checked : el.value, el); touch(ex); });
    });
  }
  X.bind = bind;

  /* ---------- 1. course and exam details ---------- */
  function info(pane, ex) {
    var m = ex.meta;
    var kinds = ['final', 'mid', 'quiz', 'practice'].map(function (k) { return [k, t('kind.' + k)]; });
    pane.innerHTML = head('info') + '<form class="mexams-form" id="mx-info" novalidate><div class="mexams-grid">' +
      inp('m-title', t('f.title'), m.title, { k: 'title', ph: t('f.title.ph') }) + pick('m-kind', t('f.kind'), kinds, m.kind, { k: 'kind' }) +
      inp('m-inst', t('f.inst'), m.inst, { k: 'inst', ph: t('f.inst.ph') }) + inp('m-dept', t('f.dept'), m.dept, { k: 'dept' }) +
      inp('m-course', t('f.course'), m.course, { k: 'course' }) + inp('m-code', t('f.code'), m.code, { k: 'code', ph: 'PSY 312' }) +
      inp('m-section', t('f.section'), m.section, { k: 'section', hint: t('f.section.h') }) + inp('m-term', t('f.term'), m.term, { k: 'term', ph: t('f.term.ph') }) +
      inp('m-date', t('f.date'), m.date, { k: 'date', type: 'date' }) + inp('m-minutes', t('f.minutes'), m.minutes, { k: 'minutes', num: true }) +
      inp('m-lecturer', t('f.lecturer'), m.lecturer, { k: 'lecturer', hint: t('optional') }) + pick('m-lang', t('f.lang'), [['ar', t('lang.ar')], ['en', t('lang.en')]], m.lang, { k: 'lang', hint: t('f.lang.h') }) +
      inp('m-digits', t('f.digits'), m.digits, { k: 'digits', num: true, hint: t('f.digits.h') }) + inp('m-pass', t('f.pass'), m.pass, { k: 'pass', num: true, hint: t('f.pass.h') }) +
      '</div>' + inp('m-instr', t('f.instr'), m.instr, { k: 'instr', area: true, rows: 4, hint: t('f.instr.h') }) +
      '<label class="check mexams-check" for="m-practice"><input type="checkbox" id="m-practice" data-k="practice"' + (m.practice ? ' checked' : '') + '><span>' + tt('f.practice') + '</span></label></form>' +
      '<p class="row mexams-end"><a class="btn primary" href="#exams/' + esc(ex.id) + '/blueprint">' + tt('to.blueprint') + ic('fwd') + '</a><button class="btn danger" type="button" id="mx-del">' + ic('trash') + tt('delete') + '</button><button class="btn" type="button" id="mx-dup">' + tt('duplicate') + '</button></p>';
    bind(pane, ex, function (k, v) {
      if (k === 'minutes' || k === 'digits' || k === 'pass') { var x = num(v); if (isFinite(x)) m[k] = k === 'digits' ? Math.max(3, Math.min(12, Math.round(x))) : x; }
      else if (k === 'practice') m.practice = !!v; else m[k] = v;
      if (k === 'kind' && v === 'practice') { m.practice = true; $('#m-practice').checked = true; }
    });
    $('#mx-del').addEventListener('click', function () {
      if (!window.confirm(t(mk('delete.ask')))) return;
      var d = D(), a = AX(); d.exams = d.exams.filter(function (x) { return x.id !== ex.id; });
      if (a) a.drop(ex.id);
      stuSave(ex.id, null); H.save(); H.go('#exams');
    });
    $('#mx-dup').addEventListener('click', function () {
      var c = clone(ex); c.id = 'x' + H.uid(); c.created = c.updated = H.today(); c.meta.title = t('copy.of', { t: ex.meta.title || ex.meta.course || '' }); c.done = {}; delete c.frozen;
      c.items.forEach(function (it) { it.review = false; }); D().exams.push(c); touch(c); H.go('#exams/' + c.id + '/info'); H.toast(t('t.duplicated'));
    });
  }

  /* ---------- 2. blueprint ---------- */
  function blueprint(pane, ex) {
    var tab = ex.bpTab === 'past' ? 'past' : 'manual';
    pane.innerHTML = head('blueprint') + '<div class="mexams-tabs" role="tablist"><button type="button" role="tab" data-tab="manual" aria-selected="' + (tab === 'manual') + '">' + tt('bp.manual') + '</button><button type="button" role="tab" data-tab="past" aria-selected="' + (tab === 'past') + '">' + tt('bp.past') + '</button></div><div id="mx-bp"></div>';
    $$('[data-tab]', pane).forEach(function (b) { b.addEventListener('click', function () { ex.bpTab = b.getAttribute('data-tab'); touch(ex); blueprint(pane, ex); }); });
    if (tab === 'past') pastTab($('#mx-bp'), ex); else manualTab($('#mx-bp'), ex);
  }
  function bpTable(ex) {
    var B = C.bpCompute(ex.bp), tps = B.topics;
    if (!B.N) return '<div class="mexams-empty slim">' + note('warn', tt(tps.length ? 'bp.empty.types' : 'bp.empty.topics')) + '</div>';
    var tw = C.mean([0]), totW = tps.reduce(function (s, x) { return s + (+x.w || 0); }, 0);
    var h = '<div class="tablewrap mexams-tw"><table class="mexams-bpt"><caption>' + esc(t('bp.table.cap', { n: B.N, m: B.totalMarks })) + '</caption><thead><tr><th scope="col">' + tt('bp.topic') + '</th>' + [1, 2, 3, 4, 5, 6].map(function (l) { return '<th scope="col"><span class="mexams-lv l' + l + '">' + esc(lvName(l)) + '</span></th>'; }).join('') + '<th scope="col">' + tt('bp.items') + '</th><th scope="col">' + tt('bp.marks') + '</th><th scope="col">' + tt('bp.share') + '</th></tr></thead><tbody>';
    tps.forEach(function (tp) {
      var row = B.matrix[tp.id] || {}, n = 0, mk = 0;
      h += '<tr><th scope="row" dir="auto">' + esc(tp.name) + '</th>' + [1, 2, 3, 4, 5, 6].map(function (l) { var c = row[l]; if (c) { n += c.n; mk += c.marks; } return '<td class="num">' + (c ? '<b>' + c.n + '</b><small>' + esc(t('marks.n', { n: c.marks })) + '</small>' : '<span class="muted" aria-label="0">·</span>') + '</td>'; }).join('') +
        '<td class="num"><b>' + n + '</b></td><td class="num">' + mk + '</td><td class="num">' + pc(B.totalMarks ? mk / B.totalMarks : 0) + ' <small class="muted">' + esc(t('bp.of.weight', { w: Math.round((+tp.w || 0) / (totW || 1) * 100) })) + '</small></td></tr>';
    });
    h += '</tbody><tfoot><tr><th scope="row">' + tt('total') + '</th>' + [1, 2, 3, 4, 5, 6].map(function (l) { return '<td class="num">' + B.levelN[l] + '</td>'; }).join('') + '<td class="num"><b>' + B.N + '</b></td><td class="num"><b>' + B.totalMarks + '</b></td><td></td></tr></tfoot></table></div>';
    h += '<p class="mexams-typesum small">' + C.TYPES.filter(function (y) { return B.typeN[y]; }).map(function (y) { return '<span><b class="num">' + B.typeN[y] + '</b> ' + esc(typeName(y)) + ' × <bdi class="num">' + ex.bp.types[y].m + '</bdi></span>'; }).join('') + '</p>';
    B.notes.forEach(function (n) { h += note('warn', esc(t('bp.note.fit', { y: typeName(n.type), l: lvName(n.level) }))); });
    return h;
  }
  X.bpTable = bpTable;
  function manualTab(box, ex) {
    var bp = ex.bp;
    var h = '<div class="mexams-bpgrid"><section class="mexams-card" aria-labelledby="bp-t-h"><h3 id="bp-t-h">' + tt('bp.topics') + '</h3><p class="small muted">' + tt('bp.topics.say') + '</p><div class="mexams-topics" id="bp-topics">' +
      bp.topics.map(function (tp, i) {
        return '<div class="mexams-topic" data-i="' + i + '"><input type="text" data-tk="name" aria-label="' + tt('bp.topic.name') + '" value="' + esc(tp.name) + '" placeholder="' + tt('bp.topic.name') + '"><input type="text" class="num" inputmode="decimal" dir="ltr" data-tk="w" aria-label="' + tt('bp.weight') + '" value="' + esc(tp.w) + '"><input type="text" data-tk="kw" aria-label="' + tt('bp.kw') + '" value="' + esc((tp.kw || []).join('، ')) + '" placeholder="' + tt('bp.kw.ph') + '"><button class="btn icon" type="button" data-del="' + i + '" aria-label="' + esc(t('bp.topic.del', { t: tp.name || '' })) + '">' + ic('close') + '</button></div>';
      }).join('') + '</div><p class="row"><button class="btn" type="button" id="bp-add">' + ic('plus') + tt('bp.topic.add') + '</button><button class="btn ghost" type="button" id="bp-lab">' + tt('bp.topic.lab') + '</button></p></section>' +
      '<section class="mexams-card" aria-labelledby="bp-l-h"><h3 id="bp-l-h">' + tt('bp.levels') + '</h3><p class="small muted">' + tt('bp.levels.say') + '</p><div class="mexams-levels">' +
      [1, 2, 3, 4, 5, 6].map(function (l) { return '<label class="mexams-lvf"><span class="mexams-lv l' + l + '">' + esc(lvName(l)) + '</span><input type="text" class="num" inputmode="decimal" dir="ltr" data-lw="' + (l - 1) + '" value="' + esc(bp.levels[l - 1]) + '" aria-label="' + esc(t('bp.level.w', { l: lvName(l) })) + '"></label>'; }).join('') +
      '</div><p class="row mexams-presets">' + ['balanced', 'basic', 'higher'].map(function (k) { return '<button class="btn ghost" type="button" data-preset="' + k + '">' + tt('preset.' + k) + '</button>'; }).join('') + '</p></section>' +
      '<section class="mexams-card wide" aria-labelledby="bp-y-h"><h3 id="bp-y-h">' + tt('bp.types') + '</h3><div class="mexams-types">' +
      C.TYPES.map(function (y) { var v = bp.types[y] || { n: 0, m: 1 }; return '<div class="mexams-type"><span class="mexams-tname">' + esc(typeName(y)) + '<small>' + tt('type.' + y + '.say') + '</small></span><label><span>' + tt('bp.count') + '</span><input type="text" class="num" inputmode="numeric" dir="ltr" data-yn="' + y + '" value="' + esc(v.n) + '"></label><label><span>' + tt('bp.marks.each') + '</span><input type="text" class="num" inputmode="decimal" dir="ltr" data-ym="' + y + '" value="' + esc(v.m) + '"></label></div>'; }).join('') +
      '</div></section></div><section class="mexams-result" aria-live="polite" id="bp-result">' + bpTable(ex) + '</section>' +
      '<p class="row mexams-end"><a class="btn primary" href="#exams/' + esc(ex.id) + '/pool">' + tt('to.pool') + ic('fwd') + '</a></p>';
    box.innerHTML = h;
    function redraw() { $('#bp-result').innerHTML = bpTable(ex); touch(ex); }
    $$('#bp-topics [data-tk]', box).forEach(function (el) {
      el.addEventListener('input', function () {
        var i = +el.closest('[data-i]').getAttribute('data-i'), k = el.getAttribute('data-tk'), tp = bp.topics[i];
        if (k === 'w') { var x = num(el.value); tp.w = isFinite(x) ? Math.max(0, x) : 0; } else if (k === 'kw') tp.kw = el.value.split(/[،,]/).map(function (s) { return s.trim(); }).filter(Boolean); else tp.name = el.value;
        redraw();
      });
    });
    $$('[data-del]', box).forEach(function (b) { b.addEventListener('click', function () { bp.topics.splice(+b.getAttribute('data-del'), 1); touch(ex); manualTab(box, ex); }); });
    $('#bp-add', box).addEventListener('click', function () { bp.topics.push({ id: 't' + H.uid(), name: '', w: 10, kw: [] }); touch(ex); manualTab(box, ex); var l = $$('#bp-topics input[data-tk="name"]', box); if (l.length) l[l.length - 1].focus(); });
    $('#bp-lab', box).addEventListener('click', function () {
      lab(function (L) {
        if (!L) return H.toast(t('t.labfail'));
        var have = {}; bp.topics.forEach(function (x) { have[x.id] = 1; });
        L.topics.forEach(function (x) { if (!have[x.id]) bp.topics.push({ id: x.id, name: H.lang() === 'en' && ex.meta.lang === 'en' ? x.en : x.name, w: 10, kw: x.kw.slice() }); });
        ex.lab = true; touch(ex); manualTab(box, ex); H.toast(t('t.labtopics', { n: L.topics.length }));
      });
    });
    $$('[data-lw]', box).forEach(function (el) { el.addEventListener('input', function () { var x = num(el.value); bp.levels[+el.getAttribute('data-lw')] = isFinite(x) ? Math.max(0, x) : 0; redraw(); }); });
    $$('[data-preset]', box).forEach(function (b) { b.addEventListener('click', function () { bp.levels = LEVELS_PRESET[b.getAttribute('data-preset')].slice(); touch(ex); manualTab(box, ex); }); });
    $$('[data-yn],[data-ym]', box).forEach(function (el) {
      el.addEventListener('input', function () {
        var y = el.getAttribute('data-yn') || el.getAttribute('data-ym'), x = num(el.value), v = bp.types[y] = bp.types[y] || { n: 0, m: 1 };
        if (el.hasAttribute('data-yn')) v.n = isFinite(x) ? Math.max(0, Math.min(200, Math.round(x))) : 0; else v.m = isFinite(x) ? Math.max(0, x) : 0;
        redraw();
      });
    });
  }
  function pastTab(box, ex) {
    var P = ex.past, tps = topicsOf(ex);
    var h = note('warn', tt('past.honest')) + '<div class="mexams-pastgrid"><section class="mexams-card"><h3>' + tt('past.paste') + '</h3><p class="small muted">' + tt('past.paste.say') + '</p>' +
      '<label class="sr" for="past-text">' + tt('past.paste') + '</label><textarea id="past-text" rows="10" dir="auto" placeholder="' + esc(t('past.ph')) + '">' + esc(P.text) + '</textarea><p class="row"><button class="btn' + (P.qs.length ? '' : ' primary') + '" type="button" id="past-go">' + tt('past.read') + '</button><button class="btn ghost" type="button" id="past-sample">' + tt('past.sample') + '</button></p></section>' +
      '<section class="mexams-card soon-card"><span class="tag quiet">' + tt('soon') + '</span><h3>' + tt('past.photo') + '</h3><p class="small muted">' + tt('past.photo.say') + '</p><button class="btn" type="button" disabled>' + tt('past.photo.btn') + '</button></section></div>';
    if (!tps.length) h += note('warn', tt('past.topics.first'));
    if (P.qs.length) {
      var dif = C.pastDifficulty(P.qs);
      h += '<section class="mexams-card wide" aria-labelledby="past-h"><h3 id="past-h">' + esc(t('past.found', { n: P.qs.length })) + '</h3><p class="small muted">' + tt('past.rules') + '</p><div class="tablewrap mexams-tw"><table class="mexams-past"><thead><tr><th>#</th><th>' + tt('q') + '</th><th>' + tt('format') + '</th><th>' + tt('level') + '</th><th>' + tt('bp.topic') + '</th><th>' + tt('bp.marks') + '</th><th><abbr title="' + tt('p.long') + '">p</abbr></th><th><abbr title="' + tt('D.long') + '">D</abbr></th></tr></thead><tbody>' +
        P.qs.map(function (q, i) {
          return '<tr data-q="' + i + '"><td class="num">' + (i + 1) + '</td><td class="mexams-qtext" dir="auto">' + esc(q.stem.slice(0, 140)) + (q.opts.length ? '<small>' + esc(t('past.opts', { n: q.opts.length })) + '</small>' : '') + '</td>' +
            '<td><select data-pq="type" aria-label="' + tt('format') + '">' + H.opts(C.TYPES.map(function (y) { return [y, typeName(y)]; }), q.type) + '</select><small class="mexams-why">' + esc(whyType(q)) + '</small></td>' +
            '<td><select data-pq="bloom" aria-label="' + tt('level') + '">' + H.opts([1, 2, 3, 4, 5, 6].map(function (l) { return [String(l), lvName(l)]; }), String(q.bloom)) + '</select><small class="mexams-why">' + esc(whyBloom(q)) + '</small></td>' +
            '<td><select data-pq="topic" aria-label="' + tt('bp.topic') + '"><option value="">' + tt('topic.none') + '</option>' + H.opts(tps.map(function (x) { return [x.id, x.name]; }), q.topic) + '</select>' + (q.topicWhy ? '<small class="mexams-why">' + esc(t('why.kw', { w: q.topicWhy })) + '</small>' : '') + '</td>' +
            '<td><input type="text" class="num" dir="ltr" inputmode="decimal" data-pq="marks" aria-label="' + tt('bp.marks') + '" value="' + esc(q.marks || '') + '"></td>' +
            '<td><input type="text" class="num" dir="ltr" inputmode="decimal" data-pq="p" aria-label="p" value="' + esc(q.p == null ? '' : q.p) + '"></td><td><input type="text" class="num" dir="ltr" inputmode="decimal" data-pq="D" aria-label="D" value="' + esc(q.D == null ? '' : q.D) + '"></td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="mexams-pastsum"><p>' + esc(t('past.diff', { e: Math.round(dif.props.e * 100), m: Math.round(dif.props.m * 100), h: Math.round(dif.props.h * 100), mean: Math.round(dif.mean * 100) })) + ' <b class="mexams-est">' + esc(dif.real ? t('past.est.mixed', { n: dif.real }) : t('past.est')) + '</b></p>' +
        '<p class="row"><button class="btn primary" type="button" id="past-use">' + tt('past.use') + '</button></p></div></section>';
    }
    box.innerHTML = h;
    $('#past-text', box).addEventListener('input', function (e) { P.text = e.target.value; touch(ex); });
    $('#past-sample', box).addEventListener('click', function () { P.text = t('past.sample.text'); touch(ex); pastTab(box, ex); });
    $('#past-go', box).addEventListener('click', function () {
      P.text = $('#past-text', box).value; P.qs = C.parseQuestions(P.text, topicsOf(ex));
      touch(ex); pastTab(box, ex); H.toast(t('t.read', { n: P.qs.length }));
    });
    $$('[data-pq]', box).forEach(function (el) {
      el.addEventListener('change', function () {
        var q = P.qs[+el.closest('[data-q]').getAttribute('data-q')], k = el.getAttribute('data-pq'), v = el.value;
        if (k === 'bloom') { q.bloom = +v; q.bloomRule = 'lecturer'; } else if (k === 'type') { q.type = v; q.typeWhy = 'lecturer'; } else if (k === 'topic') { q.topic = v; q.topicWhy = ''; }
        else { var x = num(v); if (k === 'marks') q.marks = isFinite(x) ? x : 0; else q[k] = isFinite(x) ? x : null; }
        touch(ex); pastTab(box, ex);
      });
    });
    var use = $('#past-use', box);
    if (use) use.addEventListener('click', function () {
      var tpsNow = topicsOf(ex), nb2 = C.bpFromPast(P.qs, tpsNow.length ? tpsNow : [{ id: 'general', name: t('topic.general') }]);
      var w = {}; nb2.topics.forEach(function (x) { w[x.id] = x.w; });
      if (tpsNow.length) tpsNow.forEach(function (x) { x.w = w[x.id] || 0; }); else ex.bp.topics = nb2.topics.map(function (x) { return { id: x.id, name: x.name || t('topic.general'), w: x.w, kw: [] }; });
      ex.bp.levels = nb2.levels; ex.bp.types = nb2.types;
      var dif = C.pastDifficulty(P.qs); ex.diff.mode = 'past'; ex.diff.past = dif; ex.meta.practice = true; if (ex.meta.kind !== 'practice') ex.meta.kind = 'practice';
      if (!ex.meta.title) ex.meta.title = t('practice.title');
      ex.bpTab = 'manual'; touch(ex); H.toast(t('t.pastused')); blueprint(box.closest('#mx-pane'), ex);
    });
  }
  function whyType(q) { var w = String(q.typeWhy || ''); if (w === 'lecturer') return t('why.lecturer'); if (/^options:/.test(w)) return t('why.options', { n: w.split(':')[1] }); if (/^header:/.test(w)) return t('why.header'); return t('why.t.' + w); }
  function whyBloom(q) { if (q.bloomRule === 'lecturer') return t('why.lecturer'); if (q.bloomRule === 'verb') return t('why.verb', { w: q.bloomWhy }); if (q.bloomRule === 'numbers') return t('why.numbers'); return t('why.format'); }
  X.whyBloom = whyBloom;

  /* ---------- 3. question pool ---------- */
  function poolStep(pane, ex) {
    pane.innerHTML = head('pool') + '<div id="mx-pool">' + note('warn', tt('loading')) + '</div>';
    pool(ex, function (all) { if (!$('#mx-pool')) return; drawPool($('#mx-pool'), ex, all); });
  }
  var POOL_SHOW = 12;
  function drawPool(box, ex, all) {
    var tps = topicsOf(ex), B = C.bpCompute(ex.bp), bank = D().bank, f = ex.poolFilter || {};
    var cover = C.TYPES.filter(function (y) { return B.typeN[y]; }).map(function (y) {
      var need = B.typeN[y], have = all.filter(function (it) { return it.type === y && tps.some(function (x) { return x.id === it.topic; }); }).length;
      return '<li class="' + (have >= need ? 'ok' : 'short') + '">' + ic(have >= need ? 'check' : 'clock') + '<span><b>' + esc(typeName(y)) + '</b> ' + esc(t('pool.cover', { have: have, need: need })) + '</span></li>';
    }).join('');
    var tOpts = tps.map(function (x) { return [x.id, x.name]; });
    var src = '<div class="mexams-sources">' +
      '<section class="mexams-card src-mat"><h3>' + tt('src.mat') + '</h3><p class="small muted">' + tt('src.mat.say') + '</p><label class="sr" for="mat-text">' + tt('src.mat') + '</label><textarea id="mat-text" rows="7" dir="auto" placeholder="' + esc(t('src.mat.ph')) + '">' + esc(ex.mat || '') + '</textarea>' +
      '<div class="mexams-grid two">' + pick('mat-topic', t('bp.topic'), tOpts, ex.matTopic || (tps[0] && tps[0].id) || '', { k: 'matTopic' }) + '</div>' +
      '<fieldset class="mexams-fmts"><legend>' + tt('src.formats') + '</legend>' + C.TYPES.map(function (y) { return '<label class="check"><input type="checkbox" data-fmt="' + y + '"' + ((ex.matTypes || C.TYPES).indexOf(y) > -1 ? ' checked' : '') + '><span>' + esc(typeName(y)) + '</span></label>'; }).join('') + '</fieldset>' +
      '<p class="row"><button class="btn primary" type="button" id="mat-go">' + tt('src.mat.go') + '</button><button class="btn ghost" type="button" id="mat-sample">' + tt('src.mat.sample') + '</button></p><p class="small muted" id="mat-out" aria-live="polite"></p></section>' +
      '<section class="mexams-card src-lab"><h3>' + tt('src.lab') + '</h3><p class="small muted">' + tt('src.lab.say') + '</p><label class="check"><input type="checkbox" id="lab-on"' + (ex.lab ? ' checked' : '') + '><span>' + tt('src.lab.on') + '</span></label><p class="row"><button class="btn" type="button" id="lab-gloss">' + tt('src.lab.gloss') + '</button></p><p class="small muted">' + tt('src.lab.lang') + '</p></section>' +
      '<section class="mexams-card src-stat"><h3>' + tt('src.stat') + '</h3><p class="small muted">' + tt('src.stat.say') + '</p><div class="mexams-checks">' + C.STATS_GEN.map(function (g) { return '<label class="check"><input type="checkbox" data-gen="' + g + '" checked><span>' + tt('gen.' + g) + '</span></label>'; }).join('') + '</div>' +
      '<div class="mexams-grid two">' + pick('stat-topic', t('bp.topic'), tOpts, ex.statTopic || (tps[0] && tps[0].id) || '', { k: 'statTopic' }) + '</div><p class="row"><button class="btn" type="button" id="stat-go">' + tt('src.stat.go') + '</button><button class="btn" type="button" id="case-go">' + tt('src.case.go') + '</button></p></section>' +
      '<section class="mexams-card src-paste"><h3>' + tt('src.paste') + '</h3><p class="small muted">' + tt('src.paste.say') + '</p><label class="sr" for="paste-text">' + tt('src.paste') + '</label><textarea id="paste-text" rows="5" dir="auto" placeholder="' + esc(t('src.paste.ph')) + '"></textarea><p class="row"><button class="btn" type="button" id="paste-go">' + tt('src.paste.go') + '</button><button class="btn ghost" type="button" id="own-go">' + ic('plus') + tt('src.own') + '</button></p></section>' +
      '<section class="mexams-card src-ai" id="ai-box"><h3>' + tt('src.ai') + '</h3><div id="ai-state"></div></section></div>';
    var filtered = all.filter(function (it) { return (!f.type || it.type === f.type) && (!f.topic || it.topic === f.topic) && (!f.src || (it.src || 'template') === f.src) && (!f.band || C.band(C.pOf(it, bank[C.bankKey(it)]).p) === f.band); });
    var shown = filtered.slice(0, ex.poolShow || POOL_SHOW);
    var list = '<section class="mexams-poollist" aria-labelledby="pool-h"><div class="mexams-ph2"><h3 id="pool-h">' + esc(t('pool.count', { n: all.length })) + '</h3><div class="mexams-filters">' +
      '<select data-pf="type" aria-label="' + tt('format') + '"><option value="">' + tt('all.formats') + '</option>' + H.opts(C.TYPES.map(function (y) { return [y, typeName(y)]; }), f.type || '') + '</select>' +
      '<select data-pf="topic" aria-label="' + tt('bp.topic') + '"><option value="">' + tt('all.topics') + '</option>' + H.opts(tOpts, f.topic || '') + '</select>' +
      '<select data-pf="band" aria-label="' + tt('difficulty') + '"><option value="">' + tt('all.bands') + '</option>' + H.opts(['e', 'm', 'h'].map(function (b) { return [b, bandName(b)]; }), f.band || '') + '</select>' +
      '<select data-pf="src" aria-label="' + tt('source') + '"><option value="">' + tt('all.sources') + '</option>' + H.opts(['template', 'lab', 'stat', 'case', 'paste', 'own', 'bank'].map(function (s) { return [s, t('src.k.' + s)]; }), f.src || '') + '</select></div></div>' +
      (filtered.length ? '<ul class="mexams-items">' + shown.map(function (it) { return poolRow(ex, it, bank); }).join('') + '</ul>' + (filtered.length > shown.length ? '<p><button class="btn" type="button" id="pool-more">' + esc(t('show.more', { n: filtered.length - shown.length })) + '</button></p>' : '') : '<div class="mexams-empty slim"><p>' + tt(all.length ? 'pool.none.filter' : 'pool.none') + '</p></div>') + '</section>';
    box.innerHTML = '<ul class="mexams-cover" aria-label="' + tt('pool.cover.h') + '">' + cover + '</ul>' + src + '<div id="own-box"></div>' + list + '<p class="row mexams-end"><a class="btn" href="#exams/' + esc(ex.id) + '/assemble">' + tt('to.assemble') + ic('fwd') + '</a></p>';
    function redraw() { touch(ex); pool(ex, function (a) { if ($('#mx-pool')) drawPool($('#mx-pool'), ex, a); }); }
    function addItems(items, srcK) { items.forEach(function (it) { if (!it.src || srcK) it.src = srcK || it.src; it.review = false; ex.pool.push(it); }); redraw(); }
    bind($('.mexams-sources', box), ex, function (k, v) { ex[k] = v; });
    $('#mat-text', box).addEventListener('input', function (e) { ex.mat = e.target.value; touch(ex); });
    $$('[data-fmt]', box).forEach(function (c) { c.addEventListener('change', function () { ex.matTypes = $$('[data-fmt]', box).filter(function (x) { return x.checked; }).map(function (x) { return x.getAttribute('data-fmt'); }); touch(ex); }); });
    $('#mat-sample', box).addEventListener('click', function () { ex.mat = t('src.mat.sample.text'); touch(ex); $('#mat-text', box).value = ex.mat; });
    $('#mat-go', box).addEventListener('click', function () {
      var F = C.facts(ex.mat || '', ex.meta.lang), out = $('#mat-out', box);
      if (!F.defs.length && !F.lists.length && !F.causes.length) { out.textContent = t('src.mat.none'); return; }
      var items = C.write(F, { lang: ex.meta.lang, topic: ex.matTopic || (tps[0] && tps[0].id) || '', seed: Math.floor(Math.random() * 1e9), types: ex.matTypes || C.TYPES, per: 6 });
      addItems(items, 'template'); H.toast(t('t.written', { n: items.length, d: F.defs.length, l: F.lists.length, c: F.causes.length }));
    });
    $('#lab-on', box).addEventListener('change', function (e) { ex.lab = e.target.checked; redraw(); });
    $('#lab-gloss', box).addEventListener('click', function () {
      lab(function (L) {
        if (!L) return H.toast(t('t.labfail'));
        var made = [];
        tps.forEach(function (tp, k) {
          var defs = L.gloss.concat(L.quick).filter(function (g) { return g.topic === tp.id || (!L.topics.some(function (x) { return x.id === tp.id; }) && C.classifyTopic(g.term + ' ' + g.def, [tp]).id); }).map(function (g) { return { term: g.term, def: g.def, cop: /ة$/.test(g.term.split(' ')[0]) ? 'هي' : 'هو' }; });
          if (defs.length >= 2) made = made.concat(C.write({ defs: defs, lists: [], causes: [] }, { lang: 'ar', topic: tp.id, seed: 101 + k + Math.floor(Math.random() * 1e6), per: 4, types: ['mcq', 'tf', 'fill', 'match', 'short', 'essay'] }));
        });
        if (!made.length) return H.toast(t('t.labnone'));
        addItems(made, 'lab'); H.toast(t('t.written.lab', { n: made.length }));
      });
    });
    $('#stat-go', box).addEventListener('click', function () {
      var gens = $$('[data-gen]', box).filter(function (x) { return x.checked; }).map(function (x) { return x.getAttribute('data-gen'); }), tp = ex.statTopic || (tps[0] && tps[0].id) || '';
      addItems(gens.map(function (g) { var it = C.statItem(g, Math.floor(Math.random() * 4e9), ex.meta.lang, tp); return it; }), 'stat'); H.toast(t('t.added', { n: gens.length }));
    });
    $('#case-go', box).addEventListener('click', function () {
      var tp = ex.statTopic || (tps[0] && tps[0].id) || '', r = C.rng(Math.floor(Math.random() * 1e9));
      addItems(C.CASES.map(function (c) { return C.caseItem(c, r, ex.meta.lang, tp); }), 'case'); H.toast(t('t.added', { n: C.CASES.length }));
    });
    $('#paste-go', box).addEventListener('click', function () {
      var qs = C.parseQuestions($('#paste-text', box).value, tps), items = qs.map(function (q) { return fromParsed(q, ex); }).filter(Boolean);
      if (!items.length) return H.toast(t('t.read', { n: 0 }));
      addItems(items, 'paste'); H.toast(t('t.read', { n: items.length }));
    });
    $('#own-go', box).addEventListener('click', function () { X.editItem($('#own-box', box), ex, null, function (it) { it.src = 'own'; addItems([it], 'own'); }); });
    $$('[data-pf]', box).forEach(function (s) { s.addEventListener('change', function () { ex.poolFilter = ex.poolFilter || {}; ex.poolFilter[s.getAttribute('data-pf')] = s.value; ex.poolShow = POOL_SHOW; touch(ex); drawPool(box, ex, all); }); });
    var more = $('#pool-more', box); if (more) more.addEventListener('click', function () { ex.poolShow = (ex.poolShow || POOL_SHOW) + 48; drawPool(box, ex, all); });
    $$('[data-pdel]', box).forEach(function (b) { b.addEventListener('click', function () { var id = b.getAttribute('data-pdel'); ex.pool = ex.pool.filter(function (x) { return x.id !== id; }); redraw(); }); });
    $$('[data-pedit]', box).forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-pedit'), it = ex.pool.filter(function (x) { return x.id === id; })[0]; if (!it) return;
        var holder = b.closest('li').querySelector('.mexams-edit-slot');
        X.editItem(holder, ex, it, function (nit) { for (var k in nit) it[k] = nit[k]; redraw(); });
      });
    });
    aiState($('#ai-state', box), ex);
  }
  function fromParsed(q, ex) {
    var base = { id: 'q' + H.uid(), type: q.type, topic: q.topic || (topicsOf(ex)[0] || {}).id || '', bloom: q.bloom, stem: q.stem, marks: q.marks || (q.type === 'essay' ? 10 : q.type === 'stat' ? 3 : 1), lang: ex.meta.lang, steps: q.steps };
    if (q.type === 'mcq' || q.type === 'case') { if (q.opts.length < 2) return null; base.options = q.opts; base.key = q.key >= 0 ? q.key : 0; base.keyGuess = !(q.key >= 0); }
    if (q.type === 'tf') { base.key = q.tfKey != null ? q.tfKey : true; base.keyGuess = q.tfKey == null; base.just = q.ans || ''; }
    if (q.type === 'fill' || q.type === 'short') base.answer = q.ans || '';
    if (q.type === 'stat') { var a = num(q.ans); base.answer = isFinite(a) ? a : NaN; base.tol = 0.01; }
    if (q.type === 'match') { if (!q.pairs || q.pairs.length < 2) return null; base.left = q.pairs.map(function (p) { return p[0]; }); base.right = q.pairs.map(function (p) { return p[1]; }); base.pairs = base.left.map(function (x, i) { return i; }); base.marks = q.pairs.length; }
    if (q.type === 'essay') { base.model = q.ans || ''; base.words = 250; base.rubric = C.rubric(Math.max(2, q.bloom), base.marks, ex.meta.lang); }
    return C.mkItem(base);
  }
  X.fromParsed = fromParsed;
  function poolRow(ex, it, bank) {
    var p = C.pOf(it, bank[C.bankKey(it)]), b = C.band(p.p), own = ex.pool.some(function (x) { return x.id === it.id; });
    return '<li class="mexams-it' + (own ? ' own' : '') + '"><div class="mexams-it-h"><span class="mexams-ty">' + esc(typeName(it.type)) + '</span><span class="mexams-lv l' + it.bloom + '">' + esc(lvName(it.bloom)) + '</span><span class="small muted" dir="auto">' + esc(topicName(ex, it.topic)) + '</span>' + pBadge(p, b) + '<span class="small muted">' + esc(t('src.k.' + (it.src || 'template'))) + '</span></div>' +
      '<p class="mexams-it-s" dir="auto">' + esc((it.vignette ? it.vignette + ' ' : '') + it.stem).slice(0, 220) + '</p>' +
      (own ? '<p class="mexams-it-a"><button class="btn ghost" type="button" data-pedit="' + esc(it.id) + '">' + tt('edit') + '</button><button class="btn icon" type="button" data-pdel="' + esc(it.id) + '" aria-label="' + tt('delete.item') + '">' + ic('trash') + '</button></p><div class="mexams-edit-slot"></div>' : '') + '</li>';
  }
  function pBadge(p, b) {
    return '<span class="mexams-p b-' + b + '" title="' + esc(t('p.src.' + p.src, { n: p.n || 0 })) + '"><span class="mexams-pdot" aria-hidden="true"></span><bdi class="num" dir="ltr">p ' + fx(p.p) + '</bdi><span>' + esc(bandName(b)) + '</span>' + (p.src === 'est' ? '<span class="mexams-est-t">' + tt('est.short') + '</span>' : p.src === 'bank' ? '<span class="mexams-real">' + esc(t('real.short', { n: p.n })) + '</span>' : '<span class="mexams-est-t">' + tt('over.short') + '</span>') + '</span>';
  }
  X.pBadge = pBadge;
  /* Online drafting through the platform's assistant, only when its online mode is set up; offline the templates do the work. */
  function aiOnline() {
    var g = window.HubAssistantConfig, site = g && typeof g.base === 'string' ? g.base.trim() : '', c = (H.data('assistant').cfg) || {};
    if (H.can && !H.can('assistant/online')) return false;
    if (c.mode === 'offline') return false;
    if (c.mode === 'worker') return /^https:\/\//.test(c.base || site);
    if (c.mode === 'byok') { try { return !!localStorage.getItem('hub-assistant-key'); } catch (e) { return false; } }
    return /^https:\/\//.test(site);
  }
  function aiState(box, ex) {
    function draw() {
      var on = aiOnline();
      box.innerHTML = on ? '<p class="small muted">' + tt('src.ai.on') + '</p><p class="row"><button class="btn" type="button" id="ai-go">' + tt('src.ai.go') + '</button></p>' :
        note('warn', tt('src.ai.off')) + '<p class="row"><button class="btn" type="button" disabled aria-disabled="true">' + tt('src.ai.go') + '</button></p>';
      var go = $('#ai-go', box);
      if (go) go.addEventListener('click', function () {
        var text = String(ex.mat || '').slice(0, 2500);
        if (!text.trim()) return H.toast(t('src.ai.need'));
        var ask = t('src.ai.prompt', { lang: ex.meta.lang === 'en' ? 'English' : 'العربية الفصحى' }) + '\n\n' + text;
        H.loadMod('assistant', function (ok) { if (ok && window.HubAssistant) window.HubAssistant.open({ context: { label: t('kicker'), route: 'exams' }, ask: ask }); });
      });
    }
    if (window.HubAssistantConfig) draw(); else script('data/assistant-config.js', draw);
  }
  X.aiOnline = aiOnline;

  /* ---------- 4. difficulty and assembly ---------- */
  function targetOf(ex) {
    var d = ex.diff;
    if (d.mode === 'auto') return { mode: 'auto' };
    if (d.mode === 'past') { var P = d.past || (ex.past.qs.length ? C.pastDifficulty(ex.past.qs) : null); return P ? { mode: 'past', props: P.props, mean: P.mean } : { mode: 'auto' }; }
    if (d.kind === 'mean') return { mode: 'mean', mean: (+d.mean || 65) / 100 };
    return { mode: 'props', e: +d.e || 0, m: +d.m || 0, h: +d.h || 0 };
  }
  X.targetOf = targetOf;
  function assembleStep(pane, ex) {
    var d = ex.diff, P = ex.past.qs.length ? C.pastDifficulty(ex.past.qs) : d.past || null;
    var modes = '<div class="mexams-modes" role="radiogroup" aria-label="' + tt('diff.mode') + '">' + ['manual', 'auto', 'past'].map(function (k, i) {
      return '<label class="mexams-mode' + (d.mode === k ? ' on' : '') + '"><input type="radio" name="dmode" value="' + k + '"' + (d.mode === k ? ' checked' : '') + '><span class="mexams-mode-n num">0' + (i + 1) + '</span><strong>' + tt('mode.' + k) + '</strong><small>' + tt('mode.' + k + '.say') + '</small></label>';
    }).join('') + '</div>';
    var body = '';
    if (d.mode === 'manual') {
      body = seg('dkind', [['props', t('kind.props')], ['mean', t('kind.mean')]], d.kind) + (d.kind === 'mean' ?
        '<div class="mexams-grid three">' + inp('d-mean', t('d.mean'), d.mean, { num: true, k: 'mean', hint: t('d.mean.h') }) + '</div>' :
        '<div class="mexams-grid three">' + ['e', 'm', 'h'].map(function (b) { return inp('d-' + b, t('d.' + b), d[b], { num: true, k: b, hint: t('band.' + b + '.range') }); }).join('') + '</div><p class="small muted" id="d-sum"></p>');
    } else if (d.mode === 'auto') body = '<p class="mexams-explain">' + tt('mode.auto.rule') + '</p>';
    else body = P ? '<p class="mexams-explain">' + esc(t('past.diff', { e: Math.round(P.props.e * 100), m: Math.round(P.props.m * 100), h: Math.round(P.props.h * 100), mean: Math.round(P.mean * 100) })) + ' <b class="mexams-est">' + esc(P.real ? t('past.est.mixed', { n: P.real }) : t('past.est')) + '</b></p>' : note('warn', tt('mode.past.none') + ' <a href="#exams/' + esc(ex.id) + '/blueprint">' + tt('st.blueprint') + '</a>');
    var frozen = !!ex.frozen;
    pane.innerHTML = head('assemble') + modes + '<div class="mexams-card mexams-dset">' + body +
      '<label class="check mexams-check" for="d-flex"><input type="checkbox" id="d-flex" data-k="flex"' + (d.flex ? ' checked' : '') + '><span>' + tt('d.flex') + '</span></label>' +
      '<p class="small muted">' + esc(t('bands.rule')) + ' ' + esc(t('tol.rule', { p: C.TOL.props, m: C.TOL.mean, t: C.TOL.topic })) + '</p></div>' +
      (frozen ? note('warn', tt('frozen.say')) : '') +
      '<p class="row mexams-end"><button class="btn primary big" type="button" id="d-go"' + (frozen ? ' disabled' : '') + '>' + tt(ex.items.length ? 'd.again' : 'd.go') + '</button></p><div id="d-report" aria-live="polite">' + (ex.report ? reportHtml(ex, ex.report) : '') + '</div>';
    $$('input[name="dmode"]', pane).forEach(function (r) { r.addEventListener('change', function () { d.mode = r.value; touch(ex); assembleStep(pane, ex); }); });
    $$('input[name="dkind"]', pane).forEach(function (r) { r.addEventListener('change', function () { d.kind = r.value; touch(ex); assembleStep(pane, ex); }); });
    function sumNote() { var s = $('#d-sum', pane); if (s) { var tot = (+d.e || 0) + (+d.m || 0) + (+d.h || 0); s.textContent = t('d.sum', { n: tot }) + (Math.abs(tot - 100) > 0.5 ? ' ' + t('d.sum.norm') : ''); } }
    bind($('.mexams-dset', pane), ex, function (k, v) { if (k === 'flex') d.flex = !!v; else { var x = num(v); d[k] = isFinite(x) ? Math.max(0, Math.min(100, x)) : 0; } sumNote(); });
    sumNote();
    $('#d-go', pane).addEventListener('click', function () {
      var btn = this; btn.disabled = true;
      pool(ex, function (all) {
        var B = C.bpCompute(ex.bp);
        if (!B.N) { btn.disabled = false; return H.toast(t('t.nobp')); }
        var A = C.assemble(B.slots, all, targetOf(ex), { seed: ex.ver.seed, bank: D().bank, flex: d.flex });
        var by = {}, prev = {}; all.forEach(function (it) { by[it.id] = it; }); ex.items.forEach(function (it) { prev[it.id] = it; });
        ex.items = A.picks.filter(Boolean).map(function (id) { return prev[id] || clone(by[id]); });
        ex.slots = B.slots; ex.picks = A.picks; ex.report = A.report; touch(ex);
        H.toast(t(A.report.ok ? 't.assembled.ok' : 't.assembled.off'));
        X.editor($('#main'), ex, 'assemble');
      });
    });
  }
  /* Target against achieved, drawn as paired bars with the numbers written on them. */
  function bandBars(r) {
    var rows = ['e', 'm', 'h'].map(function (b) { return { b: b, t: r.target ? r.target[b] : null, a: r.achieved[b], n: r.counts[b], tn: r.targetN ? r.targetN[b] : null }; });
    var W = 420, rh = 50, H2 = rows.length * rh + 10, R = H.rtl(), x0 = 118, span = W - x0 - 46, g = '';
    rows.forEach(function (row, i) {
      var y = 10 + i * rh;
      function X1(v) { return R ? W - x0 - v * span : x0 + v * span; }
      g += '<text class="mxb-lab" x="' + (R ? W - 4 : 4) + '" y="' + (y + 22) + '" text-anchor="' + (R ? 'end' : 'start') + '">' + esc(bandName(row.b)) + '</text>';
      if (row.t != null) g += '<rect class="mxb-t" x="' + (R ? X1(row.t) : x0) + '" y="' + y + '" width="' + Math.max(1, row.t * span).toFixed(1) + '" height="14"><title>' + esc(t('target') + ': ' + Math.round(row.t * 100) + '%') + '</title></rect>';
      g += '<rect class="mxb-a" x="' + (R ? X1(row.a) : x0) + '" y="' + (y + 17) + '" width="' + Math.max(1, row.a * span).toFixed(1) + '" height="14"><title>' + esc(t('achieved') + ': ' + Math.round(row.a * 100) + '%') + '</title></rect>';
      g += '<text class="mxb-v" x="' + (R ? X1(Math.max(row.a, row.t || 0)) - 6 : X1(Math.max(row.a, row.t || 0)) + 6) + '" y="' + (y + 27) + '" text-anchor="' + (R ? 'end' : 'start') + '">' + Math.round(row.a * 100) + '%' + (row.t != null ? ' / ' + Math.round(row.t * 100) + '%' : '') + '</text>';
    });
    var label = rows.map(function (row) { return bandName(row.b) + ': ' + t('achieved') + ' ' + Math.round(row.a * 100) + '%' + (row.t != null ? '، ' + t('target') + ' ' + Math.round(row.t * 100) + '%' : ''); }).join('؛ ');
    return '<figure class="mexams-bars"><svg class="mx-svg" viewBox="0 0 ' + W + ' ' + H2 + '" role="img" aria-label="' + esc(label) + '">' + g + '</svg><ul class="hc-legend">' + (r.target ? '<li><i class="hc-sw mxb-sw-t" aria-hidden="true"></i>' + tt('target') + '</li>' : '') + '<li><i class="hc-sw mxb-sw-a" aria-hidden="true"></i>' + tt('achieved') + '</li></ul></figure>' +
      H.charts.table(t('bars.cap'), [t('difficulty'), t('target'), t('achieved'), t('items.n')], rows.map(function (row) { return [esc(bandName(row.b)), row.t != null ? Math.round(row.t * 100) + '% (' + row.tn + ')' : '—', Math.round(row.a * 100) + '%', String(row.n)]; }));
  }
  function reportHtml(ex, r) {
    var h = '<section class="mexams-report ' + (r.ok ? 'ok' : 'off') + '" aria-labelledby="rep-h"><div class="mexams-verdict">' + ic(r.ok ? 'check' : 'clock') + '<div><h3 id="rep-h">' + tt(r.ok ? 'rep.ok' : 'rep.off') + '</h3><p>' + esc(t('rep.filled', { f: r.filled, n: r.N })) + '</p></div></div><div class="mexams-rep-grid"><div>';
    if (r.target) h += '<p class="mexams-big"><span><span class="num">' + fx(r.dev, 1) + '</span><span class="mexams-unit">' + tt('pts') + '</span></span><small>' + esc(t('rep.dev', { tol: r.tol })) + '</small></p>';
    if (r.targetMean != null) h += '<p class="mexams-big"><span><span class="num">' + fx(r.meanDev, 1) + '</span><span class="mexams-unit">' + tt('pts') + '</span></span><small>' + esc(t(r.mode === 'auto' ? 'rep.meanDev.auto' : 'rep.meanDev', { a: Math.round(r.mean * 100), t: Math.round(r.targetMean * 100), tol: r.meanTol })) + '</small></p>';
    else h += '<p class="small muted">' + esc(t('rep.mean', { a: Math.round(r.mean * 100) })) + '</p>';
    if (r.topics) h += '<p class="small">' + esc(t('rep.topics', { d: fx(r.topicDev, 1), tol: r.topicTol })) + '</p>';
    h += '<p class="small muted">' + esc(t('rep.src', { b: r.src.bank, o: r.src.over, e: r.src.est })) + '</p>' + (r.src.est ? '<p class="small"><b class="mexams-est">' + tt('rep.est') + '</b></p>' : '') + '</div><div>' + bandBars(r) + '</div></div>';
    if (r.missing.length) h += note('bad', esc(t('rep.missing', { n: r.missing.length })) + ' ' + esc(missingSay(ex, r)));
    var lvMove = 0; (ex.picks || []).forEach(function (id, i) { var it = ex.items.filter(function (x) { return x.id === id; })[0], s = ex.slots[i]; if (it && s && it.bloom !== s.level) lvMove++; });
    if (lvMove) h += note('warn', esc(t('rep.levels', { n: lvMove })));
    if (!r.ok) h += '<p class="small">' + tt('rep.howto') + '</p>';
    h += '<p class="row mexams-end"><a class="btn" href="#exams/' + esc(ex.id) + '/review">' + tt('to.review') + ic('fwd') + '</a></p></section>';
    return h;
  }
  function missingSay(ex, r) {
    var c = {}; r.missing.forEach(function (i) { var s = ex.slots[i]; if (!s) return; var k = typeName(s.type) + ' — ' + topicName(ex, s.topic); c[k] = (c[k] || 0) + 1; });
    return Object.keys(c).map(function (k) { return k + ' (' + c[k] + ')'; }).join('، ');
  }

  /* ---------- 5. review and quality ---------- */
  function review(pane, ex) {
    if (!ex.items.length) { pane.innerHTML = head('review') + '<div class="mexams-empty">' + sheetArt('mexams-empty-art') + '<div><p class="mexams-empty-t">' + tt('rev.empty') + '</p><p><a class="btn primary" href="#exams/' + esc(ex.id) + '/assemble">' + tt('st.assemble') + '</a></p></div></div>'; return; }
    var vers = C.makeVersions(ex.items, 1, ex.ver.seed), rows = C.keyRows(ex.items, vers[0]), bank = D().bank;
    var qe = C.qualityExam(ex.items, rows, +ex.meta.minutes || 0, ex.meta.lang), byId = {}, flagsAll = 0;
    ex.items.forEach(function (it) { byId[it.id] = it; });
    var reviewed = ex.items.filter(function (it) { return it.review; }).length;
    var h = head('review', '<p class="mexams-revcount"><b class="num">' + reviewed + '</b> / <span class="num">' + ex.items.length + '</span> ' + tt('rev.done') + '</p>');
    var unbal = qe.some(function (f) { return f.code === 'positions' || f.code === 'runs'; });
    h += '<section class="mexams-card mexams-qexam" aria-labelledby="qe-h"><h3 id="qe-h">' + tt('q.exam') + '</h3><ul class="mexams-flags">' + qe.map(function (f) { return '<li class="lv-' + f.lvl + '">' + ic(f.lvl === 'ok' ? 'check' : f.lvl === 'bad' ? 'close' : 'clock') + '<span>' + esc(flagText(f, ex, byId, rows)) + '</span></li>'; }).join('') + '</ul>' + (unbal && !ex.frozen ? '<p class="row"><button class="btn" type="button" id="rev-bal">' + tt('rev.balance') + '</button></p>' : '') + '</section>';
    var sec = '';
    h += '<ol class="mexams-review">' + vers[0].order.map(function (id, i) {
      var it = byId[id], fl = C.qualityItem(it), p = C.pOf(it, bank[C.bankKey(it)]);
      flagsAll += fl.length;
      var head2 = it.type !== sec ? '<li class="mexams-sec"><h3>' + esc(typeName(it.type)) + '</h3></li>' : ''; sec = it.type;
      return head2 + '<li class="mexams-ri' + (it.review ? ' ok' : '') + '" data-id="' + esc(id) + '"><div class="mexams-ri-h"><span class="mexams-no num">' + (i + 1) + '</span><span class="mexams-lv l' + it.bloom + '">' + esc(lvName(it.bloom)) + '</span><span class="small muted" dir="auto">' + esc(topicName(ex, it.topic)) + '</span><span class="small num">' + esc(t('marks.n', { n: it.marks })) + '</span>' + pBadge(p, C.band(p.p)) + '</div>' +
        itemBody(it, ex) +
        (fl.length ? '<ul class="mexams-flags item">' + fl.map(function (f) { return '<li class="lv-' + f.lvl + '">' + ic(f.lvl === 'bad' ? 'close' : 'clock') + '<span>' + esc(flagText(f, ex)) + '</span></li>'; }).join('') + '</ul>' : '') +
        '<div class="mexams-ri-m">' + (fl.length ? '' : '<span class="mexams-clean small">' + ic('check') + tt('q.clean') + '</span>') + (p.parts ? '<details class="mexams-why-p"><summary>' + tt('p.why') + '</summary><p class="small">' + esc(partsText(p.parts)) + '</p></details>' : '') + '</div>' +
        (it.keyGuess ? note('bad', tt('rev.keyguess')) : '') +
        '<div class="mexams-ri-a"><label class="check"><input type="checkbox" data-rev="' + esc(id) + '"' + (it.review ? ' checked' : '') + '><span>' + tt('rev.mark') + '</span></label><button class="btn ghost" type="button" data-edit="' + esc(id) + '">' + tt('edit') + '</button><button class="btn ghost" type="button" data-swap="' + esc(id) + '"' + (ex.frozen ? ' disabled' : '') + '>' + tt('rev.swap') + '</button><label class="mexams-over"><span>' + tt('p.over') + '</span><input type="text" class="num" dir="ltr" inputmode="decimal" data-over="' + esc(id) + '" value="' + esc(it.pOver == null ? '' : it.pOver) + '" aria-label="' + tt('p.over') + '"></label></div><div class="mexams-edit-slot"></div></li>';
    }).join('') + '</ol>';
    h += '<p class="row mexams-end"><button class="btn" type="button" id="rev-all">' + tt('rev.all') + '</button><a class="btn primary" href="#exams/' + esc(ex.id) + '/print">' + tt('to.print') + ic('fwd') + '</a></p>';
    pane.innerHTML = h;
    $$('[data-rev]', pane).forEach(function (c) { c.addEventListener('change', function () { byId[c.getAttribute('data-rev')].review = c.checked; c.closest('.mexams-ri').classList.toggle('ok', c.checked); touch(ex); var n = ex.items.filter(function (x) { return x.review; }).length; $('.mexams-revcount b', pane).textContent = n; }); });
    $$('[data-over]', pane).forEach(function (el) { el.addEventListener('change', function () { var x = num(el.value), it = byId[el.getAttribute('data-over')]; if (isFinite(x) && x >= 0 && x <= 1) it.pOver = x; else { delete it.pOver; el.value = ''; } touch(ex); review(pane, ex); }); });
    var bal = $('#rev-bal', pane); if (bal) bal.addEventListener('click', function () { var n = C.balanceKeys(ex.items, ex.ver.seed); touch(ex); H.toast(t('t.balanced', { n: n })); review(pane, ex); });
    $('#rev-all', pane).addEventListener('click', function () { if (!window.confirm(t('rev.all.ask'))) return; ex.items.forEach(function (it) { it.review = true; }); touch(ex); review(pane, ex); });
    $$('[data-edit]', pane).forEach(function (b) {
      b.addEventListener('click', function () {
        var it = byId[b.getAttribute('data-edit')], slot = b.closest('.mexams-ri').querySelector('.mexams-edit-slot');
        X.editItem(slot, ex, it, function (nit) { for (var k in nit) it[k] = nit[k]; it.review = false; touch(ex); review(pane, ex); });
      });
    });
    $$('[data-swap]', pane).forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-swap'), i = (ex.picks || []).indexOf(id), slot = ex.slots[i], cur = byId[id];
        pool(ex, function (all) {
          var used = {}; ex.items.forEach(function (x) { used[x.id] = 1; });
          var pc0 = C.pOf(cur, bank[C.bankKey(cur)]).p;
          var c = all.filter(function (x) { return !used[x.id] && x.type === cur.type && x.topic === cur.topic; }).sort(function (a, b2) { return (Math.abs(a.bloom - (slot ? slot.level : cur.bloom)) - Math.abs(b2.bloom - (slot ? slot.level : cur.bloom))) || (Math.abs(C.pOf(a, bank[C.bankKey(a)]).p - pc0) - Math.abs(C.pOf(b2, bank[C.bankKey(b2)]).p - pc0)); })[0];
          if (!c) return H.toast(t('t.noswap'));
          var k = ex.items.indexOf(cur); ex.items[k] = clone(c); if (i > -1) ex.picks[i] = c.id; touch(ex); H.toast(t('t.swapped')); review(pane, ex);
        });
      });
    });
  }
  function partsText(parts) {
    return parts.map(function (p) { var v = (p[1] > 0 && p[0] !== 'bloom' ? '+' : '') + fx(p[1]); return t('part.' + p[0], { v: v, n: p[2] == null ? '' : p[2] }); }).join(' ؛ ');
  }
  X.partsText = partsText;
  function flagText(f, ex, byId, rows) {
    var v = { w: f.w || '', n: f.n == null ? '' : f.n, m: f.m == null ? '' : f.m };
    if (f.pos) v.pos = f.pos.map(function (x, i) { return C.VL[i] + ': ' + x; }).join('، ');
    if (f.code === 'cross-clue' && rows) { var na = 0, nb2 = 0; rows.forEach(function (r) { if (r.id === f.a) na = r.no; if (r.id === f.b) nb2 = r.no; }); v.a = na; v.b = nb2; }
    return t('flag.' + f.code, v);
  }
  X.flagText = flagText;
  /* the item as the lecturer reads it while reviewing */
  function itemBody(it, ex) {
    var L = ex.meta.lang === 'en' ? C.EN_LET : C.AR_LET, h = '';
    if (it.vignette) h += '<p class="mexams-vig" dir="auto">' + esc(it.vignette) + '</p>';
    h += '<p class="mexams-stem" dir="auto">' + esc(it.stem) + '</p>';
    if (it.type === 'mcq' || it.type === 'case') h += '<ol class="mexams-opts" dir="auto">' + it.options.map(function (o, i) { return '<li class="' + (i === it.key ? 'key' : '') + '"><b>' + L[i] + '</b><span>' + esc(o) + '</span>' + (i === it.key ? '<span class="sr">' + tt('key') + '</span>' + ic('check') : '') + '</li>'; }).join('') + '</ol>';
    if (it.type === 'tf') h += '<p class="mexams-key">' + tt('key') + ': <b>' + tt(it.key ? 'true' : 'false') + '</b>' + (it.just ? ' — <span dir="auto">' + esc(it.just) + '</span>' : '') + '</p>';
    if (it.type === 'fill' || it.type === 'short') h += '<p class="mexams-key">' + tt('key') + ': <span dir="auto">' + esc(it.answer || '—') + '</span></p>';
    if (it.type === 'stat') h += '<p class="mexams-key">' + tt('key') + ': ' + nb(it.answer) + ' <small class="muted">(± ' + esc(it.tol) + ')</small>' + (it.solution ? '<br><small dir="auto">' + esc(it.solution) + '</small>' : '') + '</p>';
    if (it.type === 'match') h += '<div class="mexams-match"><ol dir="auto">' + it.left.map(function (l, i) { return '<li>' + esc(l) + ' ← <b>' + (ex.meta.lang === 'en' ? C.EN_LET : C.AR_LET)[it.pairs[i]] + '</b></li>'; }).join('') + '</ol><ol class="lettered" dir="auto">' + it.right.map(function (r, i) { return '<li><b>' + L[i] + '</b> ' + esc(r) + '</li>'; }).join('') + '</ol></div>';
    if (it.type === 'essay') h += essayBox(it);
    return h;
  }
  function essayBox(it) {
    var rb = it.rubric || { criteria: [] }, h = '<div class="mexams-essay"><p class="small">' + esc(t('words.n', { n: it.words || '—' })) + '</p>';
    if (it.model) h += '<details><summary>' + tt('model') + '</summary><p class="mexams-model" dir="auto">' + esc(it.model).replace(/\n/g, '<br>') + '</p></details>';
    if (rb.mode === 'holistic') h += '<div class="tablewrap"><table class="mexams-rub"><caption>' + tt('rub.holistic') + '</caption><thead><tr><th>' + tt('rub.level') + '</th><th>' + tt('bp.marks') + '</th><th>' + tt('rub.desc') + '</th></tr></thead><tbody>' + (rb.holistic || []).map(function (b) { return '<tr><th scope="row">' + esc(b.label) + '</th><td class="num">' + esc(b.marks) + '</td><td dir="auto">' + esc(b.desc) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    else h += '<div class="tablewrap"><table class="mexams-rub"><caption>' + tt('rub.analytic') + '</caption><thead><tr><th>' + tt('rub.crit') + '</th>' + ((rb.criteria[0] || { levels: [] }).levels.map(function (l) { return '<th>' + esc(l.label) + '</th>'; }).join('')) + '</tr></thead><tbody>' + rb.criteria.map(function (c) { return '<tr><th scope="row" dir="auto">' + esc(c.name) + ' <small class="num">(' + esc(c.max) + ')</small></th>' + c.levels.map(function (l) { return '<td><b class="num">' + esc(l.marks) + '</b><small dir="auto">' + esc(l.desc) + '</small></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    return h + '</div>';
  }
  X.itemBody = itemBody; X.essayBox = essayBox;

  /* ---------- the item editor (every format) ---------- */
  X.editItem = function (slot, ex, it, done) {
    var tps = topicsOf(ex), isNew = !it, x = clone(it || { id: 'o' + H.uid(), type: 'mcq', topic: (tps[0] || {}).id || '', bloom: 2, stem: '', options: ['', '', '', ''], key: 0, marks: 1, lang: ex.meta.lang, src: 'own' });
    var frozen = !!ex.frozen && !isNew;
    function lines(a) { return (a || []).join('\n'); }
    function draw() {
      var y = x.type, h = '<form class="mexams-editor" novalidate><div class="mexams-grid three">' +
        pick('ed-type', t('format'), C.TYPES.map(function (k) { return [k, typeName(k)]; }), y, { k: 'type' }) +
        pick('ed-topic', t('bp.topic'), tps.map(function (tp) { return [tp.id, tp.name]; }), x.topic, { k: 'topic' }) +
        pick('ed-bloom', t('level'), [1, 2, 3, 4, 5, 6].map(function (l) { return [String(l), lvName(l)]; }), String(x.bloom), { k: 'bloom' }) +
        inp('ed-marks', t('bp.marks'), x.marks, { k: 'marks', num: true }) + '</div>';
      if (y === 'case') h += inp('ed-vig', t('ed.vignette'), x.vignette || '', { k: 'vignette', area: true, rows: 3 });
      h += inp('ed-stem', t(y === 'essay' ? 'ed.prompt' : 'ed.stem'), x.stem, { k: 'stem', area: true, rows: 3 });
      if (y === 'mcq' || y === 'case') {
        x.options = x.options && x.options.length ? x.options : ['', '', '', ''];
        h += '<fieldset class="mexams-edopts"><legend>' + tt('ed.options') + '</legend>' + x.options.map(function (o, i) { return '<div class="mexams-edopt"><label class="mexams-keyr"><input type="radio" name="ed-key" value="' + i + '"' + (i === x.key ? ' checked' : '') + '><span class="sr">' + esc(t('ed.key.n', { n: i + 1 })) + '</span></label><input type="text" data-opt="' + i + '" dir="auto" value="' + esc(o) + '" aria-label="' + esc(t('ed.option.n', { n: i + 1 })) + '">' + (x.options.length > 2 && !frozen ? '<button class="btn icon" type="button" data-optdel="' + i + '" aria-label="' + esc(t('ed.option.del', { n: i + 1 })) + '">' + ic('close') + '</button>' : '') + '</div>'; }).join('') +
          (x.options.length < 6 && !frozen ? '<button class="btn ghost" type="button" id="ed-optadd">' + ic('plus') + tt('ed.option.add') + '</button>' : '') + '<p class="small muted">' + tt('ed.key.say') + '</p></fieldset>';
      }
      if (y === 'tf') h += '<div class="mexams-grid two">' + pick('ed-tf', t('key'), [['1', t('true')], ['0', t('false')]], x.key ? '1' : '0', { k: 'tfkey' }) + '</div>' + inp('ed-just', t('ed.just'), x.just || '', { k: 'just', area: true, rows: 2 });
      if (y === 'fill' || y === 'short') h += inp('ed-ans', t('ed.answer'), x.answer || '', { k: 'answer', area: y === 'short', rows: 2, hint: t('ed.answer.h') });
      if (y === 'stat') h += x.gen ? '<p class="small">' + esc(t('ed.stat.gen', { g: t('gen.' + x.gen) })) + ' ' + nb(x.answer) + '</p><p class="row"><button class="btn" type="button" id="ed-renum">' + tt('ed.renum') + '</button></p>' : '<div class="mexams-grid two">' + inp('ed-ans', t('ed.answer.num'), x.answer, { k: 'answer', num: true }) + inp('ed-tol', t('ed.tol'), x.tol == null ? 0.01 : x.tol, { k: 'tol', num: true }) + '</div>';
      if (y === 'match') { x.left = x.left || []; x.right = x.right || []; h += '<div class="mexams-grid two">' + inp('ed-left', t('ed.left'), lines(x.left), { k: 'left', area: true, rows: 5, hint: t('ed.lines') }) + inp('ed-right', t('ed.right'), lines(x.right), { k: 'right', area: true, rows: 5, hint: t('ed.lines') }) + '</div><div class="mexams-grid three">' + x.left.map(function (l, i) { return pick('ed-pair' + i, t('ed.pair', { n: i + 1 }), x.right.map(function (r, j) { return [String(j), (ex.meta.lang === 'en' ? C.EN_LET : C.AR_LET)[j] + ' ' + r.slice(0, 30)]; }), String((x.pairs || [])[i] == null ? '' : x.pairs[i]), { k: 'pair' + i }); }).join('') + '</div>'; }
      if (y === 'essay') {
        x.rubric = x.rubric || C.rubric(Math.max(2, x.bloom), +x.marks || 10, ex.meta.lang);
        h += '<div class="mexams-grid two">' + inp('ed-words', t('ed.words'), x.words || 250, { k: 'words', num: true }) + pick('ed-rmode', t('ed.rmode'), [['analytic', t('rub.analytic')], ['holistic', t('rub.holistic')]], x.rubric.mode, { k: 'rmode' }) + '</div>' + inp('ed-model', t('model'), x.model || '', { k: 'model', area: true, rows: 4 });
        if (x.rubric.mode === 'holistic') h += '<fieldset class="mexams-rubed"><legend>' + tt('rub.holistic') + '</legend>' + x.rubric.holistic.map(function (b, i) { return '<div class="mexams-rubrow"><input type="text" data-hl="' + i + '" value="' + esc(b.label) + '" aria-label="' + tt('rub.level') + '"><input type="text" class="num" dir="ltr" data-hm="' + i + '" value="' + esc(b.marks) + '" aria-label="' + tt('bp.marks') + '"><input type="text" data-hd="' + i + '" dir="auto" value="' + esc(b.desc) + '" aria-label="' + tt('rub.desc') + '"></div>'; }).join('') + '</fieldset>';
        else h += '<fieldset class="mexams-rubed"><legend>' + tt('rub.analytic') + '</legend>' + x.rubric.criteria.map(function (c, i) { return '<div class="mexams-rubrow"><input type="text" data-cn="' + i + '" dir="auto" value="' + esc(c.name) + '" aria-label="' + tt('rub.crit') + '"><input type="text" class="num" dir="ltr" data-cm="' + i + '" value="' + esc(c.max) + '" aria-label="' + esc(t('rub.max')) + '"><button class="btn icon" type="button" data-cdel="' + i + '" aria-label="' + tt('rub.del') + '">' + ic('close') + '</button></div>'; }).join('') + '<button class="btn ghost" type="button" id="ed-cadd">' + ic('plus') + tt('rub.add') + '</button><p class="small muted" id="ed-rsum"></p></fieldset>';
      }
      h += '<p class="err small" id="ed-err" role="alert"></p><p class="row"><button class="btn primary" type="submit">' + tt(isNew ? 'ed.add' : 'ed.save') + '</button><button class="btn" type="button" id="ed-cancel">' + tt('cancel') + '</button></p></form>';
      slot.innerHTML = h;
      var form = $('form', slot);
      function rsum() { var e = $('#ed-rsum', slot); if (e) { var s = x.rubric.criteria.reduce(function (a, c) { return a + (+c.max || 0); }, 0); e.textContent = t('rub.sum', { s: s, m: x.marks }); } }
      rsum();
      $$('[data-k]', form).forEach(function (el) {
        el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', function () {
          var k = el.getAttribute('data-k'), v = el.value;
          if (k === 'type') { x.type = v; if ((v === 'mcq' || v === 'case') && !x.options) { x.options = ['', '', '', '']; x.key = 0; } return draw(); }
          if (k === 'bloom') x.bloom = +v; else if (k === 'marks' || k === 'words' || k === 'tol' || (k === 'answer' && x.type === 'stat')) { var n = num(v); x[k] = isFinite(n) ? n : (k === 'answer' ? NaN : 0); if (k === 'marks') rsum(); }
          else if (k === 'tfkey') x.key = v === '1'; else if (k === 'left' || k === 'right') { x[k] = v.split('\n').map(function (s) { return s.trim(); }).filter(Boolean); }
          else if (k === 'rmode') { x.rubric.mode = v; return draw(); } else if (/^pair/.test(k)) { x.pairs = x.pairs || []; x.pairs[+k.slice(4)] = +v; }
          else x[k] = v;
        });
      });
      $$('[data-opt]', form).forEach(function (el) { el.addEventListener('input', function () { x.options[+el.getAttribute('data-opt')] = el.value; }); });
      $$('input[name="ed-key"]', form).forEach(function (r) { r.addEventListener('change', function () { x.key = +r.value; }); });
      $$('[data-optdel]', form).forEach(function (b) { b.addEventListener('click', function () { var i = +b.getAttribute('data-optdel'); x.options.splice(i, 1); if (x.key >= x.options.length || x.key === i) x.key = 0; else if (x.key > i) x.key--; draw(); }); });
      var oa = $('#ed-optadd', form); if (oa) oa.addEventListener('click', function () { x.options.push(''); draw(); });
      var rn = $('#ed-renum', form); if (rn) rn.addEventListener('click', function () { var s = Math.floor(Math.random() * 4e9), n = C.statItem(x.gen, s, x.lang || ex.meta.lang, x.topic); x.seed = n.seed; x.stem = n.stem; x.answer = n.answer; x.solution = n.solution; draw(); });
      $$('[data-cn],[data-cm]', form).forEach(function (el) { el.addEventListener('input', function () { var i = +(el.getAttribute('data-cn') || el.getAttribute('data-cm')), c = x.rubric.criteria[i]; if (el.hasAttribute('data-cn')) c.name = el.value; else { var n = num(el.value); c.max = isFinite(n) ? n : 0; c.levels = [1, 0.75, 0.5, 0.25].map(function (f, j) { var L0 = (c.levels || [])[j] || {}; return { label: L0.label || '', desc: L0.desc || '', marks: Math.round(c.max * f * 2) / 2 }; }); rsum(); } }); });
      $$('[data-cdel]', form).forEach(function (b) { b.addEventListener('click', function () { x.rubric.criteria.splice(+b.getAttribute('data-cdel'), 1); draw(); }); });
      var ca = $('#ed-cadd', form); if (ca) ca.addEventListener('click', function () { var lv = C.rubric(Math.max(2, x.bloom), 4, ex.meta.lang).criteria[0].levels.map(function (l) { return { label: l.label, marks: 0, desc: '' }; }); x.rubric.criteria.push({ name: '', max: 0, levels: lv }); draw(); });
      $$('[data-hl],[data-hm],[data-hd]', form).forEach(function (el) { el.addEventListener('input', function () { var i = +(el.getAttribute('data-hl') || el.getAttribute('data-hm') || el.getAttribute('data-hd')), b = x.rubric.holistic[i]; if (el.hasAttribute('data-hl')) b.label = el.value; else if (el.hasAttribute('data-hm')) { var n = num(el.value); b.marks = isFinite(n) ? n : 0; } else b.desc = el.value; }); });
      $('#ed-cancel', form).addEventListener('click', function () { slot.innerHTML = ''; });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var err = !String(x.stem || '').trim() ? 'ed.e.stem' : (x.type === 'mcq' || x.type === 'case') && x.options.filter(function (o) { return String(o).trim(); }).length < 2 ? 'ed.e.options' : x.type === 'match' && (x.left.length < 2 || x.right.length < x.left.length) ? 'ed.e.match' : x.type === 'stat' && !isFinite(x.answer) ? 'ed.e.num' : !(x.marks > 0) ? 'ed.e.marks' : '';
        if (err) { $('#ed-err', form).textContent = t(err); return; }
        if (x.type === 'mcq' || x.type === 'case') { var kept = [], nk = 0; x.options.forEach(function (o, i) { if (String(o).trim()) { if (i === x.key) nk = kept.length; kept.push(o); } }); x.options = kept; x.key = nk; }
        if (x.type === 'match') { x.pairs = x.left.map(function (l, i) { var p = (x.pairs || [])[i]; return p != null && p < x.right.length ? p : Math.min(i, x.right.length - 1); }); }
        if (x.type === 'essay' && x.rubric.mode === 'holistic') x.rubric.holistic.sort(function (a, b) { return b.marks - a.marks; });
        delete x.keyGuess; x.steps = C.stepsOf(x.stem, x.type);
        slot.innerHTML = ''; done(x);
      });
      var first = $('textarea, input', form); if (first && isNew) first.focus();
    }
    draw();
  };

  /* ---------- routes ---------- */
  H.register('exams', function (main, a, b) {
    ready(function (ok) {
      if ((location.hash || '').slice(1).split('/')[0] !== 'exams') return;
      if (!ok) { main.innerHTML = '<header class="head"><h1>' + esc(H.t('n.exams')) + '</h1><p class="lead">' + esc(H.t('mod.fail')) + '</p></header>'; return; }
      document.title = t('doc.title');
      /* with an account: bring the account's copy of students' data here, then redraw if that changed what is shown */
      var ax = AX();
      if (ax && dataMode() === 'acct') {
        var at = location.hash;
        ax.onchange = function () { $$('.mexams-sync', main).forEach(function (n) { var w = document.createElement('div'); w.innerHTML = syncLine(); n.parentNode.replaceChild(w.firstChild || document.createTextNode(''), n); }); };
        ax.pull().then(function (changed) {
          var el = document.activeElement, typing = el && main.contains(el) && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
          if (changed && location.hash === at && !typing && !document.querySelector('dialog[open]')) route(main, a, b);
        });
      }
      route(main, a, b);
    });
  });
  function route(main, a, b) {
    if (!a) return home(main);
    if (a === 'bank') return X.bankView(main);
    var ex = find(a);
    if (!ex) { main.innerHTML = '<header class="head"><h1>' + tt('kicker') + '</h1><p class="lead">' + tt('notfound') + '</p><p><a class="btn" href="#exams">' + tt('back.studio') + '</a></p></header>'; return; }
    if (b && /^print-/.test(b)) return X.printView(main, ex, b);
    editor(main, ex, b);
    if (window.HubMotion && window.HubMotion.after) window.HubMotion.after(main, 'exams');
  }
})();
