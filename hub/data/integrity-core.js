/* Pre-submission self-check: shared core. No DOM.
   Document model (paragraphs with positions), Arabic and digit normalisation, visible names for invisible characters,
   the finding model with stable ids, confidence wording, reviewer state and the JSON export.
   Every file in this family attaches to HubIntegrity and also works under Node for the tests. */
(function (root) {
  'use strict';
  var I = root.HubIntegrity = root.HubIntegrity || {};
  var VERSION = '1.0.0';

  /* ---------- digits and Arabic letters ---------- */
  function normDigits(s) {
    return String(s == null ? '' : s).replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
      .replace(/٫/g, '.').replace(/٬/g, ',');
  }
  /* Same folding as the case workbench (hub/mod-cases.js normCh), plus Persian letters and digits. */
  function foldCh(ch) {
    var c = ch.charCodeAt(0);
    if ((c >= 0x064B && c <= 0x065F) || c === 0x0670 || c === 0x0640) return '';
    if (ch === 'أ' || ch === 'إ' || ch === 'آ' || ch === 'ٱ') return 'ا';
    if (ch === 'ى' || ch === 'ی' || ch === 'ئ') return 'ي';
    if (ch === 'ة') return 'ه';
    if (ch === 'ؤ') return 'و';
    if (ch === 'ک') return 'ك';
    if (c >= 0x0660 && c <= 0x0669) return String(c - 0x0660);
    if (c >= 0x06F0 && c <= 0x06F9) return String(c - 0x06F0);
    return ch.toLowerCase();
  }
  function foldAr(s) { s = String(s || ''); var o = ''; for (var i = 0; i < s.length; i++) o += foldCh(s[i]); return o; }

  /* ---------- hashing (FNV-1a, 32 bit) ---------- */
  function hash(s) {
    s = String(s); var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h >>> 0;
  }
  function hid(s) { return hash(s).toString(36); }

  /* ---------- invisible and look-alike characters, named so a reader can see them ---------- */
  var NAMES = {
    0x00A0: 'NBSP', 0x00AD: 'SHY', 0x034F: 'CGJ', 0x061C: 'ALM', 0x115F: 'HF', 0x1160: 'HJF', 0x1680: 'OGHAM SP', 0x180E: 'MVS',
    0x2000: 'NQSP', 0x2001: 'MQSP', 0x2002: 'ENSP', 0x2003: 'EMSP', 0x2004: '3/MSP', 0x2005: '4/MSP', 0x2006: '6/MSP', 0x2007: 'FSP',
    0x2008: 'PSP', 0x2009: 'THSP', 0x200A: 'HSP', 0x200B: 'ZWSP', 0x200C: 'ZWNJ', 0x200D: 'ZWJ', 0x200E: 'LRM', 0x200F: 'RLM',
    0x2028: 'LSEP', 0x2029: 'PSEP', 0x202A: 'LRE', 0x202B: 'RLE', 0x202C: 'PDF', 0x202D: 'LRO', 0x202E: 'RLO', 0x202F: 'NNBSP',
    0x205F: 'MMSP', 0x2060: 'WJ', 0x2061: 'FA', 0x2062: 'IT', 0x2063: 'IS', 0x2064: 'IP', 0x2066: 'LRI', 0x2067: 'RLI', 0x2068: 'FSI',
    0x2069: 'PDI', 0x3000: 'IDSP', 0x3164: 'HF', 0xFEFF: 'BOM', 0xFFA0: 'HWHF'
  };
  function cpName(cp) {
    if (NAMES[cp]) return NAMES[cp];
    if (cp >= 0xE0000 && cp <= 0xE007F) return 'TAG';
    if (cp < 0x20 || (cp >= 0x7F && cp <= 0x9F)) return 'CTRL';
    if (cp >= 0xE000 && cp <= 0xF8FF) return 'PUA';
    return '';
  }
  function hex(cp) { var h = cp.toString(16).toUpperCase(); while (h.length < 4) h = '0' + h; return 'U+' + h; }
  /* Replaces every invisible or control character with [NAME]; tabs and new lines stay as they are. */
  function visible(s) {
    var out = '';
    for (var ch of String(s == null ? '' : s)) {
      var cp = ch.codePointAt(0);
      if (cp === 9 || cp === 10) { out += ' '; continue; }
      var n = cpName(cp);
      out += n ? '[' + n + ']' : ch;
    }
    return out;
  }

  /* ---------- document model ---------- */
  /* paras: [{ text, page?, part? ('body'|'note'|'box'|'table'|'header'|'comment') }]. Text joins paragraphs with \n. */
  function makeDoc(o) {
    var paras = (o.paras || []).map(function (p, i) { return { i: i, text: String(p.text == null ? '' : p.text), page: p.page || 0, part: p.part || 'body', style: p.style || '' }; })
      .filter(function (p) { return p.text.length > 0; });
    paras.forEach(function (p, i) { p.i = i; });
    var starts = [], pos = 0;
    paras.forEach(function (p) { starts.push(pos); pos += p.text.length + 1; });
    var text = paras.map(function (p) { return p.text; }).join('\n');
    var words = (text.match(/[\p{L}\p{N}]+/gu) || []).length;
    return {
      name: String(o.name || 'نص ملصوق'), kind: o.kind || 'paste', paras: paras, starts: starts, text: text,
      words: words, chars: text.length, meta: o.meta || {}, raw: o.raw || null, pages: o.pages || 0,
      key: o.key || ('d' + hid((o.name || '') + '|' + text.length + '|' + text.slice(0, 2000)))
    };
  }
  function fromText(text, name, kind) {
    var lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
    return makeDoc({ name: name, kind: kind || 'paste', paras: lines.map(function (l) { return { text: l.replace(/\s+$/, '') }; }).filter(function (p) { return /\S/.test(p.text); }) });
  }
  function paraAt(doc, offset) {
    var lo = 0, hi = doc.starts.length - 1;
    while (lo < hi) { var m = (lo + hi + 1) >> 1; if (doc.starts[m] <= offset) lo = m; else hi = m - 1; }
    return lo;
  }
  /* A passage around [a, b) of paragraph p, with invisible characters named. */
  function snippet(doc, p, a, b, pad) {
    var t = doc.paras[p] ? doc.paras[p].text : '', w = pad == null ? 60 : pad;
    a = Math.max(0, Math.min(a, t.length)); b = Math.max(a, Math.min(b, t.length));
    var s = Math.max(0, a - w), e = Math.min(t.length, b + w);
    while (s > 0 && s > a - w - 20 && /\S/.test(t[s - 1])) s--;
    while (e < t.length && e < b + w + 20 && /\S/.test(t[e])) e++;
    return { before: (s > 0 ? '…' : '') + visible(t.slice(s, a)), hit: visible(t.slice(a, b)), after: visible(t.slice(b, e)) + (e < t.length ? '…' : '') };
  }
  function locLabel(loc) {
    if (!loc) return 'الملف كله';
    var s = [];
    if (loc.page) s.push('صفحة ' + loc.page);
    if (loc.p != null && loc.p >= 0) s.push('فقرة ' + (loc.p + 1));
    if (loc.label) s.push(loc.label);
    return s.join('، ') || 'الملف كله';
  }

  /* ---------- findings ---------- */
  var CONF = { high: 'عالية', mid: 'متوسطة', low: 'منخفضة' };
  /* Every finding: where, what we saw, how sure and why, innocent explanations, what to do. Never a verdict. */
  function finding(o) {
    var loc = o.loc || null;
    var f = {
      id: '', mod: o.mod, cat: o.cat, title: o.title, loc: loc, where: locLabel(loc),
      passage: o.passage || null, evidence: o.evidence || [], conf: CONF[o.conf] ? o.conf : 'low', confWhy: o.confWhy || '',
      innocent: o.innocent || [], action: o.action || '', extra: o.extra || null, side: o.side || null, group: o.group || ''
    };
    if (typeof f.evidence === 'string') f.evidence = [f.evidence];
    f.id = o.mod + '-' + o.cat + '-' + hid([o.cat, loc ? (loc.page || 0) + ':' + (loc.p == null ? '' : loc.p) : '', o.key || f.title].join('|'));
    return f;
  }
  function uniqueIds(list) {
    var seen = {};
    list.forEach(function (f) { var id = f.id, k = 1; while (seen[f.id]) f.id = id + '.' + (++k); seen[f.id] = 1; });
    return list;
  }
  function confText(f) { return 'ثقة ' + CONF[f.conf] + (f.confWhy ? ': ' + f.confWhy : ''); }

  /* ---------- reviewer actions ---------- */
  var ACTIONS = { accept: 'هعدّلها', dismiss: 'مش مشكلة', note: 'ملاحظة', escalate: 'للمشرف' };
  function review(store, docKey, fid, patch) {
    store[docKey] = store[docKey] || {};
    var r = store[docKey][fid] || {};
    Object.keys(patch).forEach(function (k) { r[k] = patch[k]; });
    r.at = patch.at || r.at;
    if (!r.s && !r.note) delete store[docKey][fid]; else store[docKey][fid] = r;
    return r;
  }
  function tally(findings, rev) {
    var t = { all: findings.length, open: 0, accept: 0, dismiss: 0, escalate: 0, high: 0, mid: 0, low: 0 };
    findings.forEach(function (f) { var r = rev && rev[f.id]; var s = r && r.s; t[s && t[s] != null ? s : 'open']++; t[f.conf]++; });
    return t;
  }

  /* ---------- what each check does and what it does not cover ---------- */
  var MODS = {
    text: { title: 'حروف مخفية وأشكال متشابهة', method: 'بنمشي على كل حرف في النص ونقارنه بجداول يونيكود: الحروف الصفرية العرض وعلامات الاتجاه، أشكال العرض العربية، الحروف الفارسية الشبيهة، التطويل، والحروف اللاتينية والكيريلية واليونانية اللي شكلها واحد.', cover: 'كل النص اللي قدرنا نطلّعه من الملف. النص اللي جوه الصور مش بيتقري.' },
    file: { title: 'تنسيق الملف وبياناته', method: 'بنفك ملف Word أو PDF جوه المتصفح ونقرا التنسيق نفسه: النص المخفي، لون الخط قريب من لون الخلفية، الخط الصغير جدًا، التعديلات المتتبَّعة، التعليقات، الحقول، الكائنات المضمّنة، وخصائص الملف.', cover: 'ملفات Word بصيغة ‎.docx‎ وملفات PDF فيها نص. الصيغة القديمة ‎.doc‎ والصور الممسوحة من غير نص مش مدعومين.' },
    refs: { title: 'المراجع والاستشهادات', method: 'بنطلّع قايمة المراجع والاستشهادات داخل النص (اسم وسنة) ونطابقهم في الاتجاهين، وبعدين لو طلبت بنسأل فهرس OpenAlex المفتوح عن كل مرجع بالعنوان أو الـ DOI ونقارن العنوان والمؤلفين والسنة والدورية.', cover: 'أسلوب APA (اسم وسنة) بالعربي والإنجليزي. الأساليب الرقمية زي [1] بنعدّها بس من غير مطابقة. OpenAlex بيغطي الدوريات العربية بشكل ضعيف، فـ«ملقيناهوش» مش دليل إن المرجع مش موجود.' },
    stats: { title: 'الأرقام الإحصائية', method: 'بنقرا نتايج t وF وr وχ² وz المكتوبة بالعربي أو الإنجليزي ونعيد حساب p من الإحصائي ودرجات الحرية، ونفحص المتوسطات والانحرافات بـ GRIM وGRIMMER، والنسب المئوية مع حجم العينة، ودرجات الحرية مع العينة، وأحجام الأثر.', cover: 'النتايج المكتوبة في الجمل بصيغة قياسية. الجداول بنقرا نصها بس مش بنفهم أعمدتها، والنتايج المكتوبة بصيغة غريبة ممكن تفوتنا.' },
    sim: { title: 'التشابه مع ملفات إنت اخترتها', method: 'بنقسّم النص لسلاسل من 5 كلمات بعد توحيد الهمزات والياء والتاء المربوطة والتشكيل وتجذير خفيف بيشيل «و» و«ال» و«بال» ونهايات الجمع، ونختار منها بصمات بطريقة winnowing، ونطابقها مع الملفات اللي إنت رفعتها في الجلسة دي بس، ونعرض المقاطع المتطابقة جنب بعض.', cover: 'الملفات اللي رفعتها إنت بس، ومشاريعك المحفوظة لو فعّلتها. مش بنقارن بالإنترنت ولا بقواعد الجامعات، ومش بنكشف الترجمة من لغة للغة ولا إعادة الصياغة بالمعنى.' }
  };
  var NOTE = 'ده مش دليل، ومينفعش يتبني عليه قرار تأديبي.';

  /* ---------- JSON export: every module separate, no combined number ---------- */
  function exportJSON(o) {
    var doc = o.doc || {};
    return {
      tool: 'أوسوم OSOM: فحص قبل التسليم', version: VERSION, generated: o.at || new Date().toISOString(), note: NOTE,
      document: { name: doc.name, kind: doc.kind, paragraphs: doc.paras ? doc.paras.length : 0, words: doc.words, pages: doc.pages || 0, processedLocally: true },
      modules: Object.keys(o.results || {}).map(function (m) {
        var r = o.results[m] || {}, rev = (o.rev || {});
        return {
          module: m, title: MODS[m] ? MODS[m].title : m, method: MODS[m] ? MODS[m].method : '', coverage: r.coverage || (MODS[m] ? MODS[m].cover : ''), ran: !!r.ran,
          findings: (r.findings || []).map(function (f) {
            var rv = rev[f.id] || null;
            return { id: f.id, category: f.cat, title: f.title, location: f.where, passage: f.passage, evidence: f.evidence, confidence: CONF[f.conf], confidenceBasis: f.confWhy,
              innocentExplanations: f.innocent, suggestedAction: f.action, reviewer: rv ? { status: rv.s || '', note: rv.note || '', at: rv.at || '' } : null };
          })
        };
      })
    };
  }

  I.core = {
    VERSION: VERSION, NAMES: NAMES, normDigits: normDigits, foldAr: foldAr, foldCh: foldCh, hash: hash, hid: hid, cpName: cpName, hex: hex, visible: visible,
    makeDoc: makeDoc, fromText: fromText, paraAt: paraAt, snippet: snippet, locLabel: locLabel,
    CONF: CONF, finding: finding, uniqueIds: uniqueIds, confText: confText, ACTIONS: ACTIONS, review: review, tally: tally,
    MODS: MODS, NOTE: NOTE, exportJSON: exportJSON
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = I;
})(typeof window !== 'undefined' ? window : globalThis);
