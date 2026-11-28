/* Pre-submission self-check: Word (.docx) reading and file forensics. No DOM.
   A .docx is a zip of XML parts. The zip is read here (central directory, stored and deflated entries) with the
   vendored fflate inflater passed in by the caller, under hard caps on entry count and uncompressed size so a
   crafted file cannot exhaust memory. The XML is read with a small tokenizer that never expands DTD entities.
   Extracts paragraphs with their part (body, table, text box, note) and reports formatting that hides text,
   tracked changes, comments, fields, embedded objects, unusual styles and the file properties. */
(function (root) {
  'use strict';
  var I = root.HubIntegrity = root.HubIntegrity || {}, C = I.core;
  var CAPS = { maxFile: 60e6, maxEntries: 5000, maxEntry: 40e6, maxTotal: 120e6, chunk: 4096 };

  function err(code, msg) { var e = new Error(msg || code); e.code = code; return e; }
  var utf8 = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8') : null;
  function dec(u8) { return utf8 ? utf8.decode(u8) : Buffer.from(u8).toString('utf8'); }

  /* ---------- zip ---------- */
  function u16(b, o) { return b[o] | (b[o + 1] << 8); }
  function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }
  function unzip(bytes, fflate, caps) {
    caps = Object.assign({}, CAPS, caps || {});
    var b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (b.length > caps.maxFile) throw err('size');
    if (b.length >= 4 && b[0] === 0xD0 && b[1] === 0xCF && b[2] === 0x11 && b[3] === 0xE0) throw err('ole');
    if (b.length < 22 || u32(b, 0) !== 0x04034b50) throw err('notzip');
    var eocd = -1;
    for (var i = b.length - 22; i >= Math.max(0, b.length - 22 - 65535); i--) if (u32(b, i) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw err('notzip');
    var count = u16(b, eocd + 10), cdSize = u32(b, eocd + 12), cdOff = u32(b, eocd + 16);
    if (count === 0xFFFF || cdOff === 0xFFFFFFFF) throw err('zip64');
    if (count > caps.maxEntries) throw err('entries');
    if (cdOff + cdSize > b.length) throw err('notzip');
    var list = [], p = cdOff, declared = 0;
    for (var k = 0; k < count; k++) {
      if (p + 46 > b.length || u32(b, p) !== 0x02014b50) throw err('notzip');
      var flags = u16(b, p + 8), method = u16(b, p + 10), csize = u32(b, p + 20), usize = u32(b, p + 24);
      var nl = u16(b, p + 28), el = u16(b, p + 30), cl = u16(b, p + 32), off = u32(b, p + 42);
      var name = dec(b.subarray(p + 46, p + 46 + nl));
      if (flags & 1) throw err('encrypted');
      declared += usize;
      list.push({ name: name, method: method, csize: csize, usize: usize, off: off });
      p += 46 + nl + el + cl;
    }
    var byName = {}; list.forEach(function (e) { byName[e.name] = e; });
    var inflated = 0;
    function data(e) {
      if (e.off + 30 > b.length || u32(b, e.off) !== 0x04034b50) throw err('notzip');
      var s = e.off + 30 + u16(b, e.off + 26) + u16(b, e.off + 28);
      if (s + e.csize > b.length) throw err('notzip');
      return b.subarray(s, s + e.csize);
    }
    function read(name) {
      var e = byName[name]; if (!e) return null;
      if (e.usize > caps.maxEntry) throw err('cap');
      var raw = data(e), out;
      if (e.method === 0) out = raw;
      else if (e.method === 8) out = inflate(raw, Math.min(caps.maxEntry, caps.maxTotal - inflated), fflate, caps.chunk);
      else throw err('method');
      inflated += out.length;
      if (inflated > caps.maxTotal) throw err('cap');
      return out;
    }
    return { names: list.map(function (e) { return e.name; }), entries: list, declared: declared, read: read, text: function (n) { var u = read(n); return u ? dec(u) : null; } };
  }
  function inflate(raw, cap, fflate, chunk) {
    if (!fflate || !fflate.Inflate) throw err('noinflate');
    var parts = [], total = 0;
    var inf = new fflate.Inflate(function (c) { total += c.length; if (total > cap) throw err('cap'); parts.push(c); });
    for (var i = 0; i < raw.length || i === 0; i += chunk) {
      var last = i + chunk >= raw.length;
      inf.push(raw.subarray(i, Math.min(raw.length, i + chunk)), last);
      if (last) break;
    }
    var out = new Uint8Array(total), o = 0;
    parts.forEach(function (c) { out.set(c, o); o += c.length; });
    return out;
  }

  /* ---------- XML: a tokenizer, never expands DTD entities ---------- */
  var TOK = /<!--[\s\S]*?-->|<!\[CDATA\[([\s\S]*?)\]\]>|<\?[\s\S]*?\?>|<!DOCTYPE[^>]*>|<(\/?)([^\s>\/!?]+)([^>]*?)(\/?)>|([^<]+)/g;
  function ent(s) {
    return s.indexOf('&') < 0 ? s : s.replace(/&(#x[0-9a-fA-F]+|#\d+|lt|gt|amp|quot|apos);/g, function (m, e) {
      if (e[0] === '#') { var n = e[1] === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ''; }
      return { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }[e];
    });
  }
  function walk(xml, cb) {
    TOK.lastIndex = 0; var m;
    while ((m = TOK.exec(xml))) {
      if (m[6] != null) cb('text', '', '', ent(m[6]));
      else if (m[1] != null) cb('text', '', '', m[1]);
      else if (m[3]) cb(m[2] === '/' ? 'close' : m[5] === '/' ? 'self' : 'open', m[3], m[4] || '');
    }
  }
  function attr(raw, name) {
    if (!raw) return null;
    var m = new RegExp('(?:^|\\s)' + name.replace(/[.:]/g, '\\$&') + '\\s*=\\s*("([^"]*)"|\'([^\']*)\')').exec(raw);
    return m ? ent(m[2] != null ? m[2] : m[3]) : null;
  }
  function onoff(raw) { var v = attr(raw, 'w:val'); return v == null || !/^(false|0|off|none)$/i.test(v); }
  function textOf(xml, tag) { var m = new RegExp('<' + tag + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + tag + '>').exec(xml || ''); return m ? ent(m[1]).trim() : ''; }

  /* ---------- colours ---------- */
  var HL = { yellow: 'FFFF00', green: '00FF00', cyan: '00FFFF', magenta: 'FF00FF', blue: '0000FF', red: 'FF0000', darkBlue: '000080', darkCyan: '008080', darkGreen: '008000', darkMagenta: '800080', darkRed: '800000', darkYellow: '808000', darkGray: '808080', lightGray: 'C0C0C0', black: '000000', white: 'FFFFFF' };
  function isHex(v) { return /^[0-9a-fA-F]{6}$/.test(v || ''); }
  function lum(h) { var c = [0, 2, 4].map(function (i) { var v = parseInt(h.substr(i, 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
  function contrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }

  /* ---------- styles ---------- */
  function readStyles(xml) {
    var S = { def: {}, byId: {}, used: {} };
    if (!xml) return S;
    var cur = null, inDef = false, inRPr = false, inPPr = false, depthChange = 0;
    walk(xml, function (t, n, a) {
      if (t === 'open' || t === 'self') {
        if (n === 'w:rPrDefault') inDef = true;
        else if (n === 'w:style') { cur = { id: attr(a, 'w:styleId') || '', type: attr(a, 'w:type') || '', name: '', basedOn: '', rPr: {} }; if (t === 'open') S.byId[cur.id] = cur; }
        else if (n === 'w:name' && cur) cur.name = attr(a, 'w:val') || '';
        else if (n === 'w:basedOn' && cur) cur.basedOn = attr(a, 'w:val') || '';
        else if (n === 'w:pPr') inPPr = t === 'open';
        else if (n === 'w:rPrChange' || n === 'w:pPrChange') { if (t === 'open') depthChange++; }
        else if (n === 'w:rPr' && t === 'open' && !inPPr) inRPr = true;
        else if (inRPr && !depthChange) rprProp(inDef && !cur ? S.def : cur ? cur.rPr : S.def, n, a);
      } else if (t === 'close') {
        if (n === 'w:rPrDefault') inDef = false;
        else if (n === 'w:style') cur = null;
        else if (n === 'w:pPr') inPPr = false;
        else if (n === 'w:rPr') inRPr = false;
        else if (n === 'w:rPrChange' || n === 'w:pPrChange') depthChange--;
      }
    });
    return S;
  }
  function rprProp(o, n, a) {
    if (n === 'w:vanish' || n === 'w:specVanish') o.vanish = onoff(a);
    else if (n === 'w:color') { var c = attr(a, 'w:val'); if (c) o.color = c; }
    else if (n === 'w:sz') o.sz = +attr(a, 'w:val') || o.sz;
    else if (n === 'w:szCs') o.szCs = +attr(a, 'w:val') || o.szCs;
    else if (n === 'w:highlight') o.hl = attr(a, 'w:val');
    else if (n === 'w:shd') { var f = attr(a, 'w:fill'); if (f) o.shd = f; }
    else if (n === 'w:rStyle') o.rStyle = attr(a, 'w:val');
  }
  function chain(S, id, seen) {
    var st = S.byId[id]; seen = seen || {};
    if (!st || seen[id]) return {};
    seen[id] = 1;
    return Object.assign({}, st.basedOn ? chain(S, st.basedOn, seen) : {}, st.rPr);
  }

  /* ---------- the main walk over one XML part ---------- */
  function readPart(xml, S, part, ctx) {
    var paras = [], stack = [], cur = null, inPPr = false, inRPr = false, inT = false, inDelT = false, inInstr = false;
    var del = 0, ins = 0, fb = 0, change = 0, tbl = 0, box = 0, instr = '';
    function P() { return stack[stack.length - 1]; }
    function eff(p) {
      var key = (p.style || '') + '|' + (cur && cur.props.rStyle || '');
      var base = ctx.effCache[key] || (ctx.effCache[key] = Object.assign({}, S.def, p.style ? chain(S, p.style) : (S.byId.Normal ? chain(S, 'Normal') : {}), cur && cur.props.rStyle ? chain(S, cur.props.rStyle) : {}));
      return Object.assign({}, base, cur ? cur.props : {});
    }
    function add(text) {
      var p = P(); if (!p) return;
      if (del) { p.deleted += text; return; }
      var e = eff(p);
      if (e.vanish) { p.hidden.push({ at: p.text.length, text: text }); return; }
      var a = p.text.length; p.text += text;
      if (!/\S/.test(text)) return;
      var col = e.color && e.color !== 'auto' && isHex(e.color) ? e.color : '';
      if (col) {
        var bg = isHex(e.shd) ? e.shd : isHex(p.shd) ? p.shd : e.hl && HL[e.hl] ? HL[e.hl] : ctx.pageBg;
        var r = contrast(col, bg);
        if (r < 1.5) p.faint.push({ a: a, b: p.text.length, color: col, bg: bg, ratio: r });
      }
      var complex = /[\u0590-\u08FF]/.test(text), sz = complex ? (e.szCs || e.sz) : e.sz;
      if (sz && sz < 8) p.tiny.push({ a: a, b: p.text.length, pt: sz / 2 });
    }
    walk(xml, function (t, n, a, text) {
      if (fb) { if (n === 'mc:Fallback') { if (t === 'open') fb++; else if (t === 'close') fb--; } return; }
      if (t === 'text') {
        if (inT) add(text);
        else if (inDelT) { var p0 = P(); if (p0) p0.deleted += text; }
        else if (inInstr) instr += text;
        return;
      }
      var open = t === 'open', self = t === 'self', close = t === 'close';
      switch (n) {
        case 'mc:Fallback': if (open) fb = 1; return;
        case 'w:p': if (open) stack.push({ text: '', style: '', shd: '', hidden: [], faint: [], tiny: [], deleted: '', part: box ? 'box' : tbl ? 'table' : part, comments: [] });
          else if (close) { var done = stack.pop(); if (done) paras.push(done); }
          else if (self) paras.push({ text: '', style: '', hidden: [], faint: [], tiny: [], deleted: '', part: part, comments: [] });
          return;
        case 'w:pPr': inPPr = open; return;
        case 'w:pStyle': if (inPPr && P() && !change) { P().style = attr(a, 'w:val') || ''; ctx.used[P().style] = (ctx.used[P().style] || 0) + 1; } return;
        case 'w:shd': if (inPPr && !inRPr && P() && !change) { var f = attr(a, 'w:fill'); if (f) P().shd = f; } else if (inRPr && cur && !change) rprProp(cur.props, n, a); return;
        case 'w:r': if (open) cur = { props: {} }; else if (close) cur = null; return;
        case 'w:rPr': if (open && cur && !inPPr) inRPr = true; else if (close) inRPr = false; return;
        case 'w:rPrChange': case 'w:pPrChange': if (open) { change++; ctx.fmt++; } else if (close) change--; else ctx.fmt++; return;
        case 'w:t': inT = open; return;
        case 'w:delText': inDelT = open; return;
        case 'w:tab': case 'w:ptab': if (cur && !inRPr) add('\t'); return;
        case 'w:br': case 'w:cr': if (cur && !inRPr) add(' '); return;
        case 'w:noBreakHyphen': if (cur) add('-'); return;
        case 'w:ins': case 'w:moveTo':
          if (open) { ins++; ctx.rev.push({ kind: n === 'w:ins' ? 'ins' : 'move', author: attr(a, 'w:author') || '', date: attr(a, 'w:date') || '', p: paras.length + stack.length - 1 }); } else if (close) ins--; return;
        case 'w:del': case 'w:moveFrom':
          if (open) { del++; ctx.rev.push({ kind: n === 'w:del' ? 'del' : 'move', author: attr(a, 'w:author') || '', date: attr(a, 'w:date') || '', p: paras.length + stack.length - 1 }); } else if (close) del--; return;
        case 'w:commentRangeStart': case 'w:commentReference': if (P()) P().comments.push(attr(a, 'w:id')); return;
        case 'w:fldSimple': if (open || self) ctx.fields.push(attr(a, 'w:instr') || ''); return;
        case 'w:instrText': if (open) inInstr = true; else if (close) inInstr = false; return;
        case 'w:fldChar': { var ft = attr(a, 'w:fldCharType'); if ((ft === 'separate' || ft === 'end') && instr.trim()) { ctx.fields.push(instr.trim()); instr = ''; } return; }
        case 'w:object': case 'o:OLEObject': if (!close) ctx.ole++; return;
        case 'w:altChunk': if (!close) ctx.alt++; return;
        case 'w:drawing': case 'w:pict': if (open || self) ctx.draw++; return;
        case 'w:background': if (!close) { var bg = attr(a, 'w:color'); if (isHex(bg)) ctx.pageBg = bg; } return;
        case 'w:tbl': if (open) { tbl++; ctx.tables++; } else if (close) tbl--; return;
        case 'w:txbxContent': if (open) { box++; ctx.boxes++; } else if (close) box--; return;
        default:
          if (inRPr && cur && !change && (open || self)) rprProp(cur.props, n, a);
      }
    });
    void ins;
    return paras;
  }

  function readComments(xml) {
    var out = [], cur = null, inT = false;
    if (!xml) return out;
    walk(xml, function (t, n, a, text) {
      if (n === 'w:comment') { if (t === 'open') cur = { id: attr(a, 'w:id'), author: attr(a, 'w:author') || '', date: attr(a, 'w:date') || '', text: '' }; else if (t === 'close' && cur) { out.push(cur); cur = null; } }
      else if (n === 'w:t') inT = t === 'open';
      else if (t === 'text' && inT && cur) cur.text += text;
      else if (n === 'w:p' && t === 'close' && cur) cur.text += ' ';
    });
    out.forEach(function (c) { c.text = c.text.replace(/\s+/g, ' ').trim(); });
    return out;
  }
  function readMeta(z) {
    var core = z.text('docProps/core.xml') || '', app = z.text('docProps/app.xml') || '', srel = z.text('word/_rels/settings.xml.rels') || '';
    var tpl = /Type="[^"]*attachedTemplate"[^>]*Target="([^"]*)"|Target="([^"]*)"[^>]*Type="[^"]*attachedTemplate"/.exec(srel);
    return {
      creator: textOf(core, 'dc:creator'), lastModifiedBy: textOf(core, 'cp:lastModifiedBy'), created: textOf(core, 'dcterms:created'), modified: textOf(core, 'dcterms:modified'),
      title: textOf(core, 'dc:title'), subject: textOf(core, 'dc:subject'), revision: textOf(core, 'cp:revision'), description: textOf(core, 'dc:description'), keywords: textOf(core, 'cp:keywords'),
      application: textOf(app, 'Application'), appVersion: textOf(app, 'AppVersion'), template: textOf(app, 'Template'), company: textOf(app, 'Company'), manager: textOf(app, 'Manager'),
      attachedTemplate: tpl ? ent(tpl[1] || tpl[2]) : ''
    };
  }

  /* W3CDTF dates from docProps read as 2026-01-10 09:00 UTC; anything else is shown as written */
  function niceDate(v) { var m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?Z$/.exec(String(v || '')); return m ? m[1] + ' ' + m[2] + ' UTC' : v; }
  var META_LABELS = [['creator', 'المؤلف'], ['lastModifiedBy', 'آخر من عدّل'], ['created', 'تاريخ الإنشاء'], ['modified', 'آخر تعديل'], ['application', 'البرنامج'], ['appVersion', 'إصدار البرنامج'], ['template', 'القالب'], ['attachedTemplate', 'مسار القالب المرفق'], ['company', 'الجهة'], ['manager', 'المدير'], ['title', 'العنوان في الخصائص'], ['subject', 'الموضوع'], ['keywords', 'الكلمات المفتاحية'], ['description', 'الوصف'], ['revision', 'رقم المراجعة']];

  /* ---------- read a .docx into a document and its file findings ---------- */
  function read(bytes, fflate, name, caps) {
    var z = unzip(bytes, fflate, caps);
    var docXml = z.text('word/document.xml');
    if (!docXml) throw err('nodoc');
    var S = readStyles(z.text('word/styles.xml'));
    var ctx = { effCache: {}, used: {}, rev: [], fmt: 0, fields: [], ole: 0, alt: 0, draw: 0, tables: 0, boxes: 0, pageBg: 'FFFFFF' };
    var bgm = /<w:background\b([^>]*)>/.exec(docXml); if (bgm) { var bgc = attr(bgm[1], 'w:color'); if (isHex(bgc)) ctx.pageBg = bgc; }
    var raw = readPart(docXml, S, 'body', ctx);
    var noteParts = z.names.filter(function (n) { return /^word\/(footnotes|endnotes|header\d*|footer\d*)\.xml$/.test(n); }).sort();
    noteParts.forEach(function (n) {
      var kind = /notes/.test(n) ? 'note' : 'header';
      readPart(z.text(n), S, kind, ctx).forEach(function (p) { if (p.text.trim() || p.hidden.length) raw.push(p); });
    });
    /* model paragraphs are the non-empty ones; keep where each raw paragraph lands */
    var paras = [], map = [], last = -1;
    raw.forEach(function (p) {
      if (/\S/.test(p.text)) { paras.push({ text: p.text, part: p.part, style: p.style }); last = paras.length - 1; map.push({ p: last }); }
      else map.push({ p: last, between: true });
    });
    var meta = readMeta(z);
    var doc = C.makeDoc({ name: name || 'ملف Word', kind: 'docx', paras: paras, meta: meta });
    var comments = readComments(z.text('word/comments.xml'));
    var media = z.names.filter(function (n) { return /^word\/media\//.test(n); }), emb = z.names.filter(function (n) { return /^word\/embeddings\//.test(n); });
    var alt = z.names.filter(function (n) { return /^word\/afchunk|altchunk/i.test(n); }).length;
    var info = { paragraphs: doc.paras.length, tables: ctx.tables, boxes: ctx.boxes, images: media.length, embeddings: emb.length, drawings: ctx.draw, ole: ctx.ole, altChunks: Math.max(alt, ctx.alt), fields: ctx.fields.length, comments: comments.length, revisions: ctx.rev.length, formatChanges: ctx.fmt, entries: z.entries.length };
    var F = [];
    function loc(i) { var m = map[i] || { p: -1 }; return m.between ? { p: m.p, label: m.p >= 0 ? 'بعدها مباشرة (فقرة فاضية في الشكل)' : 'أول الملف' } : { p: m.p }; }
    function ctxPassage(p, a, b, hit) {
      var t = p.text, s = Math.max(0, a - 60), e = Math.min(t.length, b + 60);
      return { before: (s > 0 ? '…' : '') + C.visible(t.slice(s, a)), hit: C.visible(hit != null ? hit : t.slice(a, b)), after: C.visible(t.slice(b, e)) + (e < t.length ? '…' : '') };
    }
    raw.forEach(function (p, i) {
      if (p.hidden.length) {
        var all = p.hidden.map(function (h) { return h.text; }).join(''), h0 = p.hidden[0];
        if (/\S/.test(all)) F.push(C.finding({ mod: 'file', cat: 'hidden', key: 'h' + i, loc: loc(i), title: 'نص مخفي بتنسيق «مخفي» في Word',
          passage: ctxPassage(p, h0.at, h0.at, all.length > 400 ? all.slice(0, 400) + '…' : all),
          evidence: ['الكلام اللي في المربّع موجود في الملف بس مش بيظهر ولا بيتطبع (خاصية w:vanish)', all.length + ' حرف مخفي في المكان ده'],
          conf: 'high', confWhy: 'التنسيق مكتوب صراحة في ملف Word نفسه', innocent: ['ملاحظات لنفسك خبّيتها بدل ما تمسحها', 'تعليمات قالب الجامعة المخفية', 'نص اتخبى بالغلط بالاختصار Ctrl+Shift+H'],
          action: 'من Word: فعّل «إظهار الكل» (¶)، وامسح النص المخفي أو أظهره لو هو جزء من البحث.' }));
      }
      if (p.faint.length) {
        var f0 = p.faint[0], txt = p.faint.map(function (x) { return p.text.slice(x.a, x.b); }).join(' … ');
        F.push(C.finding({ mod: 'file', cat: 'faint', key: 'f' + i, loc: loc(i), title: 'نص لونه زي لون الخلفية تقريبًا', passage: ctxPassage(p, f0.a, f0.b),
          evidence: ['لون الخط #' + f0.color.toUpperCase() + ' على خلفية #' + f0.bg.toUpperCase() + '، والتباين ' + f0.ratio.toFixed(2) + ':1 (النص المقروء محتاج 4.5:1)', txt.length + ' حرف بالشكل ده في الفقرة'],
          conf: f0.ratio < 1.1 ? 'high' : 'mid', confWhy: 'اللون مكتوب في التنسيق نفسه، والنص موجود فعلاً بس العين مش هتشوفه',
          innocent: ['تنسيق جاي من قالب أو من نسخ ولصق من موقع خلفيته غامقة', 'نص كان على خلفية ملونة واتشالت الخلفية'],
          action: 'ظلّل الفقرة وغيّر لون الخط لـ «تلقائي»، وامسح الكلام لو مش جزء من البحث.' }));
      }
      if (p.tiny.length) {
        var t0 = p.tiny[0];
        F.push(C.finding({ mod: 'file', cat: 'tiny', key: 't' + i, loc: loc(i), title: 'خط صغير جدًا', passage: ctxPassage(p, t0.a, t0.b),
          evidence: ['حجم الخط ' + t0.pt + ' نقطة (النص العادي من 10 لـ 14)', p.tiny.length + ' جزء بالحجم ده في الفقرة'],
          conf: t0.pt <= 2 ? 'high' : 'mid', confWhy: 'الحجم مكتوب في التنسيق نفسه', innocent: ['أرقام هوامش أو رموز اتصغّرت بالغلط', 'مسافة أو علامة اتعملها تصغير علشان السطر'],
          action: 'رجّع الحجم لحجم النص العادي وشوف الكلام ده مكانه فين.' }));
      }
    });
    if (ctx.rev.length || ctx.fmt) {
      var authors = {}; ctx.rev.forEach(function (r) { if (r.author) authors[r.author] = (authors[r.author] || 0) + 1; });
      var kinds = { ins: 0, del: 0, move: 0 }; ctx.rev.forEach(function (r) { kinds[r.kind]++; });
      var dels = raw.filter(function (p) { return p.deleted.trim(); }).map(function (p) { return p.deleted.trim(); });
      var first = ctx.rev.length ? Math.max(0, ctx.rev[0].p) : 0;
      F.push(C.finding({ mod: 'file', cat: 'tracked', key: 'tracked', loc: loc(first), title: 'تعديلات متتبَّعة لسه موجودة في الملف',
        passage: dels.length ? { before: 'نص محذوف لسه محفوظ: ', hit: C.visible(dels[0].slice(0, 300)), after: '' } : null,
        evidence: [kinds.ins + ' إضافة، ' + kinds.del + ' حذف، ' + kinds.move + ' نقل، ' + ctx.fmt + ' تغيير تنسيق'].concat(Object.keys(authors).length ? ['الأسماء المسجلة على التعديلات: ' + Object.keys(authors).map(function (a) { return a + ' (' + authors[a] + ')'; }).join('، ')] : []),
        conf: 'high', confWhy: 'التعديلات مكتوبة في الملف بأسماء وتواريخ', innocent: ['تعديلات المشرف أو زميل لسه مقبلتهاش', 'خاصية «تعقّب التغييرات» كانت شغالة وإنت بتكتب'],
        action: 'من «مراجعة»: اقبل أو ارفض كل التعديلات قبل التسليم. لو التحكيم أعمى، الأسماء دي بتكشف هويتك.' }));
    }
    if (comments.length) {
      var ca = {}; comments.forEach(function (c) { if (c.author) ca[c.author] = (ca[c.author] || 0) + 1; });
      var ci = raw.findIndex(function (p) { return p.comments.length; });
      F.push(C.finding({ mod: 'file', cat: 'comments', key: 'comments', loc: ci >= 0 ? loc(ci) : null, title: 'تعليقات لسه في الملف',
        passage: { before: 'أول تعليق: ', hit: C.visible(comments[0].text.slice(0, 240)), after: '' },
        evidence: [comments.length + ' تعليق'].concat(Object.keys(ca).length ? ['أصحاب التعليقات: ' + Object.keys(ca).map(function (a) { return a + ' (' + ca[a] + ')'; }).join('، ')] : []),
        conf: 'high', confWhy: 'التعليقات محفوظة في جزء التعليقات في الملف', innocent: ['ملاحظات المشرف أو ملاحظاتك لنفسك'],
        action: 'امسح التعليقات من «مراجعة ← حذف كل التعليقات» قبل التسليم.' }));
    }
    var metaEv = META_LABELS.filter(function (l) { return meta[l[0]]; }).map(function (l) { return l[1] + ': ' + niceDate(meta[l[0]]); });
    if (metaEv.length) F.push(C.finding({ mod: 'file', cat: 'meta', key: 'meta', loc: null, title: 'خصائص الملف المحفوظة جواه',
      evidence: metaEv, conf: 'low', confWhy: 'دي معلومات مكتوبة في خصائص الملف، ومش بتقول حاجة عن مين كتب المحتوى',
      innocent: ['الملف اتعمل من قالب زميل أو من جهاز مشترك', 'البرنامج بيسجّل اسم صاحب الجهاز مش اسم الكاتب'],
      action: 'راجع الأسماء والمسارات. لو التحكيم أعمى امسحها من «ملف ← معلومات ← فحص المستند».' }));
    if (info.images || info.embeddings || info.ole || info.altChunks || info.drawings) {
      F.push(C.finding({ mod: 'file', cat: 'objects', key: 'objects', loc: null, title: 'صور وكائنات مضمّنة مش بنقرا اللي جواها',
        evidence: [info.images + ' صورة', info.embeddings + ' ملف مضمّن', info.ole + ' كائن OLE', info.altChunks + ' جزء مستورد (altChunk)'],
        conf: info.altChunks ? 'mid' : 'low', confWhy: info.altChunks ? 'الجزء المستورد محتواه بيظهر في Word بس مش في النص اللي قريناه' : 'ده بس للعلم: النص اللي جوه الصور مش داخل في أي فحص',
        innocent: ['صور الجداول والأشكال طبيعية في أي بحث', 'جداول منسوخة من Excel كملف مضمّن'],
        action: info.altChunks ? 'افتح الملف في Word واحفظه بصيغة docx من جديد علشان المحتوى المستورد يبقى نص عادي.' : 'لو في جداول أو نصوص مهمة جوه صور، اكتبها كنص علشان تتراجع.' }));
    }
    if (ctx.fields.length) {
      var types = {}, risky = [], mgr = 0;
      ctx.fields.forEach(function (f) { var ty = (f.trim().split(/\s+/)[0] || '').toUpperCase(); types[ty] = (types[ty] || 0) + 1; if (/^(INCLUDETEXT|INCLUDEPICTURE|LINK|DDE|DDEAUTO|IMPORT)$/.test(ty)) risky.push(f.slice(0, 120)); if (/ADDIN\s+(ZOTERO|EN\.CITE|CSL_CITATION|MENDELEY)/i.test(f)) mgr++; });
      F.push(C.finding({ mod: 'file', cat: 'fields', key: 'fields', loc: null, title: risky.length ? 'حقول بتجيب محتوى من برّه الملف' : 'حقول Word في الملف',
        evidence: ['الأنواع: ' + Object.keys(types).map(function (k) { return k + ' × ' + types[k]; }).join('، ')].concat(risky.map(function (r) { return 'حقل خارجي: ' + r; })).concat(mgr ? [mgr + ' حقل من برنامج إدارة مراجع (ده كويس)'] : []),
        conf: risky.length ? 'mid' : 'low', confWhy: risky.length ? 'الحقل بيعرض محتوى ملف تاني، فاللي بيظهر ممكن يتغيّر' : 'الحقول دي طبيعية (فهرس، ترقيم، روابط)',
        innocent: ['الفهرس التلقائي والإحالات للجداول', 'برامج المراجع زي Zotero وMendeley وEndNote'],
        action: risky.length ? 'حوّل الحقول الخارجية لنص ثابت (ظلّلها واضغط Ctrl+Shift+F9) قبل التسليم.' : 'مش محتاج تعمل حاجة.' }));
    }
    var odd = Object.keys(S.byId).map(function (id) { var st = S.byId[id], r = chain(S, id); return { st: st, r: r }; }).filter(function (x) {
      var c = x.r.color && isHex(x.r.color) ? contrast(x.r.color, ctx.pageBg) : 21;
      return x.r.vanish || c < 1.5 || (x.r.sz && x.r.sz < 8) || (x.r.szCs && x.r.szCs < 8);
    });
    if (odd.length) F.push(C.finding({ mod: 'file', cat: 'styles', key: 'styles', loc: null, title: 'أنماط تنسيق بتخبّي النص',
      evidence: odd.slice(0, 8).map(function (x) { var why = x.r.vanish ? 'مخفي' : x.r.color && contrast(x.r.color, ctx.pageBg) < 1.5 ? 'لونه #' + x.r.color + ' زي الخلفية' : 'حجمه ' + ((x.r.sz || x.r.szCs) / 2) + ' نقطة'; return '«' + (x.st.name || x.st.id) + '»: ' + why + '، مستخدم ' + (ctx.used[x.st.id] || 0) + ' مرة'; }),
      conf: odd.some(function (x) { return ctx.used[x.st.id]; }) ? 'mid' : 'low', confWhy: 'النمط مكتوب في ملف الأنماط؛ لو مش مستخدم يبقى مالوش أثر',
      innocent: ['قوالب الجامعات أحيانًا فيها أنماط مخفية للتعليمات'], action: 'من لوحة الأنماط عدّل النمط أو امسحه، وشوف الفقرات اللي بتستخدمه.' }));
    return { doc: doc, findings: C.uniqueIds(F), info: info, meta: meta, comments: comments };
  }

  I.docx = { CAPS: CAPS, niceDate: niceDate, unzip: unzip, read: read, walk: walk, attr: attr, contrast: contrast, META_LABELS: META_LABELS };
  if (typeof module !== 'undefined' && module.exports) module.exports = I;
})(typeof window !== 'undefined' ? window : globalThis);
