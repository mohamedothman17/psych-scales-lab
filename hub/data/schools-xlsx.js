/* OSOM for schools: a small XLSX reader and writer with no library. Unzips with the browser's own
   DecompressionStream('deflate-raw') and zips with CompressionStream; reads cached cell values (no formula
   evaluation): shared and inline strings, numbers, booleans and dates (Excel serials with a date format). Plain
   tables only, which is what staff and student lists are. A cell with a formula but no cached value means the file
   was never calculated: the reader says so ("open it in Excel and save once"). Pure; module.exports for Node. */
(function (root) {
  'use strict';

  /* ---------- zip ---------- */
  function u16(b, o) { return b[o] | (b[o + 1] << 8); }
  function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }
  function inflate(data) {
    if (typeof DecompressionStream === 'undefined') return Promise.reject({ code: 'nostream' });
    var ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter();
    w.write(data); w.close();
    return new Response(ds.readable).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  function deflate(data) {
    if (typeof CompressionStream === 'undefined') return Promise.reject({ code: 'nostream' });
    var cs = new CompressionStream('deflate-raw'), w = cs.writable.getWriter();
    w.write(data); w.close();
    return new Response(cs.readable).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  /* Returns { name: Promise<Uint8Array> } for the entries we ask for. */
  function unzip(bytes, want) {
    var b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), e = -1;
    for (var i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (u32(b, i) === 0x06054b50) { e = i; break; }
    if (e < 0) return null;
    var n = u16(b, e + 10), off = u32(b, e + 16), out = {}, dec = new TextDecoder('utf-8');
    for (var k = 0; k < n; k++) {
      if (u32(b, off) !== 0x02014b50) return null;
      var method = u16(b, off + 10), csize = u32(b, off + 20), nlen = u16(b, off + 28), xlen = u16(b, off + 30), clen = u16(b, off + 32), lho = u32(b, off + 42);
      var name = dec.decode(b.subarray(off + 46, off + 46 + nlen));
      off += 46 + nlen + xlen + clen;
      if (want && want.indexOf(name) < 0 && !/^xl\/worksheets\/sheet\d+\.xml$/.test(name)) continue;
      var start = lho + 30 + u16(b, lho + 26) + u16(b, lho + 28), raw = b.subarray(start, start + csize);
      out[name] = method === 0 ? Promise.resolve(raw) : method === 8 ? inflate(raw) : Promise.reject({ code: 'method' });
    }
    return out;
  }
  var CRC = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var enc = new TextEncoder(), names = Object.keys(files);
    return Promise.all(names.map(function (n) { var d = typeof files[n] === 'string' ? enc.encode(files[n]) : files[n]; return deflate(d).then(function (z) { return { name: enc.encode(n), raw: d, z: z, crc: crc32(d) }; }); })).then(function (list) {
      var parts = [], cd = [], off = 0;
      function le(n, v) { var a = new Uint8Array(n); for (var i = 0; i < n; i++) a[i] = (v >>> (8 * i)) & 255; return a; }
      list.forEach(function (f) {
        var head = [le(4, 0x04034b50), le(2, 20), le(2, 0x0800), le(2, 8), le(2, 0), le(2, 0x21), le(4, f.crc), le(4, f.z.length), le(4, f.raw.length), le(2, f.name.length), le(2, 0), f.name];
        var cen = [le(4, 0x02014b50), le(2, 20), le(2, 20), le(2, 0x0800), le(2, 8), le(2, 0), le(2, 0x21), le(4, f.crc), le(4, f.z.length), le(4, f.raw.length), le(2, f.name.length), le(2, 0), le(2, 0), le(2, 0), le(2, 0), le(4, 0), le(4, off), f.name];
        head.forEach(function (x) { parts.push(x); off += x.length; }); parts.push(f.z); off += f.z.length;
        cd = cd.concat(cen);
      });
      var cdLen = cd.reduce(function (s, x) { return s + x.length; }, 0), cdOff = off;
      parts = parts.concat(cd, [le(4, 0x06054b50), le(2, 0), le(2, 0), le(2, list.length), le(2, list.length), le(4, cdLen), le(4, cdOff), le(2, 0)]);
      var total = parts.reduce(function (s, x) { return s + x.length; }, 0), out = new Uint8Array(total), p = 0;
      parts.forEach(function (x) { out.set(x, p); p += x.length; });
      return out;
    });
  }

  /* ---------- a tolerant scanner for the few XML parts we read ---------- */
  function unesc(s) { return s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, function (m, e) { e = e.toLowerCase(); return e === 'amp' ? '&' : e === 'lt' ? '<' : e === 'gt' ? '>' : e === 'quot' ? '"' : e === 'apos' ? "'" : String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)); }); }
  function xesc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''); }
  function attr(tag, name) { var m = new RegExp('\\s' + name + '="([^"]*)"').exec(tag); return m ? unesc(m[1]) : null; }
  /* text of every <t> inside a fragment (rich text runs joined), skipping phonetic <rPh> runs */
  function texts(x) { var out = '', re = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>|<t(?:\s[^>]*)?\/>/g, m; x = x.replace(/<rPh[\s\S]*?<\/rPh>/g, ''); while ((m = re.exec(x))) out += m[1] ? unesc(m[1]) : ''; return out; }
  function colIndex(ref) { var m = /^([A-Z]+)/.exec(ref || ''), n = 0; if (!m) return -1; for (var i = 0; i < m[1].length; i++) n = n * 26 + (m[1].charCodeAt(i) - 64); return n - 1; }
  function colName(i) { var s = ''; i++; while (i > 0) { var r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); } return s; }
  var DATE_IDS = { 14: 1, 15: 1, 16: 1, 17: 1, 18: 0, 19: 0, 20: 0, 21: 0, 22: 1, 27: 1, 30: 1, 36: 1, 45: 0, 46: 0, 47: 0, 50: 1, 57: 1 };
  function dateStyles(styles) {
    var fmts = {}, re = /<numFmt\s[^>]*>/g, m, out = [];
    while ((m = re.exec(styles))) { var id = +attr(m[0], 'numFmtId'), code = (attr(m[0], 'formatCode') || '').replace(/"[^"]*"|\[[^\]]*\]|\\./g, ''); fmts[id] = /[dy]/i.test(code) || (/m/i.test(code) && !/[hs]/i.test(code) && /[\/\-.]/.test(code)); }
    var xfs = /<cellXfs[^>]*>([\s\S]*?)<\/cellXfs>/.exec(styles);
    if (xfs) { var r2 = /<xf\s[^>]*?\/?>/g, x; while ((x = r2.exec(xfs[1]))) { var nid = +attr(x[0], 'numFmtId'); out.push(DATE_IDS[nid] === 1 || !!fmts[nid]); } }
    return out;
  }
  function serialDate(v, d1904) {
    var ms = Math.round((v - (d1904 ? 24107 : 25569)) * 86400000), d = new Date(ms);
    return isNaN(d) ? String(v) : d.toISOString().slice(0, 10);
  }
  function numStr(v) { var n = Number(v); if (!isFinite(n)) return v; if (Math.abs(n) >= 1e15 || Number.isInteger(n)) return Number.isInteger(n) ? n.toFixed(0) : String(n); return String(Math.round(n * 1e10) / 1e10); }
  function readSheet(xml, shared, dates, d1904) {
    var rows = [], noCache = 0, reRow = /<row\b([^>]*)>([\s\S]*?)<\/row>|<row\b[^>]*\/>/g, m;
    while ((m = reRow.exec(xml))) {
      if (!m[2]) continue;
      var rIdx = +(attr(' ' + m[1], 'r') || rows.length + 1) - 1, row = [], reC = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, c, ci = 0;
      while ((c = reC.exec(m[2]))) {
        var a = ' ' + c[1], body = c[2] || '', ref = attr(a, 'r'), t = attr(a, 't') || 'n', s = +(attr(a, 's') || 0), idx = ref ? colIndex(ref) : ci, val = '';
        ci = idx + 1;
        var vm = /<v>([\s\S]*?)<\/v>/.exec(body), v = vm ? unesc(vm[1]) : null;
        if (/<f[\s>\/]/.test(body) && (v == null || v === '')) noCache++;
        if (t === 's') val = v == null ? '' : (shared[+v] || '');
        else if (t === 'inlineStr') val = texts(body);
        else if (t === 'str' || t === 'e') val = v == null ? '' : v;
        else if (t === 'b') val = v === '1' ? 'TRUE' : v === '0' ? 'FALSE' : '';
        else if (t === 'd') val = v == null ? '' : String(v).slice(0, 10);
        else if (v != null && v !== '') val = dates[s] ? serialDate(+v, d1904) : numStr(v);
        row[idx] = val;
      }
      for (var k = 0; k < row.length; k++) if (row[k] == null) row[k] = '';
      rows[rIdx] = row;
    }
    for (var i = 0; i < rows.length; i++) if (!rows[i]) rows[i] = [];
    /* trim trailing empty rows and cells */
    while (rows.length && !rows[rows.length - 1].some(function (x) { return x !== ''; })) rows.pop();
    rows.forEach(function (r) { while (r.length && r[r.length - 1] === '') r.pop(); });
    return { rows: rows, noCache: noCache };
  }
  /* Read the first sheet (in workbook order). Resolves { rows, sheet, noCache } or rejects { code }. */
  function read(bytes) {
    var dec = new TextDecoder('utf-8'), z;
    try { z = unzip(bytes, ['xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/sharedStrings.xml', 'xl/styles.xml']); } catch (e) { z = null; }
    if (!z || !z['xl/workbook.xml']) return Promise.reject({ code: 'notxlsx' });
    var keys = Object.keys(z);
    return Promise.all(keys.map(function (k) { return z[k].then(function (b) { return dec.decode(b); }); })).then(function (txt) {
      var f = {}; keys.forEach(function (k, i) { f[k] = txt[i]; });
      var wb = f['xl/workbook.xml'], d1904 = /date1904="(1|true)"/.test(wb), first = /<sheet\b[^>]*>/.exec(wb), target = 'xl/worksheets/sheet1.xml', name = '';
      if (first) {
        name = attr(first[0], 'name') || ''; var rid = attr(first[0], 'r:id'), rels = f['xl/_rels/workbook.xml.rels'] || '', re = /<Relationship\b[^>]*>/g, m;
        while ((m = re.exec(rels))) if (attr(m[0], 'Id') === rid) { var tg = attr(m[0], 'Target') || ''; target = tg[0] === '/' ? tg.slice(1) : 'xl/' + tg.replace(/^\.\//, ''); }
      }
      if (!f[target]) return Promise.reject({ code: 'nosheet' });
      var shared = [], ss = f['xl/sharedStrings.xml'] || '', rs = /<si>([\s\S]*?)<\/si>|<si\/>/g, s;
      while ((s = rs.exec(ss))) shared.push(s[1] ? texts(s[1]) : '');
      var res = readSheet(f[target], shared, dateStyles(f['xl/styles.xml'] || ''), d1904);
      res.sheet = name;
      return res;
    });
  }

  /* ---------- writer: inline strings only, so codes such as 0012 stay text ---------- */
  /* sheets: [{ name, rows:[[...]], rtl }] */
  function write(sheets) {
    var ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      sheets.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>';
    var files = {
      '[Content_Types].xml': ct,
      '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      'xl/workbook.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
        sheets.map(function (s, i) { return '<sheet name="' + xesc(String(s.name || 'Sheet' + (i + 1)).slice(0, 31).replace(/[\\\/?*\[\]:]/g, ' ')) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>',
      'xl/_rels/workbook.xml.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        sheets.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') +
        '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
      'xl/styles.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="49" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'
    };
    sheets.forEach(function (s, i) {
      var widths = [], body = (s.rows || []).map(function (r, ri) {
        return '<row r="' + (ri + 1) + '">' + r.map(function (v, ci) {
          v = v == null ? '' : String(v); widths[ci] = Math.max(widths[ci] || 8, Math.min(50, v.length + 2));
          return v === '' ? '' : '<c r="' + colName(ci) + (ri + 1) + '" t="inlineStr" s="' + (ri === 0 && s.head !== false ? 1 : 0) + '"><is><t xml:space="preserve">' + xesc(v) + '</t></is></c>';
        }).join('') + '</row>';
      }).join('');
      files['xl/worksheets/sheet' + (i + 1) + '.xml'] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"' + (s.rtl ? ' rightToLeft="1"' : '') + '/></sheetViews>' +
        (widths.length ? '<cols>' + widths.map(function (w, ci) { return '<col min="' + (ci + 1) + '" max="' + (ci + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols>' : '') +
        '<sheetData>' + body + '</sheetData></worksheet>';
    });
    return zip(files);
  }
  function supported() { return typeof DecompressionStream !== 'undefined' && typeof CompressionStream !== 'undefined'; }

  var API = { read: read, write: write, unzip: unzip, zip: zip, crc32: crc32, supported: supported, colName: colName, colIndex: colIndex };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.HubSchoolsXlsx = API;
})(typeof self !== 'undefined' ? self : this);
