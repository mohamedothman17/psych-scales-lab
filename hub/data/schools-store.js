/* OSOM for schools: phase 1 data on this device. IndexedDB database `osom-school-v1`, deliberately outside the hub
   state (accounts.js copies hub state parts to the cloud; school data must never ride along). A tiny wrapper, no
   library: load everything, write in one transaction (all or nothing). When IndexedDB is unavailable (some private
   windows), it runs from memory and says so. The backup file is JSON inside, encrypted with AES-GCM 256 and a key
   from a passphrase (PBKDF2-SHA-256, 310,000 iterations, random salt and IV), all through WebCrypto. */
(function (root) {
  'use strict';
  var NAME = 'osom-school-v1', VERSION = 1, FORMAT = 'osom-school', FILE_VERSION = 1, ITER = 310000;
  var STORES = ['inst', 'units', 'rooms', 'subjects', 'staff', 'lessons', 'tt', 'duties', 'days', 'students', 'att', 'bookings', 'imports', 'meta'];
  var SINGLE = { inst: 1 };
  var subtle = (root.crypto || (typeof globalThis !== 'undefined' && globalThis.crypto) || {}).subtle;

  function empty() { var d = {}; STORES.forEach(function (s) { d[s] = SINGLE[s] ? null : []; }); return d; }
  function rid() { var a = new Uint8Array(6); (root.crypto || globalThis.crypto).getRandomValues(a); return Array.prototype.map.call(a, function (x) { return (x % 36).toString(36); }).join('') + Date.now().toString(36).slice(-3); }

  /* ---------- the database ---------- */
  var db = null, mem = null, device = 'device';
  function idb() { try { return root.indexedDB || null; } catch (e) { return null; } }
  function open() {
    if (db || mem) return Promise.resolve();
    var I = idb();
    if (!I) { mem = empty(); return Promise.resolve(); }
    return new Promise(function (res) {
      var rq;
      try { rq = I.open(NAME, VERSION); } catch (e) { mem = empty(); res(); return; }
      rq.onupgradeneeded = function () { var d = rq.result; STORES.forEach(function (s) { if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' }); }); };
      rq.onsuccess = function () { db = rq.result; db.onversionchange = function () { try { db.close(); } catch (e) {} db = null; }; res(); };
      rq.onerror = function () { mem = empty(); res(); };
      rq.onblocked = function () { mem = empty(); res(); };
    });
  }
  function loadAll() {
    return open().then(function () {
      if (mem) return JSON.parse(JSON.stringify(mem));
      return new Promise(function (res, rej) {
        var out = empty(), t = db.transaction(STORES, 'readonly');
        STORES.forEach(function (s) {
          var rq = t.objectStore(s).getAll();
          rq.onsuccess = function () { if (SINGLE[s]) out[s] = rq.result[0] || null; else out[s] = rq.result; };
        });
        t.oncomplete = function () { res(out); };
        t.onerror = function () { rej(t.error); };
      });
    });
  }
  /* ops: [{ s, put: record } | { s, del: id } | { s, clear: true }] in one transaction. */
  function tx(ops) {
    if (!ops.length) return Promise.resolve();
    return open().then(function () {
      if (mem) {
        ops.forEach(function (o) {
          if (SINGLE[o.s]) { if (o.put) mem[o.s] = clone(o.put); else mem[o.s] = null; return; }
          var l = mem[o.s];
          if (o.clear) { mem[o.s] = []; return; }
          var i = -1; for (var k = 0; k < l.length; k++) if (l[k].id === (o.put ? o.put.id : o.del)) { i = k; break; }
          if (o.put) { if (i > -1) l[i] = clone(o.put); else l.push(clone(o.put)); } else if (i > -1) l.splice(i, 1);
        });
        return;
      }
      return new Promise(function (res, rej) {
        var names = {}; ops.forEach(function (o) { names[o.s] = 1; });
        var t = db.transaction(Object.keys(names), 'readwrite');
        ops.forEach(function (o) { var st = t.objectStore(o.s); if (o.clear) st.clear(); else if (o.put) st.put(o.put); else st.delete(o.del); });
        t.oncomplete = function () { res(); };
        t.onerror = function () { rej(t.error || { code: 'tx' }); };
        t.onabort = function () { rej(t.error || { code: 'abort' }); };
      });
    });
  }
  function clearAll() { return tx(STORES.map(function (s) { return { s: s, clear: true }; })); }
  function stamp(rec) { rec.updatedAt = Date.now(); rec.by = device; rec.v = 1; return rec; }
  function clone(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
  function estimate() {
    try { if (navigator.storage && navigator.storage.estimate) return navigator.storage.estimate(); } catch (e) {}
    return Promise.resolve(null);
  }
  function persist() {
    try { if (navigator.storage && navigator.storage.persist) return navigator.storage.persisted().then(function (p) { return p || navigator.storage.persist(); }); } catch (e) {}
    return Promise.resolve(false);
  }
  /* bytes the data takes as JSON (what the backup file holds) */
  function sizeOf(d) { try { return new TextEncoder().encode(JSON.stringify(d)).length; } catch (e) { return 0; } }

  /* ---------- the file ---------- */
  function canon(v) {
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
    return JSON.stringify(v === undefined ? null : v);
  }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join(''); }
  function sha256(text) { return subtle.digest('SHA-256', new TextEncoder().encode(text)).then(hex); }
  function counts(sections) { var c = {}; STORES.forEach(function (s) { var v = sections[s]; c[s] = v == null ? 0 : Array.isArray(v) ? v.length : 1; }); return c; }
  /* The plain package: { format, version, exportedAt, device, sections, counts, sha256 } */
  function pack(d, meta) {
    var sections = {}; STORES.forEach(function (s) { sections[s] = clone(d[s]); });
    return sha256(canon(sections)).then(function (h) { return { format: FORMAT, version: FILE_VERSION, exportedAt: (meta && meta.at) || new Date().toISOString(), device: (meta && meta.device) || device, sections: sections, counts: counts(sections), sha256: h }; });
  }
  function b64(u8) { var s = ''; for (var i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return (root.btoa || function (x) { return Buffer.from(x, 'binary').toString('base64'); })(s); }
  function unb64(s) { var bin = (root.atob || function (x) { return Buffer.from(x, 'base64').toString('binary'); })(s), u8 = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return u8; }
  function keyFrom(pass, salt, iter) {
    return subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']).then(function (k) {
      return subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salt, iterations: iter }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }
  /* Encrypted file text. opts.iter only for tests (default 310,000). */
  function encrypt(pkg, pass, opts) {
    var iter = (opts && opts.iter) || ITER, rnd = root.crypto || globalThis.crypto, salt = rnd.getRandomValues(new Uint8Array(16)), iv = rnd.getRandomValues(new Uint8Array(12));
    return keyFrom(pass, salt, iter).then(function (key) { return subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(JSON.stringify(pkg))); })
      .then(function (ct) { return JSON.stringify({ format: FORMAT, enc: 'AES-GCM-256', kdf: 'PBKDF2-SHA-256', iter: iter, salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(ct)) }); });
  }
  /* Read a file's text: encrypted (needs the passphrase) or plain. Resolves the verified package or rejects { code }. */
  function open_(text, pass) {
    var o; try { o = JSON.parse(text); } catch (e) { return Promise.reject({ code: 'notjson' }); }
    if (!o || o.format !== FORMAT) return Promise.reject({ code: 'format' });
    var p = o.enc ? (pass ? keyFrom(pass, unb64(o.salt), o.iter || ITER).then(function (key) { return subtle.decrypt({ name: 'AES-GCM', iv: unb64(o.iv) }, key, unb64(o.data)); })
      .then(function (pt) { return JSON.parse(new TextDecoder().decode(pt)); }, function () { throw { code: 'pass' }; }) : Promise.reject({ code: 'needpass' })) : Promise.resolve(o);
    return p.then(verify);
  }
  function verify(pkg) {
    if (!pkg || pkg.format !== FORMAT || !pkg.sections) return Promise.reject({ code: 'format' });
    if (!(pkg.version >= 1)) return Promise.reject({ code: 'version' });
    if (pkg.version > FILE_VERSION) return Promise.reject({ code: 'newer' });
    return sha256(canon(pkg.sections)).then(function (h) { if (h !== pkg.sha256) throw { code: 'checksum' }; return migrate(pkg); });
  }
  /* Version migrations live here (version 1 is the first). Unknown sections are dropped; missing ones become empty. */
  function migrate(pkg) {
    var s = {}; STORES.forEach(function (k) { var v = pkg.sections[k]; s[k] = SINGLE[k] ? (v && typeof v === 'object' && !Array.isArray(v) ? v : null) : (Array.isArray(v) ? v : []); });
    pkg.sections = s; return pkg;
  }
  /* Merge: per record, the newest updatedAt wins; every record present on both sides with different content is listed. */
  function merge(local, incoming) {
    var out = empty(), conflicts = [];
    STORES.forEach(function (s) {
      if (SINGLE[s]) {
        var a = local[s], b = incoming[s];
        out[s] = !a ? clone(b) : !b ? clone(a) : (b.updatedAt || 0) > (a.updatedAt || 0) ? clone(b) : clone(a);
        if (a && b && canon(a) !== canon(b)) conflicts.push({ s: s, id: a.id, kept: (b.updatedAt || 0) > (a.updatedAt || 0) ? 'file' : 'device' });
        return;
      }
      var map = {}, order = [];
      (local[s] || []).forEach(function (r) { map[r.id] = { r: r, from: 'device' }; order.push(r.id); });
      (incoming[s] || []).forEach(function (r) {
        var m = map[r.id];
        if (!m) { map[r.id] = { r: r, from: 'file' }; order.push(r.id); return; }
        if (canon(m.r) === canon(r)) return;
        var fileNewer = (r.updatedAt || 0) > (m.r.updatedAt || 0);
        conflicts.push({ s: s, id: r.id, kept: fileNewer ? 'file' : 'device', name: r.name || m.r.name || '' });
        if (fileNewer) map[r.id] = { r: r, from: 'file' };
      });
      out[s] = order.map(function (id) { return clone(map[id].r); });
    });
    return { data: out, conflicts: conflicts };
  }
  /* Replace or merge this device's data with a verified package. Import never deletes silently: replace is the
     user's explicit choice on screen; merge only adds and updates. */
  function restore(pkg, how) {
    return loadAll().then(function (cur) {
      var res = how === 'merge' ? merge(cur, pkg.sections) : { data: pkg.sections, conflicts: [] }, ops = [];
      STORES.forEach(function (s) { ops.push({ s: s, clear: true }); var v = res.data[s]; if (SINGLE[s]) { if (v) ops.push({ s: s, put: v }); } else v.forEach(function (r) { ops.push({ s: s, put: r }); }); });
      return tx(ops).then(function () { return res; });
    });
  }

  var API = { NAME: NAME, STORES: STORES, ITER: ITER, FORMAT: FORMAT, open: open, loadAll: loadAll, tx: tx, clearAll: clearAll, stamp: stamp, rid: rid, empty: empty,
    estimate: estimate, persist: persist, sizeOf: sizeOf, pack: pack, encrypt: encrypt, openFile: open_, verify: verify, merge: merge, restore: restore, canon: canon, sha256: sha256,
    memory: function () { return !!mem; }, setDevice: function (d) { device = String(d || 'device').slice(0, 40); }, _reset: function () { db = null; mem = null; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.HubSchoolsStore = API;
})(typeof self !== 'undefined' ? self : this);
