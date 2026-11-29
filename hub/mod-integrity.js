/* «فحص قبل التسليم»: a self-check a researcher runs on their own document before submitting it.
   Not an accusation tool: every result is a note worth reviewing, with where, what we saw, how sure and why,
   innocent explanations and a suggested action. No combined score, no verdict, no AI-writing detector.
   Files are read inside the browser and never uploaded; the only outside request is OpenAlex, on request.
   Routes: #integrity, #integrity/doc, #integrity/m/<text|file|refs|stats|sim>, #integrity/auth[/diff|notes|disclose],
   #integrity/report/<summary|module>, #integrity/bench, and the two screens drawn by data/integrity-ui2.js:
   #integrity/fake[/data|/refs] («كاشف التزييف») and #integrity/orig (originality pre-check). Logic lives in data/integrity-*.js. */
(function () {
  'use strict';
  var H = window.Hub, esc = H.esc, $ = H.$, $$ = H.$$, I = null;
  var DEPS = ['data/integrity-core.js', 'data/integrity-text.js', 'data/integrity-docx.js', 'data/integrity-pdf.js', 'data/integrity-refs.js', 'data/integrity-stats.js', 'data/integrity-orig.js', 'data/integrity-sim.js', 'data/integrity-auth.js', 'data/integrity-i18n.js', 'data/integrity-ui2.js'];
  var ORDER = ['text', 'file', 'refs', 'stats', 'sim'];
  var LOOK = { text: 'violet', file: 'coral', refs: 'sun', stats: 'mint', sim: 'lilac' };
  var SAY = {
    text: 'حروف مش بتبان بتقسم الكلمات، علامات اتجاه، حروف عربية بأشكال العرض أو فارسية، تطويل كتير، وحروف كيريلية أو يونانية جوه كلمات إنجليزية.',
    file: 'نص مخفي أو أبيض على أبيض أو صغير جدًا، تعديلات متتبَّعة وتعليقات لسه في الملف، حقول وكائنات مضمّنة، واسم المؤلف في خصائص الملف.',
    refs: 'كل استشهاد له مرجع، وكل مرجع له استشهاد، والسنين متطابقة، والمرجع موجود فعلاً في فهرس مفتوح بنفس بياناته.',
    stats: 'قيمة p متسقة مع الإحصائي ودرجات الحرية، المتوسطات ممكنة مع العينة، النسب صح، وأحجام الأثر متسقة.',
    sim: 'مقاطع متطابقة بينك وبين ملفات إنت ترفعها، ومعاها هل هي بين علامات تنصيص وموثّقة.'
  };
  var SHORT = { text: 'الحروف', file: 'الملف', refs: 'المراجع', stats: 'الأرقام', sim: 'التشابه' };
  var LIMIT = { docx: 60e6, pdf: 80e6, txt: 10e6 };
  var NOTE = 'ده مش دليل، ومينفعش يتبني عليه قرار تأديبي.';
  var LOCAL = 'الملف بيتقري جوه المتصفح على جهازك، ومش بيترفع لأي سيرفر.';

  /* ---------- loading ---------- */
  var loading = null;
  function script(src, type) {
    return new Promise(function (res) { var s = document.createElement('script'); if (type) s.type = type; s.src = src; s.async = false; s.onload = function () { res(true); }; s.onerror = function () { res(false); }; document.head.appendChild(s); });
  }
  function deps() {
    if (I) return Promise.resolve(true);
    if (!loading) loading = DEPS.reduce(function (p, src) { return p.then(function (ok) { return ok && script(src); }); }, Promise.resolve(true)).then(function (ok) { I = ok && window.HubIntegrity && window.HubIntegrity.auth ? window.HubIntegrity : null; return !!I; });
    return loading;
  }
  var fflateP = null, pdfP = null;
  function needFflate() { if (window.fflate) return Promise.resolve(window.fflate); if (!fflateP) fflateP = script('vendor-integrity/fflate.min.js').then(function () { if (!window.fflate) { fflateP = null; throw code('noscript'); } return window.fflate; }); return fflateP; }
  var fakeP = null;
  function needFake() { if (I.fake) return Promise.resolve(true); if (!fakeP) fakeP = script('data/integrity-fake.js').then(function (ok) { if (!ok || !I.fake) { fakeP = null; return false; } return true; }); return fakeP; }
  function needPdf() { if (window.HubPdfjs) return Promise.resolve(window.HubPdfjs); if (!pdfP) pdfP = script('data/integrity-pdfboot.js', 'module').then(function () { if (!window.HubPdfjs) { pdfP = null; throw code('noscript'); } return window.HubPdfjs; }); return pdfP; }
  function code(c) { var e = new Error(c); e.code = c; return e; }

  /* ---------- storage: small settings in the hub store, documents and snapshots in IndexedDB (localStorage if not) ---------- */
  function D() {
    var d = H.data('integrity');
    if (d.v !== 1) d.v = 1;
    if (!d.rev || typeof d.rev !== 'object') d.rev = {};
    if (!d.opt || typeof d.opt !== 'object') d.opt = { projects: false, alpha: 0.05 };
    if (!d.disc || typeof d.disc !== 'object') d.disc = { none: false, tools: [{ name: '', version: '' }], tasks: [], other: '', sections: '', sectionsEn: '', checker: 'self', checkerText: '' };
    if (!d.items || typeof d.items !== 'object') d.items = {};
    return d;
  }
  var DB = (function () {
    var dbp = null, NAME = 'osmo-integrity', STORES = ['docs', 'snaps', 'notes', 'oa'];
    function open() {
      if (dbp) return dbp;
      dbp = new Promise(function (res) {
        try {
          if (!window.indexedDB) return res(null);
          var rq = indexedDB.open(NAME, 1);
          rq.onupgradeneeded = function () { STORES.forEach(function (s) { if (!rq.result.objectStoreNames.contains(s)) rq.result.createObjectStore(s); }); };
          rq.onsuccess = function () { res(rq.result); }; rq.onerror = function () { res(null); }; rq.onblocked = function () { res(null); };
        } catch (e) { res(null); }
      });
      return dbp;
    }
    function lsMap(s) { try { return JSON.parse(localStorage.getItem('hub-integrity-' + s) || '{}') || {}; } catch (e) { return {}; } }
    function lsSave(s, m) { try { localStorage.setItem('hub-integrity-' + s, JSON.stringify(m)); return true; } catch (e) { return false; } }
    function req(s, mode, fn) {
      return open().then(function (db) {
        if (!db) return fn(null);
        return new Promise(function (res) {
          try { var t = db.transaction(s, mode), r = fn(t.objectStore(s)); t.oncomplete = function () { res(r && 'result' in r ? r.result : true); }; t.onerror = t.onabort = function () { res(undefined); }; }
          catch (e) { res(undefined); }
        });
      });
    }
    return {
      mode: function () { return open().then(function (db) { return db ? 'idb' : 'local'; }); },
      get: function (s, k) { return req(s, 'readonly', function (st) { return st ? st.get(k) : { result: lsMap(s)[k] }; }); },
      put: function (s, k, v) { return req(s, 'readwrite', function (st) { if (st) return st.put(v, k); var m = lsMap(s); m[k] = v; return { result: lsSave(s, m) }; }); },
      del: function (s, k) { return req(s, 'readwrite', function (st) { if (st) return st.delete(k); var m = lsMap(s); delete m[k]; return { result: lsSave(s, m) }; }); },
      all: function (s) {
        return open().then(function (db) {
          if (!db) { var m = lsMap(s); return Object.keys(m).map(function (k) { return m[k]; }); }
          return new Promise(function (res) { try { var r = db.transaction(s, 'readonly').objectStore(s).getAll(); r.onsuccess = function () { res(r.result || []); }; r.onerror = function () { res([]); }; } catch (e) { res([]); } });
        });
      }
    };
  })();

  /* ---------- session ---------- */
  var ses = { doc: null, rec: null, res: {}, st: null, M: null, V: {}, vr: { on: false, n: 0, of: 0, err: '' }, sources: [], sim: null, restored: false, filter: 'all' };
  function rev() { var d = D(); return ses.doc ? (d.rev[ses.doc.key] = d.rev[ses.doc.key] || {}) : {}; }
  function setDoc(rec) {
    ses.rec = rec;
    ses.doc = I.core.makeDoc({ name: rec.name, kind: rec.kind, paras: rec.paras, meta: rec.meta || {}, pages: rec.pages || 0 });
    ses.V = rec.V || {}; ses.sources = []; ses.sim = null; ses.vr = { on: false, n: 0, of: 0, err: '' };
    runAll();
  }
  function runAll() {
    var d = ses.doc, opt = D().opt;
    ses.res.text = { ran: true, findings: I.text.scan(d) };
    ses.res.file = { ran: d.kind === 'docx' || d.kind === 'pdf', findings: (ses.rec.fileF || []) };
    ses.st = I.stats.scan(d, { alpha: opt.alpha || 0.05, items: D().items[d.key] || {} });
    ses.res.stats = { ran: true, findings: ses.st.findings };
    ses.M = I.refs.match(d);
    ses.res.refs = { ran: true, findings: I.refs.findings(d, ses.M).concat(I.refs.verifyFindings(d, ses.M, ses.V)) };
    ses.res.sim = ses.sim ? { ran: true, findings: ses.sim.findings } : { ran: false, findings: [] };
  }
  function saveRec() { if (ses.rec) { ses.rec.V = ses.V; DB.put('docs', 'current', ses.rec); } }
  function restore() {
    if (ses.doc || ses.restored) return Promise.resolve(!!ses.doc);
    ses.restored = true;
    return DB.get('docs', 'current').then(function (rec) { if (rec && rec.v === 1 && Array.isArray(rec.paras)) { try { setDoc(rec); } catch (e) { ses.doc = null; } } return !!ses.doc; });
  }

  /* ---------- small helpers ---------- */
  var IC = {
    up: '<path d="M10 13.5V3.5M6 7.5l4-4 4 4M3.5 13v3.5h13V13"/>',
    paste: '<rect x="4.5" y="4" width="11" height="13" rx="1.6"/><path d="M7.5 4V2.8h5V4M7.5 9h5M7.5 12h3.5"/>',
    lock: '<rect x="4" y="8.5" width="12" height="8.5" rx="1.8"/><path d="M6.8 8.5V6.2a3.2 3.2 0 0 1 6.4 0v2.3"/>',
    flag: '<path d="M5 17.5V3M5 3.8h9.5l-2 3.4 2 3.4H5"/>',
    x: '<path d="m5.5 5.5 9 9M14.5 5.5l-9 9"/>',
    note: '<path d="M4 16l.8-3.3L13.5 4 16 6.5l-8.7 8.7zM11.8 5.7l2.5 2.5"/>',
    star: '<path class="fill" d="M10 1.5Q11.3 8.7 18.5 10 11.3 11.3 10 18.5 8.7 11.3 1.5 10 8.7 8.7 10 1.5Z"/>',
    link: '<path d="M8.5 11.5a3 3 0 0 0 4.2 0l2.8-2.8a3 3 0 0 0-4.2-4.2l-1 1M11.5 8.5a3 3 0 0 0-4.2 0l-2.8 2.8a3 3 0 0 0 4.2 4.2l1-1"/>',
    copy: '<rect x="6.5" y="6.5" width="10" height="10" rx="1.6"/><path d="M13.5 6.5V4.8a1.3 1.3 0 0 0-1.3-1.3H4.8a1.3 1.3 0 0 0-1.3 1.3v7.4a1.3 1.3 0 0 0 1.3 1.3h1.7"/>',
    redo: '<path d="M15.5 9.5a5.5 5.5 0 1 1-1.6-3.9M15.5 3.5v3.5H12"/>'
  };
  function ic(n) { return IC[n] ? '<svg class="ic" viewBox="0 0 20 20" aria-hidden="true" focusable="false">' + IC[n] + '</svg>' : H.ic(n); }
  function pl(n, one, two, few, many) { return H.plural(n, one, two, few, many); }
  function nf(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function when(iso) { var t = new Date(iso); if (isNaN(t)) return esc(iso || ''); return '<bdi class="num" dir="ltr">' + pad(t.getDate()) + '/' + pad(t.getMonth() + 1) + '/' + t.getFullYear() + ' ' + pad(t.getHours()) + ':' + pad(t.getMinutes()) + '</bdi>'; }
  var TOKNAMES = null;
  /* escape, then show named invisible characters as small tokens */
  function vis(s) {
    if (!TOKNAMES) { var n = Object.keys(I.core.NAMES).map(function (k) { return I.core.NAMES[k]; }).concat(['TAG', 'CTRL', 'PUA']); TOKNAMES = new RegExp('\\[(?:' + n.map(function (x) { return x.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'); }).sort(function (a, b) { return b.length - a.length; }).join('|') + '|CYR \\S|GRK \\S)\\]', 'g'); }
    return esc(s).replace(TOKNAMES, function (m) { return '<bdi class="minteg-tok" dir="ltr">' + m + '</bdi>'; });
  }
  /* Our own sentences mix Arabic with statistics and codes; keep each Latin or numeric island in its own direction. */
  var ISLAND = /((?:[A-Za-z0-9'’-]*\[(?:CYR|GRK) [^\]]\])+[A-Za-z0-9'’-]*)|(\[[^\]\n]{1,14}\])|(U\+[0-9A-Fa-f]{4,6})|([A-Za-zχηωφα][A-Za-z0-9χηωφα²'’.,،:;&()=<>≈≤≥+\-–/ ]*[A-Za-z0-9χηωφα².)%]|[A-Za-zχηωφα]|[=<>≈≤≥]\s*[-−]?\d*\.?\d+%?|[-−+]?\d*\.\d+%?|\d+(?:[.:/]\d+)*%?)/g;
  function rich(s) {
    s = String(s == null ? '' : s); var out = '', at = 0, m; ISLAND.lastIndex = 0;
    while ((m = ISLAND.exec(s))) {
      out += esc(s.slice(at, m.index));
      if (m[1]) out += '<bdi dir="ltr">' + vis(m[1]) + '</bdi>';
      else if (m[2]) out += vis(m[2]);
      else out += '<bdi dir="ltr">' + esc(m[3] || m[4]) + '</bdi>';
      at = m.index + m[0].length;
    }
    return out + esc(s.slice(at));
  }
  function fcount(n) { return n === 1 ? 'ملاحظة واحدة' : n === 2 ? 'ملاحظتين' : n <= 10 ? n + ' ملاحظات' : n + ' ملاحظة'; }
  function note() { return '<p class="minteg-note" role="note">' + ic('flag') + '<span>' + NOTE + '</span></p>'; }
  function crumb(href, label) { return '<p class="crumb"><a href="' + href + '">' + H.ic('back') + esc(label) + '</a></p>'; }
  function confMeter(c) { var n = { high: 3, mid: 2, low: 1 }[c] || 1; return '<span class="minteg-meter" aria-hidden="true">' + [1, 2, 3].map(function (i) { return '<i' + (i <= n ? ' class="on"' : '') + '></i>'; }).join('') + '</span>'; }
  function download(name, text, mime) {
    var u = URL.createObjectURL(new Blob([text], { type: mime })), a = document.createElement('a');
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 2000);
  }
  function copy(text, btn) {
    function done() { H.toast('اتنسخ'); if (btn) btn.focus(); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    function fallback() { var t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.className = 'minteg-offscreen'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) { H.toast('مقدرناش ننسخ. ظلّل النص وانسخه بإيدك.'); } t.remove(); }
  }

  /* ---------- art: each check gets a drawing that says what it does ---------- */
  var ART = {
    text: '<svg viewBox="0 0 120 80" aria-hidden="true"><g fill="currentColor"><rect x="8" y="12" width="44" height="9" rx="4.5" opacity=".45"/><rect x="58" y="12" width="54" height="9" rx="4.5" opacity=".45"/><rect x="8" y="35" width="34" height="13" rx="6.5"/><rect x="76" y="35" width="36" height="13" rx="6.5"/><rect x="8" y="61" width="62" height="9" rx="4.5" opacity=".45"/><rect x="76" y="61" width="36" height="9" rx="4.5" opacity=".45"/></g><rect x="46" y="29" width="26" height="25" rx="6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="3.5 3"/><path d="M59 32.5q1.5 7.5 8.5 9-7 1.5-8.5 9-1.5-7.5-8.5-9 7-1.5 8.5-9z" fill="currentColor"/></svg>',
    file: '<svg viewBox="0 0 120 80" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M30 8h36l16 16v48H30z"/><path d="M66 8v16h16"/><path d="M40 36h32M40 46h18M40 56h28"/></g><path d="M62 46h14" stroke="currentColor" stroke-width="3" stroke-dasharray="2 5" stroke-linecap="round"/><circle cx="88" cy="56" r="11" fill="none" stroke="currentColor" stroke-width="3"/><path d="m96 64 10 10" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>',
    refs: '<svg viewBox="0 0 120 80" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="12" y="14" width="40" height="28" rx="5"/><rect x="68" y="38" width="40" height="28" rx="5"/><path d="M20 24h22M20 32h14M76 48h22M76 56h14"/><path d="M52 28c14 0 6 24 16 24" stroke-dasharray="3 5"/></g><path d="m82 18 5 5 10-10" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    stats: '<svg viewBox="0 0 120 80" aria-hidden="true"><path d="M8 66h104" stroke="currentColor" stroke-width="2.4" opacity=".5"/><path d="M10 64c18 0 22-50 50-50s32 50 50 50" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><path d="M88 64V40" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M98 30m0-8q1.2 6.8 8 8-6.8 1.2-8 8-1.2-6.8-8-8 6.8-1.2 8-8z" fill="currentColor"/></svg>',
    sim: '<svg viewBox="0 0 120 80" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M18 10h40v58H18z"/><path d="M62 16h40v58H62z" opacity=".6"/><path d="M26 22h24M26 30h18M70 28h24M70 36h18"/></g><rect x="24" y="40" width="74" height="9" rx="3" fill="currentColor" opacity=".9"/><path d="M26 58h20M70 58h22" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
    auth: '<svg viewBox="0 0 120 120" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.6"><circle cx="60" cy="60" r="12"/><circle cx="60" cy="60" r="24" opacity=".85"/><circle cx="60" cy="60" r="36" opacity=".65"/><circle cx="60" cy="60" r="48" stroke-dasharray="3 6" opacity=".55"/></g><path d="M60 8m0-7q1.3 5.7 7 7-5.7 1.3-7 7-1.3-5.7-7-7 5.7-1.3 7-7z" fill="currentColor"/></svg>'
  };

  /* ---------- shell ---------- */
  function shell(cls, inner) { return '<div class="minteg ' + cls + (H.calm() ? ' minteg-calm' : '') + '" data-at="' + esc(location.hash || '#integrity') + '">' + inner + '</div>'; }
  function status(main, msg) { var s = $('#mi-status', main); if (s) { s.hidden = !msg; s.textContent = msg || ''; } }

  /* ================= home ================= */
  function home(main) {
    var has = !!ses.doc, d = ses.doc;
    var counts = {}; if (has) ORDER.forEach(function (m) { counts[m] = ses.res[m] ? ses.res[m].findings.length : 0; });
    var cur = has ? '<section class="minteg-cur" aria-labelledby="mi-cur-h"><div class="minteg-cur-art">' + ART.file + '</div><div class="minteg-cur-body"><p class="minteg-kicker">الملف اللي بتفحصه دلوقتي</p><h2 id="mi-cur-h"><bdi>' + esc(d.name) + '</bdi></h2>' +
      '<p class="muted small">' + kindLabel(d.kind) + ' · <span class="num">' + nf(d.words) + '</span> كلمة · <span class="num">' + d.paras.length + '</span> فقرة' + (ses.rec.at ? ' · اتفحص ' + when(ses.rec.at) : '') + '</p></div>' +
      '<div class="minteg-cur-end"><a class="btn primary big" href="#integrity/doc" data-magnet>افتح النتايج</a><button class="btn ghost" type="button" id="mi-forget">' + H.ic('trash') + 'امسحه من الجهاز</button></div></section>' : '';
    main.innerHTML = shell('minteg-home',
      '<header class="head minteg-head"><p class="minteg-eyebrow">فحص قبل التسليم</p><h1 class="mega" data-reveal="words">راجع شغلك <em>بعينك</em> قبل ما حد تاني يراجعه</h1>' +
      '<p class="lead">فحص ذاتي لملفك إنت، قبل ما تسلّمه: حروف وتنسيق مش باينين، المراجع والاستشهادات، الأرقام الإحصائية، والتشابه مع ملفات إنت اللي بتختارها. كل نتيجة «ملاحظة تستحق المراجعة» ومعاها مكانها وسببها وتفسيرها البريء.</p></header>' +
      cur +
      '<section class="minteg-intake' + (has ? ' is-quiet' : '') + '" aria-labelledby="mi-in-h"><div class="minteg-intake-main">' +
        '<h2 id="mi-in-h">' + (has ? 'افحص ملف تاني' : 'ابدأ بملفك') + '</h2>' +
        '<input type="file" id="mi-file" class="minteg-offscreen" accept=".docx,.pdf,.txt,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document">' +
        '<label class="minteg-drop" for="mi-file" id="mi-drop"><span class="minteg-drop-ic">' + ic('up') + '</span><span class="minteg-drop-t">افتح ملف من جهازك</span><span class="minteg-drop-h">Word ‏(.docx) أو PDF أو نص (.txt)، أو اسحبه وحطه هنا</span></label>' +
        '<details class="minteg-paste" id="mi-paste"' + (has ? '' : '') + '><summary>' + ic('paste') + 'أو الصق النص بدل الملف</summary>' +
          '<label for="mi-ptext">النص<span class="hint">كل سطر بيتحسب فقرة. الفحص ده مش بيشوف تنسيق، فالنص الملصوق مش بيتفحص تنسيقه.</span></label><textarea id="mi-ptext" dir="auto" rows="8"></textarea>' +
          '<label for="mi-pname">اسم تفتكره بيه (اختياري)</label><input type="text" id="mi-pname" maxlength="80" placeholder="مثلاً: الفصل التاني، مسودة 3">' +
          '<p class="row minteg-gap"><button class="btn' + (has ? '' : ' primary') + '" type="button" id="mi-pgo">افحص النص</button></p></details>' +
        '<p class="minteg-status" id="mi-status" role="status" aria-live="polite" hidden></p><p class="err" id="mi-err" role="alert"></p>' +
      '</div><aside class="minteg-promise" aria-label="إزاي بنتعامل مع ملفك"><ul>' +
        '<li>' + ic('lock') + '<span><strong>على جهازك بس.</strong> ' + LOCAL + '</span></li>' +
        '<li>' + ic('link') + '<span><strong>حاجة واحدة بتطلع برّه، ولما تطلبها:</strong> عناوين المراجع أو الـ DOI بتاعها بتتبعت لفهرس OpenAlex المفتوح علشان نتأكد منها. نص بحثك نفسه مش بيتبعت.</span></li>' +
        '<li>' + ic('star') + '<span><strong>ملاحظات، مش أحكام.</strong> مفيش نسبة مجمّعة ولا لون أحمر وأخضر. كل فحص بنتيجته وطريقته وحدوده لوحده.</span></li>' +
      '</ul></aside></section>' + note() +
      '<section class="minteg-checks" aria-labelledby="mi-ch-h"><h2 id="mi-ch-h" class="minteg-sec">اللي بنفحصه</h2><ol class="minteg-bento" data-stagger="70">' +
        ORDER.map(function (m, i) {
          var M = I.core.MODS[m], c = has ? counts[m] : null, ran = has && ses.res[m].ran;
          var foot = !has ? '' : m === 'sim' && !ran ? 'لسه ما قارنتش بملفات' : m === 'file' && !ran ? 'مش متاح للنص الملصوق' : c ? fcount(c) + ' تستحق المراجعة' : 'مفيش ملاحظات في الفحص ده';
          return '<li class="minteg-ck minteg-ck-' + m + ' block ' + LOOK[m] + '">' + (has ? '<a class="minteg-ck-a" href="#integrity/m/' + m + '">' : '<div class="minteg-ck-a">') +
            '<span class="minteg-ck-n num">0' + (i + 1) + '</span><span class="minteg-ck-art">' + ART[m] + '</span><strong class="minteg-ck-t">' + esc(M.title) + '</strong>' +
            '<span class="minteg-ck-s">' + esc(SAY[m]) + '</span>' + (foot ? '<span class="minteg-ck-f">' + foot + '</span>' : '') + (has ? '</a>' : '</div>') + '</li>';
        }).join('') +
        '<li class="minteg-ck minteg-ck-auth"><a class="minteg-ck-a" href="#integrity/auth"><span class="minteg-ck-art">' + ART.auth + '</span><strong class="minteg-ck-t">سجل كتابتك والإفصاح</strong>' +
          '<span class="minteg-ck-s">احفظ نسخ حقيقية من شغلك بتواريخها، قارن بينها كلمة بكلمة، واكتب إفصاح جاهز عن الأدوات اللي استخدمتها.</span><span class="minteg-ck-f">افتح السجل</span></a></li>' +
      '</ol></section>' + I.ui2.homeCards() +
      '<section class="minteg-why" aria-labelledby="mi-why-h"><h2 id="mi-why-h">ليه مفيش هنا كاشف «مكتوب بالذكاء الاصطناعي»؟</h2>' +
        '<p>لأن الكواشف دي مش موثوقة: بتغلط في الاتجاهين، واتنشر إنها بتظلم اللي بيكتبوا بلغة مش لغتهم الأم أكتر من غيرهم، ومفيش كاشف منها اتثبتت دقته على النص العربي. رقم زي «70% ذكاء اصطناعي» ممكن يأذي باحث بريء من غير أي دليل. فبدل التخمين ده بنديك حاجتين تنفعك فعلاً: سجل لنسخ كتابتك بتواريخها الحقيقية تقدر تورّيه لمشرفك، ونص إفصاح جاهز بالعربي والإنجليزي عن الأدوات اللي استخدمتها وفي إيه.</p>' +
        '<p class="row"><a class="btn" href="#integrity/auth">افتح سجل الكتابة</a><a class="btn ghost" href="#integrity/auth/disclose">اكتب الإفصاح</a></p></section>' +
      '<p class="minteg-foot small muted"><a href="#integrity/bench">معمل القياس: إزاي الفحص ده بيتصرف على ملفات تجريبية معروفة الأخطاء</a></p>');
    bindIntake(main);
    var fg = $('#mi-forget', main);
    if (fg) fg.addEventListener('click', function () {
      if (!confirm('تمسح الملف الحالي ونتايجه من الجهاز؟ قراراتك على الملاحظات هتتمسح كمان.')) return;
      var k = ses.doc.key; delete D().rev[k]; delete D().items[k]; H.save();
      DB.del('docs', 'current').then(function () { ses.doc = null; ses.rec = null; ses.res = {}; H.toast('اتمسح'); home(main); });
    });
  }
  function kindLabel(k) { return { docx: 'ملف <bdi dir="ltr">Word</bdi>', pdf: 'ملف <bdi dir="ltr">PDF</bdi>', txt: 'ملف نص', paste: 'نص ملصوق' }[k] || esc(k); }

  var ERRS = {
    ole: 'ده ملف Word قديم (.doc) أو ملف محمي بكلمة سر. افتحه في Word واحفظه بصيغة .docx من غير كلمة سر، وجرّب تاني.',
    encrypted: 'الملف محمي بكلمة سر. احفظ نسخة من غير كلمة سر وجرّب تاني.',
    password: 'ملف الـ PDF محمي بكلمة سر. احفظ نسخة من غير كلمة سر وجرّب تاني.',
    notzip: 'الملف ده مش ملف Word سليم بصيغة .docx. لو اتغيّر اسمه بس، افتحه في Word واحفظه من جديد.',
    nodoc: 'الملف ده مش ملف Word سليم بصيغة .docx.',
    cap: 'الملف كبير أوي أو تركيبه غريب، فوقفنا قراءته علشان نحمي جهازك. جرّب تحفظه كـ PDF، أو الصق النص.',
    size: 'الملف كبير أوي على القراءة جوه المتصفح. جرّب تقسّمه أو الصق النص.',
    entries: 'الملف فيه أجزاء كتير جدًا بشكل مش طبيعي لملف Word، فوقفنا قراءته علشان نحمي جهازك.',
    zip64: 'الملف كبير أوي على القراءة جوه المتصفح.',
    method: 'الملف مضغوط بطريقة مش مدعومة. افتحه في Word واحفظه من جديد.',
    pdf: 'مقدرناش نقرا ملف الـ PDF ده. لو هو صور ممسوحة من غير نص، مش هنقدر نفحصه؛ جرّب ملف Word الأصلي.',
    noscript: 'أداة قراءة الملف ما اتحمّلتش. اتأكد من النت مرة واحدة وجرّب تاني، أو الصق النص.',
    type: 'الصيغ المدعومة: ‎.docx‎ و‎.pdf‎ و‎.txt‎، أو الصق النص.',
    empty: 'مفيش نص في الملف ده نقدر نقراه. لو صفحاته صور ممسوحة، الفحص مش هيقدر يشوف الكلام.'
  };
  function bindIntake(main) {
    var input = $('#mi-file', main), drop = $('#mi-drop', main), err = $('#mi-err', main);
    function fail(e) { status(main, ''); err.textContent = ERRS[e && e.code] || ERRS.pdf; }
    function take(file) {
      if (!file) return;
      err.textContent = '';
      var ext = (file.name.split('.').pop() || '').toLowerCase();
      if (!LIMIT[ext]) { err.textContent = ERRS.type; return; }
      if (file.size > LIMIT[ext]) { err.textContent = ERRS.size; return; }
      status(main, 'بنقرا «' + file.name + '» على جهازك…');
      file.arrayBuffer().then(function (buf) {
        var u8 = new Uint8Array(buf);
        if (ext === 'docx') return needFflate().then(function (ff) { return I.docx.read(u8, ff, file.name); });
        if (ext === 'pdf') return needPdf().then(function (lib) { status(main, 'بنقرا صفحات الـ PDF…'); return I.pdf.read(lib, u8, file.name); });
        return { doc: I.core.fromText(decodeText(u8), file.name, 'txt'), findings: [], info: null, meta: {} };
      }).then(function (r) {
        if (!r.doc.paras.length) throw code('empty');
        status(main, 'بنفحص…');
        return finish(r);
      }).catch(fail);
    }
    input.addEventListener('change', function () { take(input.files && input.files[0]); input.value = ''; });
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('is-over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('is-over'); }); });
    drop.addEventListener('drop', function (e) { take(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]); });
    $('#mi-pgo', main).addEventListener('click', function () {
      var t = $('#mi-ptext', main).value;
      if (t.replace(/\s/g, '').length < 20) { err.textContent = 'الصق نص أطول شوية (جملتين على الأقل) علشان الفحص يبقى له معنى.'; $('#mi-ptext', main).focus(); return; }
      err.textContent = '';
      finish({ doc: I.core.fromText(t, $('#mi-pname', main).value.trim() || 'نص ملصوق', 'paste'), findings: [], info: null, meta: {} });
    });
  }
  function decodeText(u8) {
    var t = new TextDecoder('utf-8').decode(u8), bad = (t.match(/�/g) || []).length;
    if (bad > 3) { try { var w = new TextDecoder('windows-1256').decode(u8); if (/[؀-ۿ]/.test(w)) return w; } catch (e) {} }
    return t.replace(/^﻿/, '');
  }
  function finish(r) {
    var d = r.doc;
    var rec = { v: 1, key: d.key, name: d.name, kind: d.kind, pages: d.pages || 0, meta: r.meta || d.meta || {}, info: r.info || null, fileF: r.findings || [], V: {}, at: new Date().toISOString(),
      paras: d.paras.map(function (p) { return { text: p.text, page: p.page, part: p.part, style: p.style }; }) };
    setDoc(rec); ses.restored = true;
    return DB.put('docs', 'current', rec).then(function () { H.go('#integrity/doc'); });
  }

  /* ================= results summary ================= */
  function coverage(m) {
    var d = ses.doc, r = ses.rec;
    if (m === 'text') return 'فحصنا ' + nf(d.chars) + ' حرف في ' + pl(d.paras.length, 'فقرة واحدة', 'فقرتين', 'فقرات', 'فقرة') + '. النص اللي جوه الصور مش بيتقري.';
    if (m === 'file') {
      if (d.kind === 'docx' && r.info) return 'قرينا تنسيق ملف Word: ' + r.info.paragraphs + ' فقرة، ' + r.info.tables + ' جدول، ' + r.info.boxes + ' مربع نص، والحواشي والتعليقات والخصائص. النص اللي جوه ' + pl(r.info.images, 'صورة واحدة', 'صورتين', 'صور', 'صورة') + ' مش بيتقري.';
      if (d.kind === 'pdf' && r.info) return 'قرينا ' + r.info.read + ' من ' + r.info.pages + ' صفحة: النص والتعليقات والخصائص وأوامر رسم الصفحة (لحد 150 صفحة). النص اللي جوه الصور مش بيتقري.' + (r.info.emptyPages ? ' ' + r.info.emptyPages + ' صفحة مفيهاش نص تقريبًا.' : '');
      return 'النص الملصوق أو ملف .txt مالوش تنسيق، فالفحص ده مش بيتطبق عليه. افتح ملف Word أو PDF علشان يتفحص.';
    }
    if (m === 'refs') {
      var M = ses.M, vn = Object.keys(ses.V).filter(function (k) { return ses.V[k] && ses.V[k].status !== 'error'; }).length;
      return 'لقينا ' + pl(M.refs.length, 'مرجع واحد', 'مرجعين', 'مراجع', 'مرجع') + ' في القايمة و' + pl(M.cites.length, 'استشهاد واحد', 'استشهادين', 'استشهادات', 'استشهاد') + ' (اسم وسنة) في النص.' + (M.numeric ? ' وفي كمان ' + pl(M.numeric, 'استشهاد رقمي واحد', 'استشهادين رقميين', 'استشهادات رقمية', 'استشهاد رقمي') + ' زي [1]، والأسلوب ده بنعدّه بس من غير مطابقة.' : '') + (vn ? ' اتحققنا من ' + pl(vn, 'مرجع واحد', 'مرجعين', 'مراجع', 'مرجع') + ' في OpenAlex.' : ' لسه متحققناش من المراجع في OpenAlex.');
    }
    if (m === 'stats') { var s = ses.st; return 'قرينا ' + pl(s.results.length, 'نتيجة اختبار واحدة', 'نتيجتين', 'نتايج اختبارات', 'نتيجة اختبار') + '، و' + pl(s.means.length, 'متوسط واحد', 'متوسطين', 'متوسطات', 'متوسط') + '، و' + pl(s.pcts.length, 'نسبة مئوية واحدة', 'نسبتين مئويتين', 'نسب مئوية', 'نسبة مئوية') + ' من الجمل. الجداول بنقرا نصها بس.'; }
    if (m === 'sim') {
      var n = ses.sim ? ses.sim.sources.filter(function (x) { return x.kind !== 'project'; }).length : 0, pj = ses.sim && ses.sim.sources.some(function (x) { return x.kind === 'project'; });
      var which = n === 1 ? 'بملف واحد رفعته' : n === 2 ? 'بملفين رفعتهم' : 'بـ ' + n + ' ' + (n <= 10 ? 'ملفات' : 'ملف') + ' رفعتها';
      if (!n && pj) which = 'بمشاريعك المحفوظة على المنصة';
      return ses.sim ? 'قارنّا ' + which + (n ? ' إنت بس' : ' بس') + (pj && n ? ' ومشاريعك المحفوظة' : '') + '، مش بالإنترنت ولا بقواعد الجامعات. الترجمة من لغة للغة وإعادة الصياغة بالمعنى مش متاحين في النسخة دي.' : 'لسه ما قارنتش بأي ملف. المقارنة بتبقى بس مع ملفات إنت ترفعها، مش بالإنترنت ولا بقواعد الجامعات.';
    }
    return '';
  }
  function tallyText(m) {
    var t = I.core.tally(ses.res[m].findings, rev()), parts = [];
    if (t.open) parts.push('<span class="num">' + t.open + '</span> مفتوحة');
    if (t.accept) parts.push('<span class="num">' + t.accept + '</span> هعدّلها');
    if (t.dismiss) parts.push('<span class="num">' + t.dismiss + '</span> مش مشكلة');
    if (t.escalate) parts.push('<span class="num">' + t.escalate + '</span> للمشرف');
    return parts.join(' · ');
  }
  function skyMap() {
    var d = ses.doc, P = Math.max(1, d.paras.length), W = 1000, lanes = ORDER.length, Hh = 50 + lanes * 40;
    var g = '<line class="minteg-sky-base" x1="20" x2="890" y1="' + (Hh - 18) + '" y2="' + (Hh - 18) + '"/>';
    var step = Math.max(1, Math.ceil(P / 240));
    for (var i = 0; i < P; i += step) g += '<circle class="minteg-sky-dot" cx="' + (890 - (i + 0.5) / P * 860).toFixed(1) + '" cy="' + (Hh - 18) + '" r="1.6"/>';
    ORDER.forEach(function (m, li) {
      var y = 28 + li * 40, fs = (ses.res[m] || { findings: [] }).findings, byP = {};
      g += '<text class="minteg-sky-lane" x="994" y="' + (y + 5) + '">' + SHORT[m] + '</text><line class="minteg-sky-line" x1="20" x2="890" y1="' + y + '" y2="' + y + '"/>';
      fs.forEach(function (f) { var p = f.loc && f.loc.p >= 0 ? f.loc.p : -1; if (p < 0) return; byP[p] = byP[p] || { n: 0, hi: 0 }; byP[p].n++; if (f.conf === 'high') byP[p].hi = 1; });
      Object.keys(byP).forEach(function (p) { var x = 890 - (+p + 0.5) / P * 860, s = Math.min(1.25, 0.55 + 0.18 * byP[p].n); var z = +(20 * s).toFixed(1); if (byP[p].hi) g += '<circle class="minteg-sky-halo" cx="' + x.toFixed(1) + '" cy="' + y + '" r="' + (z * 0.75).toFixed(1) + '"/>'; g += '<use href="#star4" class="minteg-sky-star s-' + m + (byP[p].hi ? ' hi' : '') + '" x="' + (x - z / 2).toFixed(1) + '" y="' + (y - z / 2).toFixed(1) + '" width="' + z + '" height="' + z + '"/>'; });
      var whole = fs.filter(function (f) { return !f.loc || f.loc.p == null || f.loc.p < 0; }).length;
      if (whole) g += '<circle class="minteg-sky-whole s-' + m + '" cx="914" cy="' + y + '" r="' + Math.min(9, 4 + whole) + '"/>';
    });
    return '<svg class="minteg-sky-svg" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="خريطة الملاحظات على فقرات الملف: كل نجمة ملاحظة في مكانها من أول الملف لآخره"><g>' + g + '</g></svg>';
  }
  function docView(main) {
    if (!ses.doc) return empty(main);
    var d = ses.doc, r = ses.rec, R = rev();
    var esc2 = []; ORDER.forEach(function (m) { ses.res[m].findings.forEach(function (f) { if (R[f.id] && R[f.id].s === 'escalate') esc2.push([m, f]); }); });
    main.innerHTML = shell('minteg-docv', crumb('#integrity', 'فحص قبل التسليم') +
      '<header class="head minteg-head"><p class="minteg-eyebrow">نتايج الفحص</p><h1 class="minteg-docname"><bdi>' + esc(d.name) + '</bdi></h1>' +
      '<p class="minteg-facts"><span>' + kindLabel(d.kind) + '</span><span><b class="num">' + nf(d.words) + '</b> كلمة</span><span><b class="num">' + d.paras.length + '</b> فقرة</span>' + (d.pages ? '<span><b class="num">' + d.pages + '</b> صفحة</span>' : '') + '<span>اتفحص ' + when(r.at) + '</span></p>' +
      '<p class="minteg-local">' + ic('lock') + LOCAL + '</p></header>' + note() +
      '<section class="minteg-sky sky-in" aria-labelledby="mi-sky-h"><div class="minteg-sky-head"><p class="sky-kicker">من أول الملف (يمين) لآخره (شمال)</p><h2 id="mi-sky-h">فين الملاحظات في ملفك</h2>' +
        '<p class="minteg-sky-lead">كل نجمة ملاحظة في فقرتها، والنجوم المضيئة ثقتها عالية. الدواير على الطرف ملاحظات على الملف كله. ده مش ترتيب ولا درجة.</p></div>' + skyMap() + '</section>' +
      '<section aria-labelledby="mi-mods-h"><h2 id="mi-mods-h" class="minteg-sec">كل فحص لوحده</h2><p class="muted minteg-sec-lead">النتايج مش بتتجمع في رقم واحد: كل فحص ليه طريقته وحدوده.</p><ol class="minteg-ledger">' +
        ORDER.map(function (m) {
          var M = I.core.MODS[m], fs = ses.res[m].findings, ran = ses.res[m].ran, n = fs.length;
          return '<li class="minteg-row minteg-row-' + m + '"><span class="minteg-row-n num" aria-hidden="true">' + (ran ? n : '—') + '</span><div class="minteg-row-body"><h3><a href="#integrity/m/' + m + '">' + esc(M.title) + '</a></h3>' +
            '<p class="minteg-row-c">' + esc(coverage(m)) + '</p>' + (ran && n ? '<p class="minteg-row-t">' + fcount(n) + ' تستحق المراجعة: ' + tallyText(m) + '</p>' : ran ? '<p class="minteg-row-t">مفيش ملاحظات في الفحص ده، في حدود اللي اتفحص.</p>' : '') +
            '<details class="minteg-how"><summary>إزاي فحصنا</summary><p>' + esc(M.method) + '</p></details></div>' +
            '<div class="minteg-row-end"><a class="btn" href="#integrity/m/' + m + '">' + (m === 'sim' && !ran ? 'قارن بملفات' : 'افتح') + '</a>' + (ran ? '<a class="btn ghost" href="#integrity/report/' + m + '">' + H.ic('print') + '<span class="sr">تقرير </span>للطباعة</a>' : '') + '</div></li>';
        }).join('') + '</ol></section>' +
      (esc2.length ? '<section class="minteg-esc" aria-labelledby="mi-esc-h"><h2 id="mi-esc-h" class="minteg-sec">للعرض على المشرف</h2><ul>' + esc2.map(function (x) { return '<li><a href="#integrity/m/' + x[0] + '/' + encodeURIComponent(x[1].id) + '">' + esc(x[1].title) + '</a> <span class="muted small">' + esc(SHORT[x[0]]) + '، ' + esc(x[1].where) + '</span></li>'; }).join('') + '</ul></section>' : '') +
      '<section class="minteg-out" aria-label="تقارير"><a class="btn primary" href="#integrity/report/summary">' + H.ic('print') + 'تقرير ملخّص للطباعة</a><button class="btn" type="button" id="mi-json">' + H.ic('download') + 'نزّل النتايج JSON</button><button class="btn ghost" type="button" id="mi-snap">احفظ نسخة في سجل الكتابة</button></section>');
    $('#mi-json', main).addEventListener('click', exportJSON);
    $('#mi-snap', main).addEventListener('click', function () { saveSnap(ses.doc.text, ses.doc.name).then(function () { H.toast('اتحفظت نسخة في سجل الكتابة'); }); });
  }
  function exportJSON() {
    var o = I.core.exportJSON({ doc: ses.doc, results: ses.res, rev: rev() });
    o.modules.forEach(function (m) { m.coverage = coverage(m.module); });
    download('osom-self-check-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(o, null, 2), 'application/json');
  }
  function empty(main) {
    main.innerHTML = shell('minteg-empty', crumb('#integrity', 'فحص قبل التسليم') + '<div class="empty"><div class="empty-art minteg-empty-art">' + ART.file + '</div><p class="empty-t">مفيش ملف بنفحصه دلوقتي</p><p>افتح ملفك أو الصق النص الأول.</p><p><a class="btn primary" href="#integrity">ابدأ الفحص</a></p></div>');
  }

  /* ================= one module ================= */
  var FILTERS = [['all', 'الكل'], ['open', 'مفتوحة'], ['accept', 'هعدّلها'], ['dismiss', 'مش مشكلة'], ['escalate', 'للمشرف']];
  function modView(main, m, focusId) {
    if (!ses.doc) return empty(main);
    if (ORDER.indexOf(m) < 0) m = 'text';
    if (ses.filterMod !== m) { ses.filter = 'all'; ses.filterMod = m; }
    var M = I.core.MODS[m], res = ses.res[m], n = res.findings.length;
    var head = !res.ran ? (m === 'sim' ? 'قارن ملفك <em>بملفات إنت تختارها</em>' : 'الفحص ده مش متاح هنا') : n ? esc(fcount(n)) + ' <em>تستحق المراجعة</em>' : 'مفيش ملاحظات <em>في الفحص ده</em>';
    main.innerHTML = shell('minteg-modv minteg-modv-' + m, crumb('#integrity/doc', 'نتايج الملف') +
      '<header class="head minteg-head"><p class="minteg-eyebrow">' + esc(M.title) + '</p><h1 class="minteg-h1">' + head + '</h1>' +
      '<div class="minteg-cover"><p><strong>اللي فحصناه:</strong> ' + esc(coverage(m)) + '</p><details class="minteg-how"><summary>إزاي فحصنا وإيه اللي مش بنفحصه</summary><p>' + esc(M.method) + '</p><p>' + esc(M.cover) + '</p></details></div></header>' + note() +
      '<div id="mi-extra"></div>' +
      (res.ran && n ? '<section aria-labelledby="mi-fl-h" class="minteg-findings"><div class="minteg-fhead"><h2 id="mi-fl-h" class="minteg-sec">الملاحظات</h2><div class="minteg-filter" role="group" aria-label="اعرض">' +
        FILTERS.map(function (f) { return '<button type="button" class="minteg-chip" data-filter="' + f[0] + '" aria-pressed="' + (ses.filter === f[0]) + '">' + f[1] + '</button>'; }).join('') + '</div></div>' +
        '<ol class="minteg-flist" id="mi-flist"></ol><p class="muted" id="mi-fnone" hidden>مفيش ملاحظات بالحالة دي.</p></section>' : '') +
      (res.ran ? '<p class="minteg-out"><a class="btn" href="#integrity/report/' + m + '">' + H.ic('print') + 'تقرير الفحص ده للطباعة</a></p>' : ''));
    var extra = $('#mi-extra', main);
    if (m === 'refs') refsExtra(extra, main); else if (m === 'stats') statsExtra(extra, main); else if (m === 'sim') simExtra(extra, main); else if (m === 'file') fileExtra(extra); else textExtra(extra);
    drawFindings(main, m);
    $$('[data-filter]', main).forEach(function (b) { b.addEventListener('click', function () { ses.filter = b.getAttribute('data-filter'); $$('[data-filter]', main).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); drawFindings(main, m); }); });
    if (focusId) { var el = document.getElementById('f-' + focusId); if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('is-focus'); var h3 = $('h3', el); if (h3) { h3.tabIndex = -1; h3.focus({ preventScroll: true }); } } }
  }
  /* Re-render a module after a settings change, outside the event that caused it and only if we are still there. */
  function later(main, m) { var at = location.hash; setTimeout(function () { if (location.hash === at) modView(main, m); }, 0); }
  function fCard(f, R) {
    var r = R[f.id] || {}, p = f.passage;
    var side = f.side ? '<div class="minteg-side"><figure><figcaption>في ملفك</figcaption><blockquote dir="auto">' + hl(f.side.docText, f.side.hl, 0) + '</blockquote></figure><figure><figcaption>في «' + esc(f.side.name) + '»</figcaption><blockquote dir="auto"><span class="minteg-ctx">' + (f.side.srcBefore ? '…' : '') + esc(f.side.srcBefore) + '</span>' + hl(f.side.srcText, f.side.hl, 2) + '<span class="minteg-ctx">' + esc(f.side.srcAfter) + (f.side.srcAfter ? '…' : '') + '</span></blockquote></figure></div>' : '';
    return '<li class="minteg-f minteg-c-' + f.conf + (r.s ? ' is-' + r.s : '') + '" id="f-' + esc(f.id) + '" data-fid="' + esc(f.id) + '">' +
      '<div class="minteg-f-rail"><span class="minteg-f-where">' + esc(f.where) + '</span><span class="minteg-f-conf">' + confMeter(f.conf) + 'ثقة ' + I.core.CONF[f.conf] + '</span>' + (r.s ? '<span class="minteg-f-state">' + stateIc(r.s) + esc(I.core.ACTIONS[r.s]) + '</span>' : '') + '</div>' +
      '<div class="minteg-f-body"><h3>' + rich(f.title) + '</h3>' +
      (side || (p ? '<blockquote class="minteg-pass" dir="auto">' + vis(p.before) + '<mark>' + (vis(p.hit) || '&nbsp;') + '</mark>' + vis(p.after) + '</blockquote>' : '')) +
      '<dl class="minteg-dl"><div><dt>اللي شفناه</dt><dd><ul>' + f.evidence.map(function (e) { return '<li>' + rich(e) + '</li>'; }).join('') + '</ul></dd></div>' +
      '<div><dt>ثقة ' + I.core.CONF[f.conf] + '، لأن</dt><dd>' + rich(f.confWhy) + '</dd></div>' +
      '<div><dt>ممكن يكون ليها تفسير بريء</dt><dd><ul>' + f.innocent.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul></dd></div>' +
      '<div class="minteg-dl-act"><dt>اقتراح</dt><dd>' + rich(f.action) + '</dd></div></dl>' +
      '<div class="minteg-act" role="group" aria-label="قرارك في «' + esc(f.title) + '»">' +
        ['accept', 'dismiss', 'escalate'].map(function (a) { return '<button type="button" class="minteg-abtn minteg-a-' + a + '" data-act="' + a + '" aria-pressed="' + (r.s === a) + '">' + stateIc(a) + I.core.ACTIONS[a] + '</button>'; }).join('') +
        '<details class="minteg-notebox"' + (r.note ? ' open' : '') + '><summary>' + ic('note') + (r.note ? 'ملاحظتك' : 'اكتب ملاحظة') + '</summary><label class="sr" for="n-' + esc(f.id) + '">ملاحظتك على «' + esc(f.title) + '»</label><textarea id="n-' + esc(f.id) + '" data-note rows="2" dir="auto" maxlength="600" placeholder="مثلاً: ده اقتباس من المقياس الأصلي، والمشرف عارف">' + esc(r.note || '') + '</textarea></details>' +
      '</div></div></li>';
  }
  function stateIc(s) { return ic(s === 'accept' ? 'check' : s === 'dismiss' ? 'x' : 'flag'); }
  function hl(text, ranges, k) {
    var marks = (ranges || []).map(function (r) { return [r[k], r[k + 1]]; }).sort(function (a, b) { return a[0] - b[0]; }), out = '', at = 0;
    marks.forEach(function (m) { if (m[0] < at) return; out += esc(text.slice(at, m[0])) + '<mark>' + esc(text.slice(m[0], m[1])) + '</mark>'; at = m[1]; });
    return out + esc(text.slice(at));
  }
  function drawFindings(main, m) {
    var list = $('#mi-flist', main); if (!list) return;
    var R = rev(), fs = ses.res[m].findings.filter(function (f) { var s = (R[f.id] || {}).s || 'open'; return ses.filter === 'all' || ses.filter === s; });
    list.innerHTML = fs.map(function (f) { return fCard(f, R); }).join('');
    $('#mi-fnone', main).hidden = fs.length > 0;
    if (list.dataset.bound) return; list.dataset.bound = '1';
    list.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]'); if (!b) return;
      var li = b.closest('[data-fid]'), id = li.getAttribute('data-fid'), a = b.getAttribute('data-act'), cur = (rev()[id] || {}).s;
      I.core.review(D().rev, ses.doc.key, id, { s: cur === a ? '' : a, at: new Date().toISOString() }); H.save();
      var keepNote = $('[data-note]', li) ? $('[data-note]', li).value : '';
      var f = ses.res[m].findings.filter(function (x) { return x.id === id; })[0];
      var tmp = document.createElement('ol'); tmp.innerHTML = fCard(f, rev()); var nli = tmp.firstChild; li.replaceWith(nli);
      if ($('[data-note]', nli)) $('[data-note]', nli).value = keepNote;
      var nb = $('[data-act="' + a + '"]', nli); if (nb) nb.focus();
      H.toast(cur === a ? 'اتشال القرار' : 'اتسجّل');
    });
    list.addEventListener('change', function (e) {
      var t = e.target; if (!t.matches('[data-note]')) return;
      var id = t.closest('[data-fid]').getAttribute('data-fid');
      I.core.review(D().rev, ses.doc.key, id, { note: t.value.trim().slice(0, 600), at: new Date().toISOString() }); H.save(); H.toast('اتحفظ');
    });
  }

  /* ---------- module extras ---------- */
  function textExtra(box) {
    box.innerHTML = '<aside class="minteg-legend"><h2 class="minteg-sec">إزاي تقرا الحروف المخفية</h2><p>الحروف اللي مش بتبان بنكتبها باسمها بين قوسين، زي <bdi class="minteg-tok" dir="ltr">[ZWSP]</bdi> للمسافة الصفرية و<bdi class="minteg-tok" dir="ltr">[RLM]</bdi> لعلامة الاتجاه. الحرف الكيريلي أو اليوناني اللي شكله زي حرف إنجليزي بيظهر كده: <bdi class="minteg-tok" dir="ltr">[CYR е]</bdi>.</p></aside>';
  }
  function fileExtra(box) {
    var r = ses.rec, rows = [];
    if (ses.doc.kind === 'docx') I.docx.META_LABELS.forEach(function (l) { if (r.meta && r.meta[l[0]]) rows.push([l[1], I.docx.niceDate(r.meta[l[0]])]); });
    if (ses.doc.kind === 'pdf') [['Author', 'المؤلف'], ['Creator', 'البرنامج اللي عمل الأصل'], ['Producer', 'البرنامج اللي طلّع الـ PDF'], ['CreationDate', 'تاريخ الإنشاء'], ['ModDate', 'آخر تعديل']].forEach(function (l) { if (r.meta && r.meta[l[0]]) rows.push([l[1], /Date$/.test(l[0]) ? I.pdf.pdfDate(r.meta[l[0]]) : r.meta[l[0]]]); });
    var info = r.info ? Object.keys(INFO_L).filter(function (k) { return r.info[k] != null && r.info[k] !== ''; }).map(function (k) { return '<li><b class="num">' + esc(r.info[k]) + '</b> ' + INFO_L[k] + '</li>'; }).join('') : '';
    box.innerHTML = ses.res.file.ran ? '<section class="minteg-meta"><div><h2 class="minteg-sec">خصائص الملف</h2>' + (rows.length ? '<dl>' + rows.map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd dir="auto">' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>' : '<p class="muted">مفيش خصائص محفوظة في الملف.</p>') + '<p class="small muted">الخصائص دي بيكتبها البرنامج تلقائي، ومش بتقول مين كتب المحتوى. اعرضها هنا علشان تراجعها بس.</p></div>' +
      (info ? '<div><h2 class="minteg-sec">في الملف</h2><ul class="minteg-counts">' + info + '</ul></div>' : '') + '</section>' : '<p class="minteg-cover">' + esc(coverage('file')) + '</p>';
  }
  var INFO_L = { pages: 'صفحة', read: 'صفحة اتقرت', paragraphs: 'فقرة', tables: 'جدول', boxes: 'مربع نص', images: 'صورة', embeddings: 'ملف مضمّن', comments: 'تعليق', revisions: 'تعديل متتبَّع', fields: 'حقل', annotations: 'تعليق على الـ PDF', links: 'رابط', scannedLike: 'صفحة شكلها ممسوح' };

  /* references */
  var VST = { verified: ['اتأكدنا منه', 'ok'], partial: ['متطابق جزئيًا', 'part'], 'doi-other': ['الـ DOI لعمل تاني', 'bad'], notfound: ['ملقيناهوش في الفهرس', 'none'], skip: ['مش قادرين نقراه', 'none'], error: ['حصل خطأ', 'none'] };
  function refsExtra(box, main) {
    var M = ses.M, key = (H.data('explore') || {}).key || '';
    var list = M.refs.map(function (r) {
      var v = ses.V[r.i], st = v ? VST[v.status] || VST.error : null;
      var cites = r.cited.length ? esc(pl(r.cited.length, 'استشهاد واحد', 'استشهادين', 'استشهادات', 'استشهاد')) : r.near.length ? 'السنة مختلفة في النص' : 'مش مستشهد بيه';
      return '<li class="minteg-ref' + (st ? ' v-' + st[1] : '') + '"><span class="minteg-ref-n num">' + (r.i + 1) + '</span><div class="minteg-ref-b"><p class="minteg-ref-t" dir="auto">' + esc(r.text.length > 260 ? r.text.slice(0, 260) + '…' : r.text) + '</p>' +
        '<p class="minteg-ref-m"><span>' + cites + '</span>' + (r.doi ? '<span dir="ltr" class="minteg-ltr">doi:' + esc(r.doi) + '</span>' : '') +
        (st ? '<span class="minteg-vs vs-' + st[1] + '">' + st[0] + '</span>' : '<span class="minteg-vs vs-wait">لسه ما اتحققش</span>') +
        (v && v.work && v.work.retracted === true ? '<span class="minteg-vs vs-bad">الفهرس معلّمه «مسحوب»</span>' : '') +
        (v && v.work && v.work.retracted == null && v.work.id ? '<span class="muted">حالة السحب مش متاحة</span>' : '') +
        (v && v.work && v.work.id ? '<a href="' + esc(v.work.id) + '" target="_blank" rel="noopener noreferrer">' + ic('link') + 'في OpenAlex</a>' : '') + '</p>' +
        (v && v.diffs && v.diffs.length ? '<ul class="minteg-ref-d">' + v.diffs.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + '</div></li>';
    }).join('');
    var done = Object.keys(ses.V).filter(function (k) { return ses.V[k].status !== 'error'; }).length;
    box.innerHTML = '<section class="minteg-refs" aria-labelledby="mi-r-h"><div class="minteg-refs-top"><div><h2 id="mi-r-h" class="minteg-sec">قايمة المراجع <span class="num muted">(' + M.refs.length + ')</span></h2>' +
      '<p class="muted small">لكل مرجع: هل له استشهاد في النص، وحالته في فهرس OpenAlex. «ملقيناهوش» مش دليل إنه مش موجود: الدوريات العربية والكتب والرسائل متغطية بشكل ضعيف.</p></div>' +
      (M.refs.length ? '<div class="minteg-verify"><button class="btn primary" type="button" id="mi-verify"' + (ses.vr.on ? ' disabled' : '') + '>' + ic('redo') + (done ? 'تحقّق تاني من OpenAlex' : 'تحقّق من المراجع في OpenAlex') + '</button>' +
        '<p class="small muted">بيتبعت لـ OpenAlex العنوان أو الـ DOI بتاع كل مرجع بس، مش نص بحثك. ' + (key ? 'بنستخدم مفتاح OpenAlex اللي حفظته في مستكشف الأدبيات.' : 'لو عندك مفتاح OpenAlex مجاني، احفظه في <a href="#explore">مستكشف الأدبيات</a> علشان الحد اليومي يبقى أكبر.') + '</p>' +
        '<p class="minteg-status' + (ses.vr.on ? '' : ' is-done') + '" id="mi-vstat" role="status" aria-live="polite"' + (ses.vr.on || ses.vr.err || ses.vr.done ? '' : ' hidden') + '>' + esc(ses.vr.err || (ses.vr.on ? 'بنتحقق: ' + ses.vr.n + ' من ' + ses.vr.of : ses.vr.done || '')) + '</p>' +
        (ses.vr.on ? '<button class="btn ghost" type="button" id="mi-vstop">وقّف</button>' : '') + '</div>' : '') + '</div>' +
      (M.refs.length ? '<ol class="minteg-reflist">' + list + '</ol>' : '<p class="minteg-cover">ملقيناش قايمة مراجع. بندوّر على عنوان زي «المراجع» أو «References» في سطر لوحده، وبعده المراجع كل واحد في سطر.</p>') + '</section>';
    var vb = $('#mi-verify', box); if (vb) vb.addEventListener('click', function () { verifyAll(main); });
    var sb = $('#mi-vstop', box); if (sb) sb.addEventListener('click', function () { ses.vr.stop = true; });
  }
  /* redraw: what to draw when the run ends (the references check by default); tick(n, of): progress while it runs */
  function verifyAll(main, redraw, tick) {
    if (ses.vr.on) return;
    redraw = redraw || function () { modView(main, 'refs'); };
    if (navigator.onLine === false) { ses.vr.err = I.refs.ERR.net; redraw(); return; }
    var refs = ses.M.refs.slice(0, 120), key = (H.data('explore') || {}).key || '';
    ses.vr = { on: true, n: 0, of: refs.length, err: '', stop: false, done: '' };
    var at = location.hash;
    var mem = {}, keys = [];
    var cache = { get: function (k) { return mem[k]; }, set: function (k, v) { mem[k] = v; DB.put('oa', k, v); } };
    refs.forEach(function (r) { keys = keys.concat(I.refs.cacheKeys(r)); });
    Promise.all(keys.map(function (k) { return DB.get('oa', k).then(function (v) { if (v) mem[k] = v; }); })).then(function () {
      if (location.hash === at) redraw();
      var i = 0;
      function wait() { return new Promise(function (res) { setTimeout(res, 220); }); }
      function next() {
        if (ses.vr.stop || i >= refs.length) return end();
        var r = refs[i++];
        I.refs.verifyOne(r, { fetch: window.fetch.bind(window), key: key, cache: cache, wait: wait, now: new Date().toISOString() })
        .then(function (v) {
          if (v.status === 'error') { ses.vr.err = I.refs.ERR[v.err] || I.refs.ERR.net; return end(); }
          ses.V[r.i] = v; ses.vr.n = i;
          var s = $('#mi-vstat'); if (s && location.hash === at) s.textContent = 'بنتحقق: ' + i + ' من ' + refs.length;
          if (tick && location.hash === at) tick(i, refs.length);
          next();
        });
      }
      function end() {
        ses.vr.on = false;
        if (!ses.vr.err) ses.vr.done = 'خلص التحقق من ' + pl(ses.vr.n, 'مرجع واحد', 'مرجعين', 'مراجع', 'مرجع') + (ses.vr.stop ? ' (وقفته قبل الآخر)' : '') + '.';
        ses.res.refs.findings = I.refs.findings(ses.doc, ses.M).concat(I.refs.verifyFindings(ses.doc, ses.M, ses.V));
        saveRec();
        if (location.hash === at) redraw();
      }
      next();
    });
  }

  /* statistics */
  function statsExtra(box, main) {
    var s = ses.st, R = s.results, alpha = D().opt.alpha || 0.05;
    var TN = { t: 't', F: 'F', r: 'r', chi: 'χ²', z: 'z' };
    var rows = R.map(function (r) {
      var k = r.chk, st = k.impossible ? ['قيمة مستحيلة', 'bad'] : !k.checkable ? ['مفيش p نقارن بيها', 'none'] : k.consistent ? ['متسقة', 'ok'] : k.decision ? ['الدلالة بتتقلب', 'bad'] : ['مش متسقة', 'part'];
      return '<li class="minteg-sr v-' + st[1] + '"><span class="minteg-sr-raw" dir="auto">' + esc(r.raw) + '</span><span class="minteg-sr-p">p المحسوب ≈ <bdi class="num" dir="ltr">' + (k.pc != null ? I.stats.fmtP(k.pc) : '—') + '</bdi></span><span class="minteg-vs vs-' + st[1] + '">' + st[0] + '</span><a class="minteg-sr-loc" href="#integrity/m/stats" data-goto="' + r.para + '">فقرة ' + (r.para + 1) + '</a></li>';
    }).join('');
    var means = s.means.filter(function (m) { return m.n; });
    var items = (D().items[ses.doc.key] = D().items[ses.doc.key] || {});
    box.innerHTML = '<section class="minteg-stats"><div class="minteg-stats-top"><h2 class="minteg-sec">النتايج اللي قريناها <span class="num muted">(' + R.length + ')</span></h2>' +
      '<label class="minteg-inline" for="mi-alpha">مستوى الدلالة<select id="mi-alpha">' + H.opts([['0.05', '0.05'], ['0.01', '0.01'], ['0.1', '0.10']], String(alpha)) + '</select></label></div>' +
      (R.length ? '<ol class="minteg-srl">' + rows + '</ol>' : '<p class="muted">ملقيناش نتايج بصيغة قياسية زي <bdi dir="ltr">t(28) = 2.20, p = .04</bdi> أو <bdi>ت(28) = 2.20، د = 0.04</bdi>.</p>') +
      '<details class="minteg-grim"' + (means.length ? ' open' : '') + '><summary>المتوسطات وGRIM <span class="num muted">(' + means.length + ')</span></summary>' +
        '<p class="small muted">GRIM بيسأل: لو كل درجة عدد صحيح، هل المتوسط ده ممكن يطلع مع العدد ده؟ لو المتوسط متوسط بنود، اكتب عدد البنود. لو الدرجات مش أعداد صحيحة (زمن، عمر بالشهور) الفحص مالوش معنى.</p>' +
        (means.length ? '<ul class="minteg-means">' + means.map(function (mm) {
          var k = mm.para + ':' + mm.at, g = mm.grim, gr = mm.grimmer;
          var res = mm.cont ? 'اتجاهلناه: السياق بيقول إن الدرجات مش أعداد صحيحة' : !g ? '—' : !g.testable ? 'مش قابل للفحص (العدد × البنود ' + g.N + ' كبير على عدد الخانات العشرية)' : g.ok ? 'ممكن' + (gr && gr.testable ? (gr.ok ? '، والانحراف ممكن (GRIMMER، تجريبي)' : '، بس الانحراف مش ممكن (GRIMMER، تجريبي)') : '') : 'مش ممكن';
          return '<li><span dir="ltr" class="minteg-ltr">M = ' + esc(mm.ms) + (mm.sd ? ', SD = ' + esc(mm.sd) : '') + ', n = ' + mm.n + '</span><span class="muted small">فقرة ' + (mm.para + 1) + '</span>' +
            '<label class="minteg-inline">عدد البنود<input type="number" min="1" max="500" inputmode="numeric" data-items="' + esc(k) + '" value="' + esc(items[k] || mm.itemsUsed || 1) + '"></label><span class="minteg-grim-r">' + esc(res) + '</span></li>';
        }).join('') + '</ul>' : '<p class="muted small">ملقيناش متوسطات جنبها حجم عينة (n) في نفس الجملة.</p>') + '</details>' +
      '<details class="minteg-calc"><summary>احسب GRIM وGRIMMER بإيدك</summary><div class="minteg-calc-g">' +
        '<label for="mi-cm">المتوسط كما هو مكتوب<input type="text" id="mi-cm" inputmode="decimal" dir="ltr" placeholder="3.48"></label>' +
        '<label for="mi-cs">الانحراف المعياري (اختياري)<input type="text" id="mi-cs" inputmode="decimal" dir="ltr" placeholder="1.20"></label>' +
        '<label for="mi-cn">العدد n<input type="number" id="mi-cn" min="1" inputmode="numeric" dir="ltr" placeholder="25"></label>' +
        '<label for="mi-ci">عدد البنود<input type="number" id="mi-ci" min="1" value="1" inputmode="numeric" dir="ltr"></label></div>' +
        '<p class="minteg-calc-r" id="mi-cr" role="status" aria-live="polite"></p></details></section>';
    $('#mi-alpha', box).addEventListener('change', function () { D().opt.alpha = +this.value; H.save(); runAll(); later(main, 'stats'); });
    $$('[data-items]', box).forEach(function (inp) { inp.addEventListener('change', function () { var v = Math.max(1, Math.min(500, parseInt(inp.value, 10) || 1)); items[inp.getAttribute('data-items')] = v; H.save(); runAll(); later(main, 'stats'); }); });
    $$('[data-goto]', box).forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); var p = +a.getAttribute('data-goto'), f = ses.res.stats.findings.filter(function (x) { return x.loc && x.loc.p === p; })[0]; if (f) { var el = document.getElementById('f-' + f.id); if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('is-focus'); } } else H.toast('مفيش ملاحظة على النتيجة دي'); }); });
    function calc() {
      var m = $('#mi-cm', box).value.trim().replace('٫', '.'), sd = $('#mi-cs', box).value.trim().replace('٫', '.'), n = parseInt($('#mi-cn', box).value, 10), it = Math.max(1, parseInt($('#mi-ci', box).value, 10) || 1), out = $('#mi-cr', box);
      if (!/^-?\d*\.\d+$/.test(m) || !(n > 0)) { out.textContent = 'اكتب المتوسط بالخانات العشرية زي ما هو مكتوب (مثلاً 3.48) والعدد n.'; return; }
      var g = I.stats.grim(m, n, it), t = !g.testable ? 'GRIM: مش قابل للفحص، لأن العدد × البنود (' + g.N + ') أكبر من أو يساوي ' + Math.pow(10, I.stats.dec(m)) + '.' : g.ok ? 'GRIM: المتوسط ده ممكن.' : 'GRIM: المتوسط ده مش ممكن مع n = ' + n + (it > 1 ? ' و' + it + ' بند' : '') + '. أقرب قيم ممكنة: ' + g.near.join('، ') + '.';
      if (sd && /^\d*\.?\d+$/.test(sd)) { if (it > 1) t += ' GRIMMER (تجريبي): بيشتغل لسؤال واحد بس.'; else { var gm = I.stats.grimmer(m, sd, n); t += gm.testable ? (gm.ok ? ' GRIMMER (تجريبي): الانحراف ممكن.' : ' GRIMMER (تجريبي): الانحراف ده مش ممكن مع المتوسط وn لو الدرجات أعداد صحيحة.') : ' GRIMMER (تجريبي): مش قابل للفحص هنا.'; } }
      out.textContent = t;
    }
    ['#mi-cm', '#mi-cs', '#mi-cn', '#mi-ci'].forEach(function (s2) { $(s2, box).addEventListener('input', calc); });
  }

  /* similarity */
  var KINDS = [['own', 'مسودة سابقة ليا'], ['paper', 'بحث أو مصدر بستشهد بيه'], ['batch', 'ملف من مجموعة (من المشرف مثلاً)']];
  function simExtra(box, main) {
    var projects = (H.state().projects || []).length, opt = D().opt;
    var srcs = ses.sources.map(function (s, i) {
      var r = ses.sim ? ses.sim.sources.filter(function (x) { return x.name === s.name && x.kind === s.kind; })[0] : null;
      return '<li class="minteg-src"><div class="minteg-src-h"><strong dir="auto">' + esc(s.name) + '</strong><span class="muted small">' + esc(I.sim.KIND[s.kind]) + ' · <span class="num">' + nf(s.words) + '</span> كلمة</span>' +
        '<button type="button" class="btn icon" data-rm="' + i + '" aria-label="شيل «' + esc(s.name) + '» من المقارنة">' + H.ic('close') + '</button></div>' +
        (r ? '<div class="minteg-bar" role="img" aria-label="' + (r.coverage * 100).toFixed(1) + '% من كلمات ملفك موجودة في الملف ده"><i data-w="' + (r.coverage * 100).toFixed(2) + '"></i><b data-w="' + (r.citedCov * 100).toFixed(2) + '"></b></div><p class="small"><bdi class="num" dir="ltr">' + (r.coverage * 100).toFixed(1) + '%</bdi> من كلمات ملفك موجودة كمقاطع متطابقة في الملف ده' + (r.citedCov ? '، منهم <bdi class="num" dir="ltr">' + (r.citedCov * 100).toFixed(1) + '%</bdi> مقتبس وموثّق' : '') + '.</p>' : '') + '</li>';
    }).join('');
    var pr = ses.sim ? ses.sim.sources.filter(function (x) { return x.kind === 'project'; }) : [];
    var qc = ses.sim ? [].concat.apply([], ses.sim.sources.map(function (s) { return s.matches.filter(function (m) { return m.cat === 'quoted-cited'; }).map(function (m) { return [s, m]; }); })) : [];
    box.innerHTML = '<section class="minteg-sim"><div class="minteg-sim-add"><h2 class="minteg-sec">الملفات اللي هنقارن بيها</h2>' +
      '<p class="small muted">ارفع مسوداتك القديمة، أو أبحاث بتستشهد بيها، أو ملفات من المشرف. الملفات دي بتتقري على جهازك ومش بتتحفظ: بتتمسح لما تقفل الصفحة.</p>' +
      '<div class="minteg-sim-in"><label for="mi-skind">نوع الملف<select id="mi-skind">' + H.opts(KINDS, 'paper') + '</select></label>' +
      '<input type="file" id="mi-sfile" class="minteg-offscreen" multiple accept=".docx,.pdf,.txt"><label class="btn minteg-filebtn" for="mi-sfile">' + ic('up') + 'ضيف ملفات</label>' +
      '<details class="minteg-paste"><summary>' + ic('paste') + 'أو الصق نص مصدر</summary><label for="mi-stext">النص</label><textarea id="mi-stext" rows="5" dir="auto"></textarea><label for="mi-sname">اسمه</label><input type="text" id="mi-sname" maxlength="80"><p><button class="btn" type="button" id="mi-sadd">ضيفه</button></p></details></div>' +
      (projects ? '<label class="check" for="mi-proj"><input type="checkbox" id="mi-proj"' + (opt.projects ? ' checked' : '') + '><span>قارن كمان بنص مشاريعي المحفوظة على المنصة (' + projects + '). ده بيكشف إعادة استخدام كلامك إنت.</span></label>' : '') +
      '<p class="minteg-status" id="mi-sstat" role="status" aria-live="polite" hidden></p><p class="err" id="mi-serr" role="alert"></p>' +
      (srcs ? '<ul class="minteg-srcs">' + srcs + '</ul>' : '') +
      (pr.length ? '<p class="small muted">مشاريعك: ' + pr.map(function (r) { return esc(r.name) + ' <bdi class="num" dir="ltr">' + (r.coverage * 100).toFixed(1) + '%</bdi>'; }).join('، ') + '</p>' : '') +
      ((ses.sources.length || opt.projects) ? '<p><button class="btn primary" type="button" id="mi-srun">' + (ses.sim ? 'قارن تاني' : 'قارن') + '</button></p>' : '') +
      '<p class="minteg-cover small">' + esc(coverage('sim')) + '</p></div>' +
      (qc.length ? '<details class="minteg-qc"><summary>مقتبس وموثّق <span class="num muted">(' + qc.length + ')</span></summary><p class="small muted">مقاطع متطابقة جوه علامات تنصيص وبعدها توثيق. دي الطريقة الصح للاقتباس، فمش بنعدّها ملاحظات.</p><ul>' +
        qc.map(function (x) { return '<li><blockquote dir="auto">' + esc(ses.doc.text.slice(x[1].a, x[1].b)) + '</blockquote><span class="muted small">«' + esc(x[0].name) + '»، فقرة ' + (x[1].p + 1) + '، ' + x[1].words + ' كلمة</span></li>'; }).join('') + '</ul></details>' : '') + '</section>';
    $$('[data-w]', box).forEach(function (el) { el.style.setProperty('--w', el.getAttribute('data-w') + '%'); });
    var err = $('#mi-serr', box);
    $('#mi-sfile', box).addEventListener('change', function () {
      var files = Array.prototype.slice.call(this.files || []), kind = $('#mi-skind', box).value; this.value = '';
      if (!files.length) return;
      $('#mi-sstat', box).hidden = false; $('#mi-sstat', box).textContent = 'بنقرا ' + pl(files.length, 'ملف واحد', 'ملفين', 'ملفات', 'ملف') + ' على جهازك…';
      files.reduce(function (p, f) { return p.then(function () { return readSource(f, kind).catch(function (e) { err.textContent = '«' + f.name + '»: ' + (ERRS[e && e.code] || ERRS.pdf); }); }); }, Promise.resolve()).then(function () { simRun(); modView(main, 'sim'); });
    });
    $('#mi-sadd', box).addEventListener('click', function () {
      var t = $('#mi-stext', box).value;
      if (I.sim.tokens(t).length < I.sim.MIN) { err.textContent = 'النص قصير: محتاجين ' + I.sim.MIN + ' كلمات على الأقل.'; return; }
      addSource($('#mi-sname', box).value.trim() || 'نص ملصوق ' + (ses.sources.length + 1), $('#mi-skind', box).value, t); simRun(); modView(main, 'sim');
    });
    var pj = $('#mi-proj', box); if (pj) pj.addEventListener('change', function () { D().opt.projects = pj.checked; H.save(); simRun(); later(main, 'sim'); });
    var rn = $('#mi-srun', box); if (rn) rn.addEventListener('click', function () { simRun(); modView(main, 'sim'); H.toast('خلصت المقارنة'); });
    $$('[data-rm]', box).forEach(function (b) { b.addEventListener('click', function () { ses.sources.splice(+b.getAttribute('data-rm'), 1); simRun(); modView(main, 'sim'); }); });
  }
  function readSource(file, kind) {
    var ext = (file.name.split('.').pop() || '').toLowerCase();
    if (!LIMIT[ext]) return Promise.reject(code('type'));
    if (file.size > LIMIT[ext]) return Promise.reject(code('size'));
    return file.arrayBuffer().then(function (buf) {
      var u8 = new Uint8Array(buf);
      if (ext === 'docx') return needFflate().then(function (ff) { return I.docx.read(u8, ff, file.name).doc.text; });
      if (ext === 'pdf') return needPdf().then(function (lib) { return I.pdf.read(lib, u8, file.name).then(function (r) { return r.doc.text; }); });
      return decodeText(u8);
    }).then(function (text) { addSource(file.name, kind, text); });
  }
  function addSource(name, kind, text) { var p = I.sim.prepare(text, name, kind); ses.sources.push(p); }
  function simRun() {
    var srcs = ses.sources.slice();
    if (D().opt.projects) I.sim.projectSources(H.state().projects).forEach(function (s) { srcs.push(I.sim.prepare(s.text, s.name, 'project')); });
    ses.sim = srcs.length ? I.sim.run(ses.doc, srcs) : null;
    ses.res.sim = ses.sim ? { ran: true, findings: ses.sim.findings } : { ran: false, findings: [] };
  }

  /* ================= authorship workspace ================= */
  var ATABS = [['', 'النسخ'], ['diff', 'قارن نسختين'], ['notes', 'مصادر كل فقرة'], ['disclose', 'الإفصاح']];
  function saveSnap(text, label) { var s = I.auth.snapshot(text, label, new Date().toISOString()); return DB.put('snaps', s.id, s).then(function () { return s; }); }
  var AHEAD = {
    '': ['نسخ حقيقية من شغلك، <em>بتواريخها</em>', 'كل نسخة بتحفظها هنا بتتسجل بوقت جهازك لحظة الحفظ، ومينفعش يتكتب لها تاريخ بإيدك. ده سجل حقيقي تقدر تورّيه لمشرفك لو اتسألت عن طريقة كتابتك.'],
    diff: ['شوف <em>إيه اللي اتغيّر</em> بين نسختين', 'مقارنة كلمة بكلمة بين أي نسختين حفظتهم، بالعربي والإنجليزي، والتشكيل بيتحسب جزء من الكلمة.'],
    notes: ['لكل فقرة <em>مصدرها</em>', 'اكتب جنب كل فقرة جت منين، علشان لما ترجع لها أو حد يسألك تلاقي الإجابة.'],
    disclose: ['قول <em>استخدمت إيه</em> وفي إيه', 'نص إفصاح جاهز بالعربي والإنجليزي عن أدوات الذكاء الاصطناعي التوليدي اللي استخدمتها، بالشكل اللي المجلات بتطلبه.']
  };
  function authShell(cur, inner) {
    var hd = AHEAD[cur] || AHEAD[''];
    return shell('minteg-auth', crumb('#integrity', 'فحص قبل التسليم') + '<header class="head minteg-head"><p class="minteg-eyebrow">سجل كتابتك والإفصاح</p><h1 class="mega" data-reveal="words">' + hd[0] + '</h1>' +
      '<p class="lead">' + hd[1] + '</p></header>' +
      '<nav class="minteg-tabs" aria-label="أجزاء السجل">' + ATABS.map(function (t) { return '<a href="#integrity/auth' + (t[0] ? '/' + t[0] : '') + '"' + (t[0] === cur ? ' aria-current="page"' : '') + '>' + t[1] + '</a>'; }).join('') + '</nav>' + inner);
  }
  function authView(main, sub) {
    if (sub === 'disclose') return discView(main);
    main.innerHTML = authShell(sub || '', '<p role="status" class="muted">بنفتح السجل…</p>');
    Promise.all([DB.all('snaps'), DB.mode()]).then(function (x) {
      var snaps = I.auth.timeline(x[0].filter(function (s) { return s && s.id && s.at; })), mode = x[1];
      if (sub === 'diff') return diffView(main, snaps);
      if (sub === 'notes') return notesView(main, snaps);
      snapsView(main, snaps, mode);
    });
  }
  function rings(snaps) {
    if (!snaps.length) return '';
    var max = Math.max.apply(null, snaps.map(function (s) { return s.words; }).concat([1])), n = snaps.length;
    var g = snaps.map(function (s, i) { var r = 14 + 96 * Math.sqrt(s.words / max); return '<circle class="minteg-ring' + (i === n - 1 ? ' last' : '') + '" cx="120" cy="120" r="' + r.toFixed(1) + '"/>'; }).join('');
    return '<svg class="minteg-rings" viewBox="0 0 240 240" role="img" aria-label="' + n + ' نسخة: كل حلقة نسخة، وحجمها على قد عدد كلماتها">' + g + '<path d="M120 4q1.6 7.8 9 9-7.4 1.4-9 9-1.6-7.6-9-9 7.4-1.2 9-9z" class="minteg-ring-star"/></svg>';
  }
  function snapsView(main, snaps, mode) {
    var rows = snaps.slice().reverse().map(function (s, i, arr) {
      var prev = arr[i + 1], dw = prev ? s.words - prev.words : null;
      return '<li class="minteg-snap"><span class="minteg-snap-t">' + when(s.at) + '</span><div><strong dir="auto">' + esc(s.label || 'من غير اسم') + '</strong><span class="muted small"><span class="num">' + nf(s.words) + '</span> كلمة' + (dw != null ? ' · <bdi class="num" dir="ltr">' + (dw >= 0 ? '+' : '−') + nf(Math.abs(dw)) + '</bdi> عن اللي قبلها' : '') + '</span></div>' +
        '<button type="button" class="btn icon" data-del="' + esc(s.id) + '" aria-label="امسح نسخة ' + esc(s.label || '') + '">' + H.ic('trash') + '</button></li>';
    }).join('');
    main.innerHTML = authShell('', '<section class="minteg-snapadd" aria-labelledby="mi-sa-h"><div class="minteg-snapadd-main"><h2 id="mi-sa-h" class="minteg-sec">احفظ نسخة دلوقتي</h2>' +
      (ses.doc ? '<p class="row"><button class="btn primary" type="button" id="mi-snapdoc">احفظ نسخة من «' + esc(ses.doc.name) + '»</button></p>' : '') +
      '<details class="minteg-paste"' + (ses.doc ? '' : ' open') + '><summary>' + ic('paste') + 'الصق نص النسخة</summary><label for="mi-snt">النص</label><textarea id="mi-snt" rows="6" dir="auto"></textarea>' +
      '<label for="mi-snl">اسم النسخة<span class="hint">مثلاً: بعد ملاحظات المشرف، الفصل التالت</span></label><input type="text" id="mi-snl" maxlength="120"><p><button class="btn' + (ses.doc ? '' : ' primary') + '" type="button" id="mi-snsave">احفظ النسخة</button></p></details>' +
      '<p class="small muted">' + (mode === 'idb' ? 'النسخ محفوظة في قاعدة بيانات المتصفح على الجهاز ده بس.' : 'المتصفح ده مش بيسمح بقاعدة البيانات، فالنسخ محفوظة في التخزين المحلي، والمساحة محدودة.') + '</p></div>' +
      '<aside class="minteg-snapadd-why"><h3>اللي بيتحفظ مع كل نسخة</h3><ul><li>النص زي ما هو</li><li>الوقت من ساعة جهازك لحظة الحفظ</li><li>عدد الكلمات</li></ul><p>مفيش حاجة بتتبعت لحد. لو عايز تورّيها لمشرفك، افتحها قدامه أو قارن نسختين.</p></aside></section>' +
      '<section class="minteg-timeline" aria-labelledby="mi-tl-h"><h2 id="mi-tl-h" class="minteg-sec">النسخ المحفوظة <span class="num muted">(' + snaps.length + ')</span></h2>' +
      (snaps.length ? '<div class="minteg-tl-grid">' + rings(snaps) + '<ol class="minteg-snaps">' + rows + '</ol></div>' + (snaps.length > 1 ? '<p><a class="btn" href="#integrity/auth/diff">قارن نسختين</a></p>' : '') : '<p class="muted">لسه مفيش نسخ. أول نسخة بتحفظها هي أول حلقة في السجل.</p>') + '</section>');
    var sd = $('#mi-snapdoc', main); if (sd) sd.addEventListener('click', function () { saveSnap(ses.doc.text, ses.doc.name).then(function () { H.toast('اتحفظت'); authView(main, ''); }); });
    $('#mi-snsave', main).addEventListener('click', function () {
      var t = $('#mi-snt', main).value; if (!t.trim()) { $('#mi-snt', main).focus(); H.toast('الصق النص الأول'); return; }
      saveSnap(t, $('#mi-snl', main).value.trim()).then(function () { H.toast('اتحفظت'); authView(main, ''); });
    });
    $$('[data-del]', main).forEach(function (b) { b.addEventListener('click', function () { if (!confirm('تمسح النسخة دي من السجل؟ مش هينفع ترجّعها.')) return; DB.del('snaps', b.getAttribute('data-del')).then(function () { H.toast('اتمسحت'); authView(main, ''); }); }); });
  }
  function diffView(main, snaps) {
    if (snaps.length < 2) { main.innerHTML = authShell('diff', '<p class="muted">محتاج نسختين محفوظتين على الأقل علشان تقارن.</p><p><a class="btn primary" href="#integrity/auth">احفظ نسخة</a></p>'); return; }
    var o = snaps.map(function (s) { return [s.id, s.label ? s.label : 'نسخة', s.at]; });
    function opt(cur) { return o.map(function (x) { var t = new Date(x[2]); return '<option value="' + esc(x[0]) + '"' + (x[0] === cur ? ' selected' : '') + '>' + esc(x[1]) + ' · ' + pad(t.getDate()) + '/' + pad(t.getMonth() + 1) + ' ' + pad(t.getHours()) + ':' + pad(t.getMinutes()) + '</option>'; }).join(''); }
    var a = snaps[snaps.length - 2].id, b = snaps[snaps.length - 1].id;
    main.innerHTML = authShell('diff', '<section class="minteg-diffsel"><label for="mi-da">النسخة الأقدم<select id="mi-da">' + opt(a) + '</select></label><label for="mi-db">النسخة الأحدث<select id="mi-db">' + opt(b) + '</select></label></section><section id="mi-dout" class="minteg-diff" aria-live="polite"></section>');
    function draw() {
      var A = snaps.filter(function (s) { return s.id === $('#mi-da', main).value; })[0], B = snaps.filter(function (s) { return s.id === $('#mi-db', main).value; })[0];
      var r = I.auth.diff(A.text, B.text), st = r.stats;
      $('#mi-dout', main).innerHTML = '<p class="minteg-dstats"><span><bdi class="num" dir="ltr"><b>+' + nf(st.added) + '</b></bdi> كلمة اتضافت</span><span><bdi class="num" dir="ltr"><b>−' + nf(st.removed) + '</b></bdi> كلمة اتشالت</span><span><b class="num">' + st.parasChanged + '</b> فقرة اتغيّرت</span></p>' +
        '<p class="small muted">الأحمر المشطوب اتشال، والمظلل اتضاف. الفقرات اللي متغيّرتش متطوية.</p><div class="minteg-dtext" dir="auto">' + r.paras.map(function (p) {
          if (p.op === '=') return '';
          return '<p dir="auto" class="minteg-dp dp-' + (p.op === '~' ? 'ch' : p.op === '+' ? 'add' : 'del') + '">' + p.segs.map(function (s) { return s.op === '=' ? esc(s.text) : s.op === '+' ? '<ins>' + esc(s.text) + '</ins>' : '<del>' + esc(s.text) + '</del>'; }).join('') + '</p>';
        }).join('') + '</div>' + (r.paras.every(function (p) { return p.op === '='; }) ? '<p>النسختين متطابقتين.</p>' : '');
    }
    $('#mi-da', main).addEventListener('change', draw); $('#mi-db', main).addEventListener('change', draw); draw();
  }
  function notesView(main, snaps) {
    if (!snaps.length) { main.innerHTML = authShell('notes', '<p class="muted">احفظ نسخة الأول، وبعدين اكتب لكل فقرة مصدرها.</p><p><a class="btn primary" href="#integrity/auth">احفظ نسخة</a></p>'); return; }
    var cur = snaps[snaps.length - 1];
    main.innerHTML = authShell('notes', '<section class="minteg-notes"><label for="mi-ns">النسخة<select id="mi-ns">' + snaps.slice().reverse().map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.label || 'نسخة') + '</option>'; }).join('') + '</select></label>' +
      '<p class="small muted">لكل فقرة اكتب جت منين: قراية معيّنة، ملاحظة من المشرف، ترجمتك لمصدر، بياناتك. الملاحظة مربوطة بنص الفقرة، فلو الفقرة اتغيّرت في نسخة جديدة هتحتاج تكتبها تاني.</p><ol id="mi-nl" class="minteg-nl"></ol></section>');
    function draw() {
      var s = snaps.filter(function (x) { return x.id === $('#mi-ns', main).value; })[0] || cur;
      DB.get('notes', 'all').then(function (all) {
        all = all || {};
        $('#mi-nl', main).innerHTML = I.auth.paras(s.text).map(function (p, i) { var k = I.auth.paraKey(p); return '<li><p dir="auto">' + esc(p.length > 420 ? p.slice(0, 420) + '…' : p) + '</p><label for="nt-' + i + '" class="sr">مصدر الفقرة ' + (i + 1) + '</label><input type="text" id="nt-' + i + '" data-pk="' + k + '" dir="auto" maxlength="300" placeholder="المصدر أو الملاحظة" value="' + esc(all[k] || '') + '"></li>'; }).join('');
        $$('[data-pk]', main).forEach(function (inp) { inp.addEventListener('change', function () { DB.get('notes', 'all').then(function (a2) { a2 = a2 || {}; var v = inp.value.trim(); if (v) a2[inp.getAttribute('data-pk')] = v; else delete a2[inp.getAttribute('data-pk')]; return DB.put('notes', 'all', a2); }).then(function () { H.toast('اتحفظ'); }); }); });
      });
    }
    $('#mi-ns', main).addEventListener('change', draw); draw();
  }
  function discView(main) {
    var d = D().disc;
    main.innerHTML = authShell('disclose', '<div class="minteg-disc"><form class="minteg-discf" id="mi-df" novalidate><h2 class="minteg-sec">اكتب الإفصاح</h2>' +
      '<p class="small muted">مجلات كتير بقت بتطلب إفصاح عن أي أداة ذكاء اصطناعي توليدي اتستخدمت: اسمها، في إيه، في أنهي جزء، ومين راجع. راجع تعليمات المجلة أو الجامعة بتاعتك، لأن بعضها بيطلب مكان أو صيغة معيّنة.</p>' +
      '<label class="check" for="mi-dnone"><input type="checkbox" id="mi-dnone"' + (d.none ? ' checked' : '') + '><span>ما استخدمتش أي أداة من النوع ده</span></label>' +
      '<fieldset class="minteg-fs" id="mi-dtools"' + (d.none ? ' disabled' : '') + '><legend>الأدوات</legend><div id="mi-dtl">' + d.tools.map(toolRow).join('') + '</div><button class="btn ghost" type="button" id="mi-dadd">' + H.ic('plus') + 'أداة تانية</button>' +
      '<p class="minteg-fl">استخدمتها في</p><div class="minteg-tasks">' + I.auth.TASKS.map(function (t) { return '<label class="minteg-tk" for="tk-' + t[0] + '"><input type="checkbox" id="tk-' + t[0] + '" data-task="' + t[0] + '"' + (d.tasks.indexOf(t[0]) > -1 ? ' checked' : '') + '><span>' + t[1] + '</span></label>'; }).join('') + '</div>' +
      '<label for="mi-dother">حاجة تانية (اختياري)<input type="text" id="mi-dother" maxlength="160" value="' + esc(d.other) + '"></label>' +
      '<div class="two"><label for="mi-dsec">في أنهي أجزاء (بالعربي)<input type="text" id="mi-dsec" maxlength="160" placeholder="مثلاً: المقدمة والإطار النظري" value="' + esc(d.sections) + '"></label><label for="mi-dsecen">نفس الأجزاء بالإنجليزي<input type="text" id="mi-dsecen" dir="ltr" maxlength="160" placeholder="e.g. the introduction" value="' + esc(d.sectionsEn) + '"></label></div>' +
      '<p class="minteg-fl">مين راجع المخرجات</p><div class="minteg-tasks">' + [['self', 'أنا (أو المؤلفين)'], ['sup', 'أنا والمشرف'], ['other', 'حد تاني']].map(function (c) { return '<label class="minteg-tk" for="ck-' + c[0] + '"><input type="radio" name="mi-chk" id="ck-' + c[0] + '" value="' + c[0] + '"' + (d.checker === c[0] ? ' checked' : '') + '><span>' + c[1] + '</span></label>'; }).join('') + '</div>' +
      '<label for="mi-dct">لو حد تاني: مين؟<input type="text" id="mi-dct" maxlength="120" value="' + esc(d.checkerText) + '"></label></fieldset></form>' +
      '<section class="minteg-discout" aria-labelledby="mi-do-h"><h2 id="mi-do-h" class="minteg-sec">النص الجاهز</h2><figure><figcaption>بالعربي</figcaption><p id="mi-dar" class="minteg-dbox" dir="rtl"></p><button class="btn" type="button" data-copy="mi-dar">' + ic('copy') + 'انسخ</button></figure>' +
      '<figure><figcaption>بالإنجليزي</figcaption><p id="mi-den" class="minteg-dbox" dir="ltr"></p><button class="btn" type="button" data-copy="mi-den">' + ic('copy') + 'انسخ</button></figure>' +
      '<p class="small muted">النص ده مبني على اللي اخترته بس. اسم الأداة وإصدارها بتكتبهم إنت زي ما هم.</p></section></div>');
    function read() {
      d.none = $('#mi-dnone', main).checked;
      d.tools = $$('.minteg-tool', main).map(function (r) { return { name: $('[data-tn]', r).value.trim(), version: $('[data-tv]', r).value.trim() }; });
      d.tasks = $$('[data-task]', main).filter(function (c) { return c.checked; }).map(function (c) { return c.getAttribute('data-task'); });
      d.other = $('#mi-dother', main).value.trim(); d.sections = $('#mi-dsec', main).value.trim(); d.sectionsEn = $('#mi-dsecen', main).value.trim();
      var ck = $$('[name="mi-chk"]', main).filter(function (c) { return c.checked; })[0]; d.checker = ck ? ck.value : 'self'; d.checkerText = $('#mi-dct', main).value.trim();
      $('#mi-dtools', main).disabled = d.none;
      H.save(); draw();
    }
    function draw() {
      var out = I.auth.disclosure({ none: d.none, tools: d.tools, tasks: d.tasks, other: d.other, sections: d.sections, sectionsEn: d.sectionsEn, checker: d.checker, checkerText: d.checkerText });
      var ok = d.none || d.tools.some(function (t) { return t.name; });
      $('#mi-dar', main).textContent = ok ? out.ar : 'اكتب اسم الأداة اللي استخدمتها، أو علّم إنك ما استخدمتش أي أداة.';
      $('#mi-den', main).textContent = ok ? out.en : '';
      $$('[data-copy]', main).forEach(function (b) { b.disabled = !ok; });
    }
    var f = $('#mi-df', main);
    f.addEventListener('input', read); f.addEventListener('change', read);
    $('#mi-dadd', main).addEventListener('click', function () { var w = document.createElement('div'); w.innerHTML = toolRow({ name: '', version: '' }, $$('.minteg-tool', main).length); $('#mi-dtl', main).appendChild(w.firstChild); read(); });
    $('#mi-dtl', main).addEventListener('click', function (e) { var b = e.target.closest('[data-trm]'); if (!b) return; if ($$('.minteg-tool', main).length > 1) { b.closest('.minteg-tool').remove(); read(); } });
    $$('[data-copy]', main).forEach(function (b) { b.addEventListener('click', function () { copy($('#' + b.getAttribute('data-copy'), main).textContent, b); }); });
    draw();
  }
  function toolRow(t, i) {
    i = i || 0;
    return '<div class="minteg-tool"><label>اسم الأداة<input type="text" data-tn maxlength="80" dir="auto" value="' + esc(t.name) + '"></label><label>الإصدار أو التاريخ<input type="text" data-tv maxlength="60" dir="auto" value="' + esc(t.version) + '"></label>' +
      '<button type="button" class="btn icon" data-trm aria-label="شيل الأداة">' + H.ic('close') + '</button></div>';
  }

  /* ================= printable reports ================= */
  function reportView(main, which) {
    if (!ses.doc) return empty(main);
    var mods = which === 'summary' ? ORDER : [ORDER.indexOf(which) > -1 ? which : 'text'], R = rev(), now = new Date().toISOString();
    var body = mods.map(function (m) {
      var M = I.core.MODS[m], r = ses.res[m], t = I.core.tally(r.findings, R);
      var head = '<section class="minteg-rsec"><h2>' + esc(M.title) + '</h2><dl class="minteg-rmeta"><div><dt>الطريقة</dt><dd>' + esc(M.method) + '</dd></div><div><dt>اللي اتفحص</dt><dd>' + esc(coverage(m)) + '</dd></div><div><dt>اللي مش بيتفحص</dt><dd>' + esc(M.cover) + '</dd></div>' +
        '<div><dt>النتيجة</dt><dd>' + (!r.ran ? 'الفحص ده ما اتعملش.' : r.findings.length ? r.findings.length + ' ملاحظة تستحق المراجعة (ثقة عالية ' + t.high + '، متوسطة ' + t.mid + '، منخفضة ' + t.low + '). قرارات المراجعة: مفتوحة ' + t.open + '، هعدّلها ' + t.accept + '، مش مشكلة ' + t.dismiss + '، للمشرف ' + t.escalate + '.' : 'مفيش ملاحظات، في حدود اللي اتفحص.') + '</dd></div></dl>';
      if (which === 'summary') return head + '</section>';
      return head + (r.findings.length ? '<ol class="minteg-rlist">' + r.findings.map(function (f) {
        var rv = R[f.id] || {};
        return '<li><h3>' + esc(f.title) + '</h3><p class="minteg-rwhere">' + esc(f.where) + ' · ثقة ' + I.core.CONF[f.conf] + ': ' + esc(f.confWhy) + '</p>' +
          (f.passage ? '<blockquote dir="auto">' + vis(f.passage.before) + '<mark>' + vis(f.passage.hit) + '</mark>' + vis(f.passage.after) + '</blockquote>' : '') +
          (f.side ? '<p class="small">المصدر: «' + esc(f.side.name) + '»</p>' : '') +
          '<p><b>اللي شفناه:</b> ' + f.evidence.map(rich).join('؛ ') + '</p><p><b>تفسيرات بريئة ممكنة:</b> ' + f.innocent.map(esc).join('؛ ') + '</p><p><b>اقتراح:</b> ' + esc(f.action) + '</p>' +
          '<p><b>قرار المراجعة:</b> ' + (rv.s ? esc(I.core.ACTIONS[rv.s]) : 'مفتوحة') + (rv.note ? ' · ملاحظة: ' + esc(rv.note) : '') + '</p></li>';
      }).join('') + '</ol>' : '') + '</section>';
    }).join('');
    main.innerHTML = shell('minteg-report', '<p class="crumb minteg-noprint"><a href="#integrity/doc">' + H.ic('back') + 'نتايج الملف</a></p>' +
      '<header class="minteg-rhead"><p class="minteg-eyebrow">أوسوم OSOM · فحص قبل التسليم · تقرير ' + (which === 'summary' ? 'ملخّص' : esc(I.core.MODS[mods[0]].title)) + '</p><h1><bdi>' + esc(ses.doc.name) + '</bdi></h1>' +
      '<p>' + kindLabel(ses.doc.kind) + '، <span class="num">' + nf(ses.doc.words) + '</span> كلمة، <span class="num">' + ses.doc.paras.length + '</span> فقرة. اتفحص ' + when(ses.rec.at) + '، والتقرير اتعمل ' + when(now) + '.</p>' +
      '<p>' + LOCAL + ' ده فحص ذاتي عمله صاحب الملف قبل التسليم، وكل نتيجة فيه ملاحظة تستحق المراجعة، مش حكم.</p>' + note() +
      (which === 'summary' ? '<p class="small">كل فحص تحت معروض لوحده بطريقته وحدوده. مفيش رقم مجمّع.</p>' : '') +
      '<p class="row minteg-noprint"><button class="btn primary" type="button" id="mi-print">' + H.ic('print') + 'اطبع أو احفظ PDF</button><button class="btn" type="button" id="mi-rjson">' + H.ic('download') + 'نزّل JSON</button></p></header>' + body);
    $('#mi-print', main).addEventListener('click', function () { window.print(); });
    $('#mi-rjson', main).addEventListener('click', exportJSON);
  }

  /* ================= benchmark lab ================= */
  function benchView(main) {
    main.innerHTML = shell('minteg-bench', crumb('#integrity', 'فحص قبل التسليم') + '<header class="head minteg-head"><p class="minteg-eyebrow">معمل القياس (لصاحب المنصة)</p><h1 class="minteg-h1">الفحص على ملفات <em>معروف أخطاءها</em></h1>' +
      '<p class="lead">مجموعة ملفات تجريبية اتعملت مخصوص، وفيها أخطاء مزروعة في أماكن معروفة. الجدول بيقول الفحص لقى كام منها، وكام مرة نبّه على حاجة سليمة. ده بيقيس السلوك على حالات معروفة بس، مش دقة الفحص على الملفات الحقيقية.</p></header><div id="mi-bench" role="status">بنحمّل النتايج…</div>');
    fetch('data/integrity-bench.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (b) {
      function pct(x) { return x == null ? '—' : (x * 100).toFixed(1) + '%'; }
      var LANG = { ar: 'عربي', en: 'إنجليزي', all: 'الكل' };
      $('#mi-bench', main).innerHTML = '<p class="small muted">اتولّد ' + esc(b.generated || '') + ' من ' + esc(b.corpus.docs) + ' ملف (' + esc(b.corpus.note) + '). الإصدار ' + esc(b.version) + '.</p>' +
        '<div class="minteg-tablewrap"><table class="minteg-btab"><caption class="sr">نتايج معمل القياس لكل فحص ولغة</caption><thead><tr><th scope="col">الفحص</th><th scope="col">اللغة</th><th scope="col">الوحدات</th><th scope="col">صح لقاها</th><th scope="col">نبّه غلط</th><th scope="col">فاتته</th><th scope="col">الدقة</th><th scope="col">الاستدعاء</th><th scope="col">معدل التنبيه الغلط</th></tr></thead><tbody>' +
        b.rows.map(function (r) { return '<tr><th scope="row">' + rich(r.title) + '</th><td>' + (LANG[r.lang] || esc(r.lang)) + '</td><td class="num">' + r.n + '</td><td class="num">' + r.tp + '</td><td class="num">' + r.fp + '</td><td class="num">' + r.fn + '</td><td class="num">' + pct(r.precision) + '</td><td class="num">' + pct(r.recall) + '</td><td class="num">' + pct(r.fpr) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        '<dl class="minteg-rmeta minteg-bdef"><div><dt>الدقة</dt><dd>من كل اللي نبّه عليه، كام منه كان خطأ مزروع فعلاً.</dd></div><div><dt>الاستدعاء</dt><dd>من كل الأخطاء المزروعة، لقى كام.</dd></div><div><dt>معدل التنبيه الغلط</dt><dd>من الوحدات السليمة، نبّه على كام.</dd></div><div><dt>الوحدة</dt><dd>' + esc(b.unitNote) + '</dd></div></dl>' +
        (b.notes && b.notes.length ? '<h2 class="minteg-sec">ملاحظات على النتايج</h2><ul class="minteg-bnotes">' + b.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : '');
    }).catch(function () { $('#mi-bench', main).textContent = 'ملف نتايج معمل القياس مش موجود أو مقدرناش نقراه.'; });
  }

  /* What data/integrity-ui2.js may use: this section's session, storage, file readers and drawing helpers. */
  function host() {
    return { ses: ses, DB: DB, D: D, needFflate: needFflate, decodeText: decodeText, readSource: readSource, simRun: simRun, verifyAll: verifyAll, saveRec: saveRec,
      shell: shell, crumb: crumb, ic: ic, rich: rich, vis: vis, nf: nf, download: download, copy: copy, ART: ART, errText: function (e) { return ERRS[e && e.code] || ERRS.pdf; } };
  }

  /* ================= router ================= */
  H.register('integrity', function (main, a, b) {
    main.innerHTML = '<header class="head"><h1>فحص قبل التسليم</h1><p class="lead" role="status">جارٍ التحميل…</p></header>';
    var at = location.hash;
    deps().then(function (ok) {
      if (location.hash !== at) return;
      if (!ok) { main.innerHTML = '<header class="head"><h1>فحص قبل التسليم</h1><p class="lead">ملفات الفحص ما اتحمّلتش. جرّب تاني بعد شوية.</p></header>'; return; }
      return restore().then(function () {
        if (location.hash !== at) return;
        if (a === 'doc') docView(main);
        else if (a === 'm') modView(main, b, (location.hash.split('/')[3] ? decodeURIComponent(location.hash.split('/')[3]) : ''));
        else if (a === 'auth') authView(main, b);
        else if (a === 'report') reportView(main, b || 'summary');
        else if (a === 'bench') benchView(main);
        else if (a === 'orig') I.ui2.orig(main, b, host());
        else if (a === 'fake') { main.innerHTML = '<header class="head"><h1>' + esc(H.t('ig.fk.kicker')) + '</h1><p class="lead" role="status">' + esc(H.t('ig.loading')) + '</p></header>'; return needFake().then(function (ok) { if (location.hash !== at) return; if (ok) I.ui2.fake(main, b, host()); else main.innerHTML = '<header class="head"><h1>' + esc(H.t('ig.fk.kicker')) + '</h1><p class="lead">ملفات الفحص ما اتحمّلتش. جرّب تاني بعد شوية.</p></header>'; if (window.HubMotion && window.HubMotion.after) window.HubMotion.after(main, 'integrity'); }); }
        else home(main);
        if (window.HubMotion && window.HubMotion.after) window.HubMotion.after(main, 'integrity');
      });
    });
  });
})();
