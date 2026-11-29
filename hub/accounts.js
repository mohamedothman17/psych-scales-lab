/* Accounts for the hub: sign-in, roles, a per-user cloud copy of the hub state, and parent-specialist links.
   Firebase is optional. With no config, over plain http, when Firebase cannot be reached, or before the owner
   publishes the rules, the hub stays in device-only mode exactly as before. Local-first: the hub always works
   from localStorage; the cloud copy catches up when it can. User text is never put into HTML here. */
(function () {
  'use strict';
  var CFG = window.FIREBASE_CONFIG || null;
  var SDK = '../vendor/firebase-10.12.2/';
  var K_MARK = 'hub-acct', K_PROBE = 'hub-acct-probe', K_SYNC = 'hub-sync', K_STASH = 'hub-device-stash', K_PEND = 'hub-pending-';
  var CONSENT_VERSION = '2026-11.1';
  var PRO = ['researcher', 'student', 'specialist'];
  var PARENT_PARTS = ['core', 'kids', 'mods-kids', 'mods-cases'];
  var SECRET = { explore: ['key'] };          /* never leaves the device */
  var CHUNK = 190000, MAX_CHUNKS = 20;
  var ADMIN_ROLES = ['owner', 'supervisor', 'support', 'content'];

  function readJSON(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function writeJSON(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  /* 53-bit string hash (cyrb53): tells whether a part changed since it was last synced. */
  function hash(str) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0, ch; i < str.length; i++) { ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
  function rand(n, abc) { abc = abc || 'abcdefghijklmnopqrstuvwxyz0123456789'; var a = new Uint32Array(n), s = ''; crypto.getRandomValues(a); for (var i = 0; i < n; i++) s += abc[a[i] % abc.length]; return s; }
  var CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  var st = {
    mode: 'off', fb: null, auth: null, db: null, loading: null, user: null, ready: false,
    me: readJSON(K_MARK), sync: 'idle', syncWhy: '', hooks: null, timer: 0, unsub: null, paused: false, pushing: null, again: false, invite: null
  };
  if (st.me && (!st.me.uid || !Array.isArray(st.me.roles))) st.me = null;
  st.mode = initialMode();

  function initialMode() {
    if (!enabled()) return 'off';
    if (st.me) return 'on';
    var p = readJSON(K_PROBE);
    return p && p.s === 'on' ? 'on' : 'local';
  }
  /* Accounts run only when the owner switched them on (accounts-config.js), with a Firebase config, over https. */
  function enabled() { return window.HUB_ACCOUNTS === true && !!CFG && !!CFG.projectId && location.protocol === 'https:'; }
  function notify() { if (st.hooks && st.hooks.changed) st.hooks.changed(); }
  function setSync(s, why) { st.sync = s; st.syncWhy = why || ''; if (st.hooks && st.hooks.sync) st.hooks.sync(s); }

  /* Are the hub rules published? One tiny public listing of an always-empty collection, cached (1 h when not, 12 h when yes). */
  function probe(force) {
    if (!enabled()) return Promise.resolve('off');
    var p = readJSON(K_PROBE);
    if (!force && p && Date.now() - p.t < (p.s === 'on' ? 12 : 1) * 3600000) return Promise.resolve(p.s);
    var url = 'https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(CFG.projectId) + '/databases/(default)/documents/hubMeta?pageSize=1&key=' + encodeURIComponent(CFG.apiKey || '');
    return fetch(url, { credentials: 'omit', cache: 'no-store' }).then(function (r) {
      var s = r.status === 200 ? 'on' : 'local';
      writeJSON(K_PROBE, { s: s, t: Date.now() }); return s;
    }, function () { return p ? p.s : 'local'; });
  }

  /* ---------- the vendored SDK (same origin, pinned 10.12.2), loaded only when needed ---------- */
  function loadScript(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.async = false; s.onload = res; s.onerror = function () { rej(new Error('load')); }; document.head.appendChild(s); }); }
  function sdk() {
    if (st.loading) return st.loading;
    st.loading = loadScript(SDK + 'firebase-app-compat.js').then(function () { return loadScript(SDK + 'firebase-auth-compat.js'); }).then(function () { return loadScript(SDK + 'firebase-firestore-compat.js'); }).then(function () {
      var fb = window.firebase; if (!fb.apps.length) fb.initializeApp(CFG);
      st.fb = fb; st.auth = fb.auth(); st.db = fb.firestore();
      try { st.auth.useDeviceLanguage(); } catch (e) {}
      st.auth.getRedirectResult().then(function (r) { if (r && r.user) toast('أهلًا بيك'); }, function (e) { lastError = msg(e); toast(lastError); });
      st.auth.onAuthStateChanged(onUser);
      return fb;
    });
    st.loading.catch(function () { st.loading = null; });
    return st.loading;
  }
  var lastError = '';
  function toast(m) { if (st.hooks && st.hooks.toast) st.hooks.toast(m); }
  function TS() { return st.fb.firestore.FieldValue.serverTimestamp(); }
  /* messages follow the interface language: Egyptian original, MSA, English */
  function L(eg, ar, en) { var l = window.HubI18n ? window.HubI18n.lang() : 'ar'; return l === 'en' ? en : l === 'eg' ? eg : ar; }
  function msg(e) {
    var c = (e && e.code) || '';
    if (/email-already-in-use/.test(c)) return L('الإيميل ده عليه حساب قبل كده. ادخل بيه، أو استخدم «نسيت كلمة السر».', 'يوجد حساب بهذا البريد. سجّل الدخول به، أو استخدم «نسيت كلمة المرور».', 'This email already has an account. Sign in with it, or use “Forgot password”.');
    if (/invalid-email/.test(c)) return L('الإيميل مكتوب غلط.', 'البريد الإلكتروني مكتوب بشكل غير صحيح.', 'The email is not written correctly.');
    if (/weak-password/.test(c)) return L('كلمة السر ضعيفة. خليها 8 حروف وأرقام على الأقل.', 'كلمة المرور ضعيفة. اجعلها 8 أحرف وأرقام على الأقل.', 'The password is weak. Use at least 8 characters with letters and numbers.');
    if (/wrong-password|user-not-found|invalid-credential|invalid-login/.test(c)) return L('الإيميل أو كلمة السر مش مظبوطين.', 'البريد الإلكتروني أو كلمة المرور غير صحيحين.', 'The email or password is not correct.');
    if (/too-many-requests/.test(c)) return L('محاولات كتير ورا بعض. استنى شوية وجرّب تاني.', 'محاولات كثيرة متتالية. انتظر قليلًا ثم حاول مرة أخرى.', 'Too many attempts in a row. Wait a little and try again.');
    if (/network|unavailable/.test(c)) return L('النت مش متاح دلوقتي. بياناتك محفوظة على الجهاز، وهنكمّل لما يرجع.', 'لا يوجد اتصال الآن. بياناتك محفوظة على الجهاز، وسنكمل حين يعود الاتصال.', 'You are offline. Your data is saved on this device and we will continue when the connection returns.');
    if (/popup-closed|cancelled-popup/.test(c)) return L('اتقفلت نافذة Google قبل ما تكمّل.', 'أُغلقت نافذة Google قبل أن تكمل.', 'The Google window closed before you finished.');
    if (/operation-not-allowed/.test(c)) return L('الطريقة دي لسه مش متفعّلة في إعدادات المنصة.', 'هذه الطريقة غير مفعّلة بعد في إعدادات المنصة.', 'This sign-in method is not switched on in the platform settings yet.');
    if (/unauthorized-domain/.test(c)) return L('الدخول بـ Google لسه مش متفعّل على عنوان الموقع ده.', 'الدخول بحساب Google غير مفعّل بعد على عنوان هذا الموقع.', 'Google sign-in is not switched on for this site address yet.');
    if (/requires-recent-login/.test(c)) return L('علشان الأمان، اخرج وادخل تاني وبعدين كرّر الخطوة دي.', 'للأمان، اخرج ثم ادخل مرة أخرى وكرّر هذه الخطوة.', 'For security, sign out and back in, then repeat this step.');
    if (/permission-denied/.test(c)) return L('مفيش صلاحية للعملية دي.', 'لا توجد صلاحية لهذه العملية.', 'You do not have permission for this.');
    if (/resource-exhausted/.test(c)) return L('الحد اليومي للتخزين خلص. بياناتك على الجهاز، وهنكمّل بكرة.', 'نفد الحد اليومي للتخزين. بياناتك على الجهاز، وسنكمل غدًا.', 'The daily storage limit is used up. Your data is on this device and we will continue tomorrow.');
    return L('حصل خطأ', 'حدث خطأ', 'Something went wrong') + (c ? ' (' + c + ')' : '') + '.';
  }

  /* ---------- the signed-in account ---------- */
  function saveMark() { if (st.me) writeJSON(K_MARK, st.me); else writeJSON(K_MARK, null); }
  function isParent() { return !!(st.me && st.me.roles.length === 1 && st.me.roles[0] === 'parent'); }
  function onUser(u) {
    var prev = st.me;
    st.user = u || null;
    if (!u) {
      st.ready = true;
      if (prev) sessionEnded(prev.uid);
      notify(); return;
    }
    if (prev && prev.uid !== u.uid) { endLocal(prev.uid, true); }
    loadMe(u).then(function () { st.ready = true; notify(); if (st.me && st.me.roles.length) startSession(); });
  }
  function loadMe(u) {
    var base = { uid: u.uid, email: (u.email || '').toLowerCase(), verified: !!u.emailVerified, name: u.displayName || '', roles: [], role: '', admin: '' };
    return st.db.collection('hubUsers').doc(u.uid).get().then(function (snap) {
      if (snap.exists) {
        var d = snap.data(), keep = st.me && st.me.uid === u.uid ? st.me : {};
        st.me = Object.assign(base, { name: d.name || base.name, roles: d.roles || [], role: (d.roles || []).indexOf(keep.role) > -1 ? keep.role : d.activeRole, profile: d.profile || {}, consents: d.consents || {}, consentVersion: d.consentVersion || '', created: d.createdAt && d.createdAt.toMillis ? d.createdAt.toMillis() : 0, admin: keep.admin || '' });
      } else if (!(st.me && st.me.uid === u.uid && st.me.roles && st.me.roles.length)) st.me = Object.assign(base, { incomplete: true });   /* a registration may have just written it */
      if (st.mode !== 'on') { st.mode = 'on'; writeJSON(K_PROBE, { s: 'on', t: Date.now() }); }
      applyRole(); saveMark(); notify();
      return detectAdmin();
    }, function (e) {
      if (/permission-denied/.test((e && e.code) || '')) {           /* rules not published: stay on this device */
        writeJSON(K_PROBE, { s: 'local', t: Date.now() }); st.mode = 'local'; st.me = null; saveMark(); notify(); return;
      }
      if (st.me && st.me.uid === u.uid) { st.me.verified = !!u.emailVerified; return; }   /* offline: keep the cached account */
      st.me = Object.assign(base, { incomplete: true, offline: true });
    });
  }
  /* Admin role: a hub admin document, else the owner (only the owner may list the audit log). */
  function detectAdmin() {
    if (!st.me || !st.user || !st.user.emailVerified) { if (st.me) st.me.admin = ''; return Promise.resolve(); }
    var me = st.me;
    return st.db.collection('admins').doc(me.uid).get().then(function (s) {
      var d = s.exists ? s.data() : null;
      if (d && d.role === 'hub' && ['supervisor', 'support', 'content'].indexOf(d.hubRole) > -1) return d.hubRole;
      return st.db.collection('hubAudit').limit(1).get().then(function () { return 'owner'; }, function () { return ''; });
    }, function () { return ''; }).then(function (r) {
      me.admin = isParent() && r !== 'owner' ? '' : r; saveMark(); notify();
      if (!r && me.email) return st.db.collection('invites').doc(me.email).get().then(function (s) { st.invite = s.exists && s.data().hubRole ? { hubRole: s.data().hubRole } : null; notify(); }, function () {});
    });
  }
  function applyRole() {
    if (!st.hooks) return;
    var S = st.hooks.state(), r = st.me && st.me.role ? st.me.role : '';
    if (S.role !== r) { S.role = r; st.hooks.persist(); }
  }

  /* ---------- parts: the hub state split for small documents and precise rules ---------- */
  function strip(k, v) { var s = SECRET[k]; if (!s || !v || typeof v !== 'object') return v; var o = {}; Object.keys(v).forEach(function (x) { if (s.indexOf(x) < 0) o[x] = v[x]; }); return o; }
  function partsOf(S, parentOnly) {
    var out = { core: { profile: S.profile || {} }, projects: S.projects || [], kids: S.kids || [] }, m = S.mods || {};
    Object.keys(m).forEach(function (k) { if (/^[a-z0-9]{1,24}$/.test(k) && m[k] && typeof m[k] === 'object') out['mods-' + k] = strip(k, m[k]); });
    if (parentOnly) Object.keys(out).forEach(function (k) { if (PARENT_PARTS.indexOf(k) < 0) delete out[k]; });
    return out;
  }
  function applyPart(S, name, val) {
    if (name === 'core') S.profile = val && val.profile && typeof val.profile === 'object' ? val.profile : {};
    else if (name === 'projects') S.projects = Array.isArray(val) ? val : [];
    else if (name === 'kids') S.kids = Array.isArray(val) ? val : [];
    else if (name.indexOf('mods-') === 0) {
      var k = name.slice(5), keep = {}; if (!S.mods || typeof S.mods !== 'object') S.mods = {};
      (SECRET[k] || []).forEach(function (x) { if (S.mods[k] && x in S.mods[k]) keep[x] = S.mods[k][x]; });
      S.mods[k] = Object.assign(val && typeof val === 'object' ? val : {}, keep);
    }
  }
  function emptyState(S) { S.role = st.me && st.me.role ? st.me.role : ''; S.profile = {}; S.projects = []; S.kids = []; S.mods = {}; }
  /* How much real content a state holds (projects, children, profile fields, saved items in sections). */
  function weight(S) {
    var n = (S.projects || []).length + (S.kids || []).length + Object.keys(S.profile || {}).filter(function (k) { return String(S.profile[k] || '').trim(); }).length;
    function walk(v, d) { if (d > 6 || v == null) return; if (Array.isArray(v)) { n += v.length; v.forEach(function (x) { if (x && typeof x === 'object') walk(x, d + 1); }); } else if (typeof v === 'object') Object.keys(v).forEach(function (k) { if (['v', 'last', 'sound', 'da', 'key', 'cfg', 'seen'].indexOf(k) < 0) walk(v[k], d + 1); }); }
    walk(S.mods || {}, 0);
    return n;
  }
  /* Merge two copies without losing anything: lists of items with ids are united (the newer item wins
     when both have it), maps are merged key by key, and for plain values the first copy wins. */
  function mergeVals(a, b) {
    if (Array.isArray(a) && Array.isArray(b)) {
      var ids = a.concat(b).every(function (x) { return x && typeof x === 'object' && x.id != null; });
      if (!ids) return a.length ? a : b;
      var out = a.slice(), at = {};
      out.forEach(function (x, i) { at[x.id] = i; });
      b.forEach(function (x) { if (at[x.id] == null) out.push(x); else { var y = out[at[x.id]]; if (String(x.updated || '') > String(y.updated || '')) out[at[x.id]] = x; } });
      return out;
    }
    if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
      var o = {}; Object.keys(b).forEach(function (k) { o[k] = b[k]; }); Object.keys(a).forEach(function (k) { o[k] = k in b ? mergeVals(a[k], b[k]) : a[k]; }); return o;
    }
    return a == null || a === '' ? b : a;
  }

  function meta(uid) { var m = readJSON(K_SYNC); return m && m.uid === uid && m.parts ? m : { uid: uid, parts: {} }; }
  function partsCol(uid) { return st.db.collection('hubData').doc(uid || st.me.uid).collection('parts'); }
  function group(docs) {
    var by = {}, out = {};
    docs.forEach(function (d) { var x = d.data(), name = d.id.split('.')[0]; (by[name] = by[name] || []).push(x); });
    Object.keys(by).forEach(function (name) {
      var list = by[name], first = list.filter(function (x) { return x.i === 0; })[0]; if (!first) return;
      var chunks = []; list.forEach(function (x) { if (x.at === first.at && x.n === first.n) chunks[x.i] = x.data; });
      for (var i = 0; i < first.n; i++) if (typeof chunks[i] !== 'string') return;   /* incomplete: a write is still arriving */
      out[name] = { at: first.at, n: first.n, json: chunks.join('') };
    });
    return out;
  }
  function parse(json) { try { return JSON.parse(json); } catch (e) { return undefined; } }

  /* Last write wins per part, by the time the part last changed on the device that wrote it. */
  function mergeRemote(remote) {
    var S = st.hooks.state(), M = meta(st.me.uid), local = partsOf(S, isParent()), changed = false;
    Object.keys(remote).forEach(function (name) {
      if (isParent() && PARENT_PARTS.indexOf(name) < 0) return;
      var r = remote[name], m = M.parts[name], rv = parse(r.json); if (rv === undefined) return;
      var lj = name in local ? JSON.stringify(local[name]) : null, lh = lj == null ? null : hash(lj), rh = hash(r.json);
      if (lh === rh) { M.parts[name] = { h: rh, at: Math.max(r.at, m ? m.at : 0), n: r.n, ok: true }; return; }
      if (!m && lj != null && weight({ mods: { x: local[name] } }) > 0) {          /* both sides new to each other: keep both */
        applyPart(S, name, mergeVals(rv, local[name])); M.parts[name] = { h: '', at: Date.now(), n: r.n, ok: false }; changed = true; return;
      }
      var clean = m && m.ok && m.h === lh, localAt = m ? (clean || m.h === lh ? m.at : Date.now()) : 0;
      if (r.at > localAt || lj == null) { applyPart(S, name, rv); M.parts[name] = { h: rh, at: r.at, n: r.n, ok: true }; changed = true; }
      else if (clean) M.parts[name] = m;
    });
    writeJSON(K_SYNC, M);
    if (changed) { st.hooks.persist(); }
    return changed;
  }

  function schedule() {
    if (!syncing()) return;
    clearTimeout(st.timer); setSync(navigator.onLine === false ? 'offline' : 'pending');
    st.timer = setTimeout(push, 1500);
  }
  function syncing() { return st.mode === 'on' && st.user && st.me && st.me.roles.length && !st.paused && st.db && st.session; }
  function push() {
    if (!syncing()) return Promise.resolve(false);
    if (st.pushing) { st.again = true; return st.pushing; }
    var uid = st.me.uid, S = st.hooks.state(), parts = partsOf(S, isParent()), M = meta(uid), jobs = [], total = 0;
    Object.keys(parts).forEach(function (name) {
      var json = JSON.stringify(parts[name]), h = hash(json), m = M.parts[name]; total += json.length;
      if (m && m.h === h && m.ok) return;
      if (!m || m.h !== h) m = M.parts[name] = { h: h, at: Date.now(), n: m ? m.n : 0, ok: false };
      jobs.push({ name: name, json: json, m: m });
    });
    writeJSON(K_SYNC, M);
    if (!jobs.length) { setSync('ok'); return Promise.resolve(true); }
    setSync(navigator.onLine === false ? 'offline' : 'saving');
    var col = partsCol(uid), chain = Promise.resolve(), tooBig = '';
    jobs.forEach(function (j) {
      chain = chain.then(function () {
        var chunks = []; for (var i = 0; i === 0 || i < j.json.length; i += CHUNK) chunks.push(j.json.slice(i, i + CHUNK));
        if (chunks.length > MAX_CHUNKS) { tooBig = j.name; return; }
        var b = st.db.batch(), ts = TS();
        chunks.forEach(function (c, i) { b.set(col.doc(i ? j.name + '.' + i : j.name), { v: 1, at: j.m.at, n: chunks.length, i: i, data: c, updatedAt: ts }); });
        for (var k = chunks.length; k < (j.m.n || 0); k++) b.delete(col.doc(j.name + '.' + k));
        return b.commit().then(function () { var M2 = meta(uid), cur = M2.parts[j.name]; j.m.n = chunks.length; if (!cur || cur.h === j.m.h) { j.m.ok = true; M2.parts[j.name] = j.m; writeJSON(K_SYNC, M2); } });
      });
    });
    st.pushing = chain.then(function () {
      var n = 0; Object.keys(meta(uid).parts).forEach(function (k) { n += meta(uid).parts[k].n || 1; });
      return st.db.collection('hubData').doc(uid).set({ at: Date.now(), n: Math.min(n, 400), bytes: total, updatedAt: TS() });
    }).then(function () {
      st.pushing = null; st.retry = 0;
      if (tooBig) { setSync('error', 'big'); return false; }
      if (st.again) { st.again = false; return push(); }
      var ok = allSynced(); setSync(ok ? 'ok' : 'pending');
      if (isParent() && (!st.linkPush || Date.now() - st.linkPush > 60000) && jobs.some(function (j) { return j.name === 'kids' || j.name === 'mods-kids' || j.name === 'mods-cases'; })) { st.linkPush = Date.now(); API.links.pushAll().catch(function () {}); }
      return ok;
    }, function (e) {
      st.pushing = null; var c = (e && e.code) || '';
      if (/resource-exhausted/.test(c)) { setSync('error', 'quota'); st.timer = setTimeout(push, 15 * 60000); }
      else if (/permission-denied/.test(c) && (st.retry = (st.retry || 0) + 1) < 3) { setSync('pending'); st.timer = setTimeout(push, 2500); }
      else if (/permission-denied/.test(c)) setSync('error', 'perm');
      else { setSync('offline'); st.timer = setTimeout(push, 30000); }
      return false;
    });
    return st.pushing;
  }
  function allSynced() {
    if (!st.me) return true;
    var parts = partsOf(st.hooks.state(), isParent()), M = meta(st.me.uid);
    return Object.keys(parts).every(function (name) { var m = M.parts[name]; return m && m.ok && m.h === hash(JSON.stringify(parts[name])); });
  }
  function flush(ms) {
    clearTimeout(st.timer);
    if (!syncing()) return Promise.resolve(allSynced());
    var t = new Promise(function (res) { setTimeout(function () { res(false); }, ms || 8000); });
    return Promise.race([push().then(function () { return allSynced(); }), t]);
  }
  function listen() {
    if (st.unsub) st.unsub();
    st.unsub = partsCol().onSnapshot(function (snap) {
      if (snap.metadata && snap.metadata.hasPendingWrites) return;
      if (mergeRemote(group(snap.docs))) { if (st.hooks.refresh) st.hooks.refresh(); }
      if (allSynced()) setSync('ok'); else schedule();
    }, function (e) { setSync(/permission/.test((e && e.code) || '') ? 'error' : 'offline', /permission/.test((e && e.code) || '') ? 'perm' : ''); });
  }

  /* After sign-in: restore what this device left unsynced, ask before mixing device data into an account,
     and never overwrite the cloud copy without asking. */
  function startSession() {
    if (st.session === st.me.uid) return;
    var uid = st.me.uid, M = readJSON(K_SYNC), S = st.hooks.state();
    st.session = uid;
    if (isParent()) setTimeout(function () { if (st.session === uid) API.links.pushAll().catch(function () {}); }, 2500);   /* keep linked specialists' copy current */
    if (M && M.uid === uid) { applyRole(); listen(); schedule(); return; }
    st.paused = true; setSync('pending');
    partsCol(uid).get().then(function (snap) {
      var remote = group(snap.docs), pend = readJSON(K_PEND + uid);
      if (pend && pend.S) {
        Object.keys(pend.S).forEach(function (k) { S[k] = pend.S[k]; }); writeJSON(K_SYNC, pend.meta); writeJSON(K_PEND + uid, null);
        st.paused = false; mergeRemote(remote); applyRole(); st.hooks.persist(); listen(); schedule(); if (st.hooks.refresh) st.hooks.refresh(true); return;
      }
      var device = JSON.parse(JSON.stringify(S)), dev = weight(device);
      function adopt(mergeDevice) {
        emptyState(S); var M2 = { uid: uid, parts: {} };
        Object.keys(remote).forEach(function (name) { if (isParent() && PARENT_PARTS.indexOf(name) < 0) return; var v = parse(remote[name].json); if (v === undefined) return; applyPart(S, name, v); M2.parts[name] = { h: hash(remote[name].json), at: remote[name].at, n: remote[name].n, ok: true }; });
        if (mergeDevice) {
          var dp = partsOf(device, isParent()), cur = partsOf(S, isParent());
          Object.keys(dp).forEach(function (name) { if (weight({ mods: { x: dp[name] } }) || name === 'core') applyPart(S, name, name in remote ? mergeVals(cur[name], dp[name]) : dp[name]); });
          (SECRET.explore || []).forEach(function (x) { if (device.mods && device.mods.explore && x in device.mods.explore) { S.mods.explore = S.mods.explore || {}; S.mods.explore[x] = device.mods.explore[x]; } });
        } else if (dev) writeJSON(K_STASH, { S: device, at: Date.now() });
        writeJSON(K_SYNC, M2); st.paused = false; applyRole(); st.hooks.persist(); listen(); schedule(); if (st.hooks.refresh) st.hooks.refresh(true);
      }
      if (!dev) { adopt(false); return; }
      var info = { cloud: Object.keys(remote).length > 0, projects: (device.projects || []).length, kids: (device.kids || []).length, parent: isParent(), parts: Object.keys(partsOf(device, false)).length };
      ui('migrate', info, function (choice) { adopt(choice === 'merge'); toast(choice === 'merge' ? L('اتنقلت بيانات الجهاز لحسابك', 'نُقلت بيانات الجهاز إلى حسابك', 'This device’s data was moved to your account') : L('فتحنا بيانات حسابك. بيانات الجهاز اتحفظت جنب', 'فتحنا بيانات حسابك، وحُفظت بيانات الجهاز جانبًا', 'Your account’s data is open. This device’s data was set aside')); });
    }, function (e) { st.paused = false; st.session = null; setSync(/permission/.test((e && e.code) || '') ? 'error' : 'offline', ''); });
  }
  /* The account's data leaves the device: on sign-out after a confirmed sync, or kept aside (locked) if it is not synced. */
  function endLocal(uid, keepUnsynced) {
    if (st.unsub) { st.unsub(); st.unsub = null; }
    clearTimeout(st.timer);
    var S = st.hooks ? st.hooks.state() : null;
    if (S && keepUnsynced && st.me && !allSynced()) writeJSON(K_PEND + uid, { S: JSON.parse(JSON.stringify(S)), meta: readJSON(K_SYNC), at: Date.now() });
    if (S) { emptyState(S); S.role = ''; st.hooks.persist(); }
    writeJSON(K_SYNC, null);
    try { localStorage.removeItem('hub-assistant-key'); } catch (e) {}
    st.session = null; st.me = null; st.invite = null; saveMark(); setSync('idle');
  }
  function sessionEnded(uid) { endLocal(uid, true); toast(L('خرجت من حسابك. ادخل تاني علشان تكمّل.', 'خرجت من حسابك. سجّل الدخول مرة أخرى لتكمل.', 'You were signed out. Sign in again to continue.')); if (st.hooks && st.hooks.refresh) st.hooks.refresh(true); }

  function ui(what, info, done) {
    if (!st.hooks || !st.hooks.loadMod) return done && done('cloud');
    st.hooks.loadMod('account', function (ok) { if (ok && window.HubAccountUI) window.HubAccountUI[what](info, done); else if (done) done('cloud'); });
  }

  /* ---------- registration and sign-in ---------- */
  var acs = function () { return { url: location.origin + location.pathname + '#account' }; };
  function sendVer(u) { return u.sendEmailVerification(acs()).catch(function (e) { if (/continue-uri|unauthorized/.test((e && e.code) || '')) return u.sendEmailVerification(); throw e; }); }
  function cleanProfile(role, f) {
    f = f || {}; var s = function (v, n) { return String(v || '').trim().slice(0, n); };
    if (role === 'researcher') return { level: s(f.level, 40), field: s(f.field, 80), institution: s(f.institution, 120) };
    if (role === 'specialist') return { profession: s(f.profession, 60), workplace: s(f.workplace, 120), qualified: true };
    if (role === 'student') return { university: s(f.university, 120), year: s(f.year, 30) };
    return { relation: s(f.relation, 30) };
  }
  /* Writes hubUsers/{uid} for a new account, or adds a professional role to an existing one. */
  function writeAccount(role, name, fields) {
    var u = st.user, me = st.me || {}, roles = (me.roles || []).slice();
    if (!u) return Promise.reject({ code: 'no-user' });
    if (roles.indexOf('parent') > -1 || (roles.length && role === 'parent')) return Promise.reject({ code: 'parent-exclusive' });
    if (roles.indexOf(role) < 0) roles.push(role);
    var profile = Object.assign({}, me.profile || {}), consents = Object.assign({}, me.consents || {});
    profile[role] = cleanProfile(role, fields); consents[role] = CONSENT_VERSION;
    var doc = { roles: roles, activeRole: role, name: String(name || me.name || '').trim().slice(0, 60), email: (u.email || '').toLowerCase(), consentVersion: CONSENT_VERSION, consents: consents, profile: profile, updatedAt: TS() };
    if (!doc.email) delete doc.email;
    var ref = st.db.collection('hubUsers').doc(u.uid);
    var first = !(me.roles && me.roles.length);
    if (first) doc.createdAt = TS();
    return (first ? ref.set(doc) : ref.update(doc)).then(function () {
      st.me = Object.assign(me, { uid: u.uid, email: doc.email || '', name: doc.name, roles: roles, role: role, profile: profile, consents: consents, consentVersion: CONSENT_VERSION, incomplete: false });
      if (first) st.me.created = Date.now();
      applyRole(); saveMark(); notify(); startSession(); return st.me;
    });
  }
  var API = {
    CONSENT_VERSION: CONSENT_VERSION, PRO: PRO, ADMIN_ROLES: ADMIN_ROLES,
    mode: function () { return st.mode; },
    ready: function () { return st.ready || st.mode !== 'on'; },
    who: function () {
      if (st.mode !== 'on' || !st.me) return { mode: st.mode, signedIn: false, role: '', roles: [], admin: '' };
      var m = st.me; return { mode: 'on', signedIn: true, uid: m.uid, email: m.email, verified: !!(st.user ? st.user.emailVerified : m.verified), name: m.name, roles: m.roles.slice(), role: m.role, admin: m.admin || '', incomplete: !m.roles.length, profile: m.profile || {}, consents: m.consents || {}, created: m.created || 0, invite: st.invite };
    },
    sync: function () { return { state: st.sync, why: st.syncWhy, online: navigator.onLine !== false }; },
    error: function () { return lastError; },
    init: function (hooks) {
      st.hooks = hooks;
      if (st.mode === 'off') return;
      if (st.me) { applyRole(); sdk().catch(function () { setSync('offline'); }); }
      probe().then(function (s) {
        if (s === st.mode || st.me) return;
        st.mode = s; notify();
      });
      window.addEventListener('online', function () { if (syncing()) schedule(); });
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && syncing()) push(); });
    },
    start: function () { if (st.mode !== 'on') return probe(true).then(function (s) { if (s === 'on') { st.mode = 'on'; notify(); return sdk(); } st.mode = s; notify(); throw { code: 'not-active' }; }); return sdk(); },
    changed: function () { if (syncing()) schedule(); },
    flush: flush, synced: function () { return allSynced(); },
    signUp: function (email, pw, role, name, fields) {
      return API.start().then(function () { return st.auth.createUserWithEmailAndPassword(String(email).trim(), pw); }).then(function (c) {
        st.user = c.user; st.me = { uid: c.user.uid, email: (c.user.email || '').toLowerCase(), verified: false, name: name, roles: [], role: '', admin: '', incomplete: true };
        return c.user.updateProfile({ displayName: String(name).slice(0, 60) }).catch(function () {}).then(function () { return writeAccount(role, name, fields); }).then(function () { return sendVer(c.user).catch(function () {}); });
      });
    },
    signIn: function (email, pw) { return API.start().then(function () { return st.auth.signInWithEmailAndPassword(String(email).trim(), pw); }); },
    google: function () {
      return API.start().then(function () {
        var P = new st.fb.auth.GoogleAuthProvider();
        return st.auth.signInWithPopup(P).catch(function (e) {
          if (/popup-blocked|network|internal|web-storage|operation-not-supported/.test((e && e.code) || '')) return st.auth.signInWithRedirect(P).then(function () { return { redirect: true }; });
          throw e;
        });
      });
    },
    reset: function (email) { return API.start().then(function () { return st.auth.sendPasswordResetEmail(String(email).trim(), acs()).catch(function (e) { if (/continue-uri|unauthorized/.test((e && e.code) || '')) return st.auth.sendPasswordResetEmail(String(email).trim()); throw e; }); }); },
    resend: function () { return st.user ? sendVer(st.user) : Promise.reject({ code: 'no-user' }); },
    refreshUser: function () { if (!st.user) return Promise.resolve(); return st.user.reload().then(function () { return st.user.getIdToken(true); }).then(function () { if (st.me) st.me.verified = !!st.user.emailVerified; saveMark(); return detectAdmin(); }).then(notify); },
    register: function (role, name, fields) { if (PRO.concat('parent').indexOf(role) < 0) return Promise.reject({ code: 'role' }); return writeAccount(role, name, fields); },
    switchRole: function (r) {
      if (!st.me || st.me.roles.indexOf(r) < 0) return Promise.reject({ code: 'role' });
      st.me.role = r; applyRole(); saveMark(); notify();
      var d = { roles: st.me.roles, activeRole: r, name: st.me.name, consentVersion: st.me.consentVersion || CONSENT_VERSION, consents: st.me.consents, profile: st.me.profile || {}, updatedAt: TS() };
      if (st.me.email) d.email = st.me.email;
      return st.db.collection('hubUsers').doc(st.me.uid).update(d).catch(function () {});
    },
    signOut: function (force) {
      var uid = st.me && st.me.uid;
      return flush(8000).then(function (ok) {
        if (!ok && !force) return { unsynced: true };
        endLocal(uid, true);
        return (st.auth ? st.auth.signOut() : Promise.resolve()).then(function () { notify(); return { ok: true, kept: !ok }; });
      });
    },
    stashed: function () { return readJSON(K_STASH); },
    restoreStash: function () { var x = readJSON(K_STASH); if (!x || !x.S || st.me) return false; var S = st.hooks.state(); Object.keys(x.S).forEach(function (k) { S[k] = x.S[k]; }); S.role = ''; st.hooks.persist(); writeJSON(K_STASH, null); return true; },
    dropStash: function () { writeJSON(K_STASH, null); },
    exportMine: function () { var S = st.hooks.state(); return { account: API.who(), exported: new Date().toISOString(), data: partsOf(S, isParent()) }; },
    /* Removes this account's data from the cloud (and the account itself when Firebase allows it). */
    deleteMine: function () {
      var uid = st.me.uid;
      return API.links.list().then(function (ls) { return Promise.all(ls.filter(function (l) { return l.status === 'active'; }).map(function (l) { return API.links.revoke(l.id).catch(function () {}); })); }, function () {}).then(function () {
        return partsCol(uid).get();
      }).then(function (snap) {
        var b = st.db.batch(); snap.docs.forEach(function (d) { b.delete(d.ref); });
        b.delete(st.db.collection('hubData').doc(uid)); b.delete(st.db.collection('hubUsers').doc(uid)); return b.commit();
      }).then(function () {
        writeJSON(K_SYNC, null); endLocal(uid, false);
        return st.user.delete().then(function () { return { account: true }; }, function () { return st.auth.signOut().then(function () { return { account: false }; }); });
      }).then(function (r) { notify(); return r; });
    },
    acceptInvite: function () {
      if (!st.invite || !st.me) return Promise.reject({ code: 'no-invite' });
      var me = st.me, hr = st.invite.hubRole;
      return st.db.collection('admins').doc(me.uid).set({ role: 'hub', hubRole: hr, email: me.email, name: (me.name || '').slice(0, 60), added: TS() }).then(function () {
        return st.db.collection('invites').doc(me.email).delete().catch(function () {});
      }).then(function () { me.admin = hr; st.invite = null; saveMark(); notify(); return hr; });
    },
    /* For the admin console, loaded on demand. */
    db: function () { return st.db; }, fb: function () { return st.fb; }, TS: function () { return TS(); },
    group: group, parse: parse, partsOf: partsOf, weight: weight, mergeVals: mergeVals, hash: hash, msg: msg, rand: rand,
    day: function () { return Math.floor(Date.now() / 86400000); },
    /* Daily access record: the rules let an admin read another account only after writing it. */
    gate: function (target) {
      var me = st.me, d = API.day(), k = me.uid + '_' + target + '_' + d;
      if (API.gate.done[k]) return Promise.resolve();
      var mk = function (day) { return st.db.collection('hubAudit').doc(me.uid + '_' + target + '_' + day).set({ by: me.uid, email: me.email, target: target, what: 'open', day: day, at: TS() }); };
      return mk(d).then(function () { API.gate.done[k] = 1; }, function () { API.gate.done[k] = 1; /* already written today (create-only) */ });
    },
    audit: function (target, what) { var me = st.me; return st.db.collection('hubAudit').doc(me.uid + '_' + rand(12)).set({ by: me.uid, email: me.email, target: target, what: String(what).slice(0, 60), day: API.day(), at: TS() }); }
  };
  API.gate.done = {};

  /* ---------- parent-specialist links ---------- */
  function firstName(s) { return String(s || '').trim().split(/\s+/)[0].slice(0, 40); }
  function linkRef(id) { return st.db.collection('hubLinks').doc(id); }
  function kidPayload(kid) { var S = st.hooks.state(), acc = (((S.mods || {}).cases || {}).accounts || []).filter(function (a) { return a.kidId === kid.id && a.src !== 'import' && a.src !== 'link'; }).slice(0, 12); return { child: { id: kid.id, name: firstName(kid.child), age: kid.age, grade: kid.grade, consent: kid.date || '' }, accounts: acc.map(function (a) { return window.HubCases ? window.HubCases.accPayload(a) : { v: 1, t: 'parent-account', d: a.date, k: a.kid, a: a.a }; }) }; }
  function activityPayload(kid) {
    var log = ((((st.hooks.state().mods || {}).kids || {}).log || {})[kid.id] || []).slice(-400), json;
    while ((json = JSON.stringify({ log: log })).length > 190000 && log.length) log = log.slice(Math.ceil(log.length / 4));
    return json;
  }
  API.links = {
    list: function () {
      var me = st.me; if (!me) return Promise.resolve([]);
      var f = isParent() ? 'parentUid' : 'specialistUid';
      return st.db.collection('hubLinks').where(f, '==', me.uid).get().then(function (s) { return s.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }); });
    },
    codes: function () { return st.db.collection('hubLinkCodes').where('parentUid', '==', st.me.uid).get().then(function (s) { return s.docs.map(function (d) { var x = d.data(); return { id: d.id, childId: x.childId, child: x.child, scopes: x.scopes, expires: x.expiresAt && x.expiresAt.toMillis ? x.expiresAt.toMillis() : 0 }; }); }); },
    makeCode: function (kid, scopes) {
      var code = rand(10, CODE_ABC), exp = st.fb.firestore.Timestamp.fromMillis(Date.now() + 47 * 3600000);
      return st.db.collection('hubLinkCodes').doc(code).set({ parentUid: st.me.uid, childId: kid.id, child: firstName(kid.child), scopes: scopes, createdAt: TS(), expiresAt: exp }).then(function () { return { code: code, expires: exp.toMillis() }; });
    },
    dropCode: function (code) { return st.db.collection('hubLinkCodes').doc(code).delete(); },
    redeem: function (code) {
      code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{10}$/.test(code)) return Promise.reject({ code: 'bad-code' });
      var ref = st.db.collection('hubLinkCodes').doc(code);
      return ref.get().then(function (s) {
        if (!s.exists) throw { code: 'bad-code' };
        var c = s.data(); if (c.expiresAt && c.expiresAt.toMillis() < Date.now()) throw { code: 'expired-code' };
        var ts = TS();
        return linkRef(code).set({ parentUid: c.parentUid, specialistUid: st.me.uid, childId: c.childId, child: c.child, scopes: c.scopes, status: 'active', createdAt: ts, updatedAt: ts }).then(function () {
          ref.delete().catch(function () {}); return { id: code, child: c.child };
        });
      });
    },
    revoke: function (id) { return linkRef(id).update({ status: 'revoked', revokedBy: st.me.uid, updatedAt: TS() }); },
    /* Parent side: hand the specialist the child's record (with narratives sent through the link) and the play log. */
    pushChild: function (l) {
      var kid = (st.hooks.state().kids || []).filter(function (k) { return k.id === l.childId; })[0]; if (!kid || l.status !== 'active') return Promise.resolve(false);
      var jobs = [];
      if (l.scopes.indexOf('record') > -1) jobs.push(linkRef(l.id).collection('child').doc('record').set({ v: 1, data: JSON.stringify(kidPayload(kid)), at: TS() }));
      if (l.scopes.indexOf('activity') > -1) jobs.push(linkRef(l.id).collection('child').doc('activity').set({ v: 1, data: activityPayload(kid), at: TS() }));
      return Promise.all(jobs).then(function () { return true; });
    },
    pushAll: function () { return API.links.list().then(function (ls) { return Promise.all(ls.filter(function (l) { return l.status === 'active'; }).map(function (l) { return API.links.pushChild(l).catch(function () { return false; }); })); }); },
    /* Specialist side. */
    child: function (id) {
      var c = linkRef(id).collection('child'), out = {};
      return Promise.all(['record', 'activity'].map(function (k) { return c.doc(k).get().then(function (s) { out[k] = s.exists ? parse(s.data().data) : null; out[k + 'At'] = s.exists && s.data().at && s.data().at.toMillis ? s.data().at.toMillis() : 0; }, function () { out[k] = null; }); })).then(function () { return out; });
    },
    share: function (id, title, text) { return linkRef(id).collection('shared').doc('progress-' + rand(10)).set({ kind: 'progress', title: String(title).slice(0, 120), text: String(text).slice(0, 8000), at: TS() }); },
    reports: function (id) { return linkRef(id).collection('shared').get().then(function (s) { return s.docs.map(function (d) { var x = d.data(); return { id: d.id, title: x.title, text: x.text, at: x.at && x.at.toMillis ? x.at.toMillis() : 0 }; }).sort(function (a, b) { return b.at - a.at; }); }); },
    unshare: function (id, rid) { return linkRef(id).collection('shared').doc(rid).delete(); }
  };
  /* Link calls may come right after a reload, before the SDK and the account are ready: wait for them. */
  function dbReady() {
    if (st.db && st.ready && st.me) return Promise.resolve();
    return sdk().then(function () { return new Promise(function (res, rej) { var n = 0; (function t() { if (st.ready && st.me) return res(); if (++n > 80) return rej({ code: 'unavailable' }); setTimeout(t, 125); })(); }); });
  }
  Object.keys(API.links).forEach(function (k) { var f = API.links[k]; API.links[k] = function () { var a = arguments; return dbReady().then(function () { return f.apply(null, a); }); }; });
  window.HubAccounts = API;
})();
