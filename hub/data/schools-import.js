/* OSOM for schools: adding staff and students all at once. Pure (no DOM): decoding (UTF-8, else Windows-1256),
   delimiter detection, CSV/TSV parsing, header matching through an Arabic/English synonym table, value cleaning
   (Arabic-Indic digits, invisible direction marks), per-row checks with reasons, the import plan, undo, and export
   back in the template's columns so that export then import changes nothing. Columns for national ID, religion,
   health, address, salary or photos are recognised and dropped, with a sentence saying so. */
(function (root) {
  'use strict';
  var C = typeof module !== 'undefined' && module.exports ? require('./schools-countries.js') : root.HubSchoolsCountries;

  /* ---------- text cleaning and Arabic normalisation ---------- */
  var MARKS = /[​-‏‪-‮⁦-⁩﻿]/g;
  function clean(v) { return String(v == null ? '' : v).replace(MARKS, '').replace(/[   \t]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function digits(v) { return C.digits(v); }
  /* For comparison only: names are stored exactly as typed. */
  function norm(s) {
    return digits(clean(s)).toLowerCase().replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/\s+/g, ' ').trim();
  }
  function normHeader(h) { return norm(h).replace(/[\s\/\\\-_.:()\[\]،,;*#'"«»?؟]+/g, ''); }

  /* ---------- reading files ---------- */
  function decode(bytes) {
    var u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), bom = u8[0] === 0xEF && u8[1] === 0xBB && u8[2] === 0xBF;
    try { return { text: new TextDecoder('utf-8', { fatal: true }).decode(bom ? u8.subarray(3) : u8), enc: 'utf-8', bom: bom }; }
    catch (e) { return { text: new TextDecoder('windows-1256').decode(u8), enc: 'windows-1256', bom: false }; }
  }
  /* Count delimiters outside quotes on the first lines; the most consistent wins (tab, then semicolon, then comma). */
  function delim(text) {
    var lines = String(text).split(/\r\n|\n|\r/).filter(function (l) { return l.trim(); }).slice(0, 12), best = ',', bestScore = -1;
    ['\t', ';', ','].forEach(function (d) {
      var counts = lines.map(function (l) { var n = 0, q = false; for (var i = 0; i < l.length; i++) { var c = l[i]; if (c === '"') q = !q; else if (c === d && !q) n++; } return n; });
      if (!counts.length || !counts[0]) return;
      var same = counts.filter(function (n) { return n === counts[0]; }).length, score = same * 100 + counts[0];
      if (score > bestScore) { bestScore = score; best = d; }
    });
    return best;
  }
  function parse(text, d) {
    text = String(text).replace(/^﻿/, ''); d = d || delim(text);
    var rows = [], row = [], cell = '', q = false, i = 0, n = text.length;
    for (; i < n; i++) {
      var c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
      if (c === '"' && cell === '') { q = true; continue; }
      if (c === d) { row.push(cell); cell = ''; continue; }
      if (c === '\r' || c === '\n') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; continue; }
      cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    rows = rows.map(function (r) { return r.map(unguard); }).filter(function (r) { return r.some(function (x) { return clean(x) !== ''; }); });
    return { rows: rows, delim: d };
  }
  /* A leading apostrophe our own export adds before = + - @ (so spreadsheets do not run it as a formula). */
  function unguard(v) { return /^'[=+\-@]/.test(v) ? v.slice(1) : v; }
  function guard(v) { v = String(v == null ? '' : v); return /^[=+\-@\t\r]/.test(v) ? "'" + v : v; }

  /* ---------- fields, synonyms and the columns that are never kept ---------- */
  var FIELDS = {
    staff: ['name', 'short', 'subjects', 'rank', 'load', 'phone', 'roles'],
    students: ['code', 'name', 'cls', 'gName', 'gPhone']
  };
  var REQUIRED = { staff: ['name'], students: ['name', 'cls'] };
  var MAXLEN = { name: 80, short: 12, code: 20, gName: 80, rank: 40, cls: 40 };
  var SYN_ALL = {
    name: ['الاسم', 'اسم', 'الاسم الرباعي', 'الاسم الثلاثي', 'الاسم بالكامل', 'الاسم الكامل', 'name', 'full name', 'fullname'],
    short: ['الاسم المختصر', 'اختصار', 'الاختصار', 'الاسم القصير', 'مختصر', 'short', 'short name', 'initials', 'abbreviation'],
    subjects: ['المادة', 'المواد', 'مادة التدريس', 'مواد التدريس', 'التخصص', 'subject', 'subjects'],
    rank: ['الدرجة', 'الدرجة الوظيفية', 'الدرجه الوظيفيه', 'rank', 'position', 'title'],
    load: ['النصاب', 'نصاب', 'النصاب الاسبوعي', 'عدد الحصص', 'الحصص الاسبوعية', 'load', 'weekly load', 'periods'],
    phone: ['الموبايل', 'موبايل', 'المحمول', 'رقم الموبايل', 'رقم المحمول', 'الهاتف', 'رقم الهاتف', 'التليفون', 'رقم التليفون', 'تليفون', 'الجوال', 'رقم الجوال', 'واتساب', 'phone', 'mobile', 'mobile number', 'phone number', 'tel', 'whatsapp'],
    roles: ['الدور', 'الادوار', 'الدور في المدرسة', 'role', 'roles'],
    code: ['الكود', 'كود', 'كود الطالب', 'الرقم المدرسي', 'رقم الطالب', 'رقم القيد', 'code', 'student id', 'student code', 'student no', 'id'],
    cls: ['الفصل', 'فصل', 'الصف والفصل', 'الصف الفصل', 'الشعبة', 'class', 'section', 'class name', 'homeroom'],
    gName: ['ولي الامر', 'اسم ولي الامر', 'الولي', 'guardian', 'guardian name', 'parent', 'parent name'],
    gPhone: ['موبايل ولي الامر', 'هاتف ولي الامر', 'رقم ولي الامر', 'تليفون ولي الامر', 'جوال ولي الامر', 'رقم تليفون ولي الامر', 'guardian phone', 'parent phone', 'guardian mobile']
  };
  /* Per kind: which fields a header may map to; for students a bare "phone" is the guardian's. */
  var SYN = { staff: {}, students: {} };
  ['name', 'short', 'subjects', 'rank', 'load', 'phone', 'roles'].forEach(function (f) { SYN_ALL[f].forEach(function (h) { SYN.staff[normHeader(h)] = f; }); });
  ['name', 'code', 'cls', 'gName', 'gPhone'].forEach(function (f) { SYN_ALL[f].forEach(function (h) { SYN.students[normHeader(h)] = f; }); });
  SYN_ALL.phone.forEach(function (h) { var k = normHeader(h); if (!SYN.students[k]) SYN.students[k] = 'gPhone'; });
  ['اسم الطالب', 'اسم التلميذ', 'student name', 'student'].forEach(function (h) { SYN.students[normHeader(h)] = 'name'; });
  ['اسم المعلم', 'اسم المدرس', 'اسم الموظف', 'teacher', 'teacher name', 'staff name'].forEach(function (h) { SYN.staff[normHeader(h)] = 'name'; });
  var BANNED = {
    nid: ['الرقم القومي', 'رقم قومي', 'القومي', 'national id', 'nationalid', 'national number', 'civil id', 'الرقم المدني', 'رقم الهوية', 'الهوية', 'passport', 'جواز السفر', 'الاقامة', 'iqama', 'ssn'],
    religion: ['الديانة', 'الدين', 'religion'],
    health: ['الحالة الصحية', 'صحية', 'الامراض', 'مرض', 'الاعاقة', 'health', 'medical', 'disability', 'diagnosis', 'التشخيص'],
    address: ['العنوان', 'عنوان', 'السكن', 'محل الاقامة', 'address'],
    salary: ['الراتب', 'المرتب', 'الاجر', 'salary', 'wage', 'pay'],
    photo: ['صورة', 'الصورة', 'photo', 'picture', 'image']
  };
  var BANNED_N = {}; Object.keys(BANNED).forEach(function (k) { BANNED_N[k] = BANNED[k].map(normHeader); });
  function bannedOf(h) {
    var n = normHeader(h); if (!n) return '';
    for (var k in BANNED_N) for (var i = 0; i < BANNED_N[k].length; i++) { var b = BANNED_N[k][i]; if (n === b || (b.length >= 4 && n.indexOf(b) > -1)) return k; }
    return '';
  }
  /* Map a header row. Returns the column plan and whether the first row really is a header. */
  function mapHeaders(header, kind, remembered) {
    var syn = SYN[kind], used = {}, cols = header.map(function (h, i) {
      var raw = clean(h), n = normHeader(raw), ban = bannedOf(raw), f = null, conf = 0;
      if (ban) return { i: i, h: raw, f: null, conf: 0, banned: ban };
      if (remembered && remembered[n] && FIELDS[kind].indexOf(remembered[n]) > -1) { f = remembered[n]; conf = 1; }
      else if (syn[n]) { f = syn[n]; conf = 1; }
      else if (n.length >= 3) {
        var keys = Object.keys(syn).sort(function (a, b) { return b.length - a.length; });
        for (var j = 0; j < keys.length; j++) if (keys[j].length >= 3 && n.indexOf(keys[j]) > -1) { f = syn[keys[j]]; conf = 0.7; break; }
      }
      return { i: i, h: raw, f: f, conf: conf, banned: '' };
    });
    /* a field claimed twice keeps its best column */
    cols.slice().sort(function (a, b) { return b.conf - a.conf; }).forEach(function (c) { if (!c.f) return; if (used[c.f]) { c.f = null; c.conf = 0; } else used[c.f] = true; });
    var hits = cols.filter(function (c) { return c.f || c.banned; }).length;
    if (!hits) {
      /* no header: read the columns in the template's order */
      return { cols: header.map(function (h, i) { var f = FIELDS[kind][i] || null; return { i: i, h: '', f: f, conf: f ? 0.5 : 0, banned: '' }; }), header: false };
    }
    return { cols: cols, header: true };
  }

  /* ---------- classes: «٣/٢»، «3-2»، «تالتة تانية» all mean grade 3, class 2 ---------- */
  var ORD = { 1: ['اولي', 'الاولي', 'الاول', 'اول'], 2: ['ثانيه', 'تانيه', 'الثانيه', 'التانيه', 'الثاني', 'التاني', 'ثاني', 'تاني'], 3: ['ثالثه', 'تالته', 'الثالثه', 'التالته', 'الثالث', 'التالت', 'ثالث', 'تالت'],
    4: ['رابعه', 'الرابعه', 'الرابع', 'رابع'], 5: ['خامسه', 'الخامسه', 'الخامس', 'خامس'], 6: ['سادسه', 'السادسه', 'السادس', 'سادس'], 7: ['سابعه', 'السابعه', 'السابع', 'سابع'],
    8: ['ثامنه', 'تامنه', 'الثامنه', 'الثامن', 'ثامن', 'تامن'], 9: ['تاسعه', 'التاسعه', 'التاسع', 'تاسع'], 10: ['عاشره', 'العاشره', 'العاشر', 'عاشر'] };
  var ORDW = {}; Object.keys(ORD).forEach(function (n) { ORD[n].forEach(function (w) { ORDW[w] = n; }); });
  function classKey(v) {
    var s = norm(v); if (!s) return '';
    var words = s.split(' ');
    if (words.length === 2 && ORDW[words[0]] && ORDW[words[1]]) return ORDW[words[0]] + '/' + ORDW[words[1]];
    s = s.split(' ').map(function (w) { return ORDW[w] || w; }).join(' ');
    return s.replace(/\s*[\/\\\-_.|]\s*/g, '/').replace(/\s+/g, '/');
  }

  /* ---------- per-row checks ---------- */
  function splitList(v) { return clean(v).split(/\s*[،,;؛\/|]\s*|\s+و\s*(?=\S)/).map(clean).filter(Boolean); }
  var ROLE_WORDS = {
    teacher: ['معلم', 'مدرس', 'معلمه', 'مدرسه', 'teacher'], principal: ['مدير', 'المدير', 'مديره', 'principal', 'head'], deputy: ['وكيل', 'الوكيل', 'وكيله', 'deputy'],
    stageSup: ['مشرف المرحله', 'مشرف', 'stage supervisor', 'supervisor'], sa: ['شوون الطلبه', 'شوون الطلاب', 'student affairs'], psy: ['اخصايي نفسي', 'الاخصايي النفسي', 'psychologist'],
    sw: ['اخصايي اجتماعي', 'الاخصايي الاجتماعي', 'social worker'], ttc: ['مسوول الجدول', 'timetable officer'], other: ['اداري', 'موظف', 'staff', 'other']
  };
  var ROLE_N = {}; Object.keys(ROLE_WORDS).forEach(function (k) { ROLE_WORDS[k].forEach(function (w) { ROLE_N[norm(w)] = k; }); });
  function stripAl(s) { return s.replace(/^ال/, ''); }
  function near(a, b) {
    if (Math.abs(a.length - b.length) > 1 || a.length < 4) return false;
    var i = 0, j = 0, e = 0;
    while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
    return e + (a.length - i) + (b.length - j) <= 1;
  }
  function findSubject(name, subjects) {
    var n = norm(name), m = null;
    subjects.forEach(function (s) { if (!m && norm(s.name) === n) m = { id: s.id, exact: true }; });
    if (m) return m;
    subjects.forEach(function (s) { var x = norm(s.name); if (!m && (stripAl(x) === stripAl(n) || near(stripAl(x), stripAl(n)))) m = { id: s.id, exact: false, name: s.name }; });
    return m;
  }
  /* ctx: { country, classes:[{id,name}], subjects:[{id,name,short?}], existing:[records], ranks:[{ar,en,load}],
            createClasses:{key:name}, createSubjects:{normName:name} } */
  function check(rows, plan, kind, ctx) {
    ctx = ctx || {};
    var cols = plan.cols, out = [], start = plan.header ? 1 : 0, byCode = {}, byName = {}, mapped = {};
    cols.forEach(function (c) { if (c.f) mapped[c.f] = c.i; });
    var classes = (ctx.classes || []).map(function (c) { return { id: c.id, key: classKey(c.name), name: c.name }; });
    var exCode = {}, exName = {};
    (ctx.existing || []).forEach(function (r) {
      if (r.code) exCode[norm(r.code)] = r.id;
      var nk = norm(r.name) + (kind === 'students' ? '|' + (r.cls || '') : ''); if (!exName[nk]) exName[nk] = r.id;
    });
    for (var ri = start; ri < rows.length; ri++) {
      var row = rows[ri], raw = {}, r = { n: ri - start + 1, line: ri + 1, raw: raw, rawRow: row, v: {}, err: [], warn: [], match: null };
      Object.keys(mapped).forEach(function (f) { raw[f] = clean(row[mapped[f]]); });
      fill(kind, r, ctx, classes);
      var v = r.v;
      /* duplicates inside the file, and matches with records already on this device */
      if (kind === 'students' && v.code) {
        var ck = norm(v.code);
        if (byCode[ck]) r.err.push({ f: 'code', k: 'dup', row: byCode[ck] }); else byCode[ck] = r.n;
        if (exCode[ck]) r.match = exCode[ck];
      }
      if (v.name) {
        var nk = norm(v.name) + (kind === 'students' ? '|' + (v.cls || classKey(raw.cls || '')) : '');
        if (byName[nk]) r.warn.push({ f: 'name', k: 'same', row: byName[nk] }); else byName[nk] = r.n;
        var ex = exName[nk];
        if (ex && !r.match && !(kind === 'students' && v.code)) r.match = ex;
        else if (ex && r.match !== ex) r.warn.push({ f: 'name', k: 'exists' });
      }
      out.push(r);
    }
    var c = { total: out.length, ready: 0, warn: 0, err: 0 };
    out.forEach(function (r) { if (r.err.length) c.err++; else if (r.warn.length) c.warn++; else c.ready++; });
    return { rows: out, counts: c, kind: kind, mapped: mapped };
  }
  /* Fill and check the values of one row (also used again after an inline fix). */
  function fill(kind, r, ctx, classes) {
    var raw = r.raw, v = r.v = {}, err = r.err = r.err.filter(function (e) { return e.k === 'dup'; }), warn = r.warn = r.warn.filter(function (w) { return w.k === 'same' || w.k === 'exists'; });
    classes = classes || (ctx.classes || []).map(function (c) { return { id: c.id, key: classKey(c.name), name: c.name }; });
    REQUIRED[kind].forEach(function (f) { if (!raw[f]) err.push({ f: f, k: 'req' }); });
    Object.keys(raw).forEach(function (f) { if (MAXLEN[f] && raw[f].length > MAXLEN[f]) err.push({ f: f, k: 'long', max: MAXLEN[f] }); });
    if (raw.name) v.name = raw.name;
    if (kind === 'students') {
      if (raw.code) v.code = digits(raw.code).replace(/\s+/g, '');
      if (raw.gName) v.gName = raw.gName;
      if (raw.cls) {
        var key = classKey(raw.cls), hit = null;
        classes.forEach(function (c) { if (!hit && c.key === key) hit = c; });
        if (hit) v.cls = hit.id;
        else if (ctx.createClasses && ctx.createClasses[key]) v.cls = 'new:' + key;
        else err.push({ f: 'cls', k: 'cls', key: key });
      }
      phoneField('gPhone');
    } else {
      if (raw.short) v.short = raw.short;
      if (raw.rank) v.rank = raw.rank;
      if (raw.subjects != null && raw.subjects !== '') {
        v.subjects = [];
        splitList(raw.subjects).forEach(function (s) {
          var m = findSubject(s, ctx.subjects || []);
          if (m && m.exact) v.subjects.push(m.id);
          else if (m) { v.subjects.push(m.id); warn.push({ f: 'subjects', k: 'subjlike', got: s, as: m.name }); }
          else if (ctx.createSubjects && ctx.createSubjects[norm(s)]) v.subjects.push('new:' + norm(s));
          else err.push({ f: 'subjects', k: 'subj', got: s });
        });
      }
      if (raw.load) { var n = Number(digits(raw.load)); if (!(n >= 1 && n <= 40) || Math.round(n) !== n) err.push({ f: 'load', k: 'num' }); else v.load = n; }
      else if (raw.rank && ctx.ranks) ctx.ranks.forEach(function (k) { if (v.load == null && (norm(k.ar) === norm(raw.rank) || norm(k.en) === norm(raw.rank))) v.load = k.load; });
      if (raw.roles) { v.roles = []; splitList(raw.roles).forEach(function (w) { var k = ROLE_N[norm(w)]; if (k) { if (v.roles.indexOf(k) < 0) v.roles.push(k); } else warn.push({ f: 'roles', k: 'role', got: w }); }); if (!v.roles.length) delete v.roles; }
      phoneField('phone');
    }
    function phoneField(f) {
      if (!(f in raw)) return;
      if (!raw[f]) { warn.push({ f: f, k: 'nophone' }); return; }
      var p = C.phone(raw[f], ctx.country || '');
      if (!p.ok) err.push({ f: f, k: 'phone' }); else v[f] = p.e164;
    }
    return r;
  }
  function recount(res) {
    var c = { total: res.rows.length, ready: 0, warn: 0, err: 0 };
    res.rows.forEach(function (r) { if (r.err.length) c.err++; else if (r.warn.length) c.warn++; else c.ready++; });
    res.counts = c; return c;
  }

  /* ---------- the plan: what will be added, updated and skipped ---------- */
  /* opts: { skipErrors: true, update: true (matched records are updated; false = added as new) } */
  function plan(res, opts) {
    opts = opts || {}; var skipErrors = opts.skipErrors !== false, update = opts.update !== false, add = [], upd = [], skip = [];
    res.rows.forEach(function (r) {
      if (r.err.length) { skip.push(r); return; }
      if (r.match && update) upd.push({ id: r.match, v: r.v, n: r.n }); else add.push({ v: r.v, n: r.n });
    });
    return { add: add, upd: upd, skip: skip, blocked: !skipErrors && skip.length > 0 };
  }
  /* Build or update a stored record from checked values. Fields not in the import are kept. */
  function toRecord(kind, v, prev, ids) {
    var r = prev ? JSON.parse(JSON.stringify(prev)) : { id: ids ? ids() : '' };
    function set(k, x) { if (x !== undefined) r[k] = x; }
    if (kind === 'students') { set('code', v.code); set('name', v.name); set('cls', v.cls); set('gName', v.gName); set('gPhone', v.gPhone); if (!r.status) r.status = 'active'; }
    else {
      set('name', v.name); set('short', v.short); set('subjects', v.subjects); set('rank', v.rank); set('phone', v.phone);
      if (v.load != null) r.loadTarget = v.load;
      set('roles', v.roles); if (!r.roles || !r.roles.length) r.roles = ['teacher']; if (!r.subjects) r.subjects = [];
    }
    return r;
  }
  /* The skipped rows with their reasons, as CSV (UTF-8 with BOM) to fix and re-import. */
  function skippedCsv(res, header, reason) {
    var lines = [header.concat([reason ? reason('_head') : 'reason'])];
    res.rows.forEach(function (r) { if (!r.err.length) return; lines.push(header.map(function (h, i) { return r.rawRow ? r.rawRow[i] : ''; }).concat([r.err.map(function (e) { return reason ? reason(e) : e.f + ':' + e.k; }).join('; ')])); });
    return toCsv(lines);
  }
  function toCsv(rows, d) {
    d = d || ',';
    return '﻿' + rows.map(function (r) { return r.map(function (c) { c = guard(c); return /[",\n\r;\t]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(d); }).join('\r\n') + '\r\n';
  }

  /* ---------- undo: a batch remembers what it created and what it changed ---------- */
  /* Apply to plain arrays (tests and the store share this logic). lists: { staff:[...], students:[...], units:[...], subjects:[...] } */
  function applyBatch(lists, batch) {
    Object.keys(batch.puts || {}).forEach(function (s) {
      var l = lists[s] = lists[s] || [];
      batch.puts[s].forEach(function (rec) { var i = indexOf(l, rec.id); if (i > -1) l[i] = rec; else l.push(rec); });
    });
    return lists;
  }
  function undoBatch(lists, batch) {
    Object.keys(batch.created || {}).forEach(function (s) { var gone = {}; batch.created[s].forEach(function (id) { gone[id] = 1; }); lists[s] = (lists[s] || []).filter(function (r) { return !gone[r.id]; }); });
    Object.keys(batch.prev || {}).forEach(function (s) { var l = lists[s] = lists[s] || []; batch.prev[s].forEach(function (rec) { var i = indexOf(l, rec.id); if (i > -1) l[i] = rec; else l.push(rec); }); });
    return lists;
  }
  function indexOf(l, id) { for (var i = 0; i < l.length; i++) if (l[i].id === id) return i; return -1; }

  /* ---------- export back in the template's columns ---------- */
  var HEAD = {
    staff: { name: ['الاسم', 'Name'], short: ['الاسم المختصر', 'Short name'], subjects: ['المواد', 'Subjects'], rank: ['الدرجة الوظيفية', 'Rank'], load: ['النصاب', 'Weekly load'], phone: ['الموبايل', 'Phone'], roles: ['الدور', 'Roles'] },
    students: { code: ['الكود', 'Student code'], name: ['الاسم', 'Name'], cls: ['الفصل', 'Class'], gName: ['اسم ولي الأمر', 'Guardian name'], gPhone: ['موبايل ولي الأمر', 'Guardian phone'] }
  };
  var ROLE_OUT = { teacher: ['معلم', 'teacher'], principal: ['مدير', 'principal'], deputy: ['وكيل', 'deputy'], stageSup: ['مشرف المرحلة', 'stage supervisor'], sa: ['شؤون الطلبة', 'student affairs'], psy: ['أخصائي نفسي', 'psychologist'], sw: ['أخصائي اجتماعي', 'social worker'], ttc: ['مسؤول الجدول', 'timetable officer'], other: ['إداري', 'staff'] };
  function header(kind, lang) { var x = lang === 'en' ? 1 : 0; return FIELDS[kind].map(function (f) { return HEAD[kind][f][x]; }); }
  /* ctx: { country, classes:[{id,name}], subjects:[{id,name}] } */
  function exportRows(kind, recs, ctx, lang) {
    var x = lang === 'en' ? 1 : 0, cls = {}, sub = {};
    (ctx.classes || []).forEach(function (c) { cls[c.id] = c.name; });
    (ctx.subjects || []).forEach(function (s) { sub[s.id] = s.name; });
    function nat(p) { if (!p) return ''; var r = C.phone(p, ctx.country || ''); return r.ok ? r.national : p; }
    var rows = [header(kind, lang)];
    recs.forEach(function (r) {
      if (kind === 'students') rows.push([r.code || '', r.name || '', cls[r.cls] || '', r.gName || '', nat(r.gPhone)]);
      else rows.push([r.name || '', r.short || '', (r.subjects || []).map(function (id) { return sub[id] || ''; }).filter(Boolean).join(x ? ', ' : '، '), r.rank || '', r.loadTarget != null ? String(r.loadTarget) : '', nat(r.phone), (r.roles || []).map(function (k) { return (ROLE_OUT[k] || [k, k])[x]; }).join(x ? ', ' : '، ')]);
    });
    return rows;
  }
  /* The template: the header, one obviously fictional example row, and the instructions sheet. */
  function template(kind, lang, ctx) {
    var en = lang === 'en', ex;
    if (kind === 'students') ex = en ? ['1001', 'Example: delete this row', '1/1', '', ''] : ['1001', 'مثال: امسح السطر ده', '1/1', '', ''];
    else ex = en ? ['Example: delete this row', 'EX', 'Mathematics', '', '24', '', 'teacher'] : ['مثال: امسح السطر ده', 'مثال', 'الرياضيات', '', '24', '', 'معلم'];
    return [header(kind, lang), ex];
  }

  var API = { clean: clean, digits: digits, norm: norm, normHeader: normHeader, decode: decode, delim: delim, parse: parse, guard: guard,
    FIELDS: FIELDS, REQUIRED: REQUIRED, SYN: SYN, SYN_ALL: SYN_ALL, BANNED: BANNED, bannedOf: bannedOf, mapHeaders: mapHeaders, classKey: classKey,
    check: check, fill: fill, recount: recount, plan: plan, toRecord: toRecord, skippedCsv: skippedCsv, toCsv: toCsv,
    applyBatch: applyBatch, undoBatch: undoBatch, exportRows: exportRows, header: header, template: template, findSubject: findSubject, ROLE_OUT: ROLE_OUT, splitList: splitList };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.HubSchoolsImport = API;
})(typeof self !== 'undefined' ? self : this);
