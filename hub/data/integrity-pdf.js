/* Pre-submission self-check: PDF reading and file forensics. No DOM.
   The caller passes the pdf.js library (vendored, loaded on demand). Nothing is rendered: we ask pdf.js for the text,
   the annotations, the document information and the drawing operations, and walk the operations ourselves to see
   text drawn invisibly (render mode 3 or 7, or zero opacity), in white where no coloured box sits behind it,
   at a size nobody can read, or outside the page. A page covered by one big image with invisible text on top is the
   normal shape of a scanned page with a searchable layer, and is described that way. */
(function (root) {
  'use strict';
  var I = root.HubIntegrity = root.HubIntegrity || {}, C = I.core;
  var MAX_PAGES = 400, MAX_OPS_PAGES = 150;

  function mul(m, n) { return [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3], m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5]]; }
  function apply(m, x, y) { return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  function scale(m) { return Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])); }
  function hexOf(a) {
    if (typeof a === 'string') return /^#?[0-9a-f]{6}$/i.test(a) ? a.replace('#', '').toUpperCase() : null;
    if (a && a.length >= 3) return [0, 1, 2].map(function (i) { var v = Math.round(Math.max(0, Math.min(255, a[i] <= 1 ? a[i] * 255 : a[i]))); return (v < 16 ? '0' : '') + v.toString(16); }).join('').toUpperCase();
    return null;
  }
  function nearWhite(h) { return !!h && I.docx ? I.docx.contrast(h, 'FFFFFF') < 1.5 : h === 'FFFFFF'; }

  /* Walk one page's operator list. OPS is pdfjsLib.OPS; view is [x1, y1, x2, y2]. */
  function walkOps(OPS, fnArray, argsArray, view) {
    var st = { ctm: [1, 0, 0, 1, 0, 0], fill: '000000', alpha: 1, mode: 0, size: 0, tm: [1, 0, 0, 1, 0, 0], tlm: [1, 0, 0, 1, 0, 0], lead: 0, hs: 1 }, stack = [];
    var runs = [], boxes = [], imgMax = 0, area = Math.abs((view[2] - view[0]) * (view[3] - view[1])) || 1;
    function save() { stack.push(JSON.parse(JSON.stringify(st))); }
    function restore() { if (stack.length) st = stack.pop(); }
    function moveText(tx, ty) { st.tlm = mul([1, 0, 0, 1, tx, ty], st.tlm); st.tm = st.tlm.slice(); }
    function show(glyphs) {
      var s = '';
      (glyphs || []).forEach(function (g) {
        if (typeof g === 'number') { if (g < -180) s += ' '; return; }
        if (g && typeof g.unicode === 'string') s += g.unicode; else if (g && g.isSpace) s += ' ';
      });
      if (!s.replace(/\s/g, '')) return;
      var m = mul(st.tm, st.ctm), pt = apply(m, 0, 0), size = Math.abs(st.size) * scale(st.tm) * scale(st.ctm) * (st.hs || 1);
      var onBox = boxes.some(function (b) { return pt[0] >= b[0] - 1 && pt[0] <= b[2] + 1 && pt[1] >= b[1] - 1 && pt[1] <= b[3] + 1; });
      var out = pt[0] < view[0] - 5 || pt[0] > view[2] + 5 || pt[1] < view[1] - 5 || pt[1] > view[3] + 5;
      var r = runs[runs.length - 1];
      var same = r && r.mode === st.mode && r.fill === st.fill && r.alpha === st.alpha && Math.abs(r.size - size) < 0.01 && r.out === out && r.onBox === onBox;
      if (same) r.text += s; else runs.push({ text: s, mode: st.mode, fill: st.fill, alpha: st.alpha, size: size, x: pt[0], y: pt[1], out: out, onBox: onBox });
    }
    for (var i = 0; i < fnArray.length; i++) {
      var fn = fnArray[i], a = argsArray[i] || [];
      switch (fn) {
        case OPS.save: save(); break;
        case OPS.restore: restore(); break;
        case OPS.transform: st.ctm = mul(a.slice(0, 6), st.ctm); break;
        case OPS.paintFormXObjectBegin: save(); if (a[0] && a[0].length === 6) st.ctm = mul(Array.prototype.slice.call(a[0]), st.ctm); break;
        case OPS.paintFormXObjectEnd: restore(); break;
        case OPS.setFillRGBColor: st.fill = hexOf(a[0] != null && a.length === 1 ? a[0] : a) || st.fill; break;
        case OPS.setFillGray: st.fill = hexOf([a[0], a[0], a[0]]) || st.fill; break;
        case OPS.setFillTransparent: st.alpha = 0; break;
        case OPS.setGState:
          (a[0] || []).forEach(function (kv) { if (kv && kv[0] === 'ca' && typeof kv[1] === 'number') st.alpha = kv[1]; });
          break;
        case OPS.setTextRenderingMode: st.mode = a[0] | 0; break;
        case OPS.setFont: st.size = +a[1] || st.size; break;
        case OPS.setHScale: st.hs = (+a[0] || 100) / 100; break;
        case OPS.setLeading: st.lead = +a[0] || 0; break;
        case OPS.beginText: st.tm = [1, 0, 0, 1, 0, 0]; st.tlm = [1, 0, 0, 1, 0, 0]; break;
        case OPS.setTextMatrix: { var tm = a[0] && a[0].length === 6 ? Array.prototype.slice.call(a[0]) : Array.prototype.slice.call(a, 0, 6); st.tm = tm.slice(); st.tlm = tm.slice(); break; }
        case OPS.moveText: moveText(+a[0] || 0, +a[1] || 0); break;
        case OPS.setLeadingMoveText: st.lead = -(+a[1] || 0); moveText(+a[0] || 0, +a[1] || 0); break;
        case OPS.nextLine: moveText(0, -st.lead); break;
        case OPS.showText: case OPS.showSpacedText: show(a[0]); break;
        case OPS.nextLineShowText: moveText(0, -st.lead); show(a[0]); break;
        case OPS.nextLineSetSpacingShowText: moveText(0, -st.lead); show(a[2]); break;
        case OPS.constructPath: {
          var paint = a[0], mm = a[2];
          var fills = paint === OPS.fill || paint === OPS.eoFill || paint === OPS.fillStroke || paint === OPS.eoFillStroke || paint === OPS.closeFillStroke || paint === OPS.closeEOFillStroke;
          if (fills && mm && mm.length === 4 && !nearWhite(st.fill) && st.alpha > 0.2) {
            var p1 = apply(st.ctm, mm[0], mm[1]), p2 = apply(st.ctm, mm[2], mm[3]);
            boxes.push([Math.min(p1[0], p2[0]), Math.min(p1[1], p2[1]), Math.max(p1[0], p2[0]), Math.max(p1[1], p2[1])]);
          }
          break;
        }
        case OPS.paintImageXObject: case OPS.paintInlineImageXObject: case OPS.paintImageMaskXObject:
          imgMax = Math.max(imgMax, Math.abs(st.ctm[0] * st.ctm[3] - st.ctm[1] * st.ctm[2]) / area);
          break;
      }
    }
    return { runs: runs, boxes: boxes.length, image: Math.min(1, imgMax) };
  }

  /* Text items of one page into lines and paragraphs. */
  function pageParas(items, pageNo) {
    var lines = [], cur = null;
    items.forEach(function (it) {
      if (typeof it.str !== 'string') return;
      var y = it.transform ? it.transform[5] : 0, h = Math.abs(it.height || (it.transform ? it.transform[3] : 10)) || 10;
      if (!cur || Math.abs(y - cur.y) > h * 0.6) { cur = { y: y, h: h, text: '', x0: it.transform ? it.transform[4] : 0, x1: 0 }; lines.push(cur); }
      cur.text += it.str; cur.x1 = Math.max(cur.x1, (it.transform ? it.transform[4] : 0) + (it.width || 0));
      if (it.hasEOL) cur = null;
    });
    lines = lines.filter(function (l) { return /\S/.test(l.text); });
    var gaps = []; for (var i = 1; i < lines.length; i++) { var g = Math.abs(lines[i - 1].y - lines[i].y); if (g > 0) gaps.push(g); }
    gaps.sort(function (a, b) { return a - b; });
    var med = gaps.length ? gaps[gaps.length >> 1] : 14, wide = Math.max.apply(null, lines.map(function (l) { return l.x1 - l.x0; }).concat([1]));
    var paras = [], p = null;
    lines.forEach(function (l, k) {
      var prev = lines[k - 1], brk = !p;
      if (prev) {
        var gap = Math.abs(prev.y - l.y);
        if (gap > med * 1.45 || (/[.:؟?!]\s*$/.test(prev.text) && (prev.x1 - prev.x0) < wide * 0.75)) brk = true;
      }
      if (brk) { p = { text: l.text.trim(), page: pageNo }; paras.push(p); }
      else p.text = /-$/.test(p.text) && /[a-z]$/i.test(p.text.slice(-2, -1)) ? p.text.slice(0, -1) + l.text.trim() : p.text + ' ' + l.text.trim();
    });
    return paras;
  }

  function pdfDate(s) {
    var m = /D:(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?/.exec(String(s || ''));
    return m ? m[1] + '-' + (m[2] || '01') + '-' + (m[3] || '01') + (m[4] ? ' ' + m[4] + ':' + (m[5] || '00') : '') : String(s || '');
  }
  var ANN = { Text: 'ملاحظة', FreeText: 'نص حر', Highlight: 'تظليل', Underline: 'خط تحت', StrikeOut: 'شطب', Squiggly: 'خط متعرّج', Ink: 'رسم يدوي', Stamp: 'ختم', FileAttachment: 'ملف مرفق', Caret: 'علامة إدراج', Sound: 'صوت' };

  async function read(lib, bytes, name, opts) {
    opts = opts || {};
    var task = lib.getDocument({ data: bytes, isEvalSupported: false, disableFontFace: true, useSystemFonts: false, disableAutoFetch: true, disableStream: true, useWasm: false, enableXfa: false, verbosity: 0, stopAtErrors: false });
    var pdf;
    try { pdf = await task.promise; } catch (e) { var er = new Error('pdf'); er.code = /password/i.test(e && e.name || '') ? 'password' : 'pdf'; throw er; }
    var n = Math.min(pdf.numPages, opts.maxPages || MAX_PAGES), paras = [], pages = [], annots = [], links = 0;
    var md = {}; try { md = await pdf.getMetadata(); } catch (e) { md = {}; }
    for (var i = 1; i <= n; i++) {
      var page = await pdf.getPage(i), view = page.view, tc = await page.getTextContent();
      var pp = pageParas(tc.items, i); paras = paras.concat(pp);
      var an = []; try { an = await page.getAnnotations(); } catch (e) { an = []; }
      an.forEach(function (a) {
        if (a.subtype === 'Link') { links++; return; }
        if (a.subtype === 'Popup' || a.subtype === 'Widget') return;
        annots.push({ page: i, type: a.subtype, text: (a.contentsObj && a.contentsObj.str) || a.contents || '', author: (a.titleObj && a.titleObj.str) || a.title || '' });
      });
      var w = null;
      if (i <= MAX_OPS_PAGES && lib.OPS) { try { var ol = await page.getOperatorList(); w = walkOps(lib.OPS, ol.fnArray, ol.argsArray, view); } catch (e) { w = null; } }
      var textLen = tc.items.reduce(function (s, it) { return s + (it.str ? it.str.replace(/\s/g, '').length : 0); }, 0);
      pages.push({ n: i, view: view, walk: w, textLen: textLen });
      if (page.cleanup) page.cleanup();
    }
    var doc = C.makeDoc({ name: name || 'ملف PDF', kind: 'pdf', paras: paras, pages: pdf.numPages, meta: md.info || {} });
    var F = [];
    function where(pageNo, text) {
      var probe = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 24);
      for (var k = 0; k < doc.paras.length; k++) {
        var p = doc.paras[k]; if (p.page !== pageNo || !probe) continue;
        var at = p.text.indexOf(probe);
        if (at > -1) return { loc: { p: k, page: pageNo }, passage: C.snippet(doc, k, at, Math.min(p.text.length, at + String(text).trim().length)) };
      }
      return { loc: { page: pageNo }, passage: { before: '', hit: C.visible(String(text).trim().slice(0, 300)), after: '' } };
    }
    pages.forEach(function (pg) {
      if (!pg.walk) return;
      var inv = pg.walk.runs.filter(function (r) { return r.mode === 3 || r.mode === 7 || r.alpha < 0.05; });
      var invLen = inv.reduce(function (s, r) { return s + r.text.replace(/\s/g, '').length; }, 0);
      var scan = pg.walk.image > 0.5 && invLen > 0.6 * pg.textLen;
      if (inv.length) {
        var w0 = where(pg.n, inv[0].text);
        F.push(C.finding({ mod: 'file', cat: 'pdf-invisible', key: 'inv' + pg.n, loc: w0.loc, passage: w0.passage, title: scan ? 'طبقة نص مخفية فوق صورة (شكل الصفحة الممسوحة)' : 'نص مرسوم بشكل غير مرئي',
          evidence: [invLen + ' حرف في الصفحة دي مرسومين ' + (inv[0].alpha < 0.05 ? 'بشفافية كاملة' : 'بوضع الرسم ' + inv[0].mode + ' (غير مرئي)'), scan ? 'الصفحة عليها صورة بتغطي ' + Math.round(pg.walk.image * 100) + '% منها' : 'من غير صورة كبيرة تحتها'],
          conf: scan ? 'low' : 'high', confWhy: scan ? 'ده الشكل المعتاد لصفحة ممسوحة اتعمل لها تعرّف ضوئي على الحروف' : 'وضع الرسم مكتوب صراحة في أوامر الصفحة',
          innocent: scan ? ['صفحة ممسوحة ضوئيًا وعليها طبقة نص للبحث (OCR)، وده طبيعي'] : ['برنامج تحويل بيحط نص مخفي للفهرسة', 'طبقة OCR فوق صورة صغيرة'],
          action: scan ? 'مش محتاج تعمل حاجة لو الصفحة فعلاً ممسوحة. اتأكد إن النص المخفي هو نفس اللي في الصورة.' : 'افتح الملف الأصلي (Word مثلاً) وشوف الكلام ده جه منين، وصدّر الـ PDF من جديد.' }));
      }
      var white = pg.walk.runs.filter(function (r) { return r.mode !== 3 && r.mode !== 7 && r.alpha >= 0.05 && nearWhite(r.fill) && !r.onBox && !r.out; });
      if (white.length) {
        var w1 = where(pg.n, white[0].text), wl = white.reduce(function (s, r) { return s + r.text.replace(/\s/g, '').length; }, 0);
        F.push(C.finding({ mod: 'file', cat: 'pdf-white', key: 'wh' + pg.n, loc: w1.loc, passage: w1.passage, title: 'نص أبيض مش فوق خلفية ملونة',
          evidence: [wl + ' حرف بلون #' + white[0].fill + ' في الصفحة', 'ملقيناش مستطيل ملوّن مرسوم تحته'],
          conf: pg.walk.image > 0.2 ? 'low' : 'mid', confWhy: 'اللون مكتوب في أوامر الصفحة، بس ممكن تكون في صورة غامقة تحته مش بنقدر نشوفها',
          innocent: ['كلام أبيض فوق صورة أو شكل غامق', 'عنوان جدول بخلفية ملونة اترسمت بطريقة إحنا مش بنقراها'],
          action: 'افتح الصفحة وظلّل كل النص (Ctrl+A) وشوف لو في كلام بيظهر في مكان فاضي.' }));
      }
      var tiny = pg.walk.runs.filter(function (r) { return r.size > 0 && r.size < 2 && r.mode !== 3 && r.mode !== 7 && !r.out; });
      if (tiny.length) {
        var w2 = where(pg.n, tiny[0].text);
        F.push(C.finding({ mod: 'file', cat: 'pdf-tiny', key: 'ti' + pg.n, loc: w2.loc, passage: w2.passage, title: 'نص بحجم صغير جدًا',
          evidence: ['حجم فعلي حوالي ' + tiny[0].size.toFixed(2) + ' نقطة'], conf: 'mid', confWhy: 'الحجم محسوب من أوامر الصفحة بعد التحويلات',
          innocent: ['رموز صغيرة في رسم بياني', 'علامات طباعة'], action: 'كبّر الصفحة جدًا عند المكان ده وشوف الكلام.' }));
      }
      var out = pg.walk.runs.filter(function (r) { return r.out; });
      if (out.length) {
        var w3 = where(pg.n, out[0].text);
        F.push(C.finding({ mod: 'file', cat: 'pdf-outside', key: 'out' + pg.n, loc: w3.loc, passage: w3.passage, title: 'نص مكتوب برّه حدود الصفحة',
          evidence: ['بيبدأ عند (' + Math.round(out[0].x) + '، ' + Math.round(out[0].y) + ') والصفحة من (' + pg.view.map(Math.round).join('، ') + ')'],
          conf: 'mid', confWhy: 'الموضع محسوب من أوامر الصفحة، والقارئ مش هيشوف الكلام ده', innocent: ['علامات قص للطباعة', 'برنامج تحويل حط الكلام برّه بالغلط'],
          action: 'صدّر الـ PDF من الملف الأصلي تاني واتأكد إن الكلام ده مش موجود أو بقى جوه الصفحة.' }));
      }
    });
    if (annots.length) {
      var by = {}, au = {}; annots.forEach(function (a) { by[a.type] = (by[a.type] || 0) + 1; if (a.author) au[a.author] = 1; });
      var withText = annots.filter(function (a) { return a.text; });
      F.push(C.finding({ mod: 'file', cat: 'pdf-annots', key: 'annots', loc: { page: annots[0].page }, title: 'تعليقات وعلامات على الـ PDF',
        passage: withText.length ? { before: 'أول تعليق: ', hit: C.visible(withText[0].text.slice(0, 240)), after: '' } : null,
        evidence: [Object.keys(by).map(function (k) { return (ANN[k] || k) + ' × ' + by[k]; }).join('، ')].concat(Object.keys(au).length ? ['الأسماء: ' + Object.keys(au).join('، ')] : []),
        conf: 'high', confWhy: 'التعليقات محفوظة في الملف', innocent: ['ملاحظات المشرف أو مراجعتك لنفسك'], action: 'احذف التعليقات أو صدّر نسخة من غير تعليقات قبل التسليم.' }));
    }
    var info = md.info || {};
    var mev = [['Author', 'المؤلف'], ['Creator', 'البرنامج اللي عمل الأصل'], ['Producer', 'البرنامج اللي طلّع الـ PDF'], ['CreationDate', 'تاريخ الإنشاء'], ['ModDate', 'آخر تعديل'], ['Title', 'العنوان في الخصائص'], ['Subject', 'الموضوع'], ['Keywords', 'الكلمات المفتاحية']]
      .filter(function (k) { return info[k[0]]; }).map(function (k) { return k[1] + ': ' + (/Date$/.test(k[0]) ? pdfDate(info[k[0]]) : info[k[0]]); });
    if (mev.length) F.push(C.finding({ mod: 'file', cat: 'meta', key: 'meta', loc: null, title: 'خصائص الملف المحفوظة جواه', evidence: mev,
      conf: 'low', confWhy: 'دي معلومات مكتوبة في خصائص الملف، ومش بتقول حاجة عن مين كتب المحتوى', innocent: ['البرنامج بيسجّل اسم صاحب الجهاز', 'الملف اتعمل من قالب أو اتحوّل بموقع أونلاين'],
      action: 'راجع الأسماء قبل التسليم، خصوصًا لو التحكيم أعمى.' }));
    var scanned = pages.filter(function (pg) { return pg.walk && pg.walk.image > 0.5; }).length, empty = pages.filter(function (pg) { return pg.textLen < 20; }).length;
    return { doc: doc, findings: C.uniqueIds(F), info: { pages: pdf.numPages, read: n, annotations: annots.length, links: links, scannedLike: scanned, emptyPages: empty, producer: info.Producer || '', creator: info.Creator || '' }, meta: info };
  }

  I.pdf = { read: read, walkOps: walkOps, pageParas: pageParas, pdfDate: pdfDate, MAX_PAGES: MAX_PAGES };
  if (typeof module !== 'undefined' && module.exports) module.exports = I;
})(typeof window !== 'undefined' ? window : globalThis);
