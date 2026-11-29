/* OSOM for schools: country presets, calling codes and phone rules. Pure (no DOM), shared by the browser and the
   Node tests (module.exports). Country names are never shipped: the browser's Intl.DisplayNames gives them in Arabic
   and English. Every preset value is a suggestion the institution edits afterwards («اقتراح حسب الدولة، عدّله لو
   مختلف عندكم»). Attendance thresholds exist for Egypt only (reported ministry rules); elsewhere the institution writes
   its own, so no threshold is invented. */
(function (root) {
  'use strict';

  /* ISO 3166-1 alpha-2 code -> international calling code (E.164 country code), compiled from the ITU list. */
  var CC = ('AD376 AE971 AF93 AG1268 AI1264 AL355 AM374 AO244 AQ672 AR54 AS1684 AT43 AU61 AW297 AX358 AZ994 BA387 BB1246 ' +
    'BD880 BE32 BF226 BG359 BH973 BI257 BJ229 BL590 BM1441 BN673 BO591 BQ599 BR55 BS1242 BT975 BV47 BW267 BY375 BZ501 ' +
    'CA1 CC61 CD243 CF236 CG242 CH41 CI225 CK682 CL56 CM237 CN86 CO57 CR506 CU53 CV238 CW599 CX61 CY357 CZ420 DE49 ' +
    'DJ253 DK45 DM1767 DO1809 DZ213 EC593 EE372 EG20 EH212 ER291 ES34 ET251 FI358 FJ679 FK500 FM691 FO298 FR33 GA241 ' +
    'GB44 GD1473 GE995 GF594 GG44 GH233 GI350 GL299 GM220 GN224 GP590 GQ240 GR30 GS500 GT502 GU1671 GW245 GY592 HK852 ' +
    'HM672 HN504 HR385 HT509 HU36 ID62 IE353 IL972 IM44 IN91 IO246 IQ964 IR98 IS354 IT39 JE44 JM1876 JO962 JP81 KE254 ' +
    'KG996 KH855 KI686 KM269 KN1869 KP850 KR82 KW965 KY1345 KZ7 LA856 LB961 LC1758 LI423 LK94 LR231 LS266 LT370 LU352 ' +
    'LV371 LY218 MA212 MC377 MD373 ME382 MF590 MG261 MH692 MK389 ML223 MM95 MN976 MO853 MP1670 MQ596 MR222 MS1664 MT356 ' +
    'MU230 MV960 MW265 MX52 MY60 MZ258 NA264 NC687 NE227 NF672 NG234 NI505 NL31 NO47 NP977 NR674 NU683 NZ64 OM968 PA507 ' +
    'PE51 PF689 PG675 PH63 PK92 PL48 PM508 PN64 PR1787 PS970 PT351 PW680 PY595 QA974 RE262 RO40 RS381 RU7 RW250 SA966 ' +
    'SB677 SC248 SD249 SE46 SG65 SH290 SI386 SJ47 SK421 SL232 SM378 SN221 SO252 SR597 SS211 ST239 SV503 SX1721 SY963 ' +
    'SZ268 TC1649 TD235 TF262 TG228 TH66 TJ992 TK690 TL670 TM993 TN216 TO676 TR90 TT1868 TV688 TW886 TZ255 UA380 UG256 ' +
    'UM1 US1 UY598 UZ998 VA39 VC1784 VE58 VG1284 VI1340 VN84 VU678 WF681 WS685 YE967 YT262 ZA27 ZM260 ZW263').split(' ');
  var CALLING = {}, CODES = [];
  CC.forEach(function (x) { var c = x.slice(0, 2); CALLING[c] = x.slice(2); CODES.push(c); });

  /* Ordinals for grade names. */
  var ORD_AR = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر', 'الحادي عشر', 'الثاني عشر'];
  /* A stage: key, Arabic and English names, number of grades, the first grade number in a running count, and how each
     grade is named. 'ord' = «الصف الأول + adjective»; 'num' = «الصف 7»; 'kg' = «الروضة 1». */
  function st(key, ar, en, n, first, adjAr, enWord, style) { return { key: key, ar: ar, en: en, n: n, first: first, adjAr: adjAr || '', enWord: enWord || '', style: style || 'ord' }; }
  function gradeNames(s) {
    var out = [];
    for (var i = 0; i < s.n; i++) {
      var g = s.first + i, ar, en;
      if (s.style === 'kg') { ar = 'الروضة ' + (i + 1); en = 'KG' + (i + 1); }
      else if (s.style === 'num') { ar = 'الصف ' + g; en = 'Grade ' + g; }
      else { ar = 'الصف ' + ORD_AR[i] + (s.adjAr ? ' ' + s.adjAr : ''); en = (s.enWord || 'Grade') + ' ' + (s.enWord ? i + 1 : g); }
      out.push({ ar: ar, en: en, no: s.style === 'kg' ? 0 : g });
    }
    return out;
  }

  /* Mobile number rules: the national significant number after the country code. */
  var MOBILE = {
    EG: /^1[0125]\d{8}$/, SA: /^5\d{8}$/, AE: /^5[0-8]\d{7}$/, KW: /^(?:[569]\d{7}|41\d{6})$/,
    QA: /^[3567]\d{7}$/, JO: /^7[789]\d{7}$/, MA: /^[67]\d{8}$/
  };
  /* Egypt's ranks and the weekly loads reported from a ministry document citing Law 155/2007. */
  var RANKS_EG = [['معلم مساعد', 'Assistant teacher', 24], ['معلم', 'Teacher', 24], ['معلم أول', 'Senior teacher', 22], ['معلم أول (أ)', 'Senior teacher (A)', 20], ['معلم خبير', 'Expert teacher', 18], ['كبير معلمين', 'Master teacher', 16]];

  /* Days are JavaScript weekday numbers: 0 Sunday ... 6 Saturday. */
  var PRESETS = {
    EG: { tz: 'Africa/Cairo', days: [0, 1, 2, 3, 4], weekend: [5, 6], months: [9, 6], terms: 2,
      stages: [st('kg', 'رياض الأطفال', 'Kindergarten', 2, 0, '', '', 'kg'), st('primary', 'الابتدائية', 'Primary', 6, 1, 'الابتدائي', 'Primary'), st('prep', 'الإعدادية', 'Preparatory', 3, 7, 'الإعدادي', 'Preparatory'), st('secondary', 'الثانوية', 'Secondary', 3, 10, 'الثانوي', 'Secondary')],
      att: { on: true, consec: 15, separate: 30, pct: { kg: 70, primary: 70, prep: 70, secondary: 85 } }, ranks: RANKS_EG, verified: 'stages, weekend, year dates, summer time' },
    SA: { tz: 'Asia/Riyadh', days: [0, 1, 2, 3, 4], weekend: [5, 6], months: [8, 6], terms: 2,
      stages: [st('primary', 'الابتدائية', 'Elementary', 6, 1, 'الابتدائي', 'Elementary'), st('inter', 'المتوسطة', 'Intermediate', 3, 7, 'المتوسط', 'Intermediate'), st('secondary', 'الثانوية', 'Secondary', 3, 10, 'الثانوي', 'Secondary')] },
    AE: { tz: 'Asia/Dubai', days: [1, 2, 3, 4, 5], weekend: [6, 0], months: [8, 7], terms: 3,
      stages: [st('kg', 'رياض الأطفال', 'Kindergarten', 2, 0, '', '', 'kg'), st('c1', 'الحلقة الأولى', 'Cycle 1', 4, 1, '', '', 'num'), st('c2', 'الحلقة الثانية', 'Cycle 2', 4, 5, '', '', 'num'), st('c3', 'الحلقة الثالثة', 'Cycle 3', 4, 9, '', '', 'num')] },
    KW: { tz: 'Asia/Kuwait', days: [0, 1, 2, 3, 4], weekend: [5, 6], months: [9, 6], terms: 2,
      stages: [st('primary', 'الابتدائية', 'Primary', 5, 1, 'الابتدائي', 'Primary'), st('inter', 'المتوسطة', 'Intermediate', 4, 6, 'المتوسط', 'Intermediate'), st('secondary', 'الثانوية', 'Secondary', 3, 10, 'الثانوي', 'Secondary')] },
    QA: { tz: 'Asia/Qatar', days: [0, 1, 2, 3, 4], weekend: [5, 6], months: [8, 6], terms: 2,
      stages: [st('primary', 'الابتدائية', 'Primary', 6, 1, 'الابتدائي', 'Primary'), st('prep', 'الإعدادية', 'Preparatory', 3, 7, 'الإعدادي', 'Preparatory'), st('secondary', 'الثانوية', 'Secondary', 3, 10, 'الثانوي', 'Secondary')] },
    JO: { tz: 'Asia/Amman', days: [0, 1, 2, 3, 4], weekend: [5, 6], months: [9, 6], terms: 2,
      stages: [st('kg', 'رياض الأطفال', 'Kindergarten', 2, 0, '', '', 'kg'), st('basic', 'المرحلة الأساسية', 'Basic stage', 10, 1, '', '', 'num'), st('secondary', 'المرحلة الثانوية', 'Secondary stage', 2, 11, '', '', 'num')] },
    MA: { tz: 'Africa/Casablanca', days: [1, 2, 3, 4, 5, 6], weekend: [0], months: [9, 6], terms: 2, satClasses: true,
      stages: [st('primary', 'الابتدائي', 'Primary', 6, 1, 'الابتدائي', 'Primary'), st('college', 'الثانوي الإعدادي', 'Lower secondary (collège)', 3, 7, 'الإعدادي', 'Collège'), st('lycee', 'الثانوي التأهيلي', 'Upper secondary (lycée)', 3, 10, 'التأهيلي', 'Lycée')] }
  };
  var GENERIC = { tz: '', days: [1, 2, 3, 4, 5], weekend: [6, 0], months: [9, 6], terms: 2,
    stages: [st('s1', 'المرحلة 1', 'Stage 1', 6, 1, '', '', 'num'), st('s2', 'المرحلة 2', 'Stage 2', 3, 7, '', '', 'num'), st('s3', 'المرحلة 3', 'Stage 3', 3, 10, '', '', 'num')] };

  /* The naming dictionary: MSA and English defaults per key; the institution overrides any of them. */
  var TERMS = {
    school: {
      stage: ['المرحلة', 'Stage'], grade: ['الصف', 'Grade'], cls: ['الفصل', 'Class'], period: ['الحصة', 'Period'], brk: ['الفسحة', 'Break'],
      duty: ['الإشراف', 'Duty'], subPeriod: ['حصة احتياطي', 'Cover period'], principal: ['المدير', 'Principal'], deputy: ['الوكيل', 'Deputy'],
      stageSup: ['مشرف المرحلة', 'Stage supervisor'], subjSup: ['الموجّه', 'Subject supervisor'], sa: ['شؤون الطلبة', 'Student affairs'],
      psy: ['الأخصائي النفسي', 'School psychologist'], sw: ['الأخصائي الاجتماعي', 'Social worker'], classLead: ['رائد الفصل', 'Class leader'],
      teacher: ['المعلّم', 'Teacher'], room: ['الغرفة', 'Room'], lab: ['المعمل', 'Lab']
    },
    university: {
      stage: ['القسم', 'Department'], grade: ['الفرقة', 'Level'], cls: ['السكشن', 'Section'], period: ['الفترة', 'Slot'], brk: ['الاستراحة', 'Break'],
      duty: ['المراقبة', 'Invigilation'], subPeriod: ['تغطية', 'Cover'], principal: ['العميد', 'Dean'], deputy: ['وكيل الكلية لشؤون التعليم والطلاب', 'Vice-dean for education and students'],
      stageSup: ['رئيس القسم', 'Department head'], subjSup: ['منسّق المقرر', 'Course coordinator'], sa: ['شؤون الطلاب', 'Student affairs'],
      psy: ['الإرشاد النفسي', 'Counselling'], sw: ['رعاية الطلاب', 'Student welfare'], classLead: ['المرشد الأكاديمي', 'Academic adviser'],
      teacher: ['عضو هيئة التدريس', 'Lecturer'], room: ['القاعة', 'Room'], lab: ['المعمل', 'Lab'], hall: ['المدرج', 'Lecture hall'], ta: ['الهيئة المعاونة', 'Teaching assistants']
    }
  };
  /* Colours for the drawn initials mark: tiles whose text is checked at 4.5:1 or better (alabaster on each). */
  var MARK_COLOURS = ['#063F43', '#075358', '#0A6E73', '#7A5E1A', '#5A4410', '#9A3420', '#33403F', '#245F36'];
  /* A school's own accent (option): kept only if it reaches 4.5:1 against white and 3:1 against the kohl night. */
  function lum(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '')); if (!m) return null;
    var n = parseInt(m[1], 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrast(a, b) { var x = lum(a), y = lum(b); if (x == null || y == null) return 0; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function accentOk(hex) { return contrast(hex, '#FFFFFF') >= 4.5; }

  function digits(v) { return String(v == null ? '' : v).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }).replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 0x6F0; }); }

  /* Phone: accept a leading 0, 00 or + and spaces/dashes; return E.164 and a national form, or why it is not valid. */
  function phone(raw, country) {
    var s = digits(raw).replace(/[‎‏‪-‮⁦-⁩\s\-(). ]/g, '');
    if (!s) return { ok: true, empty: true, e164: '', national: '' };
    if (!/^\+?\d+$/.test(s)) return { ok: false, err: 'chars' };
    var cc = CALLING[country] || '', nsn;
    if (s[0] === '+') { if (cc && s.indexOf('+' + cc) !== 0) return { ok: false, err: 'cc' }; nsn = cc ? s.slice(1 + cc.length) : s.slice(1); }
    else if (s.indexOf('00') === 0) { if (cc && s.indexOf('00' + cc) !== 0) return { ok: false, err: 'cc' }; nsn = cc ? s.slice(2 + cc.length) : s.slice(2); }
    else if (cc && s.indexOf(cc) === 0 && s.length > cc.length + 8 && (!MOBILE[country] || MOBILE[country].test(s.slice(cc.length)))) nsn = s.slice(cc.length);
    else nsn = s.replace(/^0/, '');
    var rule = MOBILE[country];
    if (rule) { if (!rule.test(nsn)) return { ok: false, err: 'rule' }; }
    else if (!cc || nsn.length < 4 || (cc + nsn).length > 15) return { ok: false, err: 'len' };
    return { ok: true, e164: '+' + cc + nsn, national: (rule && country !== 'KW' && country !== 'QA' ? '0' : '') + nsn };
  }

  /* "Today" in the institution's time zone, as yyyy-mm-dd. */
  function todayIn(tz, when) {
    var d = when instanceof Date ? when : new Date(when == null ? Date.now() : when);
    try { var p = new Intl.DateTimeFormat('en-CA', { timeZone: tz || undefined, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d), o = {}; p.forEach(function (x) { o[x.type] = x.value; }); return o.year + '-' + o.month + '-' + o.day; }
    catch (e) { return d.toISOString().slice(0, 10); }
  }
  /* Minutes since midnight in the institution's time zone. */
  function minutesIn(tz, when) {
    var d = when instanceof Date ? when : new Date(when == null ? Date.now() : when);
    try { var p = new Intl.DateTimeFormat('en-GB', { timeZone: tz || undefined, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d), o = {}; p.forEach(function (x) { o[x.type] = x.value; }); return (+o.hour) * 60 + (+o.minute); }
    catch (e) { return d.getHours() * 60 + d.getMinutes(); }
  }
  function browserTz() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; } }

  /* Apply a preset: everything an institution starts from. Returns a fresh object; the caller stores and edits it. */
  function preset(country, type) {
    var p = PRESETS[country] || GENERIC, uni = type === 'university';
    return {
      country: country, preset: PRESETS[country] ? country : 'generic', tz: p.tz || browserTz(),
      days: p.days.slice(), weekend: p.weekend.slice(), satClasses: !!p.satClasses, months: p.months.slice(), nterms: p.terms,
      stages: uni ? [] : p.stages.map(function (s) { return { key: s.key, ar: s.ar, en: s.en, grades: gradeNames(s) }; }),
      phoneCc: CALLING[country] || '', mobileRule: !!MOBILE[country], digits: 'latn', dateStyle: 'dmy', hijri: false,
      att: p.att && !uni ? JSON.parse(JSON.stringify(p.att)) : { on: false, consec: 0, separate: 0, pct: {} },
      ranks: (p.ranks || []).map(function (r) { return { ar: r[0], en: r[1], load: r[2] }; }),
      words: JSON.parse(JSON.stringify(TERMS[uni ? 'university' : 'school']))
    };
  }
  /* The stage a grade number belongs to (for attendance percentages): by the preset's stage list. */
  function stageOfGrade(stages, gradeNo) { for (var i = 0; i < (stages || []).length; i++) { var g = stages[i].grades || []; for (var j = 0; j < g.length; j++) if (g[j].no === gradeNo) return stages[i].key; } return ''; }

  var API = { CODES: CODES, CALLING: CALLING, PRESETS: PRESETS, GENERIC: GENERIC, TERMS: TERMS, MOBILE: MOBILE, MARK_COLOURS: MARK_COLOURS, RANKS_EG: RANKS_EG,
    preset: preset, phone: phone, digits: digits, todayIn: todayIn, minutesIn: minutesIn, browserTz: browserTz, contrast: contrast, accentOk: accentOk,
    gradeNames: gradeNames, stageOfGrade: stageOfGrade };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.HubSchoolsCountries = API;
})(typeof self !== 'undefined' ? self : this);
