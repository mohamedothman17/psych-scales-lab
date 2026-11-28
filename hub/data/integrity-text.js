/* Pre-submission self-check: character-level forensics on the extracted text. No DOM.
   Looks for characters that change what a search or a similarity check sees without changing what a reader sees:
   zero-width and direction controls, Arabic presentation forms, Persian look-alike letters, stretched tatweel,
   Latin words carrying Cyrillic or Greek look-alikes, words mixing scripts, and unusual spaces.
   One finding per paragraph and kind, with the characters shown by name, e.g. [ZWSP]. */
(function (root) {
  'use strict';
  var I = root.HubIntegrity = root.HubIntegrity || {}, C = I.core;

  var ZW = { 0x200B: 1, 0x2060: 1, 0xFEFF: 1, 0x2061: 1, 0x2062: 1, 0x2063: 1, 0x2064: 1, 0x180E: 1, 0x034F: 1, 0x115F: 1, 0x1160: 1, 0x3164: 1, 0xFFA0: 1 };
  var JOINERS = { 0x200C: 1, 0x200D: 1 };
  var MARKS = { 0x200E: 1, 0x200F: 1, 0x061C: 1 };
  var EMBED = { 0x202A: 1, 0x202B: 1, 0x202C: 1, 0x2066: 1, 0x2067: 1, 0x2068: 1, 0x2069: 1 };
  var OVERRIDE = { 0x202D: 1, 0x202E: 1 };
  var SPACES = { 0x2000: 1, 0x2001: 1, 0x2002: 1, 0x2003: 1, 0x2004: 1, 0x2005: 1, 0x2006: 1, 0x2007: 1, 0x2008: 1, 0x2009: 1, 0x200A: 1, 0x202F: 1, 0x205F: 1, 0x3000: 1, 0x1680: 1, 0x2028: 1, 0x2029: 1 };
  var PERSIAN = { 0x06CC: 'ی', 0x06A9: 'ک', 0x06D5: 'ە', 0x06C0: 'ۀ', 0x06C1: 'ہ', 0x06BE: 'ھ' };
  var CYR_CONF = 'аеорсухіјѕԁһӏԛԝүАВЕКМНОРСТХІЈЅ', GRK_CONF = 'οαικνρυχΑΒΕΖΗΙΚΜΝΟΡΤΥΧ';
  var LOOKS = { 'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x', 'і': 'i', 'ј': 'j', 'ѕ': 's', 'ԁ': 'd', 'һ': 'h', 'ӏ': 'l', 'ԛ': 'q', 'ԝ': 'w', 'ү': 'y',
    'А': 'A', 'В': 'B', 'Е': 'E', 'К': 'K', 'М': 'M', 'Н': 'H', 'О': 'O', 'Р': 'P', 'С': 'C', 'Т': 'T', 'Х': 'X', 'І': 'I', 'Ј': 'J', 'Ѕ': 'S',
    'ο': 'o', 'α': 'a', 'ι': 'i', 'κ': 'k', 'ν': 'v', 'ρ': 'p', 'υ': 'u', 'χ': 'x', 'Α': 'A', 'Β': 'B', 'Ε': 'E', 'Ζ': 'Z', 'Η': 'H', 'Ι': 'I', 'Κ': 'K', 'Μ': 'M', 'Ν': 'N', 'Ο': 'O', 'Ρ': 'P', 'Τ': 'T', 'Υ': 'Y', 'Χ': 'X' };
  var RX = { lat: /\p{Script=Latin}/u, cyr: /\p{Script=Cyrillic}/u, grk: /\p{Script=Greek}/u, ara: /\p{Script=Arabic}/u, letter: /[\p{L}\p{M}]/u };
  function scriptOf(ch) { return RX.lat.test(ch) ? 'lat' : RX.cyr.test(ch) ? 'cyr' : RX.grk.test(ch) ? 'grk' : RX.ara.test(ch) ? 'ara' : ''; }
  var SCRIPT_AR = { lat: 'لاتيني', cyr: 'كيريلي', grk: 'يوناني', ara: 'عربي' };
  var STATS_TOKEN = /^(?:[ηωχαβεφλμσδΔρτ][pP]?|[pP][ηω]|[Rr]?Δ[Rr]?)$/;
  var AR_PREFIX_LATIN = /^(?:و?ب?ال|لل|و?ب|و|ل|ف|ك)ـ*[A-Za-z]+$/;

  function isLetterCp(cp) { return cp != null && RX.letter.test(String.fromCodePoint(cp)); }

  function scanPara(doc, p, out) {
    var t = doc.paras[p].text, cps = [], idx = [], i = 0;
    for (var ch of t) { cps.push(ch.codePointAt(0)); idx.push(i); i += ch.length; }
    var hits = {};
    function add(cat, k, len, info) {
      var h = hits[cat] || (hits[cat] = { n: 0, first: idx[k], firstEnd: idx[k] + len, codes: {}, inside: 0, info: [] });
      h.n++; if (info) { h.codes[info] = (h.codes[info] || 0) + 1; }
      return h;
    }
    var spaces = 0, nbsp = 0, tat = 0, tatRun = 0, tatMax = 0, tatWords = 0;
    for (var k = 0; k < cps.length; k++) {
      var cp = cps[k], prev = cps[k - 1], next = cps[k + 1];
      var inside = isLetterCp(prev) && isLetterCp(next);
      if (cp === 0x20) spaces++;
      if (cp === 0xA0) { spaces++; nbsp++; }
      if (ZW[cp]) { var h1 = add('zw', k, 1, C.cpName(cp)); if (inside) h1.inside++; }
      else if (JOINERS[cp]) { var h2 = add('joiner', k, 1, C.cpName(cp)); if (inside && !(RX.ara.test(String.fromCodePoint(prev)) || RX.ara.test(String.fromCodePoint(next)))) h2.inside++; }
      else if (cp === 0x00AD) add('shy', k, 1, 'SHY');
      else if (MARKS[cp]) add('marks', k, 1, C.cpName(cp));
      else if (OVERRIDE[cp]) add('override', k, 1, C.cpName(cp));
      else if (EMBED[cp]) add('embed', k, 1, C.cpName(cp));
      else if (SPACES[cp]) add('space', k, 1, C.cpName(cp));
      else if (cp >= 0xE0000 && cp <= 0xE007F) add('tag', k, 2, 'TAG');
      else if ((cp < 0x20 && cp !== 9 && cp !== 10) || (cp >= 0x7F && cp <= 0x9F)) add('ctrl', k, 1, 'CTRL');
      else if (cp >= 0xE000 && cp <= 0xF8FF) add('pua', k, 1, 'PUA');
      else if ((cp >= 0xFB50 && cp <= 0xFDFF) || (cp >= 0xFE70 && cp <= 0xFEFE)) add('pres', k, 1, String.fromCodePoint(cp) + ' ' + C.hex(cp));
      else if (PERSIAN[cp]) add('persian', k, 1, PERSIAN[cp] + ' ' + C.hex(cp));
      else if (cp >= 0x06F0 && cp <= 0x06F9) add('persian', k, 1, 'أرقام فارسية');
      if (cp === 0x0640) { tat++; tatRun++; if (tatRun > tatMax) tatMax = tatRun; } else tatRun = 0;
    }
    /* words: tatweel inside ordinary words, look-alikes, mixed scripts */
    var re = /[\p{L}\p{M}ـ​-‍⁠﻿]+/gu, m, hom = [], mix = [], tatFirst = -1;
    while ((m = re.exec(t))) {
      var w = m[0], clean = w.replace(/[​-‍⁠﻿]/g, ''), counts = { lat: 0, cyr: 0, grk: 0, ara: 0 }, conf = 0, other = 0;
      for (var c of clean) { var s = scriptOf(c); if (s) counts[s]++; if ((s === 'cyr' && CYR_CONF.indexOf(c) > -1) || (s === 'grk' && GRK_CONF.indexOf(c) > -1)) conf++; else if (s === 'cyr' || s === 'grk') other++; }
      if (/ـ/.test(clean)) {
        var body = clean.replace(/^(?:و?ب?ال|لل)ـ+$/, '').replace(/^(?:و?ب?ال|لل)ـ+(?=[^؀-ۿ])/, '');
        if (/[؀-ۿ]ـ+[؀-ۿ]/.test(body)) { tatWords++; if (tatFirst < 0) tatFirst = m.index; }
      }
      var scripts = Object.keys(counts).filter(function (k2) { return counts[k2] > 0; });
      if (scripts.length < 2 || STATS_TOKEN.test(clean)) continue;
      if (counts.lat >= 2 && conf > 0 && other === 0 && !counts.ara) hom.push({ at: m.index, w: w });
      else if (!(counts.ara && counts.lat && !counts.cyr && !counts.grk && AR_PREFIX_LATIN.test(clean))) mix.push({ at: m.index, w: w, s: scripts });
    }
    var nb = spaces >= 10 && nbsp / spaces > 0.3;

    function push(cat, o) {
      var f = C.finding(Object.assign({ mod: 'text', cat: cat, loc: { p: p, page: doc.paras[p].page || 0 }, key: cat }, o));
      out.push(f);
    }
    function codes(h) { return Object.keys(h.codes).map(function (k2) { return h.codes[k2] + ' × [' + k2 + ']'; }).join('، '); }
    var h;
    if ((h = hits.zw)) push('zw', {
      title: 'حروف صفرية العرض (مش بتبان)', passage: C.snippet(doc, p, h.first, h.firstEnd),
      evidence: [codes(h) + ' في الفقرة دي', h.inside ? h.inside + ' منهم جوه كلمة بين حرفين، فبيقسموا الكلمة من غير ما يبان' : 'مش جوه كلمات'],
      conf: h.inside ? 'high' : 'mid', confWhy: h.inside ? 'الحرف موجود فعلاً في الملف جوه كلمات، وده بيغيّر البحث والمقارنة' : 'الحرف موجود فعلاً، بس بين الكلمات مش جواها',
      innocent: ['نسخ من صفحة ويب أو PDF بيجيب الحروف دي معاه', 'بعض برامج الكتابة والترجمة بتحطها تلقائي'],
      action: 'امسحها: انسخ الفقرة في محرر نص عادي واكتبها تاني، أو دوّر واستبدل الحرف U+200B بلا شيء في Word.'
    });
    if ((h = hits.tag)) push('tag', {
      title: 'حروف «وسوم» مخفية تمامًا', passage: C.snippet(doc, p, h.first, h.firstEnd), evidence: [h.n + ' حرف من نطاق الوسوم U+E0000 لـ U+E007F'],
      conf: 'high', confWhy: 'الحروف دي مالهاش استخدام في الكتابة العادية ومش بتظهر خالص',
      innocent: ['نسخ من مصدر بيحط علامات مخفية في النص', 'بعض الإيموجي المركّبة (الأعلام) بتستخدمها'],
      action: 'اكتب الفقرة دي من جديد في محرر نص عادي.'
    });
    if ((h = hits.override)) push('override', {
      title: 'علامات بتقلب اتجاه العرض', passage: C.snippet(doc, p, h.first, h.firstEnd), evidence: [codes(h) + '. العلامات دي بتخلّي اللي بيظهر على الشاشة مختلف عن ترتيب الحروف المحفوظ'],
      conf: 'mid', confWhy: 'العلامة موجودة فعلاً، بس تأثيرها على المعنى محتاج عين بشرية',
      innocent: ['خلط عربي وإنجليزي وأرقام في سطر واحد وتصليحه يدوي بالعلامات دي', 'نسخ من برنامج تاني'],
      action: 'راجع ترتيب الكلمات في الفقرة وامسح العلامات واكتب الجزء المختلط تاني.'
    });
    if ((h = hits.embed)) push('embed', {
      title: 'علامات تضمين أو عزل للاتجاه', passage: C.snippet(doc, p, h.first, h.firstEnd), evidence: [codes(h)],
      conf: 'low', confWhy: 'شائعة في النصوص المختلطة عربي وإنجليزي ومعظمها مالوش أثر',
      innocent: ['Word وبرامج التحرير بتحطها حوالين الكلمات الإنجليزية والأرقام'], action: 'غالبًا مش محتاج تعمل حاجة، بس لو شكل الجملة غريب امسحها.'
    });
    if ((h = hits.pres)) push('pres', {
      title: 'حروف عربية بأشكال العرض (مش الحروف الأساسية)', passage: C.snippet(doc, p, h.first, h.firstEnd),
      evidence: [h.n + ' حرف من نطاق أشكال العرض. أمثلة: ' + Object.keys(h.codes).slice(0, 4).join('، '), 'الكلمة شكلها عادي، بس البحث والمقارنة مش بيلاقوها'],
      conf: 'mid', confWhy: 'الحروف موجودة فعلاً، والسبب الأشهر النسخ من PDF',
      innocent: ['نسخ من ملف PDF قديم أو من برنامج تحويل', 'بعض الخطوط القديمة بتكتب كده'],
      action: 'اكتب الفقرة تاني أو انسخها من المصدر الأصلي كنص، علشان الحروف ترجع لشكلها الأساسي.'
    });
    if ((h = hits.persian)) push('persian', {
      title: 'حروف فارسية شبه العربية', passage: C.snippet(doc, p, h.first, h.firstEnd), evidence: [codes(h).replace(/\[|\]/g, '')],
      conf: 'low', confWhy: 'الحروف موجودة فعلاً، بس أسبابها البريئة كتير',
      innocent: ['لوحة مفاتيح فارسية أو أردية على الجهاز', 'اسم علم أو اقتباس من مصدر فارسي'],
      action: 'لو مش مقصودة، استبدل ی بـ ي وک بـ ك علشان البحث والفهرسة يشتغلوا صح.'
    });
    if (tatWords >= 4 || tatMax >= 3) push('tatweel', {
      title: 'تطويل كتير جوه الكلمات', passage: C.snippet(doc, p, tatFirst >= 0 ? tatFirst : 0, tatFirst >= 0 ? tatFirst + 6 : 0),
      evidence: [tat + ' حرف تطويل (ـ) في الفقرة', tatWords + ' كلمة فيها تطويل في النص، وأطول تطويل متتالي ' + tatMax],
      conf: tatWords >= 4 ? 'mid' : 'low', confWhy: 'التطويل جوه كلمات عادية بيغيّر شكلها للبحث، بس كتير بيُستخدم للتنسيق',
      innocent: ['تزيين العناوين أو ضبط محاذاة السطر', 'عادة في الكتابة'], action: 'امسح التطويل من نص الفقرة؛ المحاذاة يتعمل لها ضبط من التنسيق.'
    });
    if (hom.length) push('homoglyph', {
      title: 'كلمات لاتينية فيها حروف كيريلية أو يونانية شبهها', passage: C.snippet(doc, p, hom[0].at, hom[0].at + hom[0].w.length),
      evidence: hom.slice(0, 5).map(function (x) { return '«' + markLooks(x.w) + '»'; }).concat(hom.length > 5 ? ['و' + (hom.length - 5) + ' كلمات تانية'] : []),
      conf: 'high', confWhy: 'الحرف المختلف موجود فعلاً جوه كلمة إنجليزية، ومالوش استخدام لغوي هناك',
      innocent: ['لوحة مفاتيح روسية أو يونانية اتفعّلت بالغلط', 'نسخ من ملف عمل فيه برنامج تحويل خطوط'],
      action: 'اكتب الكلمات دي تاني بلوحة المفاتيح الإنجليزية.'
    });
    if (mix.length) push('mixed', {
      title: 'كلمات بتخلط أكتر من نظام كتابة', passage: C.snippet(doc, p, mix[0].at, mix[0].at + mix[0].w.length),
      evidence: mix.slice(0, 5).map(function (x) { return '«' + markLooks(x.w) + '» (' + x.s.map(function (s) { return SCRIPT_AR[s]; }).join(' + ') + ')'; }),
      conf: 'low', confWhy: 'ممكن تكون مسافة ناقصة بين كلمتين بلغتين',
      innocent: ['مسافة ناقصة بين كلمة عربية وكلمة إنجليزية', 'رمز إحصائي لاصق في كلمة'], action: 'راجع الكلمة وحط مسافة أو اكتبها تاني.'
    });
    if ((h = hits.space) || nb) {
      var ev = [];
      if (h) ev.push(codes(h));
      if (nb) ev.push(nbsp + ' من ' + spaces + ' مسافة في الفقرة مسافات غير قابلة للكسر [NBSP]');
      push('space', {
        title: 'مسافات غير عادية', passage: h ? C.snippet(doc, p, h.first, h.firstEnd) : C.snippet(doc, p, 0, 0), evidence: ev,
        conf: nb ? 'mid' : 'low', confWhy: nb ? 'أغلب المسافات في الفقرة اتغيّرت لنوع تاني، وده بيأثر على تقسيم الكلمات' : 'المسافات دي موجودة، بس شائعة في النسخ',
        innocent: ['نسخ من PDF أو صفحة ويب', 'إعدادات الطباعة في Word'], action: 'استخدم «بحث واستبدال» واستبدلها بمسافة عادية.'
      });
    }
    if ((h = hits.ctrl)) push('ctrl', { title: 'حروف تحكم غريبة جوه النص', passage: C.snippet(doc, p, h.first, h.firstEnd), evidence: [h.n + ' حرف تحكم'], conf: 'low', confWhy: 'غالبًا بقايا نسخ', innocent: ['نسخ من برنامج قديم أو من PDF'], action: 'امسحها.' });
    if ((h = hits.pua)) push('pua', { title: 'حروف من منطقة الاستخدام الخاص', passage: C.snippet(doc, p, h.first, h.firstEnd), evidence: [h.n + ' حرف من U+E000 لـ U+F8FF'], conf: 'low', confWhy: 'دي غالبًا رموز من خط Symbol أو Wingdings', innocent: ['رموز رياضية أو أيقونات من خطوط خاصة'], action: 'لو رموز، اتأكد إنها بتظهر صح على جهاز تاني.' });
    return { marks: hits.marks || null, joiner: hits.joiner || null, shy: hits.shy || null };
  }
  function markLooks(w) {
    var o = '';
    for (var c of w) {
      var s = scriptOf(c), cp = c.codePointAt(0);
      if (C.cpName(cp)) o += '[' + C.cpName(cp) + ']';
      else if ((s === 'cyr' || s === 'grk') && LOOKS[c]) o += '[' + (s === 'cyr' ? 'CYR ' : 'GRK ') + c + ']';
      else o += c;
    }
    return o;
  }

  function scan(doc) {
    var out = [], marks = { n: 0, paras: [], first: null }, joiners = { n: 0, inside: 0, paras: [], first: null }, shy = { n: 0, paras: [], first: null };
    for (var p = 0; p < doc.paras.length; p++) {
      var r = scanPara(doc, p, out);
      if (r.marks) { marks.n += r.marks.n; marks.paras.push(p); if (!marks.first) marks.first = { p: p, a: r.marks.first }; }
      if (r.joiner) { joiners.n += r.joiner.n; joiners.inside += r.joiner.inside; joiners.paras.push(p); if (!joiners.first) joiners.first = { p: p, a: r.joiner.first }; }
      if (r.shy) { shy.n += r.shy.n; shy.paras.push(p); if (!shy.first) shy.first = { p: p, a: r.shy.first }; }
    }
    function where(list) { return 'في ' + list.length + ' فقرة: ' + list.slice(0, 8).map(function (x) { return x + 1; }).join('، ') + (list.length > 8 ? '…' : ''); }
    if (marks.n) out.push(C.finding({ mod: 'text', cat: 'marks', key: 'marks', loc: { p: marks.first.p, label: 'وأماكن تانية' }, title: 'علامات اتجاه مخفية [LRM] و[RLM]',
      passage: C.snippet(doc, marks.first.p, marks.first.a, marks.first.a + 1), evidence: [marks.n + ' علامة', where(marks.paras)],
      conf: 'low', confWhy: 'العلامات دي طبيعية جدًا في النص العربي اللي فيه أرقام وإنجليزي', innocent: ['Word ولوحات المفاتيح بتحطها تلقائي حوالين الأرقام والكلمات الإنجليزية'],
      action: 'مش محتاج تعمل حاجة غالبًا. احنا بنعرضها علشان تعرف إنها موجودة.' }));
    if (joiners.n) out.push(C.finding({ mod: 'text', cat: 'joiner', key: 'joiner', loc: { p: joiners.first.p, label: 'وأماكن تانية' }, title: 'حروف وصل وفصل مخفية [ZWNJ] و[ZWJ]',
      passage: C.snippet(doc, joiners.first.p, joiners.first.a, joiners.first.a + 1), evidence: [joiners.n + ' حرف', where(joiners.paras)].concat(joiners.inside ? [joiners.inside + ' منهم جوه كلمات لاتينية'] : []),
      conf: joiners.inside ? 'mid' : 'low', confWhy: joiners.inside ? 'جوه كلمات لاتينية مالهاش لازمة' : 'ليها استخدامات طبيعية في الكتابة العربية والفارسية',
      innocent: ['بتتستخدم علشان تمنع اتصال حرفين في اختصار أو كلمة أجنبية', 'لوحة مفاتيح فارسية'], action: 'لو مش مقصودة امسحها.' }));
    if (shy.n) out.push(C.finding({ mod: 'text', cat: 'shy', key: 'shy', loc: { p: shy.first.p, label: 'وأماكن تانية' }, title: 'شرطات تقسيم مخفية [SHY]',
      passage: C.snippet(doc, shy.first.p, shy.first.a, shy.first.a + 1), evidence: [shy.n + ' شرطة', where(shy.paras)],
      conf: 'low', confWhy: 'Word بيحطها لتقسيم الكلمات آخر السطر', innocent: ['خاصية التقسيم التلقائي في Word'], action: 'مش محتاج تعمل حاجة غالبًا.' }));
    return C.uniqueIds(out);
  }

  /* For the similarity check: fold look-alikes and drop invisible characters so tricks do not hide a match. */
  function clean(s) {
    var o = '';
    for (var c of String(s || '').normalize('NFKC')) {
      var cp = c.codePointAt(0);
      if (ZW[cp] || JOINERS[cp] || MARKS[cp] || EMBED[cp] || OVERRIDE[cp] || cp === 0xAD || (cp >= 0xE0000 && cp <= 0xE007F)) continue;
      if (SPACES[cp] || cp === 0xA0) { o += ' '; continue; }
      o += LOOKS[c] || c;
    }
    return o;
  }

  I.text = { scan: scan, clean: clean, markLooks: markLooks, LOOKS: LOOKS };
  if (typeof module !== 'undefined' && module.exports) module.exports = I;
})(typeof window !== 'undefined' ? window : globalThis);
