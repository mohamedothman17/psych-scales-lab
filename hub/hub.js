/* Hub app: hash router + local store. No dependencies. All user text is escaped through esc().
   Interface text comes from i18n.js (Hub.t); project guidance texts further down are still Arabic only. */
(function () {
  'use strict';
  var BRAND = 'OSOM', BRAND_AR = 'أوسوم';
  var I = window.HubI18n || { t: function (k) { return k; }, tn: function (k, n) { return String(n); }, lang: function () { return 'ar'; }, rtl: function () { return true; }, toast: function (m) { return m; }, has: function () { return false; }, add: function () {}, set: function () {} };
  var T = I.t, TN = I.tn;
  /* The contact number is assembled only when someone taps the button, so it never appears as text or in a link. */
  var WA_PARTS = ['2', '01', '02', '788', '60', '89'];
  function openWhatsApp() { window.open('https://wa.me/' + WA_PARTS.join('') + '?text=' + encodeURIComponent(T('wa.text')), '_blank', 'noopener'); }
  var LABS = {
    scales: 'https://scales.osom.site/',
    stats: 'https://stats.osom.site/'
  };
  var KEY = 'hub-v1', THEME_KEY = 'hub-theme', INTRO_KEY = 'hub-intro';
  var main = document.getElementById('main');

  /* ---------- theme (runs before the first render) ---------- */
  var darkMq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function storedTheme() { try { var t = localStorage.getItem(THEME_KEY); return t === 'dark' || t === 'light' ? t : ''; } catch (e) { return ''; } }
  function applyTheme(force) {
    var t = force || storedTheme() || (darkMq && darkMq.matches ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', t);
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', '#0A1314');
    return t;
  }
  var theme = applyTheme();
  if (darkMq) { var onMq = function () { if (!storedTheme()) { theme = applyTheme(); drawTheme(); } }; if (darkMq.addEventListener) darkMq.addEventListener('change', onMq); else if (darkMq.addListener) darkMq.addListener(onMq); }

  /* ---------- store ---------- */
  var S = load();
  function load() {
    var d = { role: '', profile: {}, projects: [], kids: [], mods: {} };
    try { var j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && typeof j === 'object') { for (var k in d) if (j[k] != null) d[k] = j[k]; } } catch (e) {}
    if (!Array.isArray(d.projects)) d.projects = [];
    if (!Array.isArray(d.kids)) d.kids = [];
    return d;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); if (window.HubAccounts) window.HubAccounts.changed(); return true; } catch (e) { toast(T('t.nosave')); return false; } }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  /* ---------- helpers ---------- */
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  var toastT, OK_TOASTS = ['t.saved', 't.registered'];
  function toast(msg) {
    var t = document.getElementById('toast'), shown = I.toast(msg), ok = OK_TOASTS.some(function (k) { return T(k) === shown; });
    t.innerHTML = (ok ? ic('check') : '') + '<span>' + esc(shown) + '</span>'; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 3200);
  }
  function today() { return new Date().toISOString().slice(0, 10); }
  function opts(list, cur) { return list.map(function (o) { var v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join(''); }
  function field(id, label, val, hint, type) {
    var h = hint ? '<span class="hint">' + esc(hint) + '</span>' : '';
    if (type === 'area') return '<label for="' + id + '">' + esc(label) + h + '</label><textarea id="' + id + '" data-f="' + id + '">' + esc(val) + '</textarea>';
    return '<label for="' + id + '">' + esc(label) + h + '</label><input type="' + (type || 'text') + '" id="' + id + '" data-f="' + id + '" value="' + esc(val) + '">';
  }
  function sel(id, label, list, cur, hint) {
    return '<label for="' + id + '">' + esc(label) + (hint ? '<span class="hint">' + esc(hint) + '</span>' : '') + '</label><select id="' + id + '" data-f="' + id + '"><option value="">' + esc(T('pick')) + '</option>' + opts(list, cur) + '</select>';
  }
  /* option list whose stored values stay Arabic while the label follows the interface language */
  function optT(list) { return list.map(function (v) { return [v, I.has('o.' + v) ? T('o.' + v) : v]; }); }

  function fmtDate(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '')); return '<bdi class="num" dir="ltr">' + (m ? m[3] + '/' + m[2] + '/' + m[1] : esc(iso)) + '</bdi>'; }
  function sr(t) { return '<span class="sr">' + t + '</span>'; }
  function plural(n, one, two, few, many) { return n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? n + ' ' + few : n + ' ' + many; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function f1(n) { return Math.round(n * 10) / 10; }
  function seeded(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }

  /* ---------- the brand: the square-Kufic «و» and the lettering, drawn from one unit ---------- */
  var WAW = 'M0,0L4,0L4,4L-0.6,7.07L-2.4,7.07L2.2,4L0,4ZM1,1L1,3L3,3L3,1Z';
  function waw(cls, label) { return '<svg class="waw' + (cls ? ' ' + cls : '') + '" viewBox="-2.4 0 6.4 7.07"' + (label ? ' role="img" aria-label="' + esc(label) + '"' : ' aria-hidden="true" focusable="false"') + '><path d="' + WAW + '"/></svg>'; }
  /* «ونّوس»: the counter-square of the «و» stepped out to play. Faience glaze, gold rim, a face. */
  function wannous(mood, cls) {
    var mouth = mood === 'wow' ? '<ellipse class="wn-m-fill" cx="50" cy="67" rx="6" ry="7"/>' : mood === 'calm' ? '<path class="wn-m" d="M40 67h20"/>' : '<path class="wn-m" d="M38 63q12 11 24 0"/>';
    return '<svg class="wannous' + (cls ? ' ' + cls : '') + '" viewBox="0 0 100 104" aria-hidden="true" focusable="false"><rect class="wn-shadow" x="12" y="18" width="84" height="84" rx="22"/><rect class="wn-body" x="8" y="10" width="84" height="84" rx="22"/><rect class="wn-rim" x="8" y="10" width="84" height="84" rx="22"/>' +
      '<g class="wn-eyes"><ellipse class="wn-eye" cx="36" cy="44" rx="9" ry="11"/><ellipse class="wn-eye" cx="64" cy="44" rx="9" ry="11"/><circle class="wn-pupil" cx="38" cy="46" r="5"/><circle class="wn-pupil" cx="66" cy="46" r="5"/></g>' + mouth +
      '<circle class="wn-cheek" cx="24" cy="62" r="5.5"/><circle class="wn-cheek" cx="76" cy="62" r="5.5"/></svg>';
  }

  /* ---------- icons: small inline SVG on a square grid, drawn with the current text colour ---------- */
  var ICONS = {
    home: '<path d="M3.5 9 10 3.5 16.5 9v7.5h-13z"/><path d="M8 16.5v-4.5h4v4.5"/>',
    projects: '<path d="M3 4h4v4H3zM8.5 4h4v4h-4zM3 12h4v4H3zM8.5 12h4v4h-4z"/><path class="fill" d="M14 4h3v4h-3z"/><path d="M14 12h3v4h-3z"/>',
    steps: '<path d="M3 13h3.5v3.5H3zM8.25 8.25h3.5v3.5h-3.5zM13.5 3.5H17V7h-3.5z"/><path d="M6.5 13 8.25 11.75M11.75 8.25 13.5 7"/>',
    profile: '<path d="M7 3.5h6v6H7z"/><path d="M3.5 16.5c.6-2.9 3-4.3 6.5-4.3s5.9 1.4 6.5 4.3"/>',
    user: '<path d="M7 3.5h6v6H7z"/><path d="M3.5 16.5c.6-2.9 3-4.3 6.5-4.3s5.9 1.4 6.5 4.3"/>',
    family: '<path d="M3 4h5v5H3zM12.5 7h4v4h-4z"/><path d="M2.5 16.5c.4-2.4 2-3.8 3-3.8s2.6 1.4 3 3.8M11 16.5c.3-1.8 1.6-2.8 3.5-2.8s3.2 1 3.5 2.8"/>',
    labs: '<path d="M8 3.5v4.6L4.2 15a1 1 0 0 0 .9 1.5h9.8a1 1 0 0 0 .9-1.5L12 8.1V3.5M7 3.5h6M6.3 12h7.4"/>',
    measure: '<path d="M3 13.5 13.5 3l3.5 3.5L6.5 17zM6 10.5 7.5 12M8.5 8l1.5 1.5M11 5.5 12.5 7"/>',
    stats: '<path d="M2.5 15.5c3 0 3.7-11 7.5-11s4.5 11 7.5 11M10 4.5v11"/>',
    library: '<path d="M10 5.2C8.3 4 6.2 3.7 3.5 3.9v11c2.7-.2 4.8.1 6.5 1.3 1.7-1.2 3.8-1.5 6.5-1.3v-11c-2.7-.2-4.8.1-6.5 1.3zM10 5.2v11"/>',
    games: '<path d="M4 4h12v12H4z"/><path class="fill" d="M7 7.5h2v2.5H7zM11 7.5h2v2.5h-2z"/><path d="M7.5 12.5q2.5 2 5 0"/>',
    ops: '<path d="M3.5 16.5h13M5.5 13.5v-3M10 13.5v-7M14.5 13.5V4"/>',
    opps: '<path d="M3.5 3.5h9v9h-9z"/><path d="m12.5 12.5 4 4"/>',
    integrity: '<path d="M4.5 3.5h8l3 3v10h-11z"/><path d="m7.5 11 2 2 3.5-4"/>',
    cases: '<path d="M3 5.5h5l1.5 1.5H17v9.5H3z"/><path d="M3 9.5h14"/>',
    guide: '<path d="M7.6 3.5h6v6l-6.6 4.4H4.6l6.6-4.4H7.6z"/><path d="M9.6 5.5h2v2h-2z"/>',
    admin: '<path d="M10 2.5 16.5 5v4.8c0 3.6-2.7 6-6.5 7.2-3.8-1.2-6.5-3.6-6.5-7.2V5z"/>',
    check: '<path d="m5 10.5 3.3 3.3L15 6.8"/>',
    plus: '<path d="M10 4.5v11M4.5 10h11"/>',
    close: '<path d="m5.5 5.5 9 9M14.5 5.5l-9 9"/>',
    fwd: '<path d="m12 5-5 5 5 5"/>',
    back: '<path d="m8 5 5 5-5 5"/>',
    sun: '<path d="M7.5 7.5h5v5h-5z"/><path d="M10 2.8v1.7M10 15.5v1.7M2.8 10h1.7M15.5 10h1.7M4.9 4.9l1.2 1.2M13.9 13.9l1.2 1.2M4.9 15.1l1.2-1.2M13.9 6.1l1.2-1.2"/>',
    moon: '<path d="M16 11.6A6.3 6.3 0 0 1 8.4 4a6.3 6.3 0 1 0 7.6 7.6z"/>',
    more: '<path class="fill" d="M3.5 9h2v2h-2zM9 9h2v2H9zM14.5 9h2v2h-2z"/>',
    print: '<path d="M6 7V3.5h8V7M6 14H4.5a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H14M6 11.5h8v5H6z"/>',
    download: '<path d="M10 3.5v9M6.5 9.2l3.5 3.5 3.5-3.5M4 16h12"/>',
    trash: '<path d="M4 6h12M8 6V4.2h4V6M5.5 6l.7 10h7.6l.7-10M8.5 9v4.5M11.5 9v4.5"/>',
    clock: '<circle cx="10" cy="10" r="6.5"/><path d="M10 6.5V10l2.3 1.5"/>',
    lang: '<path d="M3.5 4.5h7M7 3v1.5M5 4.5c.6 3 2.4 5.3 5 6.5M9 4.5c-.7 3-2.6 5.6-5.5 7"/><path d="m10.5 16.5 3-7 3 7M11.5 14.3h4"/>',
    exams: '<path d="M4 2.5h12v15H4z"/><path d="M6.5 6h1.5v1.5H6.5zM6.5 10h1.5v1.5H6.5zM6.5 14h1.5v1.5H6.5z"/><path class="fill" d="M10 6h1.5v1.5H10zM12.5 10H14v1.5h-1.5zM10 14h1.5v1.5H10z"/>',
    /* schools: a grid of periods with the current one filled */
    schools: '<path d="M3 3.5h14v13H3zM3 7.8h14M3 12.2h14M7.7 3.5v13M12.3 3.5v13"/><path class="fill" d="M7.7 7.8h4.6v4.4H7.7z"/>'
  };
  ICONS.theories = ICONS.library; ICONS.kids = ICONS.games; ICONS.decide = ICONS.ops; ICONS.explore = ICONS.opps; ICONS.assistant = ICONS.guide; ICONS.account = ICONS.user;
  function ic(name, cls) { return '<svg class="ic' + (cls ? ' ' + cls : '') + (name === 'fwd' || name === 'back' ? ' flip' : '') + '" viewBox="0 0 20 20" aria-hidden="true" focusable="false">' + (ICONS[name] || '') + '</svg>'; }

  /* ---------- roles & nav ---------- */
  var ROLES = {}, ADMIN_ROLES = {};
  function roleNames() {
    ['researcher', 'specialist', 'parent', 'student', 'teacher', 'school'].forEach(function (r) { ROLES[r] = T('role.' + r); });
    ['owner', 'supervisor', 'support', 'content'].forEach(function (r) { ADMIN_ROLES[r] = T('role.' + r); });
  }
  roleNames();

  /* ---------- who may open what: one table for navigation, home tiles, deep links and the assistant's tools ----------
     Audiences: 'local' = accounts are not active on this copy (everything stays on this device, as before);
     'guest' = accounts are active and nobody is signed in; 'new' = signed in, registration not finished;
     otherwise the account's active role, plus its admin role if it has one. '*' = everyone.
     PROS are the professional roles (one account may hold several); WORK are those with research projects. */
  var PROS = ['researcher', 'student', 'specialist', 'teacher'], WORK = ['researcher', 'student', 'specialist'], OPEN = ['local', 'guest', 'new'].concat(PROS);
  var ACCESS = {
    home: ['*'], account: ['*'],
    role: OPEN, labs: OPEN, theories: OPEN, decide: OPEN, explore: OPEN, assistant: OPEN,
    'assistant/online': ['local'].concat(PROS),
    projects: ['local'].concat(WORK), project: ['local'].concat(WORK), profile: ['local'].concat(WORK),
    family: ['local', 'parent', 'specialist'], kids: ['local', 'parent', 'specialist'], 'kids/spec': ['local', 'specialist'],
    cases: ['local', 'specialist'], 'cases/parent': ['local', 'parent', 'specialist'],
    'explore/manage': ['local', 'owner', 'content'],
    admin: ['owner', 'supervisor', 'support', 'content'],
    integrity: ['local'].concat(WORK),
    exams: ['local', 'teacher', 'researcher', 'specialist'],
    /* schools (phase 1: data on this device only). 'school' is the school-admin account role: no account can hold it
       until firestore.rules and accounts.js accept it; until then, the device-only role chip («إدارة مدرسة أو كلية»). */
    schools: ['local', 'teacher', 'specialist', 'researcher', 'school'],
    /* a section added later without its own line here: professional accounts only, until it is listed */
    unlisted: ['local'].concat(WORK)
  };
  function who() { return window.HubAccounts ? window.HubAccounts.who() : { mode: 'off', signedIn: false, role: '', roles: [], admin: '' }; }
  function acctOn() { return who().mode === 'on'; }
  function audiences() {
    var w = who();
    if (w.mode !== 'on') return ['local'];
    if (!w.signedIn) return ['guest'];
    var a = [w.incomplete ? 'new' : w.role]; if (w.admin) a.push(w.admin);
    return a;
  }
  function accessKey(hash) {
    var p = String(hash || '').replace(/^#/, '').split('/'), r = p[0] || 'home';
    if (r === 'kids' && (p[2] === 'spec' || p[2] === 'plan')) return 'kids/spec';
    if (r === 'cases' && p[1] === 'parent') return 'cases/parent';
    if (r === 'explore' && p[1] === 'manage') return 'explore/manage';
    if (r === 'assistant' && p[1] === 'online') return 'assistant/online';
    return ACCESS[r] ? r : MODS[r] ? 'unlisted' : 'home';
  }
  function can(hash) {
    var list = ACCESS[accessKey(hash)];
    if (list.indexOf('*') > -1) return true;
    var a = audiences(); for (var i = 0; i < a.length; i++) if (list.indexOf(a[i]) > -1) return true;
    return false;
  }
  /* [route, roles that see it (null = all)]. Titles come from the language table at draw time. */
  var NAV = [['home', null], ['projects', ['researcher', 'student', 'specialist']], ['profile', ['researcher', 'student', 'specialist']], ['family', ['parent', 'specialist']], ['labs', null]];
  /* Sections that live in their own files (hub/mod-<name>.js + .css) and load on first visit.
     A section file calls Hub.register(name, function (main, a, b) { ... }). Flip `ready` once the file ships.
     `i18n: true` marks a section whose own text follows the interface language; the others stay Arabic for now. */
  var MODS = {
    theories: { roles: null, ready: true },
    kids: { roles: ['parent', 'specialist'], ready: true },
    decide: { roles: ['researcher', 'student', 'specialist'], ready: true },
    explore: { roles: ['researcher', 'student', 'specialist'], ready: true },
    integrity: { roles: ['researcher', 'student', 'specialist'], ready: true },
    cases: { roles: ['specialist'], ready: true },
    assistant: { roles: null, ready: true },
    /* in the navigation for teachers and lecturers; researchers and specialists find it in the sections list */
    exams: { roles: ['teacher'], list: ['researcher', 'specialist'], ready: true, i18n: true },
    /* schools and universities office (phase 1A, on this device): for the school role and teachers; also in the sections list */
    schools: { roles: ['school', 'teacher'], list: ['researcher', 'specialist'], ready: true, i18n: true },
    account: { roles: null, ready: true, hidden: true, i18n: true },
    admin: { roles: null, ready: true, hidden: true }
  };
  function navTitle(k, short) { var s = 'n.' + k + (short ? '.s' : ''); return T(I.has(s) ? s : 'n.' + k); }
  function modSay(k) { return T('n.' + k + '.d'); }
  Object.keys(MODS).forEach(function (k) { if (MODS[k].ready && !MODS[k].hidden) NAV.splice(NAV.length - 1, 0, [k, MODS[k].roles]); });
  var MOD_VIEWS = {}, MOD_LOADING = {};
  function loadMod(name, done) {
    if (MOD_VIEWS[name]) return done(true);
    if (MOD_LOADING[name]) { MOD_LOADING[name].push(done); return; }
    MOD_LOADING[name] = [done];
    function end(ok) { var q = MOD_LOADING[name] || []; delete MOD_LOADING[name]; q.forEach(function (f) { f(ok && !!MOD_VIEWS[name]); }); }
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'mod-' + name + '.css'; document.head.appendChild(l);
    var sc = document.createElement('script'); sc.src = 'mod-' + name + '.js'; sc.onload = function () { end(true); }; sc.onerror = function () { end(false); };
    document.head.appendChild(sc);
  }
  /* A section whose text is still Arabic only keeps Arabic direction inside the English interface. */
  function arabicOnly(on) {
    var note = document.getElementById('arNote'), show = on && !I.rtl();
    if (show) { main.setAttribute('lang', 'ar'); main.setAttribute('dir', 'rtl'); main.classList.add('ar-only'); }
    else { main.removeAttribute('lang'); main.removeAttribute('dir'); main.classList.remove('ar-only'); }
    if (note) { note.hidden = !show; note.textContent = show ? T('arabic.only') : ''; }
  }
  function modView(name, a, b) {
    var m = MODS[name];
    arabicOnly(!m.i18n);
    main.innerHTML = '<header class="head"><h1>' + esc(navTitle(name)) + '</h1><p class="lead" role="status">' + esc(T('mod.loading')) + '</p></header>';
    loadMod(name, function (ok) {
      if ((location.hash || '').slice(1).split('/')[0] !== name) return;
      if (ok) { MOD_VIEWS[name](main, a, b); stage(name); }
      else main.innerHTML = '<header class="head"><h1>' + esc(navTitle(name)) + '</h1><p class="lead">' + esc(T('mod.fail')) + '</p><p><a class="btn" href="#home">' + esc(T('back.home')) + '</a></p></header>';
    });
  }
  var TAB_MAX = 5;
  function drawNav(route) {
    var on = acctOn(), w = who();
    var items = on ? NAV.filter(function (n) { return can(n[0]); }) : NAV.filter(function (n) { return !n[1] || !S.role || n[1].indexOf(S.role) > -1; });
    if (on && w.admin) items = items.concat([['admin', null]]);
    function link(n, short) {
      var badge = !short && n[0] === 'projects' && S.projects.length ? '<span class="count num">' + S.projects.length + '</span>' : '';
      return '<a href="#' + n[0] + '"' + (route === n[0] ? ' aria-current="page"' : '') + '>' + ic(n[0]) + '<span>' + esc(navTitle(n[0], short)) + '</span>' + badge + '</a>';
    }
    var nav = document.getElementById('nav'), tabs = document.getElementById('tabs');
    nav.innerHTML = items.map(function (n) { return link(n, false); }).join('');
    nav.setAttribute('aria-label', T('nav.label')); tabs.setAttribute('aria-label', T('nav.label'));
    var shown = items, rest = [];
    if (items.length > TAB_MAX) { shown = items.slice(0, TAB_MAX - 1); rest = items.slice(TAB_MAX - 1); }
    tabs.innerHTML = shown.map(function (n) { return link(n, true); }).join('') + (rest.length ?
      '<button type="button" id="moreBtn" aria-expanded="false" aria-controls="morePop"' + (rest.some(function (n) { return n[0] === route; }) ? ' class="on"' : '') + '>' + ic('more') + '<span>' + esc(T('nav.more')) + '</span></button>' +
      '<div class="more-pop" id="morePop" hidden>' + rest.map(function (n) { return link(n, false); }).join('') + '</div>' : '');
    tabs.className = 'tabs n' + (shown.length + (rest.length ? 1 : 0));
    var mb = document.getElementById('moreBtn');
    if (mb) mb.addEventListener('click', function () { var pop = document.getElementById('morePop'); pop.hidden = !pop.hidden; mb.setAttribute('aria-expanded', String(!pop.hidden)); });
    drawAcct();
    var fab = $('.assist-fab'); if (fab) fab.hidden = !can('assistant');
    var fn = document.getElementById('footNote');
    if (fn) fn.textContent = T(on && w.signedIn ? 'foot.signed' : on ? 'foot.guest' : 'foot.local');
    var sk = document.getElementById('skipBtn'); sk.hidden = !(route === 'home' && !S.role && !introSeen()); sk.textContent = T('intro.skip');
    drawTheme(); drawLang(); drawChrome();
  }
  /* Static shell text that lives in index.html. */
  function drawChrome() {
    var b = document.getElementById('brandLink'); if (b) b.setAttribute('aria-label', T('brand.home'));
    var s = $('.skip'); if (s) s.textContent = T('skip');
    var l1 = document.getElementById('footScales'), l2 = document.getElementById('footStats'), wl = $('.foot .wa-link span');
    if (l1) l1.textContent = T('foot.scales'); if (l2) l2.textContent = T('foot.stats'); if (wl) wl.textContent = T('wa.link');
    var wa = $('.wa-fab'); if (wa) { wa.setAttribute('aria-label', T('wa.fab')); wa.title = T('wa.fab'); }
    var af = $('.assist-fab'); if (af) { af.setAttribute('aria-label', T('assist.open')); var sp = $('span', af); if (sp) sp.textContent = T('assist.fab'); }
  }
  /* The account chip: role and sync state when signed in, sign-in for guests, the role picker in device-only mode. */
  function drawAcct() {
    var b = document.getElementById('roleBtn'), w = who();
    if (w.mode !== 'on') { b.innerHTML = ic('user') + '<span>' + esc(S.role ? T('chip.me', { r: ROLES[S.role] }) : T('chip.choose')) + '</span>'; b.removeAttribute('aria-label'); b.title = ''; return; }
    if (!w.signedIn) { b.innerHTML = ic('user') + '<span>' + esc(T('chip.signin')) + '</span>'; b.setAttribute('aria-label', T('chip.signin.long')); b.title = ''; return; }
    var sy = window.HubAccounts.sync(), k = sy.online ? sy.state : 'offline', say = I.has('sync.' + k) ? T('sync.' + k) : '';
    b.innerHTML = ic('user') + '<span>' + esc(w.incomplete ? T('chip.finish') : (w.role ? ROLES[w.role] : T('chip.account'))) + '</span><i class="sync-dot s-' + k + '" aria-hidden="true"></i>';
    b.setAttribute('aria-label', T('chip.account') + (w.role ? '، ' + ROLES[w.role] : '') + '. ' + say); b.title = say;
  }
  function drawTheme() {
    var b = document.getElementById('themeBtn'), toDark = theme !== 'dark', label = T(toDark ? 'theme.dark' : 'theme.light');
    b.innerHTML = ic(toDark ? 'moon' : 'sun') + '<span>' + esc(label) + '</span>';
    b.setAttribute('aria-label', T('theme.to', { m: label }));
  }
  /* Language: a three-way switch. On wide screens it sits open in the rail; on phones it folds behind one button. */
  function drawLang() {
    var box = document.getElementById('lang'); if (!box) return;
    var cur = I.lang();
    box.innerHTML = '<button type="button" class="chip lang-btn" id="langBtn" aria-expanded="false" aria-controls="langPop" aria-label="' + esc(T('lang.label') + ': ' + T('lang.' + cur)) + '">' + ic('lang') + '<span>' + esc(T('lang.' + cur + '.s')) + '</span></button>' +
      '<div class="lang-pop" id="langPop" role="group" aria-label="' + esc(T('lang.label')) + '">' + I.langs.map(function (l) {
        return '<button type="button" data-lang="' + l + '" aria-pressed="' + (l === cur) + '" lang="' + (l === 'en' ? 'en' : l === 'eg' ? 'ar-EG' : 'ar') + '"><span>' + esc(T('lang.' + l + '.s')) + '</span><span class="sr">' + esc(T('lang.' + l)) + '</span></button>';
      }).join('') + '</div>';
    var btn = document.getElementById('langBtn'), pop = document.getElementById('langPop');
    btn.addEventListener('click', function () { var open = !box.classList.contains('open'); box.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); });
    $$('[data-lang]', pop).forEach(function (b) { b.addEventListener('click', function () { box.classList.remove('open'); if (I.set(b.getAttribute('data-lang'))) { roleNames(); route(); var nb = document.getElementById('langBtn'); if (nb) nb.focus(); } }); });
  }
  document.addEventListener('click', function (e) { var box = document.getElementById('lang'); if (box && box.classList.contains('open') && !box.contains(e.target)) { box.classList.remove('open'); var b = document.getElementById('langBtn'); if (b) b.setAttribute('aria-expanded', 'false'); } });
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; var box = document.getElementById('lang'); if (box && box.classList.contains('open')) { box.classList.remove('open'); var b = document.getElementById('langBtn'); if (b) { b.setAttribute('aria-expanded', 'false'); b.focus(); } } });
  function calm() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  document.getElementById('roleBtn').addEventListener('click', function () {
    if (acctOn()) { location.hash = '#account'; return; }
    var c = document.getElementById('choose');
    if (c) c.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }); else location.hash = '#role';
  });
  document.getElementById('skipBtn').addEventListener('click', function (e) { e.preventDefault(); setIntro(true); goHome(); });
  /* Theme change sweeps out from the toggle as a growing circle when the browser can do it. */
  document.getElementById('themeBtn').addEventListener('click', function () {
    var t = theme === 'dark' ? 'light' : 'dark', btn = this, root = document.documentElement;
    try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
    function apply() { theme = applyTheme(t); drawTheme(); window.dispatchEvent(new Event('hub:theme')); }
    if (!document.startViewTransition || calm()) { apply(); return; }
    var r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, far = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    root.classList.add('theming');
    var vt = document.startViewTransition(apply), done = function () { root.classList.remove('theming'); };
    vt.ready.then(function () {
      root.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + Math.ceil(far) + 'px at ' + x + 'px ' + y + 'px)'] }, { duration: 560, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' });
    }).catch(function () {});
    vt.finished.then(done, done); vt.updateCallbackDone.catch(function () {});
  });

  /* ---------- drawings ---------- */
  function stepName(k) { return T('s.' + k); }
  /* Progress as the Kufic unit: ten squares in two rows of five, read in the page's direction.
     Done = faience, the first open part = gold ("you are here"), the rest = outlines. */
  function cellmark(p, cls) {
    var done = STEPS.map(function (s) { return p ? stepDone(p, s[0]) : false; }), nx = done.indexOf(false), n = done.filter(Boolean).length, R = I.rtl(), h = '';
    done.forEach(function (d, i) {
      var col = i % 5, row = Math.floor(i / 5), x = R ? 4 * 11 - col * 11 : col * 11;
      h += '<rect class="cm ' + (d ? 'done' : i === nx ? 'here' : 'todo') + '" x="' + (x + 0.75) + '" y="' + (row * 11 + 0.75) + '" width="8.5" height="8.5"/>' + (i === nx ? '<rect class="cm-dot" x="' + (x + 3.5) + '" y="' + (row * 11 + 3.5) + '" width="3" height="3"/>' : '');
    });
    return '<svg class="cellmark' + (cls ? ' ' + cls : '') + '" viewBox="0 0 54 21" role="img" aria-label="' + esc(T('p.count', { n: n, t: STEPS.length })) + '">' + h + '</svg>';
  }
  /* The ten parts as labelled cells with "you are here", linked to each part. */
  function stageCells(p, compact) {
    if (!window.HubCharts) return '';
    var n = p ? progress(p) : 0;
    return window.HubCharts.cells({
      items: STEPS.map(function (s) { return { label: stepName(s[0]), done: p ? stepDone(p, s[0]) : false, href: p ? '#project/' + p.id + '/' + s[0] : '' }; }),
      label: T('p.count', { n: n, t: STEPS.length }), doneWord: T('pj.done'), hereWord: T('p.here'), todoWord: T('pj.todo'), compact: compact
    });
  }
  /* What happened when: the project's start, each part's completion date (recorded from now on), the last edit. */
  function projectTimeline(p) {
    if (!window.HubCharts) return '';
    var ev = [];
    if (p.created) ev.push({ d: p.created, label: T('p.started'), kind: 'start' });
    STEPS.forEach(function (s) { var at = (p.at || {})[s[0]]; if (at && stepDone(p, s[0])) ev.push({ d: at, label: stepName(s[0]), kind: 'done' }); });
    if (p.updated && p.updated !== p.created) ev.push({ d: p.updated, label: T('p.updated'), kind: 'here' });
    if (ev.length < 2) return '';
    return '<div class="proj-time"><h3 class="mini-h">' + esc(T('p.timeline')) + '</h3>' + window.HubCharts.timeline({ events: ev, label: T('p.timeline'), what: T('pj.parts') }) + '</div>';
  }
  /* Growth rings for self-rated levels: 1 to 3 rings, off-centre like a cut trunk. */
  var LEVELS = { 'مبتدئ': 1, 'متوسط': 2, 'متقدم': 3 };
  function rings(level, cls) {
    var h = '<svg class="rings' + (cls ? ' ' + cls : '') + '" viewBox="0 0 120 120" aria-hidden="true" focusable="false">';
    for (var k = 3; k >= 1; k--) h += '<circle class="rg r' + k + (k <= level ? ' on' : '') + '" data-d="' + (500 + k * 140) + '" cx="' + (60 - (3 - k) * 3) + '" cy="' + (60 + (3 - k) * 4) + '" r="' + (k * 18 - 2) + '"/>';
    return h + '</svg>';
  }
  /* The item characteristic curve: used only where something is measured (the welcome's five questions, the scales lab). */
  function icc(w, h, pts) {
    var R = I.rtl(), d = '', i, o = { path: '', pts: [] };
    function X(u) { return f1(R ? w - 8 - u * (w - 16) : 8 + u * (w - 16)); }
    function Y(u) { var s = 1 / (1 + Math.exp(-9 * (u - 0.5))); return f1(h - 10 - s * (h - 24)); }
    for (i = 0; i <= 48; i++) { var u = i / 48; d += (i ? 'L' : 'M') + X(u) + ' ' + Y(u); }
    o.path = d; (pts || []).forEach(function (u) { o.pts.push([+X(u), +Y(u)]); });
    return o;
  }

  /* ---------- views ---------- */
  var V = {};
  var ROLE_CARDS = [['researcher', 'r-lab'], ['student', 'r-grid'], ['specialist', 'r-care'], ['parent', 'r-play'], ['teacher', 'r-exam'], ['school', 'r-school']];
  function roleArt(k) {
    if (k === 'researcher') { var c = icc(120, 64, [0.18, 0.5, 0.82]); return '<svg class="role-art" viewBox="0 0 120 64" aria-hidden="true" focusable="false"><path class="ra-base" d="M8 54h104"/><path class="ra-curve" d="' + c.path + '"/>' + c.pts.map(function (q) { return '<rect class="ra-pt" x="' + (q[0] - 4) + '" y="' + (q[1] - 4) + '" width="8" height="8"/>'; }).join('') + '</svg>'; }
    if (k === 'student') { var g = ''; for (var i = 0; i < 10; i++) g += '<rect class="ra-cell' + (i < 4 ? ' on' : i === 4 ? ' here' : '') + '" x="' + (110 - (i % 5) * 22 - 18) + '" y="' + (Math.floor(i / 5) * 22 + 10) + '" width="18" height="18"/>'; return '<svg class="role-art" viewBox="0 0 120 64" aria-hidden="true" focusable="false">' + g + '</svg>'; }
    if (k === 'teacher') { var b = ''; for (var r = 0; r < 4; r++) for (var q = 0; q < 4; q++) b += '<rect class="ra-cell' + (r === 3 && q === 2 ? ' here' : (r * 3 + q * 2) % 4 === 1 ? ' on' : '') + '" x="' + (106 - q * 17 - 12) + '" y="' + (r * 15 + 4) + '" width="11" height="11"/>'; return '<svg class="role-art" viewBox="0 0 120 64" aria-hidden="true" focusable="false"><path class="ra-base" d="M8 4v58M8 62h24"/>' + b + '</svg>'; }
    /* schools: a gate with three rows of class cells */
    if (k === 'school') { var sc = ''; for (var y = 0; y < 3; y++) for (var x = 0; x < 6; x++) sc += '<rect class="ra-cell' + ((x + y * 2) % 5 === 1 ? '' : ' on') + (y === 1 && x === 3 ? ' here' : '') + '" x="' + (96 - x * 14) + '" y="' + (12 + y * 15) + '" width="10" height="10"/>'; return '<svg class="role-art" viewBox="0 0 120 64" aria-hidden="true" focusable="false"><path class="ra-base" d="M14 62V4h98v58"/>' + sc + '</svg>'; }
    if (k === 'specialist') return '<svg class="role-art" viewBox="0 0 120 64" aria-hidden="true" focusable="false"><path class="ra-base" d="M8 54h104"/><path class="ra-line" d="M112 46 90 40 68 42 46 30 24 22 8 14"/>' + [[112, 46], [90, 40], [68, 42], [46, 30], [24, 22], [8, 14]].map(function (q, i) { return '<rect class="ra-pt' + (i < 2 ? ' base' : '') + '" x="' + (q[0] - 4) + '" y="' + (q[1] - 4) + '" width="8" height="8"/>'; }).join('') + '</svg>';
    return wannous('', 'role-wn');
  }
  function roleChoices(only) {
    /* the school role is a device-only choice: it is offered only while accounts are off */
    var cards = ROLE_CARDS.filter(function (c) { return (!only || only.indexOf(c[0]) > -1) && !(c[0] === 'school' && acctOn()); });
    return '<div class="choices n' + cards.length + '">' + cards.map(function (c, i) {
      var on = S.role === c[0];
      return '<button class="choice ' + c[1] + (on ? ' on' : '') + '" type="button" data-role="' + c[0] + '" data-d="' + (i * 70) + '" aria-pressed="' + on + '"><span class="choice-no num" aria-hidden="true">' + pad2(i + 1) + '</span><span class="choice-art">' + roleArt(c[0]) + '</span><span class="choice-name">' + esc(ROLES[c[0]]) + '</span><span class="choice-say">' + esc(T('role.' + c[0] + '.say')) + '</span>' + (on ? '<span class="choice-on">' + ic('check') + esc(T('role.current')) + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function bindRoles() {
    $$('[data-role]', main).forEach(function (b) {
      b.addEventListener('click', function (e) {
        var w = who(), role = b.getAttribute('data-role');
        if (w.mode === 'on') {
          if (!w.signedIn || w.incomplete) location.hash = '#account/join/' + role;
          else if (w.roles.indexOf(role) > -1) { window.HubAccounts.switchRole(role); goHome(); }
          else location.hash = '#account/add/' + role;
          return;
        }
        S.role = b.getAttribute('data-role'); save();
        var at = location.hash;
        if (window.HubMotion && window.HubMotion.flood && !calm()) window.HubMotion.flood(b, e, function () { if (location.hash !== at) return; if ((at || '#home') === '#home') route(); else location.hash = '#home'; });
        else goHome();
      });
    });
  }
  function goHome() { if ((location.hash || '#home') === '#home') go(); else location.hash = '#home'; }

  V.role = function () {
    var w = who();
    if (w.mode === 'on' && w.signedIn && !w.incomplete) {
      var add = w.roles.indexOf('parent') > -1 ? [] : PROS.filter(function (r) { return w.roles.indexOf(r) < 0; });
      main.innerHTML = '<header class="head"><h1 class="mega">' + esc(T('role.switch.h')) + '</h1><p class="lead">' + esc(T('role.switch.lead')) + '</p></header>' + roleChoices(w.roles) +
        (add.length ? '<p class="row role-add">' + add.map(function (r) { return '<a class="btn" href="#account/add/' + r + '">' + ic('plus') + esc(T('role.add', { r: ROLES[r] })) + '</a>'; }).join('') + '</p>' : '');
      bindRoles(); return;
    }
    main.innerHTML = '<header class="head"><h1 class="mega">' + esc(T('role.h')) + '</h1><p class="lead">' + esc(T(w.mode === 'on' ? 'role.lead.acct' : 'role.lead.local')) + '</p></header>' + roleChoices();
    bindRoles();
  };

  /* ---------- home ---------- */
  function latest() {
    if (!S.projects.length) return null;
    return S.projects.slice().sort(function (a, b) { var x = String(a.updated || ''), y = String(b.updated || ''); return x < y ? 1 : x > y ? -1 : 0; })[0];
  }
  function newProject() {
    var p = { id: uid(), title: '', design: '', paired: '', d: {}, vars: [], at: {}, created: today(), updated: today() };
    S.projects.unshift(p); save(); location.hash = '#project/' + p.id;
  }
  function stepHint(k) {
    if (k === 'variables') return I.lang() === 'en' ? 'Add at least one independent and one dependent variable.' : I.lang() === 'eg' ? 'اكتب متغير مستقل ومتغير تابع على الأقل.' : 'اكتب متغيرًا مستقلًا ومتغيرًا تابعًا على الأقل.';
    if (k === 'design') return I.lang() === 'en' ? 'Set the research design, and whether groups are independent or related.' : I.lang() === 'eg' ? 'حدد تصميم البحث، والمجموعات مستقلة ولا مرتبطة.' : 'حدّد تصميم البحث، وهل المجموعات مستقلة أم مرتبطة.';
    var f = TEXT[k][0][0]; return T('f.' + f) + ': ' + T('f.' + f + '.h');
  }
  /* Arabic hint used inside drafted text (the drafts themselves are Arabic). */
  function stepHintAr(k) {
    if (k === 'variables') return 'اكتب متغير مستقل ومتغير تابع على الأقل.';
    if (k === 'design') return 'حدد تصميم البحث، والمجموعات مستقلة ولا مرتبطة.';
    return TEXT[k][0][1] + ': ' + TEXT[k][0][2];
  }
  function nextOf(p) { var nx = null; STEPS.some(function (s) { if (!stepDone(p, s[0])) { nx = s; return true; } return false; }); return nx; }
  function projTile(p) {
    if (!p) return '<section class="tile proj empty" aria-labelledby="proj-t" data-d="0"><div class="proj-in"><h2 id="proj-t" class="proj-title">' + esc(T('p.none.t')) + '</h2><p class="proj-lead">' + esc(T('p.none.lead')) + '</p>' + stageCells(null) +
      '<p class="proj-foot"><span class="muted">' + esc(T('p.none.hint')) + '</span><button class="btn primary big" type="button" id="homeNew">' + esc(T('p.start')) + '</button></p></div></section>';
    var n = progress(p);
    return '<section class="tile proj" aria-labelledby="proj-t" data-d="0"><div class="proj-in"><p class="kicker">' + esc(T('p.latest')) + ' — ' + fmtDate(p.updated) + '</p><h2 id="proj-t" class="proj-title" dir="auto">' + esc(p.title || T('p.untitled')) + '</h2>' +
      '<p class="proj-count"><span class="num big-n" data-count="' + n + '">' + n + '</span><span>' + esc(T('p.countof', { t: STEPS.length })) + '</span></p>' + stageCells(p) + projectTimeline(p) +
      '<p class="proj-foot"><a class="btn" href="#project/' + p.id + '">' + esc(T('p.open')) + '</a></p></div></section>';
  }
  function nsLeft(p, nx) {
    var rest = STEPS.filter(function (s) { return s !== nx && !stepDone(p, s[0]); });
    if (!rest.length) return '';
    return '<div class="ns-left"><p class="ns-left-h">' + esc(T('p.after')) + '</p><ol>' + rest.map(function (s) { return '<li><span class="num">' + pad2(STEPS.indexOf(s) + 1) + '</span><a href="#project/' + p.id + '/' + s[0] + '">' + esc(stepName(s[0])) + '</a></li>'; }).join('') + '</ol></div>';
  }
  function nextTile(p) {
    var nx = p ? nextOf(p) : null, i = nx ? STEPS.indexOf(nx) : -1;
    if (!p) return '';
    return '<section class="tile nextstep" data-d="80">' + waw('ns-waw') + '<p class="ns-k"><span>' + esc(T(nx ? 'p.next' : 'p.complete')) + '</span>' + (nx ? '<span class="num">' + pad2(i + 1) + '/' + STEPS.length + '</span>' : '') + '</p>' +
      (nx ? '<p class="ns-name">' + esc(stepName(nx[0])) + '</p><p class="ns-hint">' + esc(stepHint(nx[0])) + '</p><p class="ns-act"><a class="btn primary big mag" href="#project/' + p.id + '/' + nx[0] + '">' + esc(T('p.continue', { s: stepName(nx[0]) })) + ic('fwd') + '</a></p>' + nsLeft(p, nx)
        : '<p class="ns-hint">' + esc(T('p.complete.hint')) + '</p><p class="ns-act"><a class="btn primary big" href="#project/' + p.id + '">' + esc(T('p.open')) + '</a></p>') + '</section>';
  }
  /* A small schematic of the comparison the guide is recommending. Illustrative shape only, not data. */
  function schema(p) {
    var vs = (p.vars || []).filter(function (v) { return v.name; });
    var d = vs.filter(function (v) { return v.role === 'dv'; })[0], x = vs.filter(function (v) { return v.role === 'iv'; })[0];
    if (!d || !x) return '';
    var h = '<svg class="schema" viewBox="0 0 220 84" aria-hidden="true" focusable="false">', r = seeded(5), i, k, y;
    if (d.level === 'nominal') {
      for (i = 0; i < 2; i++) for (k = 0; k < 2; k++) h += '<rect class="sc-cell c' + ((i + k) % 2) + '" x="' + (68 + k * 44) + '" y="' + (6 + i * 37) + '" width="40" height="33"/>';
    } else if (x.level === 'scale') {
      h += '<path class="sc-line" d="M24 70 196 14"/>';
      for (i = 0; i < 12; i++) { var cx = 30 + i * 14.5; h += '<rect class="sc-dot" x="' + f1(cx - 3.2) + '" y="' + f1(68 - (cx - 24) * 0.325 + (r() - 0.5) * 22 - 3.2) + '" width="6.4" height="6.4"/>'; }
    } else {
      var g = Math.min(Math.max(parseInt(x.groups, 10) || 2, 2), 4), col = function (j) { return f1(220 - (j + 0.5) * 220 / g); };
      if (p.paired === 'rel') {
        for (i = 0; i < 4; i++) {
          var ysub = [], pth = '';
          for (k = 0; k < g; k++) { ysub.push(f1(16 + i * 17 - k * 5 + (r() - 0.5) * 8)); pth += (k ? 'L' : 'M') + col(k) + ' ' + ysub[k]; }
          h += '<path class="sc-line" d="' + pth + '"/>';
          for (k = 0; k < g; k++) h += '<rect class="sc-dot' + (k ? '' : ' open') + '" x="' + f1(col(k) - 4) + '" y="' + f1(ysub[k] - 4) + '" width="8" height="8"/>';
        }
      } else {
        for (k = 0; k < g; k++) {
          y = 54 - k * (28 / (g - 1));
          h += '<path class="sc-line" d="M' + f1(+col(k) - 22) + ' ' + f1(y) + 'h44"/>';
          for (i = 0; i < 6; i++) h += '<rect class="sc-dot" x="' + f1(+col(k) - 20 + i * 6.8) + '" y="' + f1(y + (r() - 0.5) * 30 - 3) + '" width="6" height="6"/>';
        }
      }
    }
    return h + '</svg>';
  }
  function reads() { return '<ol class="reads"><li>' + esc(T('g.r1')) + '</li><li>' + esc(T('g.r2')) + '</li><li>' + esc(T('g.r3')) + '</li></ol>'; }
  function guideTile(p) {
    var h = '<section class="tile guide" data-d="140"><h2 class="tile-label">' + ic('stats') + esc(T('g.title')) + '</h2>';
    if (!p) return h + '<p class="guide-ask">' + esc(T('g.empty')) + '</p>' + reads() + '</section>';
    var r = recommend(p);
    if (!r) h += '<p class="guide-ask">' + esc(T('g.novars')) + '</p><p>' + esc(T('g.novars.lead')) + '</p>' + reads() + '<p class="tile-end"><a class="btn" href="#project/' + p.id + '/variables">' + esc(T('g.write')) + '</a></p>';
    else if (r.need) h += '<p class="guide-ask" lang="ar" dir="rtl">' + esc(r.need) + '</p>' + reads() + '<p class="tile-end"><a class="btn" href="#project/' + p.id + '/' + (r.need.indexOf('التصميم') > -1 ? 'design' : 'variables') + '">' + esc(T('g.fill')) + '</a></p>';
    else if (!r.recs.length) h += '<p class="guide-ask">' + esc(T('g.norec')) + '</p><p>' + esc(T('g.norec.lead')) + '</p><p class="tile-end"><a class="btn" href="#project/' + p.id + '/variables">' + esc(T('g.openvars')) + '</a></p>';
    else {
      var x = r.recs[0];
      h += '<div class="guide-body"><div><p class="guide-test" lang="ar" dir="rtl">' + esc(x.test) + '</p><p class="guide-why" lang="ar" dir="rtl">' + esc(x.why) + '</p></div>' + schema(p) + '</div><p class="guide-sub">' + esc(T('g.check')) + '</p><ul class="checks" lang="ar" dir="rtl">' + x.check.slice(0, 2).map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>' +
        '<p class="tile-end"><a class="btn" href="#project/' + p.id + '/analysis">' + esc(T('g.open')) + '</a></p>';
    }
    return h + '</section>';
  }
  function skillsTile() {
    var sk = [['stats', T('sk.stats')], ['psychometrics', T('sk.psy')]], any = sk.some(function (k) { return LEVELS[S.profile[k[0]]]; }), d = profileDone();
    return '<section class="tile skills" data-d="200"><h2 class="tile-label">' + esc(T('sk.title')) + '</h2><p class="skills-note">' + esc(T(any ? 'sk.note.any' : 'sk.note.none')) + '</p><div class="skill-row">' + sk.map(function (k) {
      var v = S.profile[k[0]], lv = LEVELS[v] || 0;
      return '<div class="skill">' + rings(lv) + '<p class="skill-name">' + esc(k[1]) + '</p><p class="skill-lv' + (lv ? '' : ' none') + '">' + esc(lv ? T('o.' + v) : T('sk.unset')) + '</p></div>';
    }).join('') + '</div><p class="tile-end"><a class="btn" href="#profile">' + esc(T(d ? 'sk.edit' : 'sk.fill')) + '</a><span class="num muted">' + esc(T('sk.done', { n: d, t: PF.length })) + '</span></p></section>';
  }
  /* The children's tile: «ونّوس», the child, and the growth rings drawn from real play sessions on this device. */
  var ACT_KEYS = ['stars', 'gng', 'flip', 'pattern', 'tower'];
  I.add({
    'act.stars': ['النجوم المضيئة', 'النجوم المنوّرة', 'Shining stars'], 'act.gng': ['قطة أم كلب؟', 'قطّة ولا كلب؟', 'Cat or dog?'], 'act.flip': ['غيّر القاعدة', '', 'Switch the rule'],
    'act.pattern': ['أكمل النمط', 'كمّل النمط', 'Finish the pattern'], 'act.tower': ['برج الحلقات', '', 'Ring tower'],
    'gr.label': ['حلقات النمو: كل حلقة أسبوع، وكل قطعة فيها جلسة لعب', 'حلقات النمو: كل حلقة أسبوع، وكل حتة فيها جلسة لعب', 'Growth rings: each ring is a week, each piece a play session'],
    'gr.week': ['الأسبوع', '', 'Week'], 'gr.order': ['الحلقة الداخلية أقدم أسبوع، والخارجية أحدثها', 'الحلقة اللي جوه أقدم أسبوع، واللي برّه أحدثهم', 'Innermost ring is the earliest week, outermost the latest'], 'gr.from': ['أسبوع {d}', '', 'Week of {d}'],
    'gr.note': ['تعرض الحلقات عدد الجلسات وتنوّع الألعاب أسبوعًا بأسبوع، ولا تقيس قدرة ولا تقارن بأطفال آخرين.', 'الحلقات بتعرض عدد الجلسات وتنوّع الألعاب أسبوع بأسبوع. مش بتقيس قدرة ولا بتقارن بأطفال تانيين.', 'The rings show how many sessions and which games, week by week. They do not measure ability or compare with other children.']
  });
  function kidLog(id) { try { var l = ((S.mods || {}).kids || {}).log; l = l ? l[id] : null; return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  function growth(kid) {
    var lg = kidLog(kid.id).filter(function (s) { return s && s.d; });
    if (!lg.length || !window.HubCharts) return '';
    var C = window.HubCharts, ws = lg.map(function (s) { return C.weekOf(s.d); }).filter(function (w) { return !isNaN(w); }), w0 = Math.min.apply(null, ws), w1 = Math.max.apply(null, ws.concat([C.weekOf(today())]));
    if (w1 - w0 > 25) w0 = w1 - 25;
    var weeks = [];
    for (var w = w0; w <= w1; w++) weeks.push({ label: T('gr.from', { d: C.fmt(C.weekStart(w)) }), sessions: [] });
    var used = {};
    lg.forEach(function (s) { var w = C.weekOf(s.d); if (w < w0) return; var k = ACT_KEYS.indexOf(s.a) + 1 || 1; used[k] = 1; weeks[w - w0].sessions.push({ k: k, title: T('act.' + (ACT_KEYS[k - 1] || 'stars')) + ' — ' + C.fmt(s.d) }); });
    return C.rings({ weeks: weeks, label: T('gr.label'), caption: T('gr.order'), weekWord: T('gr.week'), keys: ACT_KEYS.map(function (a, i) { return { k: i + 1, label: T('act.' + a), used: !!used[i + 1] }; }) });
  }
  function kidsTile(r) {
    var k = S.kids[0], more = S.kids.length - 1, title = T(r === 'specialist' ? 'k.title.s' : 'k.title.p');
    if (!k) return '<section class="tile kid empty" data-d="260"><div class="kid-txt"><h2 class="tile-label">' + esc(title) + '</h2><p class="kid-name small-name">' + esc(T('k.reg')) + '</p><p class="kid-grade">' + esc(T('k.reg.lead')) + '</p><p><a class="btn primary" href="#family">' + esc(T('k.reg.go')) + '</a></p></div>' + wannous('', 'kid-wn') + '</section>';
    var n = kidLog(k.id).length, g = growth(k);
    return '<section class="tile kid' + (g ? ' has-rings' : '') + '" data-d="260"><div class="kid-txt"><h2 class="tile-label">' + esc(title) + '</h2><p class="kid-name" dir="auto">' + esc(k.child) + '</p><p class="kid-grade">' + esc(I.has('gr.' + k.grade) ? T('gr.' + k.grade) : k.grade) + (more > 0 ? ' — ' + esc(T('k.more', { k: TN('pl.childmore', more) })) : '') + '</p>' +
      (n ? '<p class="kid-n"><span class="num">' + n + '</span> ' + esc(T('k.sessions')) + '</p>' : '') + '<p><a class="btn primary" href="#kids">' + esc(T('k.open')) + '</a></p>' + (g ? '<p class="small muted kid-note">' + esc(T('gr.note')) + '</p>' : '') + '</div>' +
      (g ? '<div class="kid-rings">' + g + '</div>' : wannous('', 'kid-wn')) + '</section>';
  }
  var LAB_ART = {
    measure: function () { var c = icc(120, 60, [0.5]); return '<svg class="lab-art" viewBox="0 0 120 60" aria-hidden="true" focusable="false"><path class="la-base" d="M8 50h104"/><path class="la-glow" d="' + c.path + '"/><path class="la-curve" d="' + c.path + '"/><rect class="la-pt" x="' + (c.pts[0][0] - 4.5) + '" y="' + (c.pts[0][1] - 4.5) + '" width="9" height="9"/></svg>'; },
    stats: function () { return '<svg class="lab-art" viewBox="0 0 120 60" aria-hidden="true" focusable="false"><path class="la-base" d="M8 50h104"/><path class="la-fill" d="M10 50C30 50 32 14 50 14s22 36 40 36z"/><path class="la-curve" d="M30 50c20 0 22-36 40-36s20 36 40 36"/></svg>'; }
  };
  /* teachers and lecturers: their exams at a glance, and the way into the exam studio */
  function examTile() {
    var d = (S.mods && S.mods.exams) || {}, list = Array.isArray(d.exams) ? d.exams : [], banked = d.bank ? Object.keys(d.bank).length : 0;
    var cells = ''; for (var i = 0; i < 12; i++) cells += '<rect class="ra-cell' + (i % 5 === 1 ? ' on' : i === 7 ? ' here' : '') + '" x="' + (i % 4) * 22 + '" y="' + Math.floor(i / 4) * 22 + '" width="16" height="16"/>';
    return '<section class="tile ex-tile" data-d="200"><div class="ex-txt"><h2 class="tile-label">' + esc(T('n.exams')) + '</h2><p class="ex-big">' + esc(T(list.length ? 'h.teacher.has' : 'h.teacher.none', { n: list.length })) + '</p><p class="muted">' + esc(T('n.exams.d')) + (banked ? ' · ' + esc(T('h.teacher.bank', { n: banked })) : '') + '</p>' +
      '<p class="row"><a class="btn primary" href="#exams">' + esc(T('h.teacher.go')) + ic('fwd') + '</a></p></div><svg class="ex-art" viewBox="-4 -4 92 70" aria-hidden="true" focusable="false">' + cells + '</svg></section>';
  }
  /* the school office: the way into #schools (its data stays in this browser's own database, not in the hub state) */
  function schoolTile() {
    var cells = ''; for (var i = 0; i < 12; i++) cells += '<rect class="ra-cell' + (i % 4 === 3 ? '' : ' on') + (i === 6 ? ' here' : '') + '" x="' + (i % 4) * 22 + '" y="' + Math.floor(i / 4) * 22 + '" width="16" height="16"/>';
    return '<section class="tile ex-tile" data-d="200"><div class="ex-txt"><h2 class="tile-label">' + esc(T('n.schools')) + '</h2><p class="ex-big">' + esc(T('h.school.tile')) + '</p><p class="muted">' + esc(T('n.schools.d')) + '</p>' +
      '<p class="row"><a class="btn primary" href="#schools">' + esc(T('h.school.go')) + ic('fwd') + '</a></p></div><svg class="ex-art" viewBox="-4 -4 92 70" aria-hidden="true" focusable="false">' + cells + '</svg></section>';
  }
  function labCard(k, big) {
    var scales = k === 'scales';
    return '<a class="lab' + (big ? ' big' : '') + '" href="' + LABS[k] + '"><span class="lab-ic">' + ic(scales ? 'measure' : 'stats') + '</span><span class="lab-txt"><span class="lab-name">' + esc(T('lab.' + k)) + '</span><span class="lab-say">' + esc(T(big ? 'lab.' + k + '.l' : 'lab.' + k + '.s')) + '</span>' + (big ? '<span class="go">' + esc(T('lab.open')) + ic('fwd') + '</span>' : '') + '</span>' + LAB_ART[scales ? 'measure' : 'stats']() + '</a>';
  }
  function labsTile() { return '<div class="labs" data-d="320">' + labCard('scales') + labCard('stats') + '</div>'; }
  function soonTile() {
    var later = [[T('n.careers'), T('n.careers.d')]];
    var open = Object.keys(MODS).filter(function (k) { var m = MODS[k]; return m.ready && !m.hidden && (acctOn() ? can(k) && (k !== 'assistant' || who().role !== 'parent') : (!m.roles || !S.role || m.roles.indexOf(S.role) > -1 || (m.list && m.list.indexOf(S.role) > -1))); });
    return (open.length ? '<section class="mods" data-d="380"><h2 class="sec-t">' + esc(T('mods.h')) + '</h2><ul class="dir">' + open.map(function (k) { return '<li><a class="mod" href="#' + k + '"><span class="mod-ic">' + ic(k) + '</span><span class="mod-txt"><strong>' + esc(navTitle(k)) + '</strong><small>' + esc(modSay(k)) + '</small></span>' + ic('fwd', 'mod-go') + '</a></li>'; }).join('') + '</ul></section>' : '') +
      '<section class="soon" data-d="420"><h2>' + esc(T('soon.h')) + '</h2><ul>' + later.map(function (c) { return '<li><strong>' + esc(c[0]) + '</strong><small>' + esc(c[1]) + '</small></li>'; }).join('') + '</ul></section>';
  }

  /* The welcome: three scenes for a first visit. Static and complete as markup; motion.js adds the entrance. */
  function welcome() {
    var qs = [1, 2, 3, 4, 5], c = icc(1000, 150, [0.02, 0.27, 0.5, 0.73, 0.98]);
    var curve = '<svg class="w-icc" viewBox="0 0 1000 150" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path class="w-icc-line" pathLength="1" d="' + c.path + '"/>' +
      c.pts.map(function (q, i) { return '<path class="w-icc-drop" d="M' + q[0] + ' ' + (q[1] + 8) + 'V150"/>'; }).join('') + '</svg>' +
      c.pts.map(function (q, i) { return '<i class="w-icc-pt" data-i="' + i + '" data-x="' + f1(q[0] / 10) + '" data-y="' + f1(q[1] / 1.5) + '"></i>'; }).join('');
    var mods = ['theories', 'kids', 'cases', 'integrity', 'explore', 'decide', 'exams', 'assistant'];
    return '<div class="intro" id="intro">' +
      '<section class="scene s1"><div class="s1-art" aria-hidden="true"><picture class="s1-dark"><source type="image/avif" srcset="img/osom-hero-900.avif 900w, img/osom-hero-1600.avif 1600w" sizes="(max-width:860px) 100vw, 60vw"><img src="img/osom-hero-1600.webp" srcset="img/osom-hero-900.webp 900w, img/osom-hero-1600.webp 1600w" sizes="(max-width:860px) 100vw, 60vw" alt="" width="1600" height="1000" decoding="async" fetchpriority="high"></picture><img class="s1-light" src="img/osom-hero-light.webp" alt="" width="663" height="804" decoding="async"></div>' +
      '<div class="s1-in"><h1 class="s1-title"><span class="s1-a">' + esc(T('in.h1a')) + '</span><span class="s1-b">' + esc(T('in.h1b')) + '</span></h1>' +
      '<p class="s1-lead">' + esc(T('in.lead')) + '</p><p class="row s1-cta"><a class="btn primary big" href="#choose" id="toChoose">' + esc(T('in.cta')) + ic('fwd') + '</a><a class="btn big ghost" href="#inside" id="toInside">' + esc(T('in.more')) + '</a></p></div>' +
      '<div class="s1-q"><p class="sr">' + esc(T('in.q.label')) + '</p><div class="w-curve">' + curve + '</div><ol class="w-qs">' + qs.map(function (i) { return '<li><span class="num">' + pad2(i) + '</span><strong>' + esc(T('in.q' + i)) + '</strong><small>' + esc(T('in.q' + i + 's')) + '</small></li>'; }).join('') + '</ol></div>' +
      '<p class="s1-foot"><span>' + esc(T('in.scroll')) + '</span><span><span class="mono" dir="ltr">OSOM</span> — <span class="num mono">2026</span></span></p></section>' +
      '<section class="scene s2" id="inside" aria-labelledby="s2-t"><div class="s2-head"><h2 id="s2-t" class="s2-title">' + esc(T('in.s2')) + '</h2><p class="s2-lead">' + esc(T('in.s2.lead')) + '</p></div>' +
      '<div class="s2-grid"><div class="s2-labs">' + labCard('scales', true) + labCard('stats', true) + '</div><ul class="dir s2-dir">' + mods.map(function (k) { return '<li><a class="mod" href="#' + k + '"><span class="mod-ic">' + ic(k) + '</span><span class="mod-txt"><strong>' + esc(navTitle(k)) + '</strong><small>' + esc(modSay(k)) + '</small></span>' + ic('fwd', 'mod-go') + '</a></li>'; }).join('') + '</ul></div></section>' +
      '<section class="scene s3" id="choose" aria-labelledby="s3-t"><h2 class="s3-title" id="s3-t">' + esc(T('in.s3')) + '</h2><p class="s3-lead">' + esc(T(acctOn() ? 'in.s3.acct' : 'in.s3.local')) + '</p>' + roleChoices() + '</section></div>';
  }
  function introSeen() { try { return localStorage.getItem(INTRO_KEY) === '1'; } catch (e) { return introSeen.mem; } }
  function setIntro(v) { introSeen.mem = v; try { if (v) localStorage.setItem(INTRO_KEY, '1'); else localStorage.removeItem(INTRO_KEY); } catch (e) {} }

  V.home = function () {
    var w = who(), on = w.mode === 'on';
    if (on && (!w.signedIn || w.incomplete) && (introSeen() || w.signedIn)) return guestHome(w);
    var r = on ? w.role : S.role, h = '', works = !r || r === 'researcher' || r === 'student' || r === 'specialist', kids = !r || r === 'parent' || r === 'specialist';
    var p = works ? latest() : null;
    if (!r && !introSeen()) {
      main.innerHTML = welcome();
      document.body.classList.add('is-intro');
      bindRoles();
      $$('.w-icc-pt', main).forEach(function (pt) { pt.style.left = pt.getAttribute('data-x') + '%'; pt.style.top = pt.getAttribute('data-y') + '%'; });
      $$('#toChoose, #toInside', main).forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); var t = document.getElementById(a.id === 'toChoose' ? 'choose' : 'inside'); if (t) t.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }); }); });
      if (window.HubMotion) window.HubMotion.intro($('#intro'));
      return;
    }
    var t, lead = '';
    if (!r) { t = T('h.guest.t'); lead = T('h.guest.lead'); }
    else if (r === 'teacher') { t = T('h.teacher.t'); lead = T('h.teacher.lead'); }
    else if (r === 'school') { t = T('h.school.t'); lead = T('h.school.lead'); }
    else if (r === 'parent') {
      t = S.kids.length ? T('h.parent.t1', { c: S.kids.length === 1 ? esc(S.kids[0].child) : esc(T('h.parent.kids')) }) : T('h.parent.t0');
      lead = S.kids.length ? T('h.parent.lead1', { k: TN('pl.child', S.kids.length) }) : T('h.parent.lead0');
    } else if (p) {
      var left = STEPS.length - progress(p);
      t = left ? T('h.left', { k: esc(TN('pl.part', left)) }) : T('h.done');
      lead = T('h.have', { k: TN('pl.project', S.projects.length), w: T(on ? 'h.have.acct' : 'h.have.local') });
    } else { t = T('h.first.t'); lead = T('h.first.lead'); }
    h += '<header class="head dash-head"><h1 class="mega" data-reveal="words">' + t + '</h1><p class="lead">' + esc(lead) + '</p>' + (r ? '' : '<p class="row dash-cta"><a class="btn primary big mag" href="#role">' + esc(T('in.cta')) + '</a><button class="btn big" type="button" id="replayIntro">' + esc(T('h.replay')) + '</button></p>') + '</header>';
    h += '<div class="bento b-' + (r || 'guest') + (p ? ' has-p' : '') + '">' + (works ? projTile(p) + nextTile(p) + guideTile(p) + skillsTile() : '') + (kids ? kidsTile(r) : '') + (r === 'teacher' ? examTile() : '') + (r === 'school' ? schoolTile() : '') + (on && r === 'parent' ? '' : labsTile()) + soonTile() + '</div>';
    main.innerHTML = h;
    var nb = $('#homeNew'); if (nb) nb.addEventListener('click', newProject);
    var rp = $('#replayIntro'); if (rp) rp.addEventListener('click', function () { setIntro(false); go(); });
  };

  /* Home for visitors without an account (accounts active): public areas, and one way in per role. */
  function guestHome(w) {
    var h = '<header class="head dash-head"><h1 class="mega" data-reveal="words">' + (w.signedIn ? T('h.signup.t') : T('h.guest.t')) + '</h1><p class="lead">' + esc(T(w.signedIn ? 'h.signup.lead' : 'h.visitor.lead')) + '</p>' +
      '<p class="row dash-cta">' + (w.signedIn ? '<a class="btn primary big mag" href="#account">' + esc(T('h.finish')) + '</a>' : '<a class="btn primary big mag" href="#account/join">' + esc(T('h.join')) + '</a><a class="btn big" href="#account/signin">' + esc(T('h.have.acc')) + '</a>') + (w.signedIn ? '' : '<button class="btn big ghost" type="button" id="replayIntro">' + esc(T('h.replay')) + '</button>') + '</p></header>';
    h += '<section class="guest-roles" data-d="60"><h2 class="sec-t">' + esc(T('h.roles')) + '</h2>' + roleChoices() + '</section>';
    h += '<div class="bento b-visitor">' + labsTile() + soonTile() + '</div>';
    main.innerHTML = h; bindRoles();
    var rp = $('#replayIntro'); if (rp) rp.addEventListener('click', function () { setIntro(false); go(); });
  }

  /* A deep link outside this account's area: say why, and what to do. The address stays, so signing in returns here. */
  V.blocked = function (key) {
    var w = who(), need = ACCESS[key] || [], hold = w.roles || [], h, act = '';
    var proNeed = need.filter(function (r) { return PROS.indexOf(r) > -1; });   /* in the table's order: the section's main role first */
    try { sessionStorage.setItem('hub-next', location.hash); } catch (e) {}
    var lead;
    if (!w.signedIn) {
      var sug = need.indexOf('parent') > -1 && proNeed.length === 1 ? 'parent' : proNeed[0] || '';
      lead = T('bl.guest');
      act = '<a class="btn primary" href="#account/signin">' + esc(T('bl.signin')) + '</a><a class="btn" href="#account/join' + (sug ? '/' + sug : '') + '">' + esc(T('bl.join')) + '</a>';
    } else if (w.incomplete) { lead = T('bl.incomplete'); act = '<a class="btn primary" href="#account">' + esc(T('h.finish')) + '</a>'; }
    else if (key === 'admin' || key === 'explore/manage') { lead = T('bl.admin'); act = '<a class="btn primary" href="#home">' + esc(T('back.home')) + '</a>'; }
    else if (w.role === 'parent') {
      lead = T('bl.parent');
      act = '<a class="btn primary" href="#home">' + esc(T('back.home')) + '</a><a class="btn" href="#family">' + esc(T('n.family')) + '</a>';
    } else {
      var have = proNeed.filter(function (r) { return hold.indexOf(r) > -1; });
      if (have.length) { lead = T('bl.have', { r: ROLES[have[0]] }); act = '<button class="btn primary" type="button" data-switch="' + have[0] + '">' + esc(T('bl.switch', { r: ROLES[have[0]] })) + '</button>'; }
      else if (proNeed.length) { lead = T('bl.need', { r: proNeed.map(function (r) { return ROLES[r]; }).join(T('bl.or')) }); act = '<a class="btn primary" href="#account/add/' + proNeed[0] + '">' + esc(T('role.add', { r: ROLES[proNeed[0]] })) + '</a>'; }
      else { lead = T('bl.parentonly'); act = ''; }
      act += '<a class="btn" href="#home">' + esc(T('back.home')) + '</a>';
    }
    h = '<section class="blocked">' + waw('blocked-art') + '<div><h1>' + esc(T('bl.h')) + '</h1><p class="lead">' + esc(lead) + '</p><p class="row">' + act + '</p></div></section>';
    main.innerHTML = h;
    $$('[data-switch]', main).forEach(function (b) { b.addEventListener('click', function () { window.HubAccounts.switchRole(b.getAttribute('data-switch')); route(); }); });
  };

  V.labs = function () {
    main.innerHTML = '<header class="head"><h1 class="mega" data-reveal="words">' + esc(T('n.labs')) + '</h1><p class="lead">' + esc(T('labs.lead')) + '</p></header><div class="lab-grid">' + labCard('scales', true) + labCard('stats', true) + '</div>';
  };

  /* ---------- researcher profile ---------- */
  var PF = [
    ['level', 'pf.level', ['ليسانس/بكالوريوس', 'دبلوم', 'ماجستير', 'دكتوراه', 'بعد الدكتوراه', 'ممارس من غير دراسة حالية']],
    ['field', 'pf.field', null, 'pf.field.h'],
    ['stage', 'pf.stage', ['لسه بدوّر على موضوع', 'عندي موضوع وبكتب الخطة', 'بجمع بيانات', 'بحلّل', 'بكتب', 'خلّصت وبنشر']],
    ['interests', 'pf.interests', null, 'pf.interests.h'],
    ['stats', 'pf.stats', ['مبتدئ', 'متوسط', 'متقدم']],
    ['psychometrics', 'pf.psy', ['مبتدئ', 'متوسط', 'متقدم']],
    ['software', 'pf.software', null, null, null, 'SPSS، R، JASP، Excel…'],
    ['hours', 'pf.hours', null, null, 'number'],
    ['months', 'pf.months', null, null, 'number'],
    ['sample', 'pf.sample', null, 'pf.sample.h'],
    ['supervisor', 'pf.supervisor', ['آه', 'لأ', 'لسه']],
    ['goal', 'pf.goal', null, 'pf.goal.h']
  ];
  function profileDone() { return PF.filter(function (f) { return String(S.profile[f[0]] || '').trim(); }).length; }
  V.profile = function () {
    var p = S.profile;
    main.innerHTML = '<header class="head"><h1>' + esc(T('pf.h')) + '</h1><p class="lead">' + esc(T('pf.lead')) + '</p></header>' +
      '<form class="card form" id="pf"><div class="two">' + PF.map(function (f) {
        var hint = f[3] ? T(f[3]) : f[5] || '';
        return '<div class="fld">' + (f[2] ? sel('pf-' + f[0], T(f[1]), optT(f[2]), p[f[0]] || '', hint) : field('pf-' + f[0], T(f[1]), p[f[0]] || '', hint, f[4])) + '</div>';
      }).join('') + '</div><div class="row form-end"><button class="btn primary" type="submit">' + esc(T('pf.save')) + '</button><button class="btn danger" type="button" id="pfClear">' + esc(T('pf.clear')) + '</button></div></form>';
    $('#pf').addEventListener('submit', function (e) {
      e.preventDefault();
      PF.forEach(function (f) { S.profile[f[0]] = $('#pf-' + f[0]).value.trim(); });
      if (save()) toast(T('t.saved'));
    });
    $('#pfClear').addEventListener('click', function () { if (confirm(T('pf.confirm'))) { S.profile = {}; save(); V.profile(); toast(T('t.deleted')); } });
  };

  /* ---------- projects ---------- */
  var STEPS = [
    ['question', 'السؤال'], ['background', 'الخلفية'], ['variables', 'المتغيرات'], ['hypotheses', 'الفروض'], ['design', 'التصميم'],
    ['instruments', 'الأدوات'], ['sample', 'العينة'], ['analysis', 'التحليل'], ['ethics', 'الأخلاقيات'], ['notes', 'ملاحظات المشرف']
  ];
  /* Field key, Arabic label and hint (used inside drafted Arabic text), field type. Shown labels come from i18n.js (f.<key>). */
  var TEXT = {
    question: [['problem', 'مشكلة البحث', 'إيه المشكلة اللي شايفها، وليه مهمة؟', 'area'], ['q', 'أسئلة البحث', 'سؤال في كل سطر', 'area']],
    background: [['theory', 'الإطار النظري', 'النظرية أو النموذج اللي بتبني عليه', 'area'], ['lit', 'أهم الدراسات السابقة', 'اكتب المرجع والرابط أو DOI لكل دراسة. متكتبش مرجع مش قريته.', 'area'], ['gap', 'الفجوة اللي بتسدّها', 'دي «فجوة محتملة» لحد ما تراجع الأدبيات مراجعة منظمة.', 'area']],
    hypotheses: [['h', 'الفروض', 'فرض في كل سطر، واكتب اتجاهه لو له اتجاه', 'area']],
    instruments: [['tools', 'المقاييس والأدوات', 'لكل أداة: اسمها، صاحبها، نسختها العربية، وثباتها في دراسات سابقة', 'area'], ['perm', 'إذن الاستخدام', 'خدت إذن من صاحب المقياس؟ ولا المقياس متاح للاستخدام؟', 'area']],
    sample: [['pop', 'المجتمع والعينة', 'مين، ومنين، وبأنهي طريقة اختيار', 'area'], ['n', 'الحجم المستهدف', 'احسبه من معمل الإحصاء (حجم العينة والقوة) واكتب الأساس', 'text']],
    analysis: [['plan', 'خطة التحليل', 'لكل فرض: الاختبار، وإيه الافتراضات اللي هتفحصها', 'area']],
    ethics: [['irb', 'موافقة لجنة الأخلاقيات', 'اسم اللجنة، وحالة الطلب', 'text'], ['consent', 'الموافقة المستنيرة وسرية البيانات', 'هتاخد الموافقة إزاي، وهتحفظ البيانات فين', 'area']],
    notes: [['sup', 'ملاحظات المشرف', 'اكتب الملاحظة وتاريخها', 'area'], ['next', 'الخطوة الجاية', 'حاجة واحدة محددة وموعدها', 'text']]
  };
  var DESIGNS = ['وصفي ارتباطي', 'وصفي مقارن', 'تجريبي (مجموعتين مستقلتين)', 'تجريبي (قياس قبلي وبعدي لنفس المجموعة)', 'شبه تجريبي', 'تصميم الحالة الواحدة (AB / ABAB / خطوط قاعدية متعددة)', 'طولي', 'بناء وتقنين مقياس', 'نوعي', 'مختلط'];
  var ROLE_V = [['iv', 'مستقل'], ['dv', 'تابع'], ['med', 'وسيط'], ['mod', 'معدِّل'], ['cov', 'ضابط']];
  var LEVEL_V = [['nominal', 'اسمي (فئات)'], ['ordinal', 'ترتيبي'], ['scale', 'كمّي (فتري/نسبي)']];
  I.add({
    'o.وصفي ارتباطي': ['وصفي ارتباطي', '', 'Descriptive, correlational'], 'o.وصفي مقارن': ['وصفي مقارن', '', 'Descriptive, comparative'],
    'o.تجريبي (مجموعتين مستقلتين)': ['تجريبي (مجموعتان مستقلتان)', '', 'Experimental (two independent groups)'], 'o.تجريبي (قياس قبلي وبعدي لنفس المجموعة)': ['تجريبي (قياس قبلي وبعدي للمجموعة نفسها)', '', 'Experimental (pre and post test, same group)'],
    'o.شبه تجريبي': ['شبه تجريبي', '', 'Quasi-experimental'], 'o.تصميم الحالة الواحدة (AB / ABAB / خطوط قاعدية متعددة)': ['تصميم الحالة الواحدة (AB / ABAB / خطوط قاعدية متعددة)', '', 'Single case (AB / ABAB / multiple baseline)'],
    'o.طولي': ['طولي', '', 'Longitudinal'], 'o.بناء وتقنين مقياس': ['بناء مقياس وتقنينه', 'بناء وتقنين مقياس', 'Scale construction and norming'], 'o.نوعي': ['نوعي', '', 'Qualitative'], 'o.مختلط': ['مختلط', '', 'Mixed methods'],
    'v.iv': ['مستقل', '', 'Independent'], 'v.dv': ['تابع', '', 'Dependent'], 'v.med': ['وسيط', '', 'Mediator'], 'v.mod': ['معدِّل', '', 'Moderator'], 'v.cov': ['ضابط', '', 'Covariate'],
    'v.nominal': ['اسمي (فئات)', '', 'Nominal (categories)'], 'v.ordinal': ['ترتيبي', '', 'Ordinal'], 'v.scale': ['كمّي (فتري/نسبي)', '', 'Scale (interval/ratio)'],
    'v.h': ['متغيرات البحث', '', 'Research variables'], 'v.lead': ['اكتبها مرة واحدة هنا، ومرشد الاختبار الإحصائي يقرأ منها.', 'اكتبهم مرة واحدة هنا. مرشد الاختبار الإحصائي بيقرا منهم.', 'Write them once here; the test guide reads from them.'],
    'v.name': ['اسم المتغير', '', 'Variable name'], 'v.role': ['دوره', '', 'Role'], 'v.level': ['مستوى القياس', '', 'Level of measurement'], 'v.groups': ['عدد المجموعات', '', 'Number of groups'], 'v.tool': ['أداة قياسه', 'بيتقاس بإيه', 'Measured with'],
    'v.del': ['احذف المتغير', 'امسح المتغير', 'Delete variable'], 'v.delh': ['حذف', 'مسح', 'Delete'], 'v.none': ['لا توجد متغيرات بعد.', 'لسه مفيش متغيرات.', 'No variables yet.'], 'v.add': ['أضف متغيرًا', 'ضيف متغير', 'Add a variable'], 'v.explain': ['اشرح لي:', '', 'Explain:'],
    'd.design': ['تصميم البحث', '', 'Research design'], 'd.paired': ['هل القياسات على الأفراد أنفسهم أم على أفراد مختلفين؟', 'القياسات على نفس الأفراد ولا أفراد مختلفين؟', 'Are measurements on the same people or different people?'],
    'd.paired.h': ['هذا يحدد نوع الاختبار الإحصائي', 'ده بيحدد نوع الاختبار الإحصائي', 'This decides the kind of statistical test'],
    'd.ind': ['مجموعات مستقلة (أفراد مختلفون)', 'مجموعات مستقلة (أفراد مختلفين)', 'Independent groups (different people)'], 'd.rel': ['قياسات مرتبطة (الأفراد أنفسهم أو أزواج متناظرة)', 'قياسات مرتبطة (نفس الأفراد أو أزواج متناظرة)', 'Related measures (same people or matched pairs)'],
    'd.note': ['ملاحظات على التصميم', '', 'Notes on the design'], 'd.note.h': ['الضبط، والتوزيع العشوائي، ومصادر التهديد للصدق الداخلي', 'الضبط، التوزيع العشوائي، مصادر التهديد للصدق الداخلي', 'Control, random assignment, threats to internal validity'],
    'x.explain': ['اشرح لي', '', 'Explain'], 'x.suggest': ['اقترح لي', '', 'Suggest'], 'x.draft': ['مسودة مقترحة', '', 'Suggested draft'],
    'x.draft.h': ['مسودة مقترحة: راجعها مع مشرفك', '', 'Suggested draft: review it with your supervisor'], 'x.has': ['في هذه الخانة نص مكتوب. سيُضاف الاقتراح تحته دون حذف شيء.', 'عندك نص مكتوب في الخانة دي. الاقتراح هيتضاف تحته، ومش هيمسح حاجة.', 'This field already has text. The suggestion will be added below it; nothing is deleted.'],
    'x.use': ['استخدم الاقتراح', '', 'Use the suggestion'], 'x.skip': ['تجاهل', '', 'Dismiss'], 'x.ok': ['حسنًا', 'تمام', 'OK'],
    'x.added': ['أُضيف الاقتراح تحت ما كتبته', 'الاقتراح اتضاف تحت اللي كتبته', 'Suggestion added below your text'], 'x.placed': ['وُضع الاقتراح في الخانة، فعدّله كما تشاء', 'الاقتراح اتحط في الخانة. عدّله براحتك', 'Suggestion placed in the field. Edit it as you like']
  });
  function optV(list) { return list.map(function (o) { return [o[0], T('v.' + o[0])]; }); }

  function proj(id) { for (var i = 0; i < S.projects.length; i++) if (S.projects[i].id === id) return S.projects[i]; return null; }
  function stepDone(p, k) {
    if (k === 'variables') return (p.vars || []).some(function (v) { return v.role === 'dv' && v.name; }) && (p.vars || []).some(function (v) { return v.role === 'iv' && v.name; });
    if (k === 'design') return !!p.design;
    return TEXT[k].every(function (f) { return String((p.d || {})[f[0]] || '').trim(); });
  }
  function progress(p) { return STEPS.filter(function (s) { return stepDone(p, s[0]); }).length; }

  V.projects = function () {
    var h = '<div class="sec"><h1>' + esc(T('pj.h')) + '</h1><button class="btn primary" id="newP" type="button">' + ic('plus') + esc(T('pj.new')) + '</button></div>';
    if (!S.projects.length) h += '<div class="card empty"><div class="empty-art">' + cellmark(null, 'big') + '</div><p class="empty-t">' + esc(T('pj.none')) + '</p><p>' + esc(T('pj.none.lead')) + '</p><p><button class="btn primary" type="button" id="newP2">' + esc(T('p.start')) + '</button></p></div>';
    else h += '<div class="plist">' + S.projects.map(function (p, i) {
      var n = progress(p), nx = nextOf(p);
      return '<a class="pcard" data-d="' + (i * 60) + '" href="#project/' + p.id + '"><span class="pcard-body"><h2 dir="auto">' + esc(p.title || T('p.untitled')) + '</h2><span class="pcard-meta">' + esc(nx ? T('pj.next', { s: stepName(nx[0]) }) : T('pj.all')) + '</span>' +
        '<span class="pcard-sub">' + T('pj.edited', { d: fmtDate(p.updated) }) + '</span></span><span class="pcard-prog">' + cellmark(p) + '<span class="pcard-n num"><b>' + n + '</b>/' + STEPS.length + '</span></span></a>';
    }).join('') + '</div>';
    main.innerHTML = h;
    $('#newP').addEventListener('click', newProject);
    var n2 = $('#newP2'); if (n2) n2.addEventListener('click', newProject);
  };

  V.project = function (id, step) {
    var p = proj(id);
    if (p && !p.at) { p.at = {}; STEPS.forEach(function (s) { if (stepDone(p, s[0])) p.at[s[0]] = ''; }); }
    if (!p) { main.innerHTML = '<div class="card empty"><p class="empty-t">' + esc(T('pj.missing')) + '</p><p><a class="btn" href="#projects">' + esc(T('pj.back')) + '</a></p></div>'; return; }
    step = step || 'overview';
    var h = '<p class="crumb"><a href="#projects">' + ic('back') + esc(T('pj.all.link')) + '</a></p>' +
      '<div class="ptitle"><span class="pros" id="pros">' + cellmark(p) + '</span><div class="ptitle-f"><label for="ptitle">' + esc(T('pj.title')) + '</label><textarea id="ptitle" rows="1" placeholder="' + esc(T('pj.title.ph')) + '">' + esc(p.title) + '</textarea></div></div>' +
      '<div class="steps" role="tablist" aria-label="' + esc(T('pj.parts')) + '"><button type="button" role="tab" data-step="overview" class="ov" aria-selected="' + (step === 'overview') + '"><span class="dot">' + ic('steps') + '</span><span class="lbl">' + esc(T('pj.overview')) + '</span></button>' +
      STEPS.map(function (s, i) { var ok = stepDone(p, s[0]); return '<button type="button" role="tab" data-step="' + s[0] + '" class="' + (ok ? 'done' : '') + '" aria-selected="' + (step === s[0]) + '"><span class="dot num">' + (ok ? ic('check') : i + 1) + '</span><span class="lbl">' + esc(stepName(s[0])) + '</span>' + (ok ? sr(T('pj.done')) : '') + '</button>'; }).join('') + '</div><div id="pane"></div>';
    main.innerHTML = h;
    var strip = $('.steps', main), cur = $('[aria-selected="true"]', strip);
    if (cur) strip.scrollLeft = cur.offsetLeft - (strip.clientWidth - cur.offsetWidth) / 2;
    $$('button', strip).forEach(function (b, i) { b.style.setProperty('--i', i); });
    var ti = $('#ptitle');
    function fit() { ti.style.height = 'auto'; ti.style.height = ti.scrollHeight + 'px'; }
    fit();
    ti.addEventListener('input', fit);
    ti.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); ti.blur(); } });
    ti.addEventListener('change', function () { p.title = this.value.replace(/\s+/g, ' ').trim(); this.value = p.title; fit(); touch(p); });
    $$('[data-step]', main).forEach(function (b) { b.addEventListener('click', function () { location.hash = '#project/' + p.id + '/' + b.getAttribute('data-step'); }); });
    var pane = $('#pane');
    if (step === 'overview') overview(p, pane);
    else if (step === 'variables') varsPane(p, pane);
    else if (step === 'design') designPane(p, pane);
    else if (TEXT[step]) textPane(p, step, pane);
    else overview(p, pane);
    if (step === 'analysis') pane.insertAdjacentHTML('afterbegin', advise(p));
    var was = STEPS.map(function (s) { return stepDone(p, s[0]); });
    touch.after = function (q) {
      if (q !== p || !$('#pros')) return;
      var now = STEPS.map(function (s) { return stepDone(p, s[0]); }), gained = [], changed = false;
      var names = [];
      now.forEach(function (ok, i) {
        if (ok === was[i]) return;
        changed = true;
        var b = $('.steps [data-step="' + STEPS[i][0] + '"]');
        if (b) { b.classList.toggle('done', ok); $('.dot', b).innerHTML = ok ? ic('check') : String(i + 1); }
        if (ok) { gained.push(b); names.push(stepName(STEPS[i][0])); }
      });
      was = now;
      if (!changed) return;
      var em = $('#pros'); em.innerHTML = cellmark(p);
      if (!gained.length) return;
      var all = now.every(Boolean), M = window.HubMotion;
      if (M && !calm()) { M.turn(em); gained.forEach(function (b) { if (b) M.burst($('.dot', b), 10); }); if (all) M.celebrate(); }
      toast(all ? T('t.allsteps') : T('t.step', { s: names[0] }));
    };
  };
  /* Saving a project also records the day each part first became complete, so the timeline is built from real dates. */
  function touch(p) {
    p.updated = today(); p.at = p.at || {};
    STEPS.forEach(function (s) { if (stepDone(p, s[0])) { if (p.at[s[0]] == null) p.at[s[0]] = p.updated; } else if (p.at[s[0]] != null) delete p.at[s[0]]; });
    save(); if (touch.after) touch.after(p);
  }
  function tick() { var s = $('#saved'); if (!s) return; s.classList.remove('tick'); void s.offsetWidth; s.classList.add('tick'); }

  function overview(p, pane) {
    var n = progress(p), left = STEPS.filter(function (s) { return !stepDone(p, s[0]); });
    pane.innerHTML = '<div class="card over"><div class="over-head"><h2>' + esc(T('pj.what')) + '</h2><p class="proj-count"><span class="num big-n">' + n + '</span><span>' + esc(T('p.countof', { t: STEPS.length })) + '</span></p></div>' + stageCells(p) + projectTimeline(p) +
      (left.length ? '<h3 class="mini-h">' + esc(T('p.left.list')) + '</h3><ul class="todo">' + left.map(function (s) { var i = STEPS.indexOf(s); return '<li><a href="#project/' + p.id + '/' + s[0] + '"><span class="mk no num" aria-hidden="true">' + (i + 1) + '</span><span>' + esc(stepName(s[0])) + '</span><span class="muted small">' + esc(stepHint(s[0])) + '</span></a></li>'; }).join('') + '</ul>' : '') + '</div>' +
      advise(p) +
      '<div class="card tools" id="ptools"><h2>' + esc(T('pj.tools')) + '</h2><div class="row"><a class="btn" href="' + LABS.stats + '">' + ic('stats') + esc(T('lab.stats')) + '</a><a class="btn" href="' + LABS.scales + '">' + ic('measure') + esc(T('lab.scales')) + '</a><button class="btn" type="button" id="pPrint">' + ic('print') + esc(T('pj.print')) + '</button><button class="btn" type="button" id="pExport">' + ic('download') + esc(T('pj.export')) + '</button><button class="btn danger" type="button" id="pDel">' + ic('trash') + esc(T('pj.delete')) + '</button></div></div>';
    $('#pPrint').addEventListener('click', function () { printable(p); });
    $('#pExport').addEventListener('click', function () {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' }));
      a.download = 'project-' + p.id + '.json'; document.body.appendChild(a); a.click(); a.remove();
    });
    $('#pDel').addEventListener('click', function () { if (confirm(T('pj.delete.q'))) { S.projects = S.projects.filter(function (x) { return x.id !== p.id; }); save(); location.hash = '#projects'; } });
  }

  /* Guidance text that is still Arabic only keeps Arabic direction inside the English interface. */
  function arAttr() { return I.rtl() ? '' : ' lang="ar" dir="rtl"'; }

  /* ---------- «اشرح لي» and «اقترح لي»: rule-based help inside the project workspace ---------- */
  /* Each entry: what it means, why it matters, a short example, a common mistake. Plain text, no citations. */
  var EXPLAIN = {
    problem: ['مشكلة البحث هي الحاجة اللي مش معروفة أو مش مفهومة كفاية وإنت عاوز دراستك توضّحها. بتتكتب كفقرة قصيرة: إيه اللي بنلاحظه، وإيه اللي لسه مش عارفينه.',
      'هي اللي بتحدد كل اللي بعدها: الأسئلة والمتغيرات والتصميم. لو المشكلة مش واضحة، باقي الخطة هيبقى مش مترابط.',
      'طلبة الفرقة الأولى بيشتكوا من قلق الامتحانات، ومش معروف هل التدريب على تنظيم الوقت بيقلل القلق ده ولا لأ.',
      'إنك تكتب موضوع عام (زي «القلق عند الطلبة») بدل مشكلة محددة فيها حاجة ناقصة محتاجة إجابة.'],
    q: ['أسئلة البحث هي الصيغة المحددة للي إنت عاوز تعرفه، وكل سؤال لازم يتجاوب من البيانات اللي هتجمعها.',
      'كل سؤال بيقابله فرض وتحليل إحصائي. عدد الأسئلة ونوعها هو اللي بيحدد حجم الشغل كله.',
      'هل توجد فروق في قلق الامتحان بين الطلبة اللي اتدربوا على تنظيم الوقت واللي ما اتدربوش؟',
      'سؤال إجابته «آه أو لأ» من غير متغيرات قابلة للقياس، أو سؤال واسع ميتجاوبش بدراسة واحدة.'],
    theory: ['الإطار النظري هو النظرية أو النموذج اللي بيفسر ليه المتغيرات بتاعتك المفروض تبقى مرتبطة ببعض.',
      'من غيره النتايج بتبقى أرقام من غير تفسير. وهو اللي بيخليك تتوقع اتجاه العلاقة وتكتب فروض موجّهة.',
      'دراسة عن أثر التدريب على الكفاءة الذاتية ممكن تبني على نظرية الكفاءة الذاتية: الخبرات الناجحة بترفع ثقة الفرد في قدرته.',
      'إنك تسرد نظريات كتير من غير ما توضّح أنهي واحدة بتبني عليها فروضك وإزاي.'],
    lit: ['الدراسات السابقة هي الأبحاث المنشورة القريبة من موضوعك: عملوا إيه، على مين، ولقوا إيه.',
      'بتعرّفك اللي اتعمل قبل كده، والمقاييس المستخدمة، وحجم الأثر المتوقع اللي هتحتاجه في حساب حجم العينة.',
      'لكل دراسة اكتب: المؤلف والسنة، العينة، الأدوات، وأهم نتيجة، ومعاها الرابط أو DOI.',
      'إنك تكتب مرجع ما قريتوش بنفسك، أو تنقل نتيجة من ملخص دراسة تانية من غير ما ترجع للأصل.'],
    gap: ['الفجوة هي الحاجة اللي الدراسات السابقة ما غطّتهاش: عينة مختلفة، متغير ما اتدرسش، أو نتايج متعارضة.',
      'هي مبرر وجود دراستك. من غير فجوة واضحة، البحث بيبقى تكرار من غير إضافة.',
      'أغلب دراسات برامج تنظيم الوقت اتعملت على طلبة ثانوي، ومفيش دراسات كفاية على طلبة الجامعة في مصر.',
      'إنك تقول «مفيش دراسات» من غير مراجعة منظمة. الأدق تقول «في حدود اطلاع الباحث».'],
    h: ['الفرض هو إجابة متوقعة لسؤال البحث، مكتوبة بشكل يتقبل الاختبار الإحصائي. ممكن يكون موجّه (بيحدد الاتجاه) أو غير موجّه.',
      'الفرض هو اللي بيتحول لاختبار إحصائي. نوعه (موجّه ولا لأ) بيأثر على طريقة قراءة الدلالة.',
      'توجد فروق ذات دلالة إحصائية في قلق الامتحان بين المجموعة التجريبية والضابطة لصالح التجريبية (القلق أقل).',
      'إنك تكتب فرض موجّه من غير سند نظري أو دراسات سابقة تدعم الاتجاه، أو تغيّر الفرض بعد ما تشوف النتايج.'],
    design: ['تصميم البحث هو خطة الدراسة: هتقارن مجموعات، ولا هتقيس علاقات، ولا هتتابع نفس الأفراد على فترات.',
      'التصميم هو اللي بيحدد إنت تقدر تقول «سبب» ولا «علاقة» بس، وبيحدد الاختبار الإحصائي المناسب.',
      'تجريبي بمجموعتين: مجموعة بتاخد البرنامج ومجموعة لأ، والتوزيع عشوائي، والقياس بعد البرنامج.',
      'إنك تستنتج سببية من تصميم ارتباطي، أو تسمّي التصميم «تجريبي» من غير توزيع عشوائي ومجموعة ضابطة.'],
    paired: ['السؤال هنا: الدرجات اللي هتقارنها جاية من نفس الأفراد (قبلي وبعدي مثلاً) ولا من أفراد مختلفين؟',
      'القياسات المرتبطة ليها اختبارات مختلفة عن المجموعات المستقلة. اختيار غلط هنا بيدّي نتيجة غلط.',
      'قياس القلق لنفس الطلبة قبل البرنامج وبعده = قياسات مرتبطة. مقارنة طلبة علمي بطلبة أدبي = مجموعات مستقلة.',
      'إنك تعامل القياس القبلي والبعدي لنفس الأفراد كأنهم مجموعتين مستقلتين.'],
    dnote: ['هنا بتكتب إزاي هتضبط الدراسة: التوزيع العشوائي، تثبيت الظروف، والحاجات اللي ممكن تأثر على النتيجة غير المتغير المستقل.',
      'الضبط هو اللي بيخلي النتيجة ترجع للمتغير المستقل مش لحاجة تانية. ده اسمه الصدق الداخلي.',
      'المجموعتين اتطبق عليهم المقياس في نفس الأسبوع ونفس القاعة، والتوزيع اتعمل بالقرعة.',
      'إنك تتجاهل تهديدات معروفة زي تسرّب المشاركين، أو أثر القياس القبلي، أو أحداث حصلت أثناء التجربة.'],
    tools: ['الأدوات هي المقاييس أو الاختبارات اللي هتقيس بيها كل متغير. لكل أداة: اسمها، صاحبها، عدد بنودها، ونسختها العربية.',
      'لو الأداة مش ثابتة وصادقة على عينة شبه عينتك، النتايج كلها هتبقى محل شك.',
      'مقياس قلق الامتحان (اكتب صاحبه وسنة النسخة العربية)، 20 بند، ومعامل ألفا في دراسات سابقة على طلبة جامعة.',
      'إنك تستخدم مقياس مترجم من غير ما تتحقق من ثباته وصدقه على عينتك، أو تعدّل البنود من غير ما تعيد التقنين.'],
    perm: ['إذن الاستخدام هو موافقة صاحب المقياس أو الناشر إنك تستخدمه، أو التأكد إنه متاح للاستخدام البحثي.',
      'في مقاييس ليها حقوق نشر، واستخدامها من غير إذن ممكن يمنع نشر بحثك.',
      'راسلت مُعِدّ النسخة العربية بالإيميل وخدت موافقة مكتوبة، واحتفظت بنسخة منها في ملاحق الرسالة.',
      'إنك تفترض إن أي مقياس منشور في بحث يبقى متاح للاستخدام من غير إذن.'],
    pop: ['المجتمع هو كل الناس اللي عاوز تعمّم عليهم النتيجة، والعينة هي الجزء اللي هتطبّق عليه فعلاً. اكتب مين، ومنين، واتاختاروا إزاي.',
      'طريقة اختيار العينة هي اللي بتحدد إنت تقدر تعمّم على مين. العينة المتاحة تعميمها أضيق من العشوائية.',
      'المجتمع: طلبة الفرقة الأولى بكلية الآداب. العينة: 120 طالب وطالبة اتاختاروا عشوائياً من كشوف الفرقة.',
      'إنك تعمّم على مجتمع أوسع من اللي عينتك اتسحبت منه، أو متكتبش معايير الاشتمال والاستبعاد.'],
    n: ['الحجم المستهدف هو عدد المشاركين اللي محتاجه علشان الاختبار الإحصائي يقدر يكشف الأثر لو موجود.',
      'عينة صغيرة ممكن تطلّع «مفيش فرق» والفرق موجود فعلاً. ده اسمه ضعف القوة الإحصائية.',
      'لاختبار t لمجموعتين مستقلتين، بحجم أثر متوسط (d = 0.5) وقوة 0.80 وألفا 0.05، محتاج حوالي 64 في كل مجموعة.',
      'إنك تختار العدد «على حسب المتاح» من غير حساب قوة، أو تنسى تزوّد نسبة للتسرّب المتوقع.'],
    plan: ['خطة التحليل بتقول، لكل فرض: أنهي اختبار هتستخدمه، وأنهي افتراضات هتفحصها قبله، وهتعمل إيه لو الافتراضات مش متحققة.',
      'كتابة الخطة قبل جمع البيانات بتحميك من إنك تجرّب اختبارات كتير وتختار اللي طلّع دلالة.',
      'الفرض الأول: اختبار t للعينات المستقلة بعد فحص الاعتدالية وتجانس التباين، ولو مش متحققين: Mann-Whitney. وهكتب Cohen\'s d وفترة الثقة.',
      'إنك تكتفي بقيمة p من غير حجم الأثر وفترة الثقة، أو تعمل مقارنات كتير من غير تصحيح.'],
    irb: ['موافقة لجنة الأخلاقيات هي تصريح رسمي من لجنة في جامعتك أو مؤسستك إن الدراسة مش هتضر المشاركين.',
      'أغلب المجلات مش بتنشر بحث على بشر من غير رقم موافقة، ولازم تاخدها قبل ما تبدأ جمع البيانات.',
      'لجنة أخلاقيات البحث العلمي بالكلية، الطلب اتقدّم ومستني الرد. (اكتب رقم الموافقة وتاريخها لما تطلع.)',
      'إنك تبدأ التطبيق قبل ما الموافقة تطلع، أو تغيّر في الإجراءات بعد الموافقة من غير ما تبلّغ اللجنة.'],
    consent: ['الموافقة المستنيرة معناها إن المشارك عارف هدف الدراسة، والمطلوب منه، وحقه ينسحب، قبل ما يوافق. والسرية معناها إن بياناته محدش يعرف إنها بتاعته.',
      'دي حقوق المشارك الأساسية. ومع الأطفال لازم موافقة ولي الأمر وكمان قبول الطفل نفسه.',
      'هوزّع ورقة موافقة مكتوبة قبل التطبيق، والاستبيانات من غير أسماء، والبيانات على جهاز بكلمة سر ومحدش يطّلع عليها غير الباحث والمشرف.',
      'إنك تجمع أسماء أو أرقام تليفونات مش محتاجها، أو تدّي إحساس إن المشاركة إجبارية (زي ربطها بدرجات).'],
    sup: ['هنا بتسجّل ملاحظات مشرفك بعد كل مقابلة: طلب إيه، واتفقتوا على إيه، وبتاريخ إمتى.',
      'التسجيل بيمنع إنك تنسى تعديل مطلوب، وبيبقى مرجع لو حصل اختلاف بعدين على اللي اتفقتوا عليه.',
      '2026/03/10: المشرف طلب تقليل عدد الفروض لتلاتة، وإضافة دراستين عربيتين حديثتين للخلفية.',
      'إنك تكتب الملاحظة من الذاكرة بعد أسابيع، أو متسجّلش إنت نفّذتها ولا لأ.'],
    next: ['الخطوة الجاية هي حاجة واحدة محددة هتعملها بعد كده، ومعاها ميعاد.',
      'خطوة واحدة واضحة بميعاد أسهل تتنفذ من قايمة طويلة. وهي أول حاجة هتشوفها لما تفتح المشروع تاني.',
      'أراسل مُعِدّ المقياس لطلب الإذن قبل يوم الخميس.',
      'إنك تكتب هدف كبير (زي «أخلّص الرسالة») بدل خطوة تقدر تبدأها النهارده.'],
    'v-name': ['اسم المتغير هو الخاصية اللي بتقيسها أو بتتحكم فيها، مكتوبة بشكل محدد يتقاس.',
      'الاسم الواضح بيخلي الفروض والتحليل مفهومين، والمرشد الإحصائي بيستخدمه في اقتراحاته.',
      '«قلق الامتحان» أوضح من «الحالة النفسية». و«نوع التدريب (برنامج / بدون)» أوضح من «التدريب».',
      'إنك تكتب مفهوم واسع ملوش مقياس محدد، أو تجمع متغيرين في اسم واحد.'],
    'v-role': ['دور المتغير: المستقل هو اللي بتغيّره أو بتقارن على أساسه، والتابع هو اللي بتقيس أثره. الوسيط بيفسّر العلاقة، والمعدِّل بيغيّر قوتها، والضابط بتثبّت أثره.',
      'الدور هو اللي بيحدد شكل الفرض ونوع التحليل. نفس المتغير ممكن يبقى مستقل في دراسة وتابع في دراسة تانية.',
      'البرنامج التدريبي (مستقل) ← قلق الامتحان (تابع). الكفاءة الذاتية ممكن تكون وسيط، والنوع ممكن يكون معدِّل.',
      'الخلط بين الوسيط والمعدِّل: الوسيط بيجاوب «إزاي الأثر بيحصل»، والمعدِّل بيجاوب «عند مين الأثر أقوى».'],
    'v-level': ['مستوى القياس: اسمي يعني فئات من غير ترتيب (زي النوع)، ترتيبي يعني فئات بترتيب (زي المستوى التعليمي)، وكمّي يعني درجات بمسافات متساوية (زي درجة مقياس).',
      'المستوى هو اللي بيحدد أنهي إحصاءات ينفع تتحسب. المتوسط مثلاً ملوش معنى مع متغير اسمي.',
      'المجموعة (تجريبية / ضابطة) = اسمي. ترتيب الطالب في الفصل = ترتيبي. الدرجة الكلية على مقياس القلق = كمّي.',
      'إنك تعامل أرقام الترميز (1 = ذكر، 2 = أنثى) كأنها كمّية، أو تعامل بند واحد من مقياس ليكرت كأنه كمّي من غير تبرير.'],
    'v-groups': ['عدد المجموعات هو عدد الفئات في المتغير الاسمي أو الترتيبي، أو عدد مرات القياس لو القياسات متكررة.',
      'مجموعتين ليهم اختبارات (زي t) وأكتر من مجموعتين ليهم اختبارات تانية (زي ANOVA).',
      'تجريبية وضابطة = 2. قياس قبلي وبعدي وتتبعي = 3.',
      'إنك تقارن أكتر من مجموعتين باختبارات t متكررة من غير تصحيح، وده بيزوّد احتمال الخطأ من النوع الأول.'],
    'v-tool': ['«بيتقاس بإيه» يعني الأداة اللي هتطلّع منها درجة المتغير ده: مقياس، اختبار، ملاحظة، أو سجل.',
      'ربط كل متغير بأداته بيكشف بدري لو فيه متغير لسه ملوش طريقة قياس.',
      'قلق الامتحان ← مقياس قلق الامتحان، الدرجة الكلية. التحصيل ← درجات آخر العام من سجلات الكلية.',
      'إنك تسيب متغير من غير أداة، أو تستخدم سؤال واحد لقياس مفهوم مركّب.']
  };
  var EX_LABELS = ['يعني إيه', 'ليه مهم', 'مثال', 'غلطة شائعة'];
  function explainHtml(key) {
    var e = EXPLAIN[key]; if (!e) return '';
    return '<dl class="xp">' + e.map(function (t, i) { return '<div><dt>' + EX_LABELS[i] + '</dt><dd>' + esc(t) + '</dd></div>'; }).join('') + '</dl>';
  }
  function named(p, role) { return (p.vars || []).filter(function (v) { return v.name && v.role === role; }); }
  function q(name) { return '«' + name + '»'; }
  function effectSize(test) {
    if (/MANOVA/.test(test)) return 'مربع إيتا الجزئي (partial η²) لكل متغير تابع';
    if (/ANOVA/.test(test)) return 'مربع إيتا (η²) أو مربع إيتا الجزئي';
    if (/اختبار t/.test(test)) return 'Cohen\'s d';
    if (/الانحدار اللوجستي/.test(test)) return 'نسبة الأرجحية (Odds Ratio) وفترة ثقتها';
    if (/الانحدار المتعدد/.test(test)) return 'R² ومعاملات بيتا المعيارية';
    if (/بيرسون/.test(test)) return 'معامل الارتباط r نفسه و r²';
    if (/سبيرمان/.test(test)) return 'معامل سبيرمان ρ نفسه';
    if (/McNemar/.test(test)) return 'نسبة الأرجحية (Odds Ratio)';
    if (/مربع كاي/.test(test)) return 'Cramér\'s V (أو φ لجدول 2×2)';
    if (/Friedman/.test(test)) return 'Kendall\'s W';
    if (/Kruskal/.test(test)) return 'مربع إبسلون (ε²)';
    if (/Wilcoxon|Mann-Whitney/.test(test)) return 'r = Z ÷ √N';
    return 'حجم الأثر المناسب للاختبار';
  }
  function childSample(p) { return S.kids.length > 0 || /أطفال|اطفال|طفل|تلاميذ|تلميذ/.test(String((p.d || {}).pop || '')); }
  /* Each rule returns { text } or { need }. Drafts only use what the researcher already entered. */
  var SUGGEST = {
    q: function (p) {
      var iv = named(p, 'iv'), dv = named(p, 'dv'), out = [];
      if (!iv.length || !dv.length) return { need: 'اكتب الأول متغير مستقل ومتغير تابع (بالاسم) في جزء «المتغيرات».' };
      dv.forEach(function (d) { iv.forEach(function (x) {
        out.push(x.level === 'scale' || x.level === 'ordinal' && d.level !== 'scale' ? 'هل توجد علاقة بين ' + q(x.name) + ' و' + q(d.name) + '؟' : 'هل توجد فروق في ' + q(d.name) + ' ترجع إلى ' + q(x.name) + '؟');
      }); });
      named(p, 'med').forEach(function (m) { out.push('هل يتوسط ' + q(m.name) + ' العلاقة بين ' + q(iv[0].name) + ' و' + q(dv[0].name) + '؟'); });
      named(p, 'mod').forEach(function (m) { out.push('هل تختلف العلاقة بين ' + q(iv[0].name) + ' و' + q(dv[0].name) + ' باختلاف ' + q(m.name) + '؟'); });
      return { text: out.join('\n') };
    },
    h: function (p) {
      var iv = named(p, 'iv'), dv = named(p, 'dv'), out = [];
      if (!iv.length || !dv.length) return { need: 'اكتب الأول متغير مستقل ومتغير تابع (بالاسم) في جزء «المتغيرات».' };
      var x = iv[0], d = dv[0], rel = p.paired === 'rel';
      if (x.level === 'scale') {
        out.push('غير موجّه: توجد علاقة ارتباطية ذات دلالة إحصائية بين ' + q(x.name) + ' و' + q(d.name) + '.');
        out.push('موجّه (لو النظرية بتدعم اتجاه): توجد علاقة [موجبة / سالبة] ذات دلالة إحصائية بين ' + q(x.name) + ' و' + q(d.name) + '.');
      } else if (d.level === 'nominal') {
        out.push('غير موجّه: توجد علاقة ذات دلالة إحصائية بين ' + q(x.name) + ' و' + q(d.name) + '.');
      } else {
        var what = rel ? 'قياسات ' + q(x.name) : 'مجموعات ' + q(x.name);
        out.push('غير موجّه: توجد فروق ذات دلالة إحصائية في ' + q(d.name) + ' بين ' + what + '.');
        out.push('موجّه (لو النظرية بتدعم اتجاه): ' + (d.level === 'scale' ? 'متوسط ' : 'رتب ') + q(d.name) + ' في [اكتب ' + (rel ? 'القياس' : 'المجموعة') + '] أعلى منه في [اكتب ' + (rel ? 'القياس التاني' : 'المجموعة التانية') + '].');
      }
      named(p, 'med').forEach(function (m) { out.push('وساطة: يتوسط ' + q(m.name) + ' العلاقة بين ' + q(x.name) + ' و' + q(d.name) + ' (الأثر غير المباشر دال إحصائياً).'); });
      named(p, 'mod').forEach(function (m) { out.push('تعديل: تختلف قوة العلاقة بين ' + q(x.name) + ' و' + q(d.name) + ' باختلاف مستوى ' + q(m.name) + ' (التفاعل دال إحصائياً).'); });
      if (!p.design) out.push('ملحوظة: لسه ما حددتش تصميم البحث. الفروض السببية محتاجة تصميم تجريبي.');
      else if (/ارتباطي|مقارن/.test(p.design)) out.push('ملحوظة: تصميمك ' + p.design + '، فالصياغة تبقى «علاقة» أو «فروق» من غير ألفاظ سببية زي «أثر».');
      return { text: out.join('\n') };
    },
    tools: function (p) {
      var vs = (p.vars || []).filter(function (v) { return v.name; });
      if (!vs.length) return { need: 'اكتب متغيراتك الأول في جزء «المتغيرات»، ومعاها كل متغير بيتقاس بإيه.' };
      return { text: vs.map(function (v) { return '- ' + q(v.name) + ': ' + (v.tool ? v.tool + ' [اكتب: صاحب الأداة، النسخة العربية، عدد البنود، وثباتها في دراسات سابقة]' : '[لسه ما كتبتش بيتقاس بإيه في جدول المتغيرات]'); }).join('\n') };
    },
    pop: function (p) {
      if (!p.design) return { need: 'حدد «تصميم البحث» الأول في جزء «التصميم».' };
      var t = 'المجتمع: [مين بالظبط، ومنين].\n', ds = p.design;
      if (/مجموعتين مستقلتين/.test(ds)) t += 'العينة: [العدد] مشارك، بيتوزعوا عشوائياً على مجموعتين: تجريبية وضابطة.\n';
      else if (/قبلي وبعدي/.test(ds)) t += 'العينة: [العدد] مشارك في مجموعة واحدة، بيتقاسوا قبل البرنامج وبعده.\n';
      else if (/شبه تجريبي/.test(ds)) t += 'العينة: [العدد] مشارك في مجموعات قائمة بالفعل (زي فصول)، من غير توزيع عشوائي. اكتب إزاي هتتأكد إن المجموعات متكافئة.\n';
      else if (/ارتباطي/.test(ds)) t += 'العينة: [العدد] مشارك، كلهم بيتطبق عليهم كل المقاييس مرة واحدة.\n';
      else if (/مقارن/.test(ds)) t += 'العينة: [العدد] مشارك، مقسّمين على المجموعات اللي هتقارن بينها: [اكتب عدد كل مجموعة].\n';
      else if (/طولي/.test(ds)) t += 'العينة: [العدد] مشارك، بيتابعوا على [عدد] قياسات. اكتب نسبة التسرّب المتوقعة.\n';
      else if (/تقنين/.test(ds)) t += 'العينة: عينة استطلاعية [العدد] لتجربة البنود، وعينة تقنين [العدد] لحساب الثبات والصدق.\n';
      else if (/نوعي/.test(ds)) t += 'المشاركون: [العدد] مشارك اتاختاروا قصدياً، لحد ما توصل للتشبّع.\n';
      else t += 'العينة: [العدد] مشارك. اكتب أنهي جزء منهم للشق الكمّي وأنهي للشق النوعي.\n';
      t += 'طريقة الاختيار: [عشوائية بسيطة / طبقية / متاحة].\nمعايير الاشتمال والاستبعاد: [اكتبها].\nالحجم: احسبه من معمل الإحصاء (حجم العينة والقوة)، واكتبه في «الحجم المستهدف» مع الأساس.';
      return { text: t };
    },
    plan: function (p) {
      var r = recommend(p);
      if (!r) return { need: 'اكتب الأول متغير مستقل ومتغير تابع (بالاسم) في جزء «المتغيرات».' };
      if (r.need) return { need: r.need };
      if (!r.recs.length) return { need: 'مفيش اقتراح جاهز للتركيبة دي من المتغيرات. راجع مستوى القياس في جزء «المتغيرات».' };
      var t = r.recs.map(function (x) {
        return 'الاختبار: ' + x.test + '\nليه: ' + x.why + '\nأفحص قبل التحليل: ' + x.check.join('؛ ') + (x.alt ? '\nلو الافتراضات مش متحققة: ' + x.alt : '') + '\nأكتب مع النتيجة: ' + effectSize(x.test) + '، وفترة الثقة 95%.';
      }).join('\n\n');
      if (r.extra.length) t += '\n\n' + r.extra.join('\n');
      return { text: t };
    },
    consent: function (p) {
      var kid = childSample(p), t = [];
      if (kid) {
        t.push('- موافقة مكتوبة من ولي أمر كل طفل قبل التطبيق.', '- قبول الطفل نفسه بلغة بسيطة يفهمها، ومن حقه يرفض أو يوقف في أي وقت حتى لو ولي الأمر وافق.', '- التطبيق في وقت ومكان مناسبين للطفل، وفي وجود مسؤول من المدرسة لو التطبيق هناك.');
      } else {
        t.push('- موافقة مستنيرة مكتوبة من كل مشارك قبل التطبيق: هدف الدراسة، المطلوب منه، والوقت المتوقع.', '- المشاركة اختيارية، ومن حق المشارك ينسحب في أي وقت من غير أي ضرر عليه.');
      }
      t.push('- البيانات من غير أسماء: كود لكل مشارك، وجدول الأكواد محفوظ لوحده.', '- حفظ البيانات: [فين، ومين يقدر يطّلع عليها، وهتتمسح إمتى].', '- النتايج بتتعرض مجمّعة، ومحدش يتعرّف عليه منها.');
      if (kid) t.push('- النتايج مش تشخيص، ومتتبنيش عليها قرارات عن الطفل.');
      return { text: (kid ? 'العينة فيها أطفال، فالمطلوب:\n' : '') + t.join('\n') };
    },
    next: function (p) {
      var nx = null;
      STEPS.some(function (s) { if (s[0] !== 'notes' && !stepDone(p, s[0])) { nx = s; return true; } return false; });
      if (!nx) return { text: 'كل الأجزاء مكتوبة. اطبع نسخة من «نظرة عامة» وراجعها مع مشرفك، وحدد ميعاد المقابلة: [التاريخ].' };
      return { text: 'أكمّل جزء «' + nx[1] + '» (' + stepHintAr(nx[0]) + ') قبل [اكتب الميعاد].' };
    }
  };
  /* A field with its help row. Markup only; helpWire() attaches behaviour. */
  function helpRow(key) {
    var h = '<div class="helprow">';
    if (EXPLAIN[key]) h += '<button class="chipbtn" type="button" data-explain="' + key + '" aria-expanded="false" aria-controls="xp-' + key + '">' + esc(T('x.explain')) + '</button>';
    if (SUGGEST[key]) h += '<button class="chipbtn sug" type="button" data-suggest="' + key + '" aria-expanded="false" aria-controls="sg-' + key + '">' + esc(T('x.suggest')) + '</button>';
    return h + '</div>' + (EXPLAIN[key] ? '<div class="xpanel" id="xp-' + key + '"' + arAttr() + ' hidden></div>' : '') + (SUGGEST[key] ? '<div class="spanel" id="sg-' + key + '" role="region" aria-label="' + esc(T('x.draft')) + '" hidden></div>' : '');
  }
  function helpWire(p, root) {
    $$('[data-explain]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-explain'), box = document.getElementById('xp-' + key), open = box.hidden;
        if (b.hasAttribute('data-shared')) $$('[data-shared]', root).forEach(function (o) { if (o !== b) { o.setAttribute('aria-expanded', 'false'); document.getElementById('xp-' + o.getAttribute('data-explain')).hidden = true; } });
        if (open) box.innerHTML = explainHtml(key);
        box.hidden = !open; b.setAttribute('aria-expanded', String(open));
      });
    });
    $$('[data-suggest]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-suggest'), box = document.getElementById('sg-' + key), el = document.getElementById('f-' + key);
        if (!box.hidden) { box.hidden = true; b.setAttribute('aria-expanded', 'false'); return; }
        var r = SUGGEST[key](p);
        if (r.need) box.innerHTML = '<p class="sg-need">' + esc(r.need) + '</p><p class="row"><button class="btn" type="button" data-skip="' + key + '">' + esc(T('x.ok')) + '</button></p>';
        else box.innerHTML = '<p class="sg-label">' + esc(T('x.draft.h')) + '</p><p class="sg-text"' + arAttr() + '>' + esc(r.text).replace(/\n/g, '<br>') + '</p>' +
          (el.value.trim() ? '<p class="sg-note">' + esc(T('x.has')) + '</p>' : '') +
          '<p class="row"><button class="btn primary" type="button" data-use="' + key + '">' + esc(T('x.use')) + '</button><button class="btn" type="button" data-skip="' + key + '">' + esc(T('x.skip')) + '</button></p>';
        box.hidden = false; b.setAttribute('aria-expanded', 'true');
        var skip = $('[data-skip]', box), use = $('[data-use]', box);
        skip.addEventListener('click', function () { box.hidden = true; b.setAttribute('aria-expanded', 'false'); b.focus(); });
        if (use) use.addEventListener('click', function () {
          var cur = el.value.replace(/\s+$/, '');
          el.value = (cur ? cur + '\n\n' : '') + r.text;
          el.dispatchEvent(new Event('input', { bubbles: true }));
          box.hidden = true; b.setAttribute('aria-expanded', 'false'); el.focus();
          toast(T(cur ? 'x.added' : 'x.placed'));
        });
      });
    });
  }

  function textPane(p, step, pane) {
    p.d = p.d || {};
    pane.innerHTML = '<form class="card form">' + TEXT[step].map(function (f) { return '<div class="hf">' + field('f-' + f[0], T('f.' + f[0]), p.d[f[0]] || '', T('f.' + f[0] + '.h'), f[3]) + helpRow(f[0]) + '</div>'; }).join('') +
      '<p class="muted small autosave" id="saved" aria-live="polite">' + ic('check') + esc(T('pj.autosave')) + '</p></form>' + nextBtn(p, step);
    $$('[data-f]', pane).forEach(function (el) {
      el.addEventListener('input', function () { p.d[el.id.slice(2)] = el.value; touch(p); tick(); });
    });
    helpWire(p, pane);
  }
  function nextBtn(p, step) {
    var i = STEPS.map(function (s) { return s[0]; }).indexOf(step), n = STEPS[i + 1];
    return '<p class="row step-end"><a class="btn" href="#project/' + p.id + '/overview">' + esc(T('pj.overview')) + '</a>' + (n ? '<a class="btn primary" href="#project/' + p.id + '/' + n[0] + '">' + esc(T('pj.nextstep', { s: stepName(n[0]) })) + ic('fwd') + '</a>' : '') + '</p>';
  }

  function designPane(p, pane) {
    pane.innerHTML = '<form class="card form"><div class="hf">' + sel('f-design', T('d.design'), optT(DESIGNS), p.design) + helpRow('design') + '</div>' +
      '<div class="hf">' + sel('f-paired', T('d.paired'), [['ind', T('d.ind')], ['rel', T('d.rel')]], p.paired, T('d.paired.h')) + helpRow('paired') + '</div>' +
      '<div class="hf">' + field('f-dnote', T('d.note'), (p.d || {}).dnote || '', T('d.note.h'), 'area') + helpRow('dnote') + '</div></form>' + nextBtn(p, 'design');
    helpWire(p, pane);
    $('#f-design').addEventListener('change', function () { p.design = this.value; touch(p); });
    $('#f-paired').addEventListener('change', function () { p.paired = this.value; touch(p); });
    $('#f-dnote').addEventListener('input', function () { p.d = p.d || {}; p.d.dnote = this.value; touch(p); });
  }

  function varsPane(p, pane) {
    p.vars = p.vars || [];
    function draw() {
      pane.innerHTML = '<div class="card vars"><h2>' + esc(T('v.h')) + '</h2><p class="muted small">' + esc(T('v.lead')) + '</p><div class="tablewrap"><table><thead><tr><th>' + esc(T('v.name')) + '</th><th>' + esc(T('v.role')) + '</th><th>' + esc(T('v.level')) + '</th><th>' + esc(T('v.groups')) + '</th><th>' + esc(T('v.tool')) + '</th><th>' + sr(esc(T('v.delh'))) + '</th></tr></thead><tbody>' +
        (p.vars.length ? p.vars.map(function (v, i) {
          return '<tr data-i="' + i + '"><td><input type="text" data-k="name" aria-label="' + esc(T('v.name')) + '" value="' + esc(v.name) + '"></td><td><select data-k="role" aria-label="' + esc(T('v.role')) + '">' + opts(optV(ROLE_V), v.role) + '</select></td><td><select data-k="level" aria-label="' + esc(T('v.level')) + '">' + opts(optV(LEVEL_V), v.level) + '</select></td><td><input type="number" min="2" data-k="groups" aria-label="' + esc(T('v.groups')) + '" value="' + esc(v.groups || '') + '"' + (v.level === 'scale' ? ' disabled' : '') + '></td><td><input type="text" data-k="tool" aria-label="' + esc(T('v.tool')) + '" value="' + esc(v.tool || '') + '"></td><td><button class="btn ghost icon" type="button" data-del aria-label="' + esc(T('v.del')) + '">' + ic('close') + '</button></td></tr>';
        }).join('') : '<tr class="none"><td colspan="6" class="muted">' + esc(T('v.none')) + '</td></tr>') +
        '</tbody></table></div><p class="vars-end"><button class="btn" type="button" id="addV">' + ic('plus') + esc(T('v.add')) + '</button></p>' +
        '<div class="helprow cols"><span class="helprow-t">' + esc(T('v.explain')) + '</span>' + [['v-name', T('v.name')], ['v-role', T('v.role')], ['v-level', T('v.level')], ['v-groups', T('v.groups')], ['v-tool', T('v.tool')]].map(function (c) { return '<button class="chipbtn" type="button" data-shared data-explain="' + c[0] + '" aria-expanded="false" aria-controls="xp-' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>' +
        ['v-name', 'v-role', 'v-level', 'v-groups', 'v-tool'].map(function (k) { return '<div class="xpanel" id="xp-' + k + '"' + arAttr() + ' hidden></div>'; }).join('') + '</div>' + advise(p) + nextBtn(p, 'variables');
      helpWire(p, pane);
      $('#addV').addEventListener('click', function () {
        p.vars.push({ name: '', role: p.vars.length ? 'dv' : 'iv', level: 'scale', groups: '', tool: '' }); touch(p); draw();
        var row = $('tr[data-i="' + (p.vars.length - 1) + '"]', pane);
        if (row && row.animate && !calm()) row.animate([{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.16,1,.3,1)' });
      });
      $$('tr[data-i]', pane).forEach(function (tr) {
        var v = p.vars[+tr.getAttribute('data-i')];
        $$('[data-k]', tr).forEach(function (el) {
          el.addEventListener('change', function () { v[el.getAttribute('data-k')] = el.value; touch(p); draw(); });
        });
        $('[data-del]', tr).addEventListener('click', function () {
          var idx = +tr.getAttribute('data-i');
          function drop() {
            var tops = $$('tr[data-i]', pane).map(function (x) { return x.getBoundingClientRect().top; });
            p.vars.splice(idx, 1); touch(p); draw();
            if (calm()) return;
            $$('tr[data-i]', pane).forEach(function (x, k) { var from = tops[k >= idx ? k + 1 : k], dy = from - x.getBoundingClientRect().top; if (dy && x.animate) x.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.16,1,.3,1)' }); });
          }
          if (tr.animate && !calm()) tr.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-24px)' }], { duration: 170, easing: 'ease-in' }).onfinish = drop; else drop();
        });
      });
    }
    draw();
  }

  /* ---------- statistical decision guide ---------- */
  function recommend(p) {
    var vs = (p.vars || []).filter(function (v) { return v.name; });
    var dv = vs.filter(function (v) { return v.role === 'dv'; }), iv = vs.filter(function (v) { return v.role === 'iv'; });
    var med = vs.some(function (v) { return v.role === 'med'; }), mod = vs.some(function (v) { return v.role === 'mod'; }), cov = vs.some(function (v) { return v.role === 'cov'; });
    if (!dv.length || !iv.length) return null;
    if (/الحالة الواحدة/.test(p.design || '')) return { recs: [{ test: 'تحليل الحالة الواحدة: الرسم البياني للمراحل، ومؤشرات عدم التداخل (NAP و Tau-U)', why: 'التصميم حالة واحدة أو سلسلة حالات بمراحل خط قاعدي وتدخّل، فاختبار t أو ANOVA مش مناسبين لأن القياسات متتالية لنفس الطفل ومش مستقلة.', alt: 'لو عندك مراحل كافية: نماذج متعددة المستويات للحالات المتعددة، أو اختبار التبديل العشوائي لو المراحل اتوزعت عشوائياً', check: ['ثبات الخط القاعدي (3 نقط على الأقل ومفيش اتجاه واضح)', 'الاتجاه داخل كل مرحلة (Tau-U بيصحّح اتجاه الخط القاعدي)', 'اتفاق بين ملاحظين على جزء من الجلسات', 'تكرار الأثر (ABAB أو خطوط قاعدية متعددة) قبل ما تستنتج سببية'] }], extra: [] };
    var out = [], d = dv[0], x = iv[0], rel = p.paired === 'rel', g = parseInt(x.groups, 10) || 0;
    function add(test, why, alt, check) { out.push({ test: test, why: why, alt: alt, check: check }); }
    if (dv.length > 1 && d.level === 'scale' && x.level !== 'scale') add('MANOVA (تحليل التباين المتعدد)', 'عندك أكتر من متغير تابع كمّي ومتغير مستقل فئوي.', 'ANOVA لكل متغير تابع مع تصحيح للمقارنات المتعددة', ['الاعتدالية المتعددة', 'تجانس مصفوفات التغاير (Box\'s M)', 'الارتباط بين المتغيرات التابعة']);
    if (iv.length > 1 && d.level === 'scale') {
      var allCat = iv.every(function (v) { return v.level !== 'scale'; });
      add(allCat ? 'ANOVA عاملي (تحليل التباين الثنائي أو أكتر)' : 'الانحدار المتعدد', allCat ? 'متغير تابع كمّي وأكتر من متغير مستقل فئوي، وده بيختبر التفاعل بينهم كمان.' : 'متغير تابع كمّي وأكتر من متنبئ.', null, allCat ? ['اعتدالية البواقي', 'تجانس التباين (Levene)'] : ['خطية العلاقة', 'اعتدالية البواقي', 'تجانس التباين', 'التعدد الخطي (VIF)', 'استقلال البواقي']);
    } else if (d.level === 'scale' && x.level !== 'scale') {
      if (!g) return { need: 'اكتب عدد المجموعات للمتغير المستقل «' + x.name + '» علشان نحدد الاختبار.' };
      if (!p.paired) return { need: 'حدد في جزء «التصميم»: المجموعات مستقلة ولا القياسات مرتبطة.' };
      if (g === 2) rel ? add('اختبار t للعينات المرتبطة', 'متغير تابع كمّي، وقياسين على نفس الأفراد.', 'Wilcoxon للرتب المؤشَّرة', ['اعتدالية الفروق بين القياسين']) : add('اختبار t للعينات المستقلة', 'متغير تابع كمّي، ومجموعتين مستقلتين.', 'Mann-Whitney U (ولو التباين مش متجانس: Welch t)', ['اعتدالية المتغير التابع في كل مجموعة', 'تجانس التباين (Levene)']);
      else rel ? add('ANOVA للقياسات المتكررة', 'متغير تابع كمّي، و' + g + ' قياسات على نفس الأفراد.', 'Friedman', ['الاعتدالية', 'الكروية (Mauchly)، ولو مش متحققة استخدم تصحيح Greenhouse-Geisser']) : add('ANOVA أحادي الاتجاه', 'متغير تابع كمّي، و' + g + ' مجموعات مستقلة.', 'Kruskal-Wallis (ولو التباين مش متجانس: Welch ANOVA)', ['اعتدالية البواقي', 'تجانس التباين (Levene)', 'لو الفرق دال: مقارنات بعدية (Tukey أو Bonferroni)']);
    } else if (d.level === 'scale' && x.level === 'scale') {
      add('معامل ارتباط بيرسون، أو الانحدار الخطي البسيط لو هدفك التنبؤ', 'المتغيرين كمّيين.', 'معامل سبيرمان', ['خطية العلاقة (شكل الانتشار)', 'الاعتدالية', 'القيم المتطرفة']);
    } else if (d.level === 'ordinal') {
      if (x.level === 'scale' || x.level === 'ordinal') add('معامل ارتباط سبيرمان', 'المتغير التابع ترتيبي.', 'Kendall tau لو العينة صغيرة أو فيه قيم متساوية كتير', ['العلاقة مطّردة (monotonic)']);
      else if (!g) return { need: 'اكتب عدد المجموعات للمتغير المستقل «' + x.name + '».' };
      else if (!p.paired) return { need: 'حدد في جزء «التصميم»: المجموعات مستقلة ولا القياسات مرتبطة.' };
      else if (g === 2) add(rel ? 'Wilcoxon للرتب المؤشَّرة' : 'Mann-Whitney U', 'المتغير التابع ترتيبي ومجموعتين ' + (rel ? 'مرتبطتين.' : 'مستقلتين.'), null, ['شكل التوزيع متشابه في المجموعتين لو هتفسّر الفرق كفرق في الوسيط']);
      else add(rel ? 'Friedman' : 'Kruskal-Wallis', 'المتغير التابع ترتيبي و' + g + ' مجموعات ' + (rel ? 'مرتبطة.' : 'مستقلة.'), null, ['لو الفرق دال: مقارنات بعدية مع تصحيح (Dunn أو Bonferroni)']);
    } else if (d.level === 'nominal') {
      if (x.level === 'scale') add((parseInt(d.groups, 10) || 2) > 2 ? 'الانحدار اللوجستي المتعدد الفئات' : 'الانحدار اللوجستي الثنائي', 'المتغير التابع فئوي والمتنبئ كمّي.', null, ['خطية اللوجيت', 'حجم عينة كفاية لكل فئة', 'التعدد الخطي لو فيه أكتر من متنبئ']);
      else add(rel ? 'اختبار McNemar' : 'مربع كاي للاستقلال', 'المتغيرين فئويين' + (rel ? ' والقياسات مرتبطة.' : '.'), rel ? null : 'اختبار فيشر الدقيق لو فيه خلايا تكرارها المتوقع أقل من 5', ['التكرار المتوقع في كل خلية 5 أو أكتر', 'استقلال المشاهدات']);
    }
    var extra = [];
    if (med) extra.push('عندك متغير وسيط: استخدم تحليل الوساطة بطريقة Bootstrapping (زي PROCESS نموذج 4)، ومتستنتجش سببية من بيانات ارتباطية.');
    if (mod) extra.push('عندك متغير معدِّل: اختبر التفاعل بتحليل التعديل (PROCESS نموذج 1)، ومركِز المتغيرات الكمّية قبل حساب التفاعل.');
    if (cov && d.level === 'scale') extra.push('عندك متغير ضابط: مع متغير مستقل فئوي استخدم ANCOVA، ومع متنبئات كمّية دخّله في الانحدار.');
    return { recs: out, extra: extra };
  }
  function advise(p) {
    var r = recommend(p), head = '<div class="advice-head"><span class="tile-ic">' + ic('guide') + '</span><h3>مرشد الاختبار الإحصائي</h3></div>';
    if (!r) return '<div class="advice warn"' + arAttr() + '>' + head + '<p>اكتب متغير مستقل ومتغير تابع على الأقل في جزء <a href="#project/' + p.id + '/variables">المتغيرات</a>، وهنقترح الاختبار المناسب.</p></div>';
    if (r.need) return '<div class="advice warn"' + arAttr() + '>' + head + '<p>' + esc(r.need) + '</p></div>';
    return '<div class="advice"' + arAttr() + '>' + head + r.recs.map(function (x) {
      return '<div class="rec"><div class="rec-main"><p class="rec-test"><strong>' + esc(x.test) + '</strong></p><p class="small">ليه: ' + esc(x.why) + '</p>' + (x.alt ? '<p class="small">لو الافتراضات مش متحققة: ' + esc(x.alt) + '</p>' : '') + '</div><div class="rec-checks"><p class="small rec-sub">افحص قبل ما تحلل:</p><ul class="small checks">' + x.check.map(function (c) { return '<li>' + ic('clock') + '<span>' + esc(c) + '</span></li>'; }).join('') + '</ul></div></div>';
    }).join('') + r.extra.map(function (e) { return '<p class="small extra">' + esc(e) + '</p>'; }).join('') +
      '<p class="small muted advice-note">الاقتراح ده مبني على أول متغير تابع وأول متغير مستقل ومستوى قياسهم زي ما كتبتهم. راجعه مع مشرفك، واكتب حجم الأثر وفترة الثقة مع أي نتيجة.</p><p><a class="btn" href="' + LABS.stats + '">' + ic('stats') + 'نفّذه في معمل الإحصاء</a></p></div>';
  }

  function printable(p) {
    var h = '<h1>' + esc(p.title || T('p.untitled')) + '</h1><p class="muted small">' + T('pj.edited', { d: fmtDate(p.updated) }) + '</p>';
    h += '<div class="card"><h2>التصميم</h2><p>' + esc(p.design || '—') + '</p><p>' + esc((p.d || {}).dnote || '') + '</p></div>';
    h += '<div class="card"><h2>المتغيرات</h2><ul>' + (p.vars || []).map(function (v) { return '<li>' + esc(v.name) + ' — ' + esc(label(ROLE_V, v.role)) + '، ' + esc(label(LEVEL_V, v.level)) + (v.tool ? '، بيتقاس بـ' + esc(v.tool) : '') + '</li>'; }).join('') + '</ul></div>';
    STEPS.forEach(function (s) { if (!TEXT[s[0]]) return; h += '<div class="card"><h2>' + esc(stepName(s[0])) + '</h2>' + TEXT[s[0]].map(function (f) { return '<h3>' + esc(T('f.' + f[0])) + '</h3><p>' + esc((p.d || {})[f[0]] || '—').replace(/\n/g, '<br>') + '</p>'; }).join('') + '</div>'; });
    main.innerHTML = '<p class="row"><a class="btn" href="#project/' + p.id + '">' + esc(T('pj.back.print')) + '</a></p><div class="printout">' + h + advise(p) + '</div>';
    setTimeout(function () { window.print(); }, 150);
  }
  function label(list, v) { for (var i = 0; i < list.length; i++) if (list[i][0] === v) return list[i][1]; return ''; }
  /* ---------- family: guardian consent + children ---------- */
  var GRADES = ['أولى ابتدائي', 'تانية ابتدائي', 'تالتة ابتدائي', 'رابعة ابتدائي', 'خامسة ابتدائي', 'سادسة ابتدائي'];
  function gradeName(g) { return I.has('gr.' + g) ? T('gr.' + g) : g; }
  V.family = function () {
    var h = '<header class="head"><h1>' + esc(T(S.role === 'specialist' ? 'k.title.s' : 'k.title.p')) + '</h1></header>';
    if (S.kids.length) h += '<div class="kids">' + S.kids.map(function (k) {
      var g = growth(k);
      return '<article class="kid-card' + (g ? ' has-rings' : '') + '">' + wannous('', 'kid-av') + '<div class="kid-card-b"><h2 dir="auto">' + esc(k.child) + '</h2><p class="kid-meta"><span class="num">' + esc(k.age) + '</span> ' + esc(T('fam.years')) + ' — ' + esc(gradeName(k.grade)) + '</p><p class="small kid-consent">' + T('fam.consent', { g: esc(k.guardian), d: fmtDate(k.date) }) + '</p>' +
        '<p class="row"><a class="btn primary" href="#kids">' + esc(T('k.open')) + '</a><a class="btn" href="#cases/parent/' + esc(k.id) + '">' + esc(T('fam.tell', { c: k.child })) + '</a></p></div>' + (g ? '<div class="kid-card-rings"><h3 class="mini-h">' + esc(T('fam.growth')) + '</h3>' + g + '<p class="small muted">' + esc(T('gr.note')) + '</p></div>' : '') + '</article>';
    }).join('') + '</div>';
    h += '<div class="sec"><h2>' + esc(T('fam.reg')) + '</h2></div><form class="card form" id="kf" novalidate>' +
      '<p class="notice">' + esc(T('fam.notice')) + '</p><div class="two">' +
      '<div class="fld">' + field('k-guardian', T('fam.guardian'), '') + '</div><div class="fld">' + field('k-child', T('fam.child'), '') + '</div>' +
      '<div class="fld">' + field('k-age', T('fam.age'), '', T('fam.age.h'), 'number') + '</div><div class="fld">' + sel('k-grade', T('fam.grade'), GRADES.map(function (g) { return [g, gradeName(g)]; }), '') + '</div></div>' +
      '<label class="check" for="k-ok"><input type="checkbox" id="k-ok"><span>' + esc(T('fam.ok')) + '</span></label>' +
      '<p id="k-err" class="small err" role="alert"></p><p class="form-end"><button class="btn primary" type="submit">' + esc(T('fam.submit')) + '</button></p></form>';
    main.innerHTML = h;
    var err = $('#k-err');
    $('#kf').addEventListener('submit', function (e) {
      e.preventDefault();
      var g = $('#k-guardian').value.trim(), c = $('#k-child').value.trim(), a = parseInt($('#k-age').value, 10), gr = $('#k-grade').value, ok = $('#k-ok').checked;
      var m = !g ? T('fam.e.guardian') : !c ? T('fam.e.child') : !(a >= 5 && a <= 13) ? T('fam.e.age') : !gr ? T('fam.e.grade') : !ok ? T('fam.e.ok') : '';
      if (m) { err.textContent = m; return; }
      S.kids.push({ id: uid(), guardian: g, child: c, age: a, grade: gr, date: today(), consent: 'v1' });
      save(); V.family(); toast(T('t.registered'));
    });
    var w = who();
    if (w.mode === 'on' && w.signedIn && (w.role === 'parent' || w.role === 'specialist')) loadMod('account', function (ok) { if (ok && window.HubAccountUI && (location.hash || '').slice(1).split('/')[0] === 'family') window.HubAccountUI.family(main); });
  };

  /* ---------- router ---------- */
  function route() {
    var parts = (location.hash || '#home').slice(1).split('/'), r = parts[0];
    if (!V[r] && !MODS[r]) r = 'home';
    if (window.HubMotion) window.HubMotion.stop();
    touch.after = null;
    document.body.classList.remove('is-intro');
    document.body.classList.toggle('on-assistant', r === 'assistant' || r === 'kids' || r === 'account' || r === 'admin');
    document.body.classList.toggle('on-kids', r === 'kids');
    document.body.setAttribute('data-route', r);
    arabicOnly(false);
    if (!can(location.hash || '#home')) V.blocked(accessKey(location.hash));
    else if (MODS[r]) modView(r, parts[1], parts[2]); else V[r](parts[1], parts[2]);
    drawNav(r === 'project' ? 'projects' : r);
    document.title = T('doc.title');
    if (route.ready) { main.focus({ preventScroll: true }); window.scrollTo(0, 0); }
    route.ready = true;
    stage(r);
  }
  /* After a render: hand each marked element its place in the entrance sequence, and count numbers up. */
  function stage(r) {
    $$('[data-d]', main).forEach(function (el) { el.style.animationDelay = el.getAttribute('data-d') + 'ms'; });
    if (window.HubMotion) window.HubMotion.after(main, r);
  }
  /* Route changes cross-fade through the View Transitions API where it exists; otherwise they are instant. */
  var ORDER = ['home', 'projects', 'project', 'profile', 'family', 'theories', 'kids', 'decide', 'explore', 'exams', 'schools', 'assistant', 'labs', 'role', 'account', 'admin'];
  function rank(hash) { var a = (hash || '#home').slice(1).split('/'), i = ORDER.indexOf(a[0]); if (i < 0) i = 0; if (a[0] === 'project') i += (STEPS.map(function (x) { return x[0]; }).indexOf(a[2]) + 2) / 100; return i; }
  var lastRank = rank(location.hash);
  function go() {
    var nr = rank(location.hash); document.documentElement.setAttribute('data-dir', nr >= lastRank ? 'fwd' : 'back'); lastRank = nr;
    if (route.ready && document.startViewTransition && !calm()) { try { var vt = document.startViewTransition(route), quiet = function () {}; vt.ready.catch(quiet); vt.finished.catch(quiet); vt.updateCallbackDone.catch(quiet); return; } catch (e) {} }
    route();
  }
  /* What a section file may use. Section data lives under S.mods[name] and is saved with the rest. */
  window.Hub = {
    register: function (name, fn) { if (MODS[name]) MOD_VIEWS[name] = fn; },
    data: function (name) { if (!S.mods || typeof S.mods !== 'object') S.mods = {}; if (!S.mods[name]) S.mods[name] = {}; return S.mods[name]; },
    state: function () { return S; }, save: save, esc: esc, $: $, $$: $$, toast: toast, ic: ic, field: field, sel: sel, opts: opts,
    loadMod: loadMod, uid: uid, today: today, plural: plural, calm: calm, labs: LABS, go: function (hash) { location.hash = hash; },
    can: can, who: who, roles: ROLES, adminRoles: ADMIN_ROLES, fmtDate: fmtDate, ACCESS: ACCESS,
    /* a section that is translated screen by screen calls arabicOnly(false) on a screen that follows the interface language */
    arabicOnly: arabicOnly,
    /* language: t(key, vars), tn(key, n), lang() = 'ar' | 'eg' | 'en', rtl() */
    t: T, tn: TN, lang: I.lang, rtl: I.rtl, i18n: I,
    /* brand drawings and shared charts (hub/charts.js) */
    waw: waw, wannous: wannous, charts: window.HubCharts, growth: growth, brand: { latin: BRAND, arabic: BRAND_AR }
  };
  /* Accounts (hub/accounts.js): sign-in state, cloud copy, links. Absent or inactive, the hub runs on this device only. */
  var lastWho = '';
  function whoKey() { var w = who(); return [w.mode, w.signedIn, w.uid, w.role, w.admin, w.incomplete, w.verified, (w.roles || []).join()].join('|'); }
  function editing() { var a = document.activeElement; return !!(a && main.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); }
  if (window.HubAccounts) window.HubAccounts.init({
    state: function () { return S; }, persist: persist, toast: toast, loadMod: loadMod,
    changed: function () { var k = whoKey(); if (k === lastWho) { drawAcct(); return; } lastWho = k; if (route.ready) route(); },
    refresh: function (force) { if (force || !editing()) route(); else drawAcct(); },
    sync: function () { drawAcct(); }
  });
  lastWho = whoKey();
  /* Floating launcher: opens the assistant as a panel over the current page. Its mark is the «و». */
  (function () {
    var fab = document.createElement('button');
    fab.type = 'button'; fab.className = 'assist-fab'; fab.setAttribute('aria-label', T('assist.open'));
    fab.innerHTML = waw('fab-waw') + '<span>' + esc(T('assist.fab')) + '</span>';
    fab.addEventListener('click', function () {
      loadMod('assistant', function (ok) {
        if (ok && window.HubAssistant && window.HubAssistant.open) window.HubAssistant.open({ context: { label: document.title, route: (location.hash || '#home').slice(1) } });
        else location.hash = '#assistant';
      });
    });
    document.body.appendChild(fab);
  })();
  /* Contact the owner on WhatsApp. Hidden on the intro and on the children's screens. */
  var WA_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.4a9.6 9.6 0 0 0-8.2 14.6L2.4 21.6l4.8-1.3A9.6 9.6 0 1 0 12 2.4z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M8.7 7.3c.3-.5.6-.6.9-.6h.6c.2 0 .5.1.6.4l.9 2.1c.1.3 0 .5-.1.7l-.6.7c-.2.2-.2.4-.1.6.5.9 1.2 1.7 2 2.3.5.4 1.1.7 1.6.9.2.1.4.1.6-.1l.8-.9c.2-.2.4-.3.7-.2l2 .9c.3.1.5.4.4.7-.1.9-.5 1.6-1.3 2-.7.3-1.6.4-3-.1-1.7-.6-3.3-1.9-4.4-3.4-.8-1.1-1.4-2.4-1.4-3.6 0-.7.3-1.3.7-1.8z" fill="currentColor"/></svg>';
  (function () {
    var wa = document.createElement('button');
    wa.type = 'button'; wa.className = 'wa-fab'; wa.setAttribute('aria-label', T('wa.fab')); wa.title = T('wa.fab');
    wa.addEventListener('click', openWhatsApp);
    wa.innerHTML = WA_ICON;
    document.body.appendChild(wa);
    Array.prototype.forEach.call(document.querySelectorAll('[data-wa]'), function (b) { b.insertAdjacentHTML('afterbegin', WA_ICON); b.addEventListener('click', openWhatsApp); });
  })();
  window.addEventListener('hashchange', go);
  route();
  setTimeout(function () { document.documentElement.classList.remove('boot'); }, 1800);
})();
