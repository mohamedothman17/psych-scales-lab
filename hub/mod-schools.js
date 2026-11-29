/* «أوسوم للمدارس والجامعات» (#schools), phase 1A: the school on one device, no accounts.
   Everything is kept in this browser's own database (IndexedDB `osom-school-v1`, data/schools-store.js), never in
   the hub state that accounts.js copies to the cloud, and nothing is sent anywhere. Screens: first visit, setup
   (institution, country presets, words, week and bells, structure, subjects and rooms), the office overview, and
   about this device here; staff, students and the import flow in data/schools-ui-people.js; the plan and timetable in
   data/schools-ui-tt.js; today, duties and the live board in data/schools-ui-day.js; attendance in
   data/schools-ui-att.js; backup, reports and printing in data/schools-ui2.js. The look is the school room
   («الديوان المدرسي»): a faience-800 letterhead band with the school's own name and drawn initials. */
(function () {
  'use strict';
  var H = window.Hub; if (!H) return;
  var esc = H.esc, $ = H.$, $$ = H.$$, ic = H.ic;
  var X = window.HubSchools = { H: H, views: {}, D: null };
  var DEPS = ['data/schools-i18n.js', 'data/schools-countries.js', 'data/schools-store.js', 'data/schools-import.js', 'data/schools-xlsx.js', 'data/schools-tt.js', 'data/schools-subs.js', 'data/schools-att.js',
    'data/schools-ui-people.js', 'data/schools-ui-tt.js', 'data/schools-ui-day.js', 'data/schools-ui-att.js', 'data/schools-ui2.js',
    /* the pattern explorer engine of the case workbench, loaded as is (no copy) */
    'data/cases-engine.js'];
  var loading = null, ok = false, ST, CO, IM;

  function script(src, done) { var s = document.createElement('script'); s.src = src; s.async = false; s.onload = function () { done(true); }; s.onerror = function () { done(false); }; document.head.appendChild(s); }
  function ready(fn) {
    if (ok) return fn(true);
    if (loading) { loading.push(fn); return; }
    loading = [fn];
    var left = DEPS.length, good = true;
    DEPS.forEach(function (d) { script(d, function (y) { if (!y) good = false; if (--left === 0) finish(); }); });
    function finish() {
      ST = X.ST = window.HubSchoolsStore; CO = X.CO = window.HubSchoolsCountries; IM = X.IM = window.HubSchoolsImport;
      if (!good || !ST || !CO) { var q0 = loading; loading = null; q0.forEach(function (f) { f(false); }); return; }
      ST.open().then(function () { return ST.loadAll(); }).then(function (d) { X.D = d; ok = true; var q = loading; loading = null; q.forEach(function (f) { f(true); }); }, function () { var q = loading; loading = null; q.forEach(function (f) { f(false); }); });
    }
  }

  /* ---------- text, numbers, dates ---------- */
  function t(k, v) { return H.t('sc.' + k, v); }
  function tt(k, v) { return esc(t(k, v)); }
  function en() { return H.lang() === 'en'; }
  var AR_DIG = '٠١٢٣٤٥٦٧٨٩';
  function digitsOn() { var I = X.D && X.D.inst; return !!(I && I.digits === 'arab' && !en()); }
  function n(v) { var s = String(v == null ? '' : v); return digitsOn() ? s.replace(/\d/g, function (d) { return AR_DIG[+d]; }) : s; }
  function nb(v) { return '<bdi class="num" dir="ltr">' + esc(n(v)) + '</bdi>'; }
  /* translate with each value isolated in <bdi>: Arabic names inside English text (and times inside Arabic) keep
     their own order. Returns HTML. */
  function tb(k, v) {
    var tpl = esc(H.t('sc.' + k, {})), o = {};
    Object.keys(v || {}).forEach(function (key) { var x = v[key] == null ? '' : String(v[key]); o[key] = x === '' ? '' : /^[\d\s:–\-\/.,%+]+$/.test(x) ? '<bdi dir="ltr">' + esc(n(x)) + '</bdi>' : '<bdi>' + esc(x) + '</bdi>'; });
    return tpl.replace(/\{(\w+)\}/g, function (m0, key) { return o[key] != null ? o[key] : m0; });
  }
  function word(k) { var I = X.D && X.D.inst, w = I && I.words && I.words[k]; return w ? (en() ? w[1] || w[0] : w[0] || w[1]) : k; }
  function wd(w, short) { return t((short ? 'wd.s.' : 'wd.') + w); }
  function fmtDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '')); if (!m) return esc(iso || '');
    var I = X.D && X.D.inst, st = I && I.dateStyle || 'dmy', s = st === 'ymd' ? m[1] + '-' + m[2] + '-' + m[3] : st === 'mdy' ? m[2] + '/' + m[3] + '/' + m[1] : m[3] + '/' + m[2] + '/' + m[1];
    var h = '';
    if (I && I.hijri) { try { h = ' <span class="msch-hijri">' + esc(new Intl.DateTimeFormat(en() ? 'en-u-ca-islamic-umalqura' : 'ar-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso + 'T12:00:00Z'))) + '</span>'; } catch (e) { h = ''; } }
    return '<bdi class="num" dir="ltr">' + esc(n(s)) + '</bdi>' + h;
  }
  function todayIso() { var I = X.D && X.D.inst; return CO.todayIn(I && I.tz); }
  function nowMin() { var I = X.D && X.D.inst; return CO.minutesIn(I && I.tz); }
  function weekdayOf(iso) { var d = new Date(iso + 'T12:00:00Z'); return d.getUTCDay(); }
  function addDays(iso, k) { var d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + k); return d.toISOString().slice(0, 10); }
  X.t = t; X.tt = tt; X.tb = tb; X.en = en; X.n = n; X.nb = nb; X.word = word; X.wd = wd; X.fmtDate = fmtDate; X.today = todayIso; X.nowMin = nowMin; X.weekdayOf = weekdayOf; X.addDays = addDays;

  /* ---------- data on this device ---------- */
  function list(s) { return (X.D && X.D[s]) || []; }
  function byId(s, id) { var l = list(s); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function clone(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
  /* write ops [{ s, put } | { s, del }] in one transaction, mirror them in memory */
  function save(ops, quiet) {
    ops.forEach(function (o) { if (o.put) ST.stamp(o.put); });
    return ST.tx(ops).then(function () {
      ops.forEach(function (o) {
        if (o.s === 'inst') { X.D.inst = o.put ? clone(o.put) : null; return; }
        var l = X.D[o.s], id = o.put ? o.put.id : o.del, i = -1;
        for (var k = 0; k < l.length; k++) if (l[k].id === id) { i = k; break; }
        if (o.put) { if (i > -1) l[i] = clone(o.put); else l.push(clone(o.put)); } else if (i > -1) l.splice(i, 1);
      });
      if (!quiet) H.toast(t('saved'));
      return true;
    }, function () { H.toast(t('nosave')); return false; });
  }
  function put(s, rec, quiet) { return save([{ s: s, put: rec }], quiet); }
  function rid() { return ST.rid(); }
  function inst() { return X.D && X.D.inst; }
  function classes() { return list('units').filter(function (u) { return u.kind === 'class'; }).sort(function (a, b) { return (a.order || 0) - (b.order || 0) || String(a.name).localeCompare(String(b.name), 'ar', { numeric: true }); }); }
  function grades() { return list('units').filter(function (u) { return u.kind === 'grade'; }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); }); }
  function unitName(id) { var u = byId('units', id); return u ? (en() && u.nameEn ? u.nameEn : u.name) : ''; }
  function staffName(id) { var s = byId('staff', id); return s ? s.name : ''; }
  function subjName(id) { var s = byId('subjects', id); return s ? s.name : ''; }
  function meta(id) { var m = byId('meta', id); return m ? m.v : null; }
  function setMeta(id, v, quiet) { return put('meta', { id: id, v: v }, quiet !== false); }
  function periods() { var I = inst(); return (I && I.periods) || 7; }
  function days() { var I = inst(); return (I && I.days && I.days.length ? I.days : [0, 1, 2, 3, 4]).slice(); }
  X.list = list; X.byId = byId; X.save = save; X.put = put; X.rid = rid; X.inst = inst; X.classes = classes; X.grades = grades; X.unitName = unitName; X.staffName = staffName; X.subjName = subjName; X.meta = meta; X.setMeta = setMeta; X.clone = clone; X.periods = periods; X.days = days;

  /* ---------- small UI helpers ---------- */
  function download(name, mime, data) {
    var blob = data instanceof Blob ? data : new Blob([data], { type: mime }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    H.toast(t('downloaded'));
  }
  function fileName(what, ext) { var I = inst(), sh = String((I && (I.short || I.nameEn || I.nameAr)) || 'school').replace(/[\\\/:*?"<>|\s]+/g, '-').slice(0, 40); return sh + '-' + what + '-' + todayIso() + '.' + ext; }
  function copyText(s) {
    function fallback() { var ta = document.createElement('textarea'); ta.value = s; ta.setAttribute('readonly', ''); ta.className = 'msch-offscreen'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(s).then(function () {}, fallback); else fallback();
    H.toast(t('copied'));
  }
  /* an undo bar instead of "are you sure": the change is made at once and can be taken back for a few seconds */
  var undoT = null;
  function undoBar(msg, fn) {
    var b = document.getElementById('mschUndo'); if (!b) { b = document.createElement('div'); b.id = 'mschUndo'; b.className = 'msch-undo'; b.setAttribute('role', 'status'); document.body.appendChild(b); }
    b.innerHTML = '<span>' + esc(msg) + '</span><button type="button" class="btn">' + tt('undo') + '</button>'; b.hidden = false;
    clearTimeout(undoT); undoT = setTimeout(function () { b.hidden = true; }, 9000);
    $('button', b).addEventListener('click', function () { b.hidden = true; clearTimeout(undoT); fn(); });
  }
  /* sizes from data-* after render (no inline styles in markup: the CSP forbids them) */
  function sizes(root) {
    $$('[data-w]', root).forEach(function (el) { el.style.width = Math.max(0, Math.min(100, +el.getAttribute('data-w'))) + '%'; });
    $$('[data-h]', root).forEach(function (el) { el.style.height = Math.max(0, Math.min(100, +el.getAttribute('data-h'))) + '%'; });
    $$('[data-bg]', root).forEach(function (el) { var c = el.getAttribute('data-bg'); if (/^#[0-9a-f]{6}$/i.test(c)) el.style.backgroundColor = c; });
  }
  X.download = download; X.fileName = fileName; X.copyText = copyText; X.undoBar = undoBar; X.sizes = sizes;

  /* ---------- the marks ---------- */
  var SEAL = [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]];
  function osomMark(cls) { return '<svg class="msch-smark' + (cls ? ' ' + cls : '') + '" viewBox="-2.4 0 6.4 7.07" aria-hidden="true" focusable="false"><path class="sm-ring" d="M0,0L4,0L4,4L-0.6,7.07L-2.4,7.07L2.2,4L0,4ZM1,1L1,3L3,3L3,1Z"/>' + SEAL.map(function (c) { return '<rect class="sm-seal" x="' + (1.247 + c[0] * 0.5) + '" y="' + (1.247 + c[1] * 0.5) + '" width="0.506" height="0.506"/>'; }).join('') + '</svg>'; }
  function initials(I) {
    var src = (en() ? I.nameEn || I.nameAr : I.nameAr || I.nameEn) || '', skip = /^(مدرسة|مدرسه|كلية|كليه|جامعة|جامعه|معهد|school|college|faculty|university|the|of)$/i;
    var ws = src.replace(/[«»"'()]/g, ' ').split(/\s+/).filter(function (w) { return w && !skip.test(w); }).map(function (w) { return w.replace(/^ال(?=..)/, ''); });
    var out = ws.slice(0, 2).map(function (w) { return w.charAt(0); }).join('‌');
    return out || 'O';
  }
  function markColour(I) { var c = I && I.mark && I.mark.colour; return /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#063F43'; }
  function schoolMark(I, cls) {
    var txt = (I.mark && I.mark.text) || initials(I), col = markColour(I), name = (en() ? I.nameEn || I.nameAr : I.nameAr || I.nameEn) || '';
    var size = txt.replace(/‌/g, '').length > 2 ? 14 : txt.replace(/‌/g, '').length > 1 ? 19 : 24;
    return '<svg class="msch-mark' + (cls ? ' ' + cls : '') + '" viewBox="0 0 48 48" role="img" aria-label="' + esc(name) + '"><rect width="48" height="48" rx="6" fill="' + col + '"/><rect x="1.5" y="1.5" width="45" height="45" rx="4.5" fill="none" stroke="#F2F1EB" stroke-opacity=".6"/>' +
      '<text x="24" y="25" text-anchor="middle" dominant-baseline="central" direction="' + (/[؀-ۿ]/.test(txt) ? 'rtl' : 'ltr') + '" fill="#F2F1EB" font-size="' + size + '" font-weight="600" font-family="Alexandria, Plex Arabic, sans-serif">' + esc(txt) + '</text></svg>';
  }
  X.schoolMark = schoolMark; X.osomMark = osomMark; X.initials = initials; X.markColour = markColour;

  /* ---------- the page: letterhead band, tabs, honest bar ---------- */
  var TABS = ['home', 'today', 'board', 'tt', 'plan', 'staff', 'students', 'att', 'duties', 'reports', 'setup', 'backup'];
  function instName(I) { return (en() ? I.nameEn || I.nameAr : I.nameAr || I.nameEn) || ''; }
  function sub(I) {
    var parts = [];
    var dn = null; try { dn = new Intl.DisplayNames([en() ? 'en' : 'ar'], { type: 'region' }); } catch (e) {}
    if (I.country) parts.push(dn ? dn.of(I.country) : I.country);
    parts.push(t('type.' + (I.type || 'school')));
    if (I.year && I.year.start) parts.push(n(I.year.start.slice(0, 4) + '/' + (I.year.end || '').slice(0, 4)));
    return parts.map(esc).join(' · ');
  }
  function honestBar() {
    var lb = meta('lastBackup'), old = !lb || (Date.now() - lb > 7 * 86400000);
    return '<div class="msch-honest" role="note">' + ic('admin') + '<p><span>' + tt('honest.short') + '</span> <span class="msch-hb' + (old ? ' old' : '') + '">' + (lb ? tt('honest.backup', { d: '' }) + fmtDate(new Date(lb).toISOString().slice(0, 10)) : tt('honest.nobackup')) + (old && lb ? ' · ' + tt('honest.old') : '') + '</span>' +
      (H.who().mode === 'on' ? ' <span>' + tt('honest.acct') + '</span>' : '') + (ST.memory() ? ' <strong>' + tt('memory') + '</strong>' : '') + '</p><a href="#schools/about">' + tt('about.link') + '</a></div>';
  }
  function tabs(cur) {
    return '<nav class="msch-tabs" aria-label="' + tt('tabs.label') + '"><ul>' + TABS.map(function (k) {
      var label = t('tab.' + k);
      return '<li><a href="#schools/' + k + '"' + (k === cur ? ' aria-current="page"' : '') + '>' + esc(label) + '</a></li>';
    }).join('') + '</ul></nav>';
  }
  /* page(tab, h1, lead, body): the whole screen */
  function page(tab, h1, lead, body, actions) {
    var I = inst(), m = X.main;
    var band = '<header class="msch-band"><div class="msch-lh">' + schoolMark(I, 'big') + '<div class="msch-lh-name"><b dir="auto">' + esc(instName(I)) + '</b><small>' + sub(I) + '</small>' +
      (I.practice ? '<span class="msch-practice">' + tt('practice.tag') + '</span>' : '') + '</div><div class="msch-osom">' + osomMark() + '<span>' + tt('partner') + '</span></div></div>' +
      '<div class="msch-hero"><div><p class="msch-kicker">' + tt('title') + '</p><h1 class="msch-h1">' + esc(h1) + '</h1>' + (lead ? '<p class="msch-lead">' + lead + '</p>' : '') + '</div>' + (actions ? '<div class="msch-acts">' + actions + '</div>' : '') + '</div>' + tabs(tab) + '</header>';
    m.innerHTML = '<div class="msch" data-tab="' + esc(tab) + '">' + band + honestBar() + '<div class="msch-body">' + body + '</div></div>';
    sizes(m);
    return m;
  }
  X.page = page; X.honestBar = honestBar; X.instName = instName;

  /* ---------- first visit ---------- */
  function firstVisit(main) {
    main.innerHTML = '<div class="msch msch-first"><header class="msch-band"><div class="msch-lh"><span class="msch-slot" aria-hidden="true"></span><div class="msch-lh-name"><b>' + tt('title') + '</b><small>' + tt('room') + '</small></div><div class="msch-osom">' + osomMark() + '<span>' + tt('partner') + '</span></div></div>' +
      '<div class="msch-hero"><div><h1 class="msch-h1">' + tt('first.h') + '</h1><p class="msch-lead">' + tt('first.lead') + '</p>' +
      '<p class="row msch-first-acts"><a class="btn primary big" href="#schools/setup/1">' + tt('first.start') + '</a><a class="btn big msch-onband" href="#schools/backup/restore">' + tt('first.import') + '</a></p></div>' + gateArt() + '</div></header>' +
      '<section class="msch-honest-full" aria-labelledby="sch-hn"><h2 id="sch-hn">' + ic('admin') + tt('tab.about') + '</h2><p>' + tt('honest') + '</p>' + (H.who().mode === 'on' ? '<p>' + tt('honest.acct') + '</p>' : '') + (ST.memory() ? '<p><strong>' + tt('memory') + '</strong></p>' : '') + '</section>' +
      '<div class="msch-body"><section class="msch-card"><h2>' + tt('first.what') + '</h2><ul class="msch-ticks"><li>' + tt('first.w1') + '</li><li>' + tt('first.w2') + '</li><li>' + tt('first.w3') + '</li><li>' + tt('first.w4') + '</li></ul></section>' +
      '<section class="msch-card msch-try"><h2>' + tt('first.practice') + '</h2><p class="muted">' + tt('first.practice.say') + '</p><p><button class="btn" type="button" id="schPractice">' + tt('first.practice') + '</button></p></section></div></div>';
    $('#schPractice', main).addEventListener('click', function () { makePractice().then(function () { H.toast(t('practice.made')); location.hash = '#schools/home'; }); });
  }
  /* the gate motif: classes as rows of cells, drawn empty until the school adds its own */
  function gateArt(rows) {
    var h = '<svg class="msch-gate" viewBox="0 0 320 170" aria-hidden="true" focusable="false"><path class="g-frame" d="M10 168V10h300v158"/><path class="g-frame in" d="M22 168V22h276v146"/>', r = rows || [];
    for (var y = 0; y < 4; y++) for (var x = 0; x < 12; x++) { var on = r[y] ? r[y][x] : 0; h += '<rect class="g-cell' + (on ? ' on' : '') + '" x="' + (44 + x * 19) + '" y="' + (40 + y * 28) + '" width="14" height="14"/>'; }
    return h + '</svg>';
  }
  X.gateArt = gateArt;

  /* ---------- the practice school (fictional, clearly labelled, deleted with one tap) ---------- */
  function makePractice() {
    var p = CO.preset('EG', 'school'), ops = [], y = new Date().getUTCFullYear(), mo = new Date().getUTCMonth() + 1, start = (mo >= 9 ? y : y - 1) + '-09-20', end = (mo >= 9 ? y + 1 : y) + '-06-10';
    var I = Object.assign({ id: 'inst', type: 'school', nameAr: 'مدرسة النخيل الإعدادية (تدريبية)', nameEn: 'Palm Preparatory School (practice)', short: 'النخيل', mark: { text: 'ن', colour: '#075358' }, practice: true, setupStep: 7, createdAt: Date.now() }, p);
    I.periods = 7; I.year = { start: start, end: end }; I.closed = []; I.att.mode = 'period';
    I.bells = { current: 'normal', profiles: [bellProfile('normal', t('bells.normal'), 7, '08:00', 45, [[3, 20], [5, 10]]), bellProfile('ramadan', t('bells.ramadan'), 7, '09:00', 35, [[3, 15]])] };
    ops.push({ s: 'inst', put: I });
    var st = { id: rid(), kind: 'stage', name: 'الإعدادية', nameEn: 'Preparatory', stage: 'prep', order: 1 }; ops.push({ s: 'units', put: st });
    var cls = [];
    [7, 8, 9].forEach(function (g, gi) {
      var gr = { id: rid(), kind: 'grade', parent: st.id, name: p.stages[2].grades[gi].ar, nameEn: p.stages[2].grades[gi].en, no: g, stage: 'prep', order: g };
      ops.push({ s: 'units', put: gr });
      for (var c = 1; c <= 3; c++) { var u = { id: rid(), kind: 'class', parent: gr.id, name: (gi + 1) + '/' + c, no: g, stage: 'prep', size: 30, order: g * 10 + c }; cls.push(u); ops.push({ s: 'units', put: u }); }
    });
    var subs = [['اللغة العربية', 'عربي', 6, 1], ['الرياضيات', 'رياضيات', 5, 1], ['العلوم', 'علوم', 4, 0], ['اللغة الإنجليزية', 'إنجليزي', 4, 1], ['الدراسات الاجتماعية', 'دراسات', 3, 0], ['التربية الدينية', 'دين', 2, 0], ['التربية الفنية', 'فنية', 1, 0], ['التربية الرياضية', 'ألعاب', 2, 0], ['الحاسب الآلي', 'حاسب', 2, 0]].map(function (s, i) {
      var r = { id: rid(), name: s[0], short: s[1], colour: i % 5, heavy: !!s[3], noLast: i === 7, roomKind: i === 8 ? 'lab' : i === 7 ? 'gym' : '', per: s[2] }; return r;
    });
    subs.forEach(function (s) { var r = clone(s); delete r.per; ops.push({ s: 'subjects', put: r }); });
    ops.push({ s: 'rooms', put: { id: rid(), name: 'معمل الحاسب', kind: 'lab', capacity: 36 } });
    ops.push({ s: 'rooms', put: { id: rid(), name: 'الملعب', kind: 'gym' } });
    /* teachers per subject: enough for the load, «معلّم 1» ... */
    var per = [3, 2, 2, 2, 2, 1, 1, 1, 1], staff = [], k = 0;
    subs.forEach(function (s, si) { for (var j = 0; j < per[si]; j++) { k++; staff.push({ id: rid(), name: 'معلّم ' + k, short: 'معلّم ' + k, roles: ['teacher'], subjects: [s.id], rank: 'معلم', loadTarget: 24, dayMax: 6, unavail: [] }); } });
    staff[2].unavail = ['4-5', '4-6']; staff[5].prefs = { avoidFirst: true };
    staff.push({ id: rid(), name: 'وكيل 1', short: 'و1', roles: ['deputy'], subjects: [], unavail: [] });
    staff.forEach(function (s) { ops.push({ s: 'staff', put: s }); });
    var load = {};
    cls.forEach(function (c) {
      subs.forEach(function (s, si) {
        var pool = staff.filter(function (x) { return x.subjects[0] === s.id; }).sort(function (a, b) { return (load[a.id] || 0) - (load[b.id] || 0) || (a.name < b.name ? -1 : 1); }), tch = pool[0];
        load[tch.id] = (load[tch.id] || 0) + s.per;
        ops.push({ s: 'lessons', put: { id: rid(), cls: c.id, subj: s.id, staff: [tch.id], perWeek: s.per, length: 1, roomKind: s.roomKind || '' } });
      });
    });
    var no = 7000;
    cls.forEach(function (c) { for (var i = 0; i < 30; i++) { no++; ops.push({ s: 'students', put: { id: rid(), code: String(no), name: 'طالب ' + (no - 7000), cls: c.id, status: 'active' } }); } });
    [['gate', 'البوابة', -1], ['break', 'الفناء الشرقي', 3], ['break', 'الفناء الغربي', 3], ['break', 'الفناء الشرقي', 5]].forEach(function (d) { [0, 1, 2, 3, 4].forEach(function (dd) { ops.push({ s: 'duties', put: { id: rid(), kind: d[0], place: d[1], d: dd, b: d[2] } }); }); });
    return save([].concat(ST.STORES.map(function (s) { return { s: s, clear: true }; }), ops), true).then(function () { return ST.loadAll(); }).then(function (d) { X.D = d; });
  }
  function bellProfile(id, name, P, first, len, breaks) {
    var slots = [], cur = toMin(first), br = {}; (breaks || []).forEach(function (b) { br[b[0]] = b[1]; });
    for (var p = 0; p < P; p++) { slots.push({ n: p, start: hm(cur), end: hm(cur + len), kind: 'lesson' }); cur += len; if (br[p + 1] && p + 1 < P) { slots.push({ n: null, start: hm(cur), end: hm(cur + br[p + 1]), kind: 'break', after: p }); cur += br[p + 1]; } }
    return { id: id, name: name, slots: slots };
  }
  function toMin(s) { var m = /^(\d{1,2}):(\d{2})/.exec(String(s || '')); return m ? +m[1] * 60 + +m[2] : 480; }
  function hm(v) { v = ((v % 1440) + 1440) % 1440; var h = Math.floor(v / 60), m = v % 60; return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m; }
  function bells() { var I = inst(); if (!I || !I.bells) return []; var cur = (I.bells.profiles || []).filter(function (p) { return p.id === I.bells.current; })[0] || (I.bells.profiles || [])[0]; return cur ? cur.slots : []; }
  function periodTime(p) { var s = bells().filter(function (b) { return b.kind === 'lesson' && b.n === p; })[0]; return s ? s.start + '–' + s.end : ''; }
  X.makePractice = makePractice; X.bellProfile = bellProfile; X.bells = bells; X.periodTime = periodTime; X.toMin = toMin; X.hm = hm;

  /* ---------- overview: the office ---------- */
  function home() {
    var I = inst(), cl = classes().length, sf = list('staff').length, stu = list('students').filter(function (s) { return s.status !== 'left'; }).length;
    var pub = list('tt').some(function (x) { return x.status === 'published'; });
    var steps = [['s1', I.setupStep >= 7, '#schools/setup'], ['s2', sf > 0, '#schools/staff'], ['s3', list('subjects').length > 0, '#schools/setup/subjects'], ['s4', list('lessons').length > 0, '#schools/plan'], ['s5', pub, '#schools/tt'], ['s6', stu > 0, '#schools/students'], ['s7', !!meta('lastBackup'), '#schools/backup']];
    var nx = steps.filter(function (s) { return !s[1]; })[0];
    var rows = classes().slice(0, 4).map(function (c) { var ids = list('students').filter(function (s) { return s.cls === c.id; }).length; var r = []; for (var x = 0; x < 12; x++) r.push(x < Math.round(ids / 3) ? 1 : 0); return r; });
    var body = '<div class="msch-split"><section class="msch-card"><h2>' + tt('home.steps') + '</h2><ol class="msch-steps">' + steps.map(function (s, i) {
      return '<li class="' + (s[1] ? 'done' : s === nx ? 'here' : '') + '"><span class="num">' + n(i + 1) + '</span><a href="' + s[2] + '">' + tt('home.' + s[0]) + '</a>' + (s[1] ? '<span class="msch-ok">' + ic('check') + '<span class="sr">' + tt('done') + '</span></span>' : '') + '</li>';
    }).join('') + '</ol>' + (nx ? '<p class="msch-end"><a class="btn primary" href="' + nx[2] + '">' + tt('home.next') + ': ' + tt('home.' + nx[0]) + ic('fwd') + '</a></p>' : '') + '</section>' +
      '<section class="msch-card msch-art-card">' + gateArt(rows) + '<p class="msch-counts">' + esc(t('home.counts', { c: n(cl), s: n(sf), t: n(stu) })) + '</p>' +
      '<ul class="msch-links">' + ['today', 'board', 'att', 'reports'].map(function (k) { return '<li><a href="#schools/' + k + '">' + tt('tab.' + k) + ic('fwd') + '</a></li>'; }).join('') + '</ul>' +
      (I.practice ? '<p><button type="button" class="btn danger" id="schDelPractice">' + ic('trash') + tt('practice.del') + '</button></p>' : '') + '</section></div>';
    var m = page('home', t('room'), esc(t('home.counts', { c: n(cl), s: n(sf), t: n(stu) })), body);
    var dp = $('#schDelPractice', m);
    if (dp) dp.addEventListener('click', function () { ST.clearAll().then(function () { return ST.loadAll(); }).then(function (d) { X.D = d; H.toast(t('deleted')); render(); }); });
  }

  /* ---------- setup: the wizard and the settings ---------- */
  var SETUP_TXT = {
    'setup.h': ['إعداد المؤسسة', '', 'Setting up the institution'], 'setup.step': ['الخطوة {i} من 6', '', 'Step {i} of 6'],
    'w.1': ['المؤسسة واسمها', '', 'The institution and its name'], 'w.2': ['الدولة واقتراحاتها', '', 'Country and its suggestions'], 'w.3': ['أسماؤكم للأشياء', 'الأسامي اللي بتستخدموها', 'Your own words'],
    'w.4': ['الأسبوع والجرس', '', 'The week and the bells'], 'w.5': ['المراحل والصفوف والفصول', '', 'Stages, grades and classes'], 'w.6': ['كلمة سر النسخة الاحتياطية', '', 'The backup passphrase'],
    'f.type': ['نوع المؤسسة', '', 'Kind of institution'], 'f.nameAr': ['الاسم بالعربية', '', 'Name in Arabic'], 'f.nameEn': ['الاسم بالإنجليزية', '', 'Name in English'],
    'f.names.h': ['اكتب الاسم بالعربية أو بالإنجليزية أو بالاثنين.', 'اكتب الاسم بالعربي أو بالإنجليزي أو بالاتنين.', 'Write the name in Arabic, English or both.'],
    'f.short': ['اسم مختصر', '', 'Short name'], 'f.short.h': ['للجداول وأسماء الملفات', '', 'For grids and file names'],
    'f.mark': ['الشعار: حروف أول الاسم', 'اللوجو: أول حروف الاسم', 'Logo: the name’s initials'], 'f.mark.h': ['يُرسم من الحروف، ولا تُرفع صور.', 'بيترسم من الحروف، ومفيش رفع صور.', 'Drawn from the letters; no image upload.'],
    'f.markText': ['الحروف', '', 'Letters'], 'f.colour': ['لون الشعار', 'لون اللوجو', 'Logo colour'],
    'f.own': ['لون مدرستنا (اختياري)', 'لون مدرستنا (اختياري)', 'Our own colour (optional)'], 'f.own.h': ['يظهر في الشعار والطباعة فقط، وبشرط أن يُقرأ بوضوح (تباين 4.5:1 على الأقل).', 'بيظهر في اللوجو والطباعة بس، بشرط إنه يتقري بوضوح (تباين 4.5:1 على الأقل).', 'Used for the logo and printouts only, and only if it stays readable (contrast of at least 4.5:1).'],
    'f.own.bad': ['هذا اللون فاتح جدًا: النص عليه لن يُقرأ. اختر لونًا أغمق.', 'اللون ده فاتح أوي: الكلام عليه مش هيتقري. اختار لون أغمق.', 'This colour is too light: text on it would not be readable. Choose a darker one.'],
    'f.own.ok': ['واضح بما يكفي', 'واضح كفاية', 'Readable enough'],
    'err.name': ['اكتب الاسم بالعربية أو بالإنجليزية.', 'اكتب الاسم بالعربي أو بالإنجليزي.', 'Write the name in Arabic or English.'],
    'f.country': ['الدولة', '', 'Country'], 'f.country.h': ['أي دولة. الاقتراحات قابلة للتعديل كلها.', 'أي دولة. كل الاقتراحات تتعدل.', 'Any country. Every suggestion can be edited.'],
    'f.country.search': ['ابحث باسم الدولة', 'دوّر باسم الدولة', 'Search by country name'],
    'preset.note': ['اقتراح حسب الدولة، عدّله لو مختلف عندكم', '', 'A suggestion for this country; change it if yours differs'],
    'preset.reset': ['ارجع لاقتراحات الدولة', 'رجّع اقتراحات الدولة', 'Back to the country’s suggestions'],
    'preset.generic': ['لا توجد اقتراحات خاصة بهذه الدولة: أسماء عامة («المرحلة 1»، «الصف 1») وأسبوع من الإثنين إلى الجمعة. عدّلها كما تشاء.', 'مفيش اقتراحات خاصة بالدولة دي: أسامي عامة («المرحلة 1»، «الصف 1») وأسبوع من الاتنين للجمعة. عدّلها زي ما تحب.', 'No specific suggestions for this country: neutral names (“Stage 1”, “Grade 1”) and a Monday to Friday week. Change them as you like.'],
    'f.days': ['أيام الدراسة', '', 'School days'], 'f.tz': ['المنطقة الزمنية', '', 'Time zone'], 'f.tz.h': ['«اليوم» وأوقات الحصص تُحسب بتوقيت المؤسسة.', '«النهارده» ومواعيد الحصص بتتحسب بتوقيت المؤسسة.', '“Today” and period times follow the institution’s time zone.'],
    'f.digits': ['الأرقام', '', 'Digits'], 'digits.latn': ['0123456789', '', '0123456789'], 'digits.arab': ['٠١٢٣٤٥٦٧٨٩', '', '٠١٢٣٤٥٦٧٨٩'],
    'f.date': ['شكل التاريخ', '', 'Date style'], 'date.dmy': ['يوم/شهر/سنة', '', 'day/month/year'], 'date.mdy': ['شهر/يوم/سنة', '', 'month/day/year'], 'date.ymd': ['سنة-شهر-يوم', '', 'year-month-day'],
    'f.hijri': ['أظهر التاريخ الهجري بجانبه', 'وريّني التاريخ الهجري جنبه', 'Show the Hijri date beside it'],
    'f.year': ['العام الدراسي', '', 'School year'], 'f.yearStart': ['يبدأ', '', 'Starts'], 'f.yearEnd': ['ينتهي', '', 'Ends'], 'f.terms': ['عدد الفصول الدراسية', 'عدد الترمات', 'Number of terms'],
    'f.phone': ['مفتاح الهاتف الدولي', '', 'International calling code'],
    'f.att': ['قواعد الغياب', '', 'Absence rules'],
    'f.att.eg': ['حسب ما نُشر عن قرارات الوزارة؛ راجع تعليمات مديريتكم الحالية.', 'حسب اللي اتنشر عن قرارات الوزارة؛ راجع تعليمات مديريتكم الحالية.', 'As reported of the ministry’s rules; check your directorate’s current instructions.'],
    'f.att.none': ['لا قواعد غياب مقترحة لهذه الدولة: اكتب قاعدة بلدكم بنفسك، أو اتركها مغلقة.', 'مفيش قواعد غياب مقترحة للدولة دي: اكتب قاعدة بلدكم بنفسك، أو سيبها مقفولة.', 'No absence rules are suggested for this country: write your own country’s rule, or leave it off.'],
    'f.att.on': ['احسب قواعد الغياب', '', 'Count absence rules'], 'f.att.consec': ['أيام غياب متصلة بلا عذر', 'أيام غياب ورا بعض من غير عذر', 'Consecutive unexcused days'],
    'f.att.sep': ['أيام غياب منفصلة بلا عذر في العام', 'أيام غياب متفرقة من غير عذر في السنة', 'Separate unexcused days in the year'], 'f.att.pct': ['أقل نسبة حضور (%) لـ {s}', '', 'Lowest attendance (%) for {s}'],
    'f.att.mode': ['تسجيل الحضور', '', 'Taking attendance'], 'mode.period': ['بالحصة (كل معلم في حصته)', 'بالحصة (كل مدرس في حصته)', 'By period (each teacher in their period)'], 'mode.day': ['باليوم (مرة واحدة في اليوم)', 'باليوم (مرة واحدة في اليوم)', 'By day (once a day)'],
    'f.words.h': ['كل مؤسسة تكتب كلماتها: «حصة احتياطي» أو «حصة انتظار»، «فصل» أو «شعبة». الكلمات غير المؤكدة لمصر معروضة هنا للتعديل.', 'كل مؤسسة تكتب كلماتها: «حصة احتياطي» ولا «حصة انتظار»، «فصل» ولا «شعبة». الكلمات اللي مش متأكدين منها لمصر ظاهرة هنا علشان تعدلها.', 'Each institution uses its own words: “cover period” or “waiting period”, “class” or “section”. Words not confirmed for Egypt are shown here to edit.'],
    'f.word.ar': ['بالعربية', '', 'Arabic'], 'f.word.en': ['بالإنجليزية', '', 'English'],
    'f.periods': ['عدد الحصص في اليوم', '', 'Periods a day'], 'f.first': ['بداية الحصة الأولى', '', 'First period starts'], 'f.len': ['مدة الحصة (دقيقة)', '', 'Period length (minutes)'],
    'f.breaks': ['الفسح: بعد الحصة رقم ومدتها بالدقائق، مثل «3:20، 5:10»', 'الفسح: بعد حصة رقم كام ومدتها بالدقايق، زي «3:20، 5:10»', 'Breaks: after which period and how many minutes, e.g. “3:20, 5:10”'],
    'bells.normal': ['يوم عادي', '', 'Normal day'], 'bells.ramadan': ['رمضان', '', 'Ramadan'], 'bells.add': ['أضف جدول جرس آخر (رمضان، يوم مختصر، امتحانات)', 'ضيف جدول جرس تاني (رمضان، يوم قصير، امتحانات)', 'Add another bell profile (Ramadan, short day, exams)'],
    'bells.current': ['جدول الجرس المستعمل الآن', 'جدول الجرس اللي شغالين بيه دلوقتي', 'Bell profile in use now'], 'bells.same': ['نفس أرقام الحصص بأوقات أخرى.', 'نفس أرقام الحصص بمواعيد تانية.', 'The same period numbers at other times.'],
    'bells.name': ['اسم جدول الجرس', '', 'Profile name'], 'bells.start': ['من', '', 'From'], 'bells.end': ['إلى', 'لحد', 'To'],
    'f.structure.h': ['اكتب عدد الفصول في كل صف، وتُنشأ الفصول بأسماء مثل «1/1» و«1/2». يمكنك تغيير الأسماء بعد ذلك.', 'اكتب عدد الفصول في كل صف، والفصول هتتعمل بأسامي زي «1/1» و«1/2». تقدر تغيّر الأسامي بعدين.', 'Write how many classes each grade has; classes are created with names like “1/1” and “1/2”. You can rename them afterwards.'],
    'f.classes': ['عدد الفصول', '', 'Classes'], 'f.levels': ['عدد الفرق', '', 'Number of levels'], 'f.sections': ['عدد السكاشن', '', 'Sections'],
    'struct.made': ['{n} فصول في هذا الصف', '', '{n} classes in this grade'], 'struct.rename': ['اسم الفصل', '', 'Class name'], 'struct.size': ['عدد الطلبة', '', 'Students'], 'struct.shift': ['الفترة', '', 'Shift'],
    'shift.': ['صباحي ومسائي معًا', '', 'Whole day'], 'shift.morning': ['صباحي', '', 'Morning'], 'shift.evening': ['مسائي', '', 'Evening'],
    'f.pass': ['كلمة سر للنسخة الاحتياطية', 'كلمة سر للنسخة الاحتياطية', 'Backup passphrase'], 'f.pass2': ['اكتبها مرة أخرى', 'اكتبها تاني', 'Type it again'],
    'f.pass.h': ['النسخة الاحتياطية ملف مشفّر بهذه الكلمة. لو نسيتها لن يستطيع أحد فتحه، ولا نحن. اكتبها في مكان آمن.', 'النسخة الاحتياطية ملف متشفّر بالكلمة دي. لو نسيتها محدش هيقدر يفتحه، ولا إحنا. اكتبها في مكان أمان.', 'The backup is a file encrypted with this passphrase. If you forget it, nobody can open the file, not even us. Write it somewhere safe.'],
    'f.pass.short': ['10 أحرف على الأقل.', '١٠ حروف على الأقل.', 'At least 10 characters.'], 'f.pass.diff': ['الكلمتان مختلفتان.', 'الكلمتين مش زي بعض.', 'The two do not match.'],
    'f.pass.save': ['احفظ النسخة الأولى الآن', 'احفظ أول نسخة دلوقتي', 'Save the first backup now'], 'f.pass.later': ['لاحقًا', 'بعدين', 'Later'],
    'setup.finish': ['انتهى الإعداد. الخطوة التالية: الموظفون.', 'الإعداد خلص. الخطوة الجاية: الموظفين.', 'Setup finished. Next: staff.'],
    'set.inst': ['المؤسسة', '', 'Institution'], 'set.country': ['الدولة والاقتراحات', '', 'Country and suggestions'], 'set.words': ['الكلمات', '', 'Words'], 'set.bells': ['الأسبوع والجرس', '', 'Week and bells'],
    'set.structure': ['الفصول', '', 'Classes'], 'set.subjects': ['المواد', '', 'Subjects'], 'set.rooms': ['الأماكن', '', 'Rooms'], 'set.calendar': ['الإجازات والإغلاق', 'الإجازات وأيام القفل', 'Holidays and closures'],
    'subj.name': ['المادة', '', 'Subject'], 'subj.short': ['اختصار', '', 'Short'], 'subj.kind': ['تحتاج مكانًا من نوع', 'محتاجة مكان من نوع', 'Needs a room of kind'], 'subj.heavy': ['مادة ثقيلة: يُفضّل في الحصص الأولى', 'مادة تقيلة: أحسن في الحصص الأولى', 'Heavy subject: better in early periods'],
    'subj.noLast': ['ليست في آخر حصة (مثل التربية الرياضية)', 'مش في آخر حصة (زي الألعاب)', 'Not in the last period (such as PE)'], 'subj.add': ['أضف مادة', 'ضيف مادة', 'Add a subject'], 'subj.none': ['لا مواد بعد.', 'لسه مفيش مواد.', 'No subjects yet.'],
    'room.name': ['المكان', '', 'Room'], 'room.kind': ['النوع', '', 'Kind'], 'room.cap': ['السعة', '', 'Capacity'], 'room.add': ['أضف مكانًا', 'ضيف مكان', 'Add a room'], 'room.none': ['لا أماكن خاصة بعد. الفصول تدرس في فصولها.', 'لسه مفيش أماكن خاصة. الفصول بتدرس في فصولها.', 'No special rooms yet. Classes are taught in their own rooms.'],
    'room.classroom': ['فصل', '', 'Classroom'], 'room.lab': ['معمل', '', 'Lab'], 'room.hall': ['مدرج أو قاعة كبيرة', '', 'Lecture hall'], 'room.workshop': ['ورشة', '', 'Workshop'], 'room.gym': ['ملعب أو صالة', '', 'Gym or yard'], 'room.library': ['مكتبة', '', 'Library'], 'room.office': ['مكتب', '', 'Office'], 'room.meeting': ['غرفة اجتماعات', 'أوضة اجتماعات', 'Meeting room'],
    'cal.from': ['من', '', 'From'], 'cal.to': ['إلى', 'لحد', 'To'], 'cal.kind': ['النوع', '', 'Kind'], 'cal.holiday': ['إجازة', '', 'Holiday'], 'cal.closure': ['إغلاق مفاجئ', 'قفل مفاجئ', 'Sudden closure'], 'cal.name': ['السبب أو الاسم', '', 'Name'], 'cal.add': ['أضف إجازة أو إغلاقًا', 'ضيف إجازة أو قفل', 'Add a holiday or closure'],
    'cal.note': ['أيام الإجازة والإغلاق لا تُحسب في قواعد الغياب ولا تقطع التتابع.', 'أيام الإجازة والقفل مش بتتحسب في قواعد الغياب ولا بتقطع التتابع.', 'Holidays and closures do not count in absence rules and do not break a run.']
  };
  (function () { var T2 = {}; for (var k in SETUP_TXT) T2['sc.' + k] = SETUP_TXT[k]; H.i18n.add(T2); })();

  function wizardDraft() {
    var I = inst();
    if (I) return clone(I);
    var p = CO.preset('EG', 'school');
    return Object.assign({ id: 'inst', type: 'school', nameAr: '', nameEn: '', short: '', mark: { text: '', colour: '#063F43' }, setupStep: 1, createdAt: Date.now(), periods: 7 }, p);
  }
  function yearFor(I) {
    var y = new Date().getUTCFullYear(), mo = new Date().getUTCMonth() + 1, sm = (I.months || [9, 6])[0], em = (I.months || [9, 6])[1], sy = mo >= sm || mo <= em ? (mo >= sm ? y : y - 1) : y;
    var last = new Date(Date.UTC(sy + (em < sm ? 1 : 0), em, 0)).getUTCDate();
    return { start: sy + '-' + (sm < 10 ? '0' : '') + sm + '-01', end: (sy + (em < sm ? 1 : 0)) + '-' + (em < 10 ? '0' : '') + em + '-' + last };
  }
  function regionNames() { try { return new Intl.DisplayNames([en() ? 'en' : 'ar'], { type: 'region' }); } catch (e) { return null; } }
  function countryName(c) { var dn = regionNames(); try { return dn ? dn.of(c) : c; } catch (e) { return c; } }
  function fld(id, label, input, hint) { return '<div class="fld"><label for="' + id + '">' + esc(label) + (hint ? '<span class="hint">' + esc(hint) + '</span>' : '') + '</label>' + input + '</div>'; }
  function inp(id, val, type, attrs) { return '<input type="' + (type || 'text') + '" id="' + id + '" value="' + esc(val == null ? '' : val) + '"' + (attrs || '') + '>'; }
  X.fld = fld; X.inp = inp; X.countryName = countryName;

  /* step bodies; each returns { html, bind(root, I), read(root, I) -> error key or '' } */
  var STEP = {};
  STEP[1] = {
    html: function (I) {
      var colours = CO.MARK_COLOURS.map(function (c, i) { return '<label class="msch-swatch"><input type="radio" name="sw" value="' + c + '"' + (markColour(I) === c ? ' checked' : '') + '><span data-bg="' + c + '"></span><span class="sr">' + esc(t('f.colour')) + ' ' + (i + 1) + '</span></label>'; }).join('');
      var own = I.accent && CO.accentOk(I.accent);
      return '<fieldset class="msch-radios"><legend>' + tt('f.type') + '</legend>' + ['school', 'university'].map(function (k) { return '<label><input type="radio" name="ty" value="' + k + '"' + ((I.type || 'school') === k ? ' checked' : '') + '> ' + tt('type.' + k) + '</label>'; }).join('') + '</fieldset>' +
        '<p class="hint">' + tt('f.names.h') + '</p><div class="msch-grid2">' + fld('sc-nar', t('f.nameAr'), inp('sc-nar', I.nameAr, 'text', ' dir="rtl" maxlength="120" autocomplete="organization"')) + fld('sc-nen', t('f.nameEn'), inp('sc-nen', I.nameEn, 'text', ' dir="ltr" maxlength="120"')) + '</div>' +
        '<div class="msch-grid2">' + fld('sc-short', t('f.short'), inp('sc-short', I.short, 'text', ' maxlength="20"'), t('f.short.h')) + fld('sc-mt', t('f.markText'), inp('sc-mt', (I.mark && I.mark.text) || '', 'text', ' maxlength="3" placeholder="' + esc(initials(I).replace(/‌/g, '')) + '"'), t('f.mark.h')) + '</div>' +
        '<fieldset class="msch-swatches"><legend>' + tt('f.colour') + '</legend>' + colours + '</fieldset>' +
        '<div class="msch-own"><label class="msch-check"><input type="checkbox" id="sc-owncb"' + (own ? ' checked' : '') + '> ' + tt('f.own') + '</label><input type="color" id="sc-own" value="' + esc(own ? I.accent : '#0A6E73') + '"' + (own ? '' : ' disabled') + ' aria-label="' + tt('f.own') + '"><p class="hint" id="sc-ownmsg">' + tt('f.own.h') + '</p></div>' +
        '<div class="msch-preview" id="sc-prev"></div>';
    },
    bind: function (r, I) {
      function upd() { var d = clone(I); STEP[1].read(r, d, true); var prev = $('#sc-prev', r); prev.innerHTML = '<div class="msch-lh">' + schoolMark(d, 'big') + '<div class="msch-lh-name"><b dir="auto">' + esc(instName(d) || '—') + '</b><small>' + tt('type.' + d.type) + '</small></div></div>'; var c = $('#sc-own', r), m = $('#sc-ownmsg', r); if ($('#sc-owncb', r).checked) { m.textContent = CO.accentOk(c.value) ? t('f.own.ok') : t('f.own.bad'); m.className = 'hint ' + (CO.accentOk(c.value) ? 'ok' : 'bad'); } else { m.textContent = t('f.own.h'); m.className = 'hint'; } }
      $('#sc-owncb', r).addEventListener('change', function () { $('#sc-own', r).disabled = !this.checked; upd(); });
      $$('input', r).forEach(function (el) { el.addEventListener('input', upd); el.addEventListener('change', upd); });
      upd();
    },
    read: function (r, I, soft) {
      var ty = $('input[name=ty]:checked', r); var nt = ty ? ty.value : 'school';
      if (nt !== I.type && !soft) { var keep = { nameAr: I.nameAr, nameEn: I.nameEn }; Object.assign(I, CO.preset(I.country || 'EG', nt), keep); }
      I.type = nt;
      I.nameAr = $('#sc-nar', r).value.trim(); I.nameEn = $('#sc-nen', r).value.trim(); I.short = $('#sc-short', r).value.trim();
      var sw = $('input[name=sw]:checked', r);
      I.mark = { text: $('#sc-mt', r).value.trim(), colour: sw ? sw.value : '#063F43' };
      var c = $('#sc-own', r).value;
      if ($('#sc-owncb', r).checked && CO.accentOk(c)) { I.accent = c; I.mark.colour = c; } else I.accent = '';
      if (!soft && !I.nameAr && !I.nameEn) return 'err.name';
      if (!I.short) I.short = (I.nameAr || I.nameEn).split(/\s+/).slice(0, 2).join(' ').slice(0, 20);
      return '';
    }
  };
  STEP[2] = {
    html: function (I) {
      var dn = regionNames(), cc = CO.CODES.filter(function (c) { return c !== 'AQ' && c !== 'BV' && c !== 'HM' && c !== 'UM'; });
      var items = cc.map(function (c) { var a = '', e = ''; try { a = new Intl.DisplayNames(['ar'], { type: 'region' }).of(c); e = new Intl.DisplayNames(['en'], { type: 'region' }).of(c); } catch (x) { a = e = c; } return { c: c, a: a, e: e }; })
        .sort(function (x, y) { return (en() ? x.e : x.a).localeCompare(en() ? y.e : y.a, en() ? 'en' : 'ar'); });
      var opt = items.map(function (o) { return '<option value="' + o.c + '"' + (o.c === (I.country || 'EG') ? ' selected' : '') + '>' + esc(en() ? o.e : o.a) + ' (+' + CO.CALLING[o.c] + ')</option>'; }).join('');
      void dn;
      return '<div class="msch-grid2"><div class="fld"><label for="sc-csearch">' + tt('f.country.search') + '</label><input type="search" id="sc-csearch" autocomplete="off"></div>' +
        '<div class="fld"><label for="sc-country">' + tt('f.country') + '<span class="hint">' + tt('f.country.h') + '</span></label><select id="sc-country">' + opt + '</select></div></div>' +
        '<div id="sc-presets">' + presetPanel(I) + '</div>';
    },
    bind: function (r, I) {
      var sel = $('#sc-country', r), all = $$('option', sel).map(function (o) { return { v: o.value, l: o.textContent, an: (function () { try { return new Intl.DisplayNames(['ar'], { type: 'region' }).of(o.value) + ' ' + new Intl.DisplayNames(['en'], { type: 'region' }).of(o.value); } catch (e) { return o.textContent; } })() }; });
      $('#sc-csearch', r).addEventListener('input', function () {
        var q = IM.norm(this.value), cur = sel.value;
        sel.innerHTML = all.filter(function (o) { return !q || IM.norm(o.an + ' ' + o.l).indexOf(q) > -1 || o.v.toLowerCase() === q; }).map(function (o) { return '<option value="' + o.v + '"' + (o.v === cur ? ' selected' : '') + '>' + esc(o.l) + '</option>'; }).join('');
        if (sel.options.length && sel.value !== cur) sel.dispatchEvent(new Event('change'));
      });
      sel.addEventListener('change', function () { applyPreset(I, sel.value); $('#sc-presets', r).innerHTML = presetPanel(I); bindPreset(r, I); });
      bindPreset(r, I);
    },
    read: function (r, I) { readPreset(r, I); return ''; }
  };
  function applyPreset(I, country) {
    var keep = { id: I.id, type: I.type, nameAr: I.nameAr, nameEn: I.nameEn, short: I.short, mark: I.mark, accent: I.accent, setupStep: I.setupStep, createdAt: I.createdAt, periods: I.periods, bells: I.bells, practice: I.practice, closed: I.closed };
    var p = CO.preset(country, I.type); Object.keys(p).forEach(function (k) { I[k] = p[k]; }); Object.assign(I, keep); I.year = yearFor(I); if (!I.att.mode) I.att.mode = 'period';
  }
  function presetPanel(I) {
    if (!I.year) I.year = yearFor(I);
    var gen = I.preset === 'generic', tzs = []; try { tzs = Intl.supportedValuesOf('timeZone'); } catch (e) { tzs = [I.tz]; }
    var att = I.att || { on: false, pct: {} }, stages = I.stages || [];
    return '<p class="msch-note">' + ic('lang') + '<span>' + tt('preset.note') + '</span></p>' + (gen ? '<p class="msch-note warn">' + tt('preset.generic') + '</p>' : '') +
      '<fieldset class="msch-days"><legend>' + tt('f.days') + '</legend>' + [6, 0, 1, 2, 3, 4, 5].map(function (w) { return '<label><input type="checkbox" name="dy" value="' + w + '"' + ((I.days || []).indexOf(w) > -1 ? ' checked' : '') + '> ' + esc(wd(w)) + '</label>'; }).join('') + '</fieldset>' +
      '<div class="msch-grid3">' + fld('sc-tz', t('f.tz'), '<input type="text" id="sc-tz" list="sc-tzl" value="' + esc(I.tz) + '" dir="ltr" spellcheck="false"><datalist id="sc-tzl">' + tzs.map(function (z) { return '<option value="' + esc(z) + '">'; }).join('') + '</datalist>', t('f.tz.h')) +
      fld('sc-dig', t('f.digits'), '<select id="sc-dig">' + ['latn', 'arab'].map(function (d) { return '<option value="' + d + '"' + (I.digits === d ? ' selected' : '') + '>' + tt('digits.' + d) + '</option>'; }).join('') + '</select>') +
      fld('sc-ds', t('f.date'), '<select id="sc-ds">' + ['dmy', 'mdy', 'ymd'].map(function (d) { return '<option value="' + d + '"' + (I.dateStyle === d ? ' selected' : '') + '>' + tt('date.' + d) + '</option>'; }).join('') + '</select>') + '</div>' +
      '<label class="msch-check"><input type="checkbox" id="sc-hij"' + (I.hijri ? ' checked' : '') + '> ' + tt('f.hijri') + '</label>' +
      '<div class="msch-grid3">' + fld('sc-ys', t('f.yearStart'), inp('sc-ys', I.year.start, 'date')) + fld('sc-ye', t('f.yearEnd'), inp('sc-ye', I.year.end, 'date')) + fld('sc-nt', t('f.terms'), inp('sc-nt', I.nterms || 2, 'number', ' min="1" max="4" inputmode="numeric"')) + '</div>' +
      '<p class="msch-kv"><span>' + tt('f.phone') + '</span> <bdi dir="ltr" class="num">+' + esc(I.phoneCc || '') + '</bdi></p>' +
      (I.type === 'university' ? '' : '<fieldset class="msch-att"><legend>' + tt('f.att') + '</legend><p class="hint">' + tt(I.country === 'EG' ? 'f.att.eg' : 'f.att.none') + '</p>' +
        '<label class="msch-check"><input type="checkbox" id="sc-aon"' + (att.on ? ' checked' : '') + '> ' + tt('f.att.on') + '</label><div class="msch-grid3">' +
        fld('sc-acon', t('f.att.consec'), inp('sc-acon', att.consec || '', 'number', ' min="0" max="200" inputmode="numeric"')) + fld('sc-asep', t('f.att.sep'), inp('sc-asep', att.separate || '', 'number', ' min="0" max="200" inputmode="numeric"')) +
        stages.map(function (s) { return fld('sc-ap-' + s.key, t('f.att.pct', { s: en() ? s.en : s.ar }), inp('sc-ap-' + s.key, (att.pct || {})[s.key] || '', 'number', ' min="0" max="100" inputmode="numeric" data-st="' + esc(s.key) + '"')); }).join('') + '</div>' +
        fld('sc-amode', t('f.att.mode'), '<select id="sc-amode">' + ['period', 'day'].map(function (m) { return '<option value="' + m + '"' + ((att.mode || 'period') === m ? ' selected' : '') + '>' + tt('mode.' + m) + '</option>'; }).join('') + '</select>') + '</fieldset>') +
      '<p><button type="button" class="btn ghost" id="sc-reset">' + tt('preset.reset') + '</button></p>';
  }
  function bindPreset(r, I) { var b = $('#sc-reset', r); if (b) b.addEventListener('click', function () { applyPreset(I, I.country || 'EG'); $('#sc-presets', r).innerHTML = presetPanel(I); bindPreset(r, I); }); }
  function readPreset(r, I) {
    var c = $('#sc-country', r); if (c && c.value && c.value !== I.country) applyPreset(I, c.value);
    I.days = $$('input[name=dy]:checked', r).map(function (x) { return +x.value; }).sort(function (a, b) { return ((a - (I.days[0] || 0) + 7) % 7) - ((b - (I.days[0] || 0) + 7) % 7); });
    if (!I.days.length) I.days = [0, 1, 2, 3, 4];
    I.weekend = [0, 1, 2, 3, 4, 5, 6].filter(function (w) { return I.days.indexOf(w) < 0; });
    var tz = $('#sc-tz', r).value.trim(); try { new Intl.DateTimeFormat('en', { timeZone: tz }); I.tz = tz; } catch (e) { /* keep the previous valid zone */ }
    I.digits = $('#sc-dig', r).value; I.dateStyle = $('#sc-ds', r).value; I.hijri = $('#sc-hij', r).checked;
    I.year = { start: $('#sc-ys', r).value || I.year.start, end: $('#sc-ye', r).value || I.year.end }; I.nterms = Math.max(1, Math.min(4, +$('#sc-nt', r).value || 2));
    if ($('#sc-aon', r)) {
      I.att = I.att || {}; I.att.on = $('#sc-aon', r).checked; I.att.consec = +$('#sc-acon', r).value || 0; I.att.separate = +$('#sc-asep', r).value || 0; I.att.pct = {};
      $$('[data-st]', r).forEach(function (x) { if (+x.value) I.att.pct[x.getAttribute('data-st')] = Math.min(100, +x.value); });
      I.att.mode = $('#sc-amode', r).value;
    }
  }
  STEP[3] = {
    html: function (I) {
      return '<p class="hint">' + tt('f.words.h') + '</p><div class="msch-words"><div class="msch-wh"><span></span><span>' + tt('f.word.ar') + '</span><span>' + tt('f.word.en') + '</span></div>' + Object.keys(I.words || {}).map(function (k) {
        var w = I.words[k];
        return '<div class="msch-wr"><span class="muted">' + esc(CO.TERMS[I.type === 'university' ? 'university' : 'school'][k] ? (en() ? CO.TERMS[I.type === 'university' ? 'university' : 'school'][k][1] : CO.TERMS[I.type === 'university' ? 'university' : 'school'][k][0]) : k) + '</span><input type="text" data-wk="' + esc(k) + '" data-wl="0" value="' + esc(w[0]) + '" dir="rtl" aria-label="' + esc(k) + ' ' + tt('f.word.ar') + '" maxlength="40"><input type="text" data-wk="' + esc(k) + '" data-wl="1" value="' + esc(w[1]) + '" dir="ltr" aria-label="' + esc(k) + ' ' + tt('f.word.en') + '" maxlength="40"></div>';
      }).join('') + '</div>';
    },
    bind: function () {},
    read: function (r, I) { $$('[data-wk]', r).forEach(function (x) { var k = x.getAttribute('data-wk'), l = +x.getAttribute('data-wl'); if (x.value.trim()) I.words[k][l] = x.value.trim(); }); return ''; }
  };
  STEP[4] = {
    html: function (I) {
      if (!I.bells) I.bells = { current: 'normal', profiles: [bellProfile('normal', t('bells.normal'), I.periods || 7, '08:00', 45, [[3, 20], [5, 10]])] };
      var cur = I.bells.profiles.filter(function (p) { return p.id === I.bells.current; })[0] || I.bells.profiles[0], br = cur.slots.filter(function (s) { return s.kind === 'break'; }).map(function (s) { return (s.after + 1) + ':' + (toMin(s.end) - toMin(s.start)); }).join('، ');
      var les = cur.slots.filter(function (s) { return s.kind === 'lesson'; });
      return '<div class="msch-grid3">' + fld('sc-per', t('f.periods'), inp('sc-per', I.periods || les.length, 'number', ' min="1" max="12" inputmode="numeric"')) + fld('sc-first', t('f.first'), inp('sc-first', les[0] ? les[0].start : '08:00', 'time')) + fld('sc-len', t('f.len'), inp('sc-len', les[0] ? toMin(les[0].end) - toMin(les[0].start) : 45, 'number', ' min="20" max="120" inputmode="numeric"')) + '</div>' +
        fld('sc-brk', t('f.breaks'), inp('sc-brk', n(br), 'text', ' dir="ltr" inputmode="numeric"')) + '<p><button type="button" class="btn" id="sc-regen">' + tt('save') + '</button></p>' +
        fld('sc-bcur', t('bells.current'), '<select id="sc-bcur">' + I.bells.profiles.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === I.bells.current ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select>', t('bells.same')) +
        I.bells.profiles.map(function (p) {
          return '<section class="msch-bells" data-prof="' + esc(p.id) + '"><h3>' + esc(p.name) + '</h3><div class="msch-scroll"><table class="msch-tbl"><thead><tr><th>' + esc(word('period')) + '</th><th>' + tt('bells.start') + '</th><th>' + tt('bells.end') + '</th></tr></thead><tbody>' + p.slots.map(function (s, i) {
            return '<tr' + (s.kind === 'break' ? ' class="brk"' : '') + '><th scope="row">' + (s.kind === 'break' ? esc(word('brk')) : nb(s.n + 1)) + '</th><td><input type="time" data-si="' + i + '" data-se="start" value="' + esc(s.start) + '" aria-label="' + tt('bells.start') + '"></td><td><input type="time" data-si="' + i + '" data-se="end" value="' + esc(s.end) + '" aria-label="' + tt('bells.end') + '"></td></tr>';
          }).join('') + '</tbody></table></div></section>';
        }).join('') + (I.bells.profiles.length < 4 ? '<p><button type="button" class="btn ghost" id="sc-addprof">' + ic('plus') + tt('bells.add') + '</button></p>' : '');
    },
    bind: function (r, I) {
      function regen() { STEP[4].read(r, I); var P = Math.max(1, Math.min(12, +$('#sc-per', r).value || 7)), len = Math.max(20, Math.min(120, +$('#sc-len', r).value || 45)), brs = IM.digits($('#sc-brk', r).value).split(/[،,;\s]+/).map(function (x) { var m = /^(\d+):(\d+)$/.exec(x); return m ? [+m[1], +m[2]] : null; }).filter(Boolean);
        I.periods = P; var cur = I.bells.profiles.filter(function (p) { return p.id === I.bells.current; })[0] || I.bells.profiles[0], np = bellProfile(cur.id, cur.name, P, $('#sc-first', r).value || '08:00', len, brs);
        cur.slots = np.slots; I.bells.profiles.forEach(function (p) { if (p !== cur) { var les = p.slots.filter(function (s) { return s.kind === 'lesson'; }); var l2 = les[0] ? toMin(les[0].end) - toMin(les[0].start) : 35; p.slots = bellProfile(p.id, p.name, P, les[0] ? les[0].start : '09:00', l2, brs.map(function (b) { return [b[0], Math.min(b[1], 15)]; })).slots; } });
        r.innerHTML = STEP[4].html(I); STEP[4].bind(r, I); }
      $('#sc-regen', r).addEventListener('click', regen);
      $('#sc-bcur', r).addEventListener('change', function () { I.bells.current = this.value; });
      var ap = $('#sc-addprof', r); if (ap) ap.addEventListener('click', function () { STEP[4].read(r, I); var id = I.bells.profiles.some(function (p) { return p.id === 'ramadan'; }) ? 'p' + rid() : 'ramadan'; var les = (I.bells.profiles[0].slots || []).filter(function (s) { return s.kind === 'lesson'; }); I.bells.profiles.push(bellProfile(id, id === 'ramadan' ? t('bells.ramadan') : t('bells.normal') + ' ' + (I.bells.profiles.length + 1), les.length || I.periods || 7, '09:00', 35, [[3, 15]])); r.innerHTML = STEP[4].html(I); STEP[4].bind(r, I); });
    },
    read: function (r, I) {
      $$('[data-prof]', r).forEach(function (sec) { var p = I.bells.profiles.filter(function (x) { return x.id === sec.getAttribute('data-prof'); })[0]; if (!p) return; $$('[data-si]', sec).forEach(function (x) { var s = p.slots[+x.getAttribute('data-si')]; if (s && /^\d{2}:\d{2}$/.test(x.value)) s[x.getAttribute('data-se')] = x.value; }); });
      var c = $('#sc-bcur', r); if (c) I.bells.current = c.value;
      I.periods = I.bells.profiles[0].slots.filter(function (s) { return s.kind === 'lesson'; }).length || I.periods;
      return '';
    }
  };
  STEP[5] = {
    html: function (I) {
      var uni = I.type === 'university', made = {}; classes().forEach(function (c) { var g = byId('units', c.parent); var k = g ? g.name : ''; made[k] = (made[k] || 0) + 1; });
      if (uni) {
        var lv = grades();
        return '<p class="hint">' + tt('f.structure.h') + '</p>' + fld('sc-lv', t('f.levels'), inp('sc-lv', lv.length || 4, 'number', ' min="1" max="7" inputmode="numeric"')) +
          '<div class="msch-struct">' + (lv.length ? lv : [1, 2, 3, 4].map(function (i) { return { name: word('grade') + ' ' + i }; })).map(function (g, i) { return '<div class="msch-sr"><span>' + esc(g.name) + '</span>' + inp('sc-g' + i, made[g.name] || (lv.length ? 0 : 4), 'number', ' min="0" max="40" inputmode="numeric" data-gi="' + i + '" aria-label="' + esc(g.name) + ' ' + tt('f.sections') + '"') + '</div>'; }).join('') + '</div>';
      }
      return '<p class="hint">' + tt('f.structure.h') + '</p>' + (I.stages || []).map(function (s, si) {
        return '<fieldset class="msch-struct"><legend>' + esc(en() ? s.en : s.ar) + '</legend>' + s.grades.map(function (g, gi) {
          return '<div class="msch-sr"><label for="sc-g' + si + '-' + gi + '">' + esc(en() ? g.en : g.ar) + '</label>' + inp('sc-g' + si + '-' + gi, made[g.ar] || 0, 'number', ' min="0" max="30" inputmode="numeric" data-sg="' + si + '-' + gi + '"') + '<span class="hint">' + tt('f.classes') + '</span></div>';
        }).join('') + '</fieldset>';
      }).join('');
    },
    bind: function () {},
    read: function (r, I) { I._struct = $$('[data-sg]', r).map(function (x) { return [x.getAttribute('data-sg'), Math.max(0, Math.min(30, +x.value || 0))]; }).concat($$('[data-gi]', r).map(function (x) { return ['u' + x.getAttribute('data-gi'), Math.max(0, Math.min(40, +x.value || 0))]; })); return ''; }
  };
  /* create stages, grades and classes for the counts given (existing classes are kept; extra ones only added) */
  function structOps(I) {
    var ops = [], units = list('units'), uni = I.type === 'university';
    function find(kind, name, parent) { return units.filter(function (u) { return u.kind === kind && u.name === name && (parent == null || u.parent === parent); })[0]; }
    (I._struct || []).forEach(function (e) {
      var key = e[0], count = e[1], stage, gname, genm, gno, skey;
      if (key[0] === 'u') { var gi = +key.slice(1); gname = word('grade') + ' ' + (gi + 1); genm = 'Level ' + (gi + 1); gno = gi + 1; skey = 'uni'; stage = find('stage', I.nameAr || I.nameEn || 'faculty'); if (!stage) { stage = { id: rid(), kind: 'stage', name: I.nameAr || I.nameEn, stage: 'uni', order: 1 }; ops.push({ s: 'units', put: stage }); units.push(stage); } }
      else { var ix = key.split('-'), s = I.stages[+ix[0]], g = s.grades[+ix[1]]; gname = g.ar; genm = g.en; gno = g.no; skey = s.key; stage = find('stage', s.ar); if (!stage && count) { stage = { id: rid(), kind: 'stage', name: s.ar, nameEn: s.en, stage: s.key, order: +ix[0] }; ops.push({ s: 'units', put: stage }); units.push(stage); } }
      if (!count && !find('grade', gname)) return;
      var grade = find('grade', gname); if (!grade) { grade = { id: rid(), kind: 'grade', parent: stage.id, name: gname, nameEn: genm, no: gno, stage: skey, order: (gno || 0) * 1 + (skey === 'kg' ? -10 : 0) }; ops.push({ s: 'units', put: grade }); units.push(grade); }
      var have = units.filter(function (u) { return u.kind === 'class' && u.parent === grade.id; });
      var gl = skey === 'kg' ? 'KG' + (gno + 1) : uni ? 'L' + gno : String(skeyIndex(I, grade));
      for (var c = have.length + 1; c <= count; c++) { var u = { id: rid(), kind: 'class', parent: grade.id, name: gl + '/' + c, no: gno, stage: skey, order: (grade.order || 0) * 100 + c }; ops.push({ s: 'units', put: u }); units.push(u); }
    });
    delete I._struct;
    return ops;
  }
  /* class names count grades within their stage («1/1» is the first grade of the stage), as Egyptian schools write them */
  function skeyIndex(I, grade) { var s = (I.stages || []).filter(function (x) { return x.key === grade.stage; })[0]; if (!s) return grade.no || 1; for (var i = 0; i < s.grades.length; i++) if (s.grades[i].ar === grade.name) return i + 1; return grade.no || 1; }
  STEP[6] = {
    html: function () {
      return '<p class="hint">' + tt('f.pass.h') + '</p><div class="msch-grid2">' + fld('sc-p1', t('f.pass'), inp('sc-p1', '', 'password', ' autocomplete="new-password" minlength="10"'), t('f.pass.short')) + fld('sc-p2', t('f.pass2'), inp('sc-p2', '', 'password', ' autocomplete="new-password"')) + '</div><p class="msch-err" id="sc-perr" role="alert"></p>';
    },
    bind: function () {}, read: function () { return ''; }
  };
  function wizard(step) {
    var I = wizardDraft(), i = Math.max(1, Math.min(6, +step || I.setupStep || 1));
    if (i > (I.setupStep || 1) && !inst()) i = 1;
    var S = STEP[i], body = '<section class="msch-card msch-wiz"><ol class="msch-wsteps" aria-label="' + tt('setup.h') + '">' + [1, 2, 3, 4, 5, 6].map(function (k) { return '<li class="' + (k < i ? 'done' : k === i ? 'here' : '') + '"><span class="num">' + n(k) + '</span><span>' + tt('w.' + k) + '</span></li>'; }).join('') + '</ol>' +
      '<form id="sc-wiz" novalidate><h2>' + tt('w.' + i) + '</h2><div id="sc-step">' + S.html(I) + '</div><p class="msch-err" id="sc-werr" role="alert"></p><div class="msch-wnav">' + (i > 1 ? '<a class="btn" href="#schools/setup/' + (i - 1) + '">' + ic('back', 'flip') + tt('back') + '</a>' : '<span></span>') +
      (i < 6 ? '<button type="submit" class="btn primary">' + tt('next') + ic('fwd') + '</button>' : '<span class="row"><button type="button" class="btn" id="sc-later">' + tt('f.pass.later') + '</button><button type="submit" class="btn primary">' + tt('f.pass.save') + '</button></span>') + '</div></form></section>';
    var m = inst() ? page('setup', t('setup.h'), tt('setup.step', { i: n(i) }), body) : wizardPage(t('setup.h'), body);
    var root = $('#sc-step', m); S.bind(root, I); sizes(m);
    $('#sc-wiz', m).addEventListener('submit', function (e) {
      e.preventDefault();
      var err = S.read(root, I); if (err) { $('#sc-werr', m).textContent = t(err); return; }
      if (i === 6) {
        var p1 = $('#sc-p1', m).value, p2 = $('#sc-p2', m).value, pe = $('#sc-perr', m);
        if (p1.length < 10) { pe.textContent = t('f.pass.short'); return; } if (p1 !== p2) { pe.textContent = t('f.pass.diff'); return; }
        I.setupStep = 7; return save([{ s: 'inst', put: I }], true).then(function () { return X.backupNow(p1); }).then(function () { H.toast(t('setup.finish')); location.hash = '#schools/staff'; });
      }
      if (i === 1 && !I.country) applyPreset(I, 'EG');
      if (i === 2 && !I.year) I.year = yearFor(I);
      I.setupStep = Math.max(I.setupStep || 1, i + 1);
      var ops = [{ s: 'inst', put: I }]; if (i === 5) ops = ops.concat(structOps(I));
      save(ops, true).then(function (y) { if (y) location.hash = '#schools/setup/' + (i + 1); });
    });
    var later = $('#sc-later', m); if (later) later.addEventListener('click', function () { I.setupStep = 7; save([{ s: 'inst', put: I }], true).then(function () { H.toast(t('setup.finish')); location.hash = '#schools/staff'; }); });
  }
  /* before the institution exists: the band carries an empty slot instead of the school's mark */
  function wizardPage(h1, body) {
    var m = X.main;
    m.innerHTML = '<div class="msch" data-tab="setup"><header class="msch-band"><div class="msch-lh"><span class="msch-slot" aria-hidden="true"></span><div class="msch-lh-name"><b>' + tt('title') + '</b><small>' + tt('room') + '</small></div><div class="msch-osom">' + osomMark() + '<span>' + tt('partner') + '</span></div></div><div class="msch-hero"><div><h1 class="msch-h1">' + esc(h1) + '</h1></div></div></header>' +
      '<div class="msch-honest" role="note">' + ic('admin') + '<p>' + tt('honest') + (ST.memory() ? ' <strong>' + tt('memory') + '</strong>' : '') + '</p></div><div class="msch-body">' + body + '</div></div>';
    return m;
  }

  /* settings after the wizard: the same forms, each saved on its own */
  var SET = ['inst', 'country', 'words', 'bells', 'structure', 'calendar', 'subjects', 'rooms'];
  function settings(which) {
    var I = clone(inst()), k = SET.indexOf(which) > -1 ? which : 'inst', stepOf = { inst: 1, country: 2, words: 3, bells: 4, structure: 5 };
    var nav = '<nav class="msch-subnav" aria-label="' + tt('tab.setup') + '"><ul>' + SET.map(function (s) { return '<li><a href="#schools/setup/' + s + '"' + (s === k ? ' aria-current="page"' : '') + '>' + tt('set.' + s) + '</a></li>'; }).join('') + '</ul></nav>';
    var body, S = STEP[stepOf[k]];
    if (S) body = '<form id="sc-set" novalidate class="msch-card"><h2>' + tt('set.' + k) + '</h2><div id="sc-step">' + S.html(I) + '</div>' + (k === 'structure' ? classTable() : '') + '<p class="msch-err" id="sc-werr" role="alert"></p><p class="msch-end"><button class="btn primary" type="submit">' + tt('save') + '</button></p></form>';
    else if (k === 'subjects') body = subjectsForm();
    else if (k === 'rooms') body = roomsForm();
    else body = calendarForm(I);
    var m = page('setup', t('tab.setup'), '', nav + body);
    if (S) {
      var root = $('#sc-step', m); S.bind(root, I);
      bindClassTable(m);
      $('#sc-set', m).addEventListener('submit', function (e) {
        e.preventDefault(); var err = S.read(root, I); if (err) { $('#sc-werr', m).textContent = t(err); return; }
        var ops = [{ s: 'inst', put: I }]; if (k === 'structure') ops = ops.concat(structOps(I)).concat(classEdits(m));
        save(ops).then(function () { render(); });
      });
    } else if (k === 'subjects') bindSubjects(m); else if (k === 'rooms') bindRooms(m); else bindCalendar(m, I);
  }
  function classTable() {
    var cl = classes(); if (!cl.length) return '';
    return '<h3>' + esc(word('cls')) + '</h3><div class="msch-scroll"><table class="msch-tbl"><thead><tr><th>' + tt('struct.rename') + '</th><th>' + esc(word('grade')) + '</th><th>' + tt('struct.size') + '</th><th>' + tt('struct.shift') + '</th><th><span class="sr">' + tt('remove') + '</span></th></tr></thead><tbody>' + cl.map(function (c) {
      return '<tr data-cid="' + esc(c.id) + '"><td><input type="text" data-cf="name" value="' + esc(c.name) + '" maxlength="30" aria-label="' + tt('struct.rename') + '"></td><td>' + esc(unitName(c.parent)) + '</td><td><input type="number" data-cf="size" value="' + esc(c.size || '') + '" min="0" max="900" inputmode="numeric" aria-label="' + tt('struct.size') + '"></td><td><select data-cf="shift" aria-label="' + tt('struct.shift') + '">' + ['', 'morning', 'evening'].map(function (s) { return '<option value="' + s + '"' + ((c.shift || '') === s ? ' selected' : '') + '>' + tt('shift.' + s) + '</option>'; }).join('') + '</select></td><td><button type="button" class="btn icon" data-cdel="' + esc(c.id) + '" aria-label="' + tt('remove') + ' ' + esc(c.name) + '">' + ic('trash') + '</button></td></tr>';
    }).join('') + '</tbody></table></div>';
  }
  function bindClassTable(m) {
    $$('[data-cdel]', m).forEach(function (b) { b.addEventListener('click', function () {
      var id = b.getAttribute('data-cdel'), u = clone(byId('units', id)), stu = list('students').filter(function (s) { return s.cls === id; }).map(clone), les = list('lessons').filter(function (l) { return l.cls === id; }).map(clone);
      save([{ s: 'units', del: id }].concat(les.map(function (l) { return { s: 'lessons', del: l.id }; })).concat(stu.map(function (s) { var x = clone(s); x.cls = ''; return { s: 'students', put: x }; })), true).then(function () {
        render(); undoBar(t('deleted') + ': ' + u.name, function () { save([{ s: 'units', put: u }].concat(les.map(function (l) { return { s: 'lessons', put: l }; })).concat(stu.map(function (s) { return { s: 'students', put: s }; })), true).then(render); });
      });
    }); });
  }
  function classEdits(m) {
    var ops = [];
    $$('[data-cid]', m).forEach(function (tr) {
      var u = clone(byId('units', tr.getAttribute('data-cid'))); if (!u) return;
      var nm = $('[data-cf=name]', tr).value.trim(), sz = +$('[data-cf=size]', tr).value || 0, sh = $('[data-cf=shift]', tr).value;
      if (nm && (nm !== u.name || sz !== (u.size || 0) || sh !== (u.shift || ''))) { u.name = nm; u.size = sz || undefined; u.shift = sh || undefined; ops.push({ s: 'units', put: u }); }
    });
    return ops;
  }
  var ROOM_KINDS = ['classroom', 'lab', 'hall', 'workshop', 'gym', 'library', 'office', 'meeting'];
  X.ROOM_KINDS = ROOM_KINDS;
  function subjectsForm() {
    var S = list('subjects').slice().sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'ar', { numeric: true }); });
    return '<section class="msch-card"><h2>' + tt('set.subjects') + '</h2>' + (S.length ? '<div class="msch-scroll"><table class="msch-tbl"><thead><tr><th>' + tt('subj.name') + '</th><th>' + tt('subj.short') + '</th><th>' + tt('subj.kind') + '</th><th>' + tt('subj.heavy') + '</th><th>' + tt('subj.noLast') + '</th><th><span class="sr">' + tt('remove') + '</span></th></tr></thead><tbody>' + S.map(function (s) {
      return '<tr data-sid="' + esc(s.id) + '"><td><input type="text" data-sf="name" value="' + esc(s.name) + '" maxlength="60" aria-label="' + tt('subj.name') + '"></td><td><input type="text" data-sf="short" value="' + esc(s.short || '') + '" maxlength="6" aria-label="' + tt('subj.short') + '"></td><td><select data-sf="roomKind" aria-label="' + tt('subj.kind') + '"><option value="">—</option>' + ROOM_KINDS.filter(function (k) { return k !== 'classroom'; }).map(function (k) { return '<option value="' + k + '"' + (s.roomKind === k ? ' selected' : '') + '>' + tt('room.' + k) + '</option>'; }).join('') + '</select></td>' +
        '<td><input type="checkbox" data-sf="heavy"' + (s.heavy ? ' checked' : '') + ' aria-label="' + tt('subj.heavy') + '"></td><td><input type="checkbox" data-sf="noLast"' + (s.noLast ? ' checked' : '') + ' aria-label="' + tt('subj.noLast') + '"></td><td><button type="button" class="btn icon" data-sdel="' + esc(s.id) + '" aria-label="' + tt('remove') + ' ' + esc(s.name) + '">' + ic('trash') + '</button></td></tr>';
    }).join('') + '</tbody></table></div>' : '<p class="muted">' + tt('subj.none') + '</p>') +
      '<form class="msch-addrow" id="sc-sadd"><div class="fld"><label for="sc-sn">' + tt('subj.add') + '</label><input type="text" id="sc-sn" maxlength="60" enterkeyhint="done"></div><button class="btn" type="submit">' + ic('plus') + tt('add') + '</button></form><p class="msch-end"><button class="btn primary" type="button" id="sc-ssave">' + tt('save') + '</button></p></section>';
  }
  function bindSubjects(m) {
    $('#sc-sadd', m).addEventListener('submit', function (e) { e.preventDefault(); var v = $('#sc-sn', m).value.trim(); if (!v) return; put('subjects', { id: rid(), name: v, short: v.slice(0, 3), colour: list('subjects').length % 5 }).then(function () { render(); var f = $('#sc-sn', X.main); if (f) f.focus(); }); });
    $('#sc-ssave', m).addEventListener('click', function () { var ops = []; $$('[data-sid]', m).forEach(function (tr) { var s = clone(byId('subjects', tr.getAttribute('data-sid'))); if (!s) return; s.name = $('[data-sf=name]', tr).value.trim() || s.name; s.short = $('[data-sf=short]', tr).value.trim(); s.roomKind = $('[data-sf=roomKind]', tr).value; s.heavy = $('[data-sf=heavy]', tr).checked; s.noLast = $('[data-sf=noLast]', tr).checked; ops.push({ s: 'subjects', put: s }); }); save(ops).then(render); });
    $$('[data-sdel]', m).forEach(function (b) { b.addEventListener('click', function () { var s = clone(byId('subjects', b.getAttribute('data-sdel'))); save([{ s: 'subjects', del: s.id }], true).then(function () { render(); undoBar(t('deleted') + ': ' + s.name, function () { put('subjects', s, true).then(render); }); }); }); });
  }
  function roomsForm() {
    var R = list('rooms');
    return '<section class="msch-card"><h2>' + tt('set.rooms') + '</h2>' + (R.length ? '<div class="msch-scroll"><table class="msch-tbl"><thead><tr><th>' + tt('room.name') + '</th><th>' + tt('room.kind') + '</th><th>' + tt('room.cap') + '</th><th><span class="sr">' + tt('remove') + '</span></th></tr></thead><tbody>' + R.map(function (r) {
      return '<tr data-rid="' + esc(r.id) + '"><td><input type="text" data-rf="name" value="' + esc(r.name) + '" maxlength="40" aria-label="' + tt('room.name') + '"></td><td><select data-rf="kind" aria-label="' + tt('room.kind') + '">' + ROOM_KINDS.map(function (k) { return '<option value="' + k + '"' + (r.kind === k ? ' selected' : '') + '>' + tt('room.' + k) + '</option>'; }).join('') + '</select></td><td><input type="number" data-rf="capacity" value="' + esc(r.capacity || '') + '" min="0" max="2000" inputmode="numeric" aria-label="' + tt('room.cap') + '"></td><td><button type="button" class="btn icon" data-rdel="' + esc(r.id) + '" aria-label="' + tt('remove') + ' ' + esc(r.name) + '">' + ic('trash') + '</button></td></tr>';
    }).join('') + '</tbody></table></div>' : '<p class="muted">' + tt('room.none') + '</p>') +
      '<form class="msch-addrow" id="sc-radd"><div class="fld"><label for="sc-rn">' + tt('room.add') + '</label><input type="text" id="sc-rn" maxlength="40"></div><div class="fld"><label for="sc-rk">' + tt('room.kind') + '</label><select id="sc-rk">' + ROOM_KINDS.map(function (k) { return '<option value="' + k + '"' + (k === 'lab' ? ' selected' : '') + '>' + tt('room.' + k) + '</option>'; }).join('') + '</select></div><button class="btn" type="submit">' + ic('plus') + tt('add') + '</button></form>' +
      '<p class="msch-end"><button class="btn primary" type="button" id="sc-rsave">' + tt('save') + '</button></p></section>';
  }
  function bindRooms(m) {
    $('#sc-radd', m).addEventListener('submit', function (e) { e.preventDefault(); var v = $('#sc-rn', m).value.trim(); if (!v) return; put('rooms', { id: rid(), name: v, kind: $('#sc-rk', m).value }).then(render); });
    $('#sc-rsave', m).addEventListener('click', function () { var ops = []; $$('[data-rid]', m).forEach(function (tr) { var r = clone(byId('rooms', tr.getAttribute('data-rid'))); r.name = $('[data-rf=name]', tr).value.trim() || r.name; r.kind = $('[data-rf=kind]', tr).value; r.capacity = +$('[data-rf=capacity]', tr).value || undefined; ops.push({ s: 'rooms', put: r }); }); save(ops).then(render); });
    $$('[data-rdel]', m).forEach(function (b) { b.addEventListener('click', function () { var r = clone(byId('rooms', b.getAttribute('data-rdel'))); save([{ s: 'rooms', del: r.id }], true).then(function () { render(); undoBar(t('deleted') + ': ' + r.name, function () { put('rooms', r, true).then(render); }); }); }); });
  }
  function calendarForm(I) {
    var C = I.closed || [];
    return '<section class="msch-card"><h2>' + tt('set.calendar') + '</h2><p class="hint">' + tt('cal.note') + '</p>' + (C.length ? '<ul class="msch-list">' + C.map(function (c, i) { return '<li><span>' + fmtDate(c.from) + (c.to && c.to !== c.from ? ' – ' + fmtDate(c.to) : '') + ' · ' + tt('cal.' + c.kind) + (c.name ? ' · <bdi>' + esc(c.name) + '</bdi>' : '') + '</span><button type="button" class="btn icon" data-caldel="' + i + '" aria-label="' + tt('remove') + '">' + ic('trash') + '</button></li>'; }).join('') + '</ul>' : '') +
      '<form id="sc-cal" class="msch-addrow wrap">' + fld('sc-cf', t('cal.from'), inp('sc-cf', '', 'date', ' required')) + fld('sc-ct', t('cal.to'), inp('sc-ct', '', 'date')) + fld('sc-ck', t('cal.kind'), '<select id="sc-ck"><option value="holiday">' + tt('cal.holiday') + '</option><option value="closure">' + tt('cal.closure') + '</option></select>') + fld('sc-cn', t('cal.name'), inp('sc-cn', '', 'text', ' maxlength="60"')) + '<button class="btn" type="submit">' + ic('plus') + tt('cal.add') + '</button></form></section>';
  }
  function bindCalendar(m, I) {
    $('#sc-cal', m).addEventListener('submit', function (e) { e.preventDefault(); var f = $('#sc-cf', m).value; if (!f) return; var tt2 = $('#sc-ct', m).value || f; I.closed = (I.closed || []).concat([{ from: f < tt2 ? f : tt2, to: f < tt2 ? tt2 : f, kind: $('#sc-ck', m).value, name: $('#sc-cn', m).value.trim().slice(0, 60) }]).sort(function (a, b) { return a.from < b.from ? -1 : 1; }); put('inst', I).then(render); });
    $$('[data-caldel]', m).forEach(function (b) { b.addEventListener('click', function () { var old = clone(I); I.closed.splice(+b.getAttribute('data-caldel'), 1); put('inst', I, true).then(function () { render(); undoBar(t('deleted'), function () { put('inst', old, true).then(render); }); }); }); });
  }

  /* ---------- about this device ---------- */
  var ABOUT_TXT = {
    'ab.what': ['ما المحفوظ', 'إيه اللي محفوظ', 'What is stored'], 'ab.where': ['أين', 'فين', 'Where'], 'ab.who': ['من يراه', 'مين يشوفه', 'Who can see it'], 'ab.del': ['كيف تحذفه', 'إزاي تمسحه', 'How to delete it'],
    'ab.where.p': ['في قاعدة بيانات داخل هذا المتصفح على هذا الجهاز (IndexedDB باسم osom-school-v1). لا يُرسل شيء منها إلى أوسوم ولا إلى أي خادم، ولا تدخل في حسابك إن وُجد.', 'في قاعدة بيانات جوه المتصفح ده على الجهاز ده (IndexedDB اسمها osom-school-v1). مفيش حاجة منها بتتبعت لأوسوم ولا لأي سيرفر، ومش بتدخل في حسابك لو عندك حساب.', 'In a database inside this browser on this device (IndexedDB named osom-school-v1). None of it is sent to OSOM or any server, and it is not part of your account if you have one.'],
    'ab.who.p': ['كل من يستخدم هذا المتصفح على هذا الجهاز. لا توجد كلمة دخول في هذه المرحلة، فاستعمل جهازًا لا يشاركك فيه غير المسؤولين.', 'أي حد بيستخدم المتصفح ده على الجهاز ده. مفيش كلمة دخول في المرحلة دي، فاستخدم جهاز مش بيشاركك فيه غير المسؤولين.', 'Anyone who uses this browser on this device. There is no sign-in in this phase, so use a device shared only with the people responsible.'],
    'ab.del.p': ['احذف كل بيانات المدرسة من هذا الجهاز بالزر أدناه، أو امسح بيانات الموقع من إعدادات المتصفح. احفظ نسخة احتياطية قبلها إن أردت.', 'امسح كل بيانات المدرسة من الجهاز ده بالزرار اللي تحت، أو امسح بيانات الموقع من إعدادات المتصفح. اعمل نسخة احتياطية قبلها لو حابب.', 'Delete all school data from this device with the button below, or clear the site’s data in the browser’s settings. Make a backup first if you wish.'],
    'ab.size': ['الحجم التقريبي: {k} كيلوبايت', '', 'Approximate size: {k} KB'], 'ab.counts': ['السجلات', '', 'Records'],
    'ab.persist': ['اطلب من المتصفح ألا يمسح البيانات تلقائيًا', 'اطلب من المتصفح ميمسحش البيانات لوحده', 'Ask the browser not to clear the data on its own'], 'ab.persist.yes': ['المتصفح وافق على الحفظ الدائم.', 'المتصفح وافق على الحفظ الدائم.', 'The browser agreed to keep the data.'], 'ab.persist.no': ['المتصفح لم يوافق؛ النسخ الاحتياطي أهم.', 'المتصفح موافقش؛ النسخة الاحتياطية بقت أهم.', 'The browser did not agree; backups matter even more.'],
    'ab.delall': ['احذف كل بيانات المدرسة من هذا الجهاز', 'امسح كل بيانات المدرسة من الجهاز ده', 'Delete all school data from this device'], 'ab.delall.confirm': ['اكتب «احذف» للتأكيد', 'اكتب «امسح» للتأكيد', 'Type “delete” to confirm'], 'ab.delall.word': ['احذف', 'امسح', 'delete'],
    'ab.never': ['لا يُجمع: الرقم القومي، العنوان، الراتب، الديانة، الحالة الصحية، الصور، تاريخ الميلاد.', 'مش بنجمع: الرقم القومي، العنوان، المرتب، الديانة، الحالة الصحية، الصور، تاريخ الميلاد.', 'Never collected: national ID, address, salary, religion, health, photos, date of birth.']
  };
  (function () { var T2 = {}; for (var k in ABOUT_TXT) T2['sc.' + k] = ABOUT_TXT[k]; H.i18n.add(T2); })();
  function about() {
    var c = ST.STORES.filter(function (s) { return s !== 'inst' && s !== 'meta'; }).map(function (s) { return '<li><span>' + esc(s) + '</span><span class="num">' + n(list(s).length) + '</span></li>'; }).join('');
    var body = '<div class="msch-split"><section class="msch-card"><h2>' + tt('ab.where') + '</h2><p>' + tt('ab.where.p') + '</p><h2>' + tt('ab.who') + '</h2><p>' + tt('ab.who.p') + '</p><h2>' + tt('ab.what') + '</h2><p>' + tt('ab.never') + '</p><ul class="msch-kvl">' + c + '</ul><p class="muted" id="sc-size"></p></section>' +
      '<section class="msch-card"><h2>' + tt('ab.del') + '</h2><p>' + tt('ab.del.p') + '</p><p><button type="button" class="btn" id="sc-persist">' + tt('ab.persist') + '</button></p><p class="muted" id="sc-pmsg" role="status"></p>' +
      '<form id="sc-delall" class="msch-danger"><div class="fld"><label for="sc-delw">' + tt('ab.delall.confirm') + '</label><input type="text" id="sc-delw" autocomplete="off"></div><button type="submit" class="btn danger">' + ic('trash') + tt('ab.delall') + '</button></form></section></div>';
    var m = page('about', t('tab.about'), tt('honest'), body);
    $('#sc-size', m).textContent = t('ab.size', { k: n(Math.round(ST.sizeOf(X.D) / 1024)) });
    $('#sc-persist', m).addEventListener('click', function () { ST.persist().then(function (y) { $('#sc-pmsg', m).textContent = t(y ? 'ab.persist.yes' : 'ab.persist.no'); }); });
    $('#sc-delall', m).addEventListener('submit', function (e) { e.preventDefault(); var w = $('#sc-delw', m).value.trim(); if (w !== t('ab.delall.word') && w !== 'delete' && w !== 'احذف' && w !== 'امسح') { $('#sc-delw', m).focus(); return; } ST.clearAll().then(function () { return ST.loadAll(); }).then(function (d) { X.D = d; H.toast(t('deleted')); location.hash = '#schools'; render(); }); });
  }

  /* ---------- routing inside the section ---------- */
  function parts() { return (location.hash || '').replace(/^#/, '').split('/').slice(1); }
  function render() {
    var p = parts(), tab = p[0] || 'home', I = inst();
    X.newRoute = location.hash !== X.lastHash; X.lastHash = location.hash;
    document.body.classList.remove('msch-printing');
    if (tab === 'backup' && X.views.backup && (!I || p[1] === 'restore')) return X.views.backup(p[1], p[2]);
    if (!I || (I.setupStep || 1) < 7) { if (tab === 'setup' && p[1]) return wizard(p[1]); if (!I) return firstVisit(X.main); return wizard(I.setupStep); }
    if (tab === 'setup') { if (/^[1-6]$/.test(p[1] || '')) return wizard(p[1]); return settings(p[1]); }
    if (tab === 'about') return about();
    if (tab === 'home') return home();
    if (X.views[tab]) return X.views[tab](p[1], p[2], p[3]);
    return home();
  }
  X.render = render; X.parts = parts; X.ready = ready;

  H.register('schools', function (main) {
    X.main = main;
    main.innerHTML = '<div class="msch"><p class="msch-loading" role="status">' + esc(H.t('mod.loading')) + '</p></div>';
    ready(function (y) {
      if ((location.hash || '').slice(1).split('/')[0] !== 'schools') return;
      if (!y) { main.innerHTML = '<div class="msch"><p class="msch-loading">' + tt('fail') + '</p></div>'; return; }
      try { ST.setDevice((navigator.platform || 'device').slice(0, 30)); } catch (e) {}
      if (!X.asked) { X.asked = true; ST.persist(); }
      render();
    });
  });
})();
