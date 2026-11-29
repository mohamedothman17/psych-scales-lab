/* Originality pre-check, phase 1 (browser only, no server, no paid service). No DOM; network only through the fetch the
   caller passes, and only to api.openalex.org.
   - Normalisation with an offset map back to the original text: diacritics, Quranic marks and tatweel dropped; alef forms
     to bare alef, alef maqsura and Persian yeh to ya, ta marbuta to ha, hamza seats to their letters, Arabic-Indic and
     Persian digits to 0-9, presentation forms through NFKC, invisible characters dropped, Latin accents and look-alike
     Cyrillic or Greek letters folded, lower case.
   - Light stemming: Arabic as in Light10 (Larkey, Ballesteros & Connell, 2007): a leading waw, then one article
     (wal-, bal-, kal-, fal-, lil-, al-), then up to two suffixes, never leaving fewer than three letters; English with
     the S-stemmer (Harman, 1991). Used for matching only; highlights land on the original words.
   - Sentences, quotation marks, in-text citations (APA in Arabic and English, numeric [12]), the references section,
     and religious and legal formulas (counted as common text, as the AraPlagDet task asked for Quran and Hadith).
   - Matching: shared stem k-grams (k = 3 for Arabic, 4 for English) grown into the longest equal runs and joined across
     gaps of up to 8 words; a passage needs at least 8 matched words. A weaker "shared vocabulary" signal marks a
     sentence whose content words mostly appear in one source sentence (possible close paraphrase, low confidence).
   - OpenAlex: a budgeted plan of exact-phrase and keyword searches built from the most distinctive sentences, capped
     so the words sent stay at or under 15% of the document's words; abstracts rebuilt from the inverted index.
   - Citation-aware categories and a report that lists what was searched, what was not, and what was sent.
   No machine-text detector and no single similarity percentage. */
(function (root) {
  'use strict';
  var I = root.HubIntegrity = root.HubIntegrity || {};
  var VERSION = 'orig-1.0.0';
  var PARAMS = { kAr: 3, kEn: 4, gap: 8, min: 8, share: 0.15, perQuery: 5 };

  /* ---------- normalisation with an offset map ---------- */
  var LOOK = { 'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x', 'і': 'i', 'ј': 'j', 'ѕ': 's', 'ԁ': 'd', 'һ': 'h', 'ԛ': 'q', 'ԝ': 'w', 'ү': 'y', 'ο': 'o', 'α': 'a', 'ι': 'i', 'κ': 'k', 'ν': 'v', 'ρ': 'p', 'υ': 'u', 'χ': 'x' };
  function skip(c) {
    return c === 0xAD || c === 0x34F || c === 0x61C || (c >= 0x200B && c <= 0x200F) || (c >= 0x202A && c <= 0x202E) || (c >= 0x2060 && c <= 0x206F) || c === 0xFEFF || (c >= 0xFE00 && c <= 0xFE0F) ||
      (c >= 0x064B && c <= 0x065F) || c === 0x0670 || c === 0x0640 || (c >= 0x06D6 && c <= 0x06ED);
  }
  function normCh(ch) {
    var c = ch.charCodeAt(0);
    if (skip(c)) return '';
    if ((c >= 0xFB50 && c <= 0xFDFF) || (c >= 0xFE70 && c <= 0xFEFC)) { var k = ch.normalize('NFKC'); if (k !== ch) { var o = ''; for (var i = 0; i < k.length; i++) o += normCh(k[i]); return o; } }
    if (ch === 'أ' || ch === 'إ' || ch === 'آ' || ch === 'ٱ') return 'ا';
    if (ch === 'ى' || ch === 'ی' || ch === 'ئ') return 'ي';
    if (ch === 'ة') return 'ه';
    if (ch === 'ؤ') return 'و';
    if (ch === 'ک') return 'ك';
    if (c >= 0x0660 && c <= 0x0669) return String(c - 0x0660);
    if (c >= 0x06F0 && c <= 0x06F9) return String(c - 0x06F0);
    if (ch === '٫') return '.';
    if (c < 0x0600 || c > 0x06FF) {
      var lk = LOOK[ch] || LOOK[ch.toLowerCase()]; if (lk) return lk;
      var d = ch.normalize('NFD').replace(/[̀-ͯ]/g, ''); return d.toLowerCase();
    }
    return ch;
  }
  /* -> { t: normalised text, map: index in the original for every character of t (plus the end) } */
  function normalise(s) {
    s = String(s == null ? '' : s); var t = '', map = [];
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length) { var cp = s.codePointAt(i); if (!(cp >= 0xE0000 && cp <= 0xE007F)) { t += s[i] + s[i + 1]; map.push(i, i); } i++; continue; }
      var o = normCh(s[i]);
      for (var k = 0; k < o.length; k++) { t += o[k]; map.push(i); }
    }
    map.push(s.length);
    return { t: t, map: map };
  }
  function lightNorm(s) { return normalise(s).t; }

  /* ---------- light stemming ---------- */
  var AR_PRE = ['وال', 'بال', 'كال', 'فال', 'لل', 'ال'], AR_SUF = ['ها', 'ان', 'ات', 'ون', 'ين', 'يه', 'ه', 'ي'];
  function stemAr(w) {
    if (w.length <= 3) return w;
    if (w[0] === 'و' && w.length - 1 >= 3) w = w.slice(1);
    for (var i = 0; i < AR_PRE.length; i++) if (w.indexOf(AR_PRE[i]) === 0 && w.length - AR_PRE[i].length >= 3) { w = w.slice(AR_PRE[i].length); break; }
    for (var round = 0; round < 2; round++) {
      var cut = false;
      for (var j = 0; j < AR_SUF.length; j++) { var x = AR_SUF[j]; if (w.length - x.length >= 3 && w.slice(-x.length) === x) { w = w.slice(0, -x.length); cut = true; break; } }
      if (!cut) break;
    }
    return w;
  }
  function stemEn(w) {
    if (w.length > 4 && /ies$/.test(w) && !/[ae]ies$/.test(w)) return w.slice(0, -3) + 'y';
    if (w.length > 3 && /es$/.test(w) && !/[aeo]es$/.test(w)) return w.slice(0, -1);
    if (w.length > 3 && /s$/.test(w) && !/[us]s$/.test(w)) return w.slice(0, -1);
    return w;
  }
  var AR = /[؀-ۿ]/;
  function stem(w) { return AR.test(w) ? stemAr(w) : /^[a-z]/.test(w) ? stemEn(w) : w; }

  /* ---------- stopwords and common phrases (normalised) ---------- */
  var STOP = {};
  ('من في علي الي عن ان او و ثم هذا هذه ذلك تلك التي الذي الذين اللذين اللتين كما كان كانت يكون تكون بين كل بعض غير لا ما لم لن قد مع عند حتي اذا هو هي هم هن نحن انه انها الا اما ايضا حيث لدي خلال ضمن عليه عليها فيه فيها منه منها به بها له لها لهم وقد وهي وهو كذلك اي اذ لقد ' +
   'the a an of and or in on for to with by as at from that this these those is are was were be been being it its their they we our which who whom than then also not no but such between into about can may more most other each both has have had there here all any some one two its upon within among while however thus').split(' ').forEach(function (w) { if (w) STOP[w] = 1; });
  var BOILER = ['تهدف الدراسه الحاليه الي', 'هدفت الدراسه الي', 'هدف البحث الحالي الي', 'استخدم الباحث المنهج الوصفي', 'المنهج الوصفي التحليلي', 'تكونت عينه الدراسه من', 'تكونت عينه البحث من', 'وتوصلت الدراسه الي', 'توصلت نتائج الدراسه الي',
    'في ضوء ما سبق', 'في ضوء نتائج الدراسه', 'وفي ضوء ما اسفرت عنه نتائج', 'توجد فروق ذات دلاله احصائيه', 'لا توجد فروق ذات دلاله احصائيه', 'عند مستوي دلاله', 'وجود علاقه ارتباطيه', 'الاطار النظري والدراسات السابقه',
    'this study aims to', 'the aim of this study was', 'the purpose of this study was', 'the results showed that', 'the findings of this study', 'data were analyzed using', 'there was a statistically significant', 'further research is needed', 'in line with previous studies', 'the present study'];
  var BOILER_T = null;
  function boilerTokens() { if (!BOILER_T) BOILER_T = BOILER.map(function (b) { return b.split(' ').map(stem); }); return BOILER_T; }
  var FORMULA = /﴿[^﴾]{1,800}﴾|قال تعالى|قوله تعالى|قال الله|صلى الله عليه وسلم|صلّى الله عليه وسلّم|عليه الصلاة والسلام|رضي الله عنه|رضي الله عنها|بسم الله الرحمن الرحيم|الحمد لله رب العالمين|المادة\s*\(?\s*[0-9٠-٩]+\s*\)?\s*من\s*(?:قانون|القانون|الدستور|اللائحة)/;

  /* ---------- tokens ---------- */
  var WORD = /[\p{L}\p{N}]/u;
  /* -> [{ a, b (offsets in the original), n (normalised word), s (stem), ar }] */
  function tokens(text, from) {
    var N = normalise(text), t = N.t, out = [], i = 0, base = from || 0;
    while (i < t.length) {
      if (!WORD.test(t[i])) { i++; continue; }
      var a = i; while (i < t.length && WORD.test(t[i])) i++;
      var n = t.slice(a, i); out.push({ a: base + N.map[a], b: base + N.map[i - 1] + 1, n: n, s: stem(n), ar: AR.test(n) });
    }
    return out;
  }
  function content(tok) { return !STOP[tok.n] && tok.s.length >= (tok.ar ? 3 : 4) && !/^\d+$/.test(tok.n); }

  /* ---------- sentences, quotations, citations, references, formulas ---------- */
  var ABBR = /(?:^|[\s(])(?:et al|e\.g|i\.e|vs|cf|no|vol|pp|p|ed|eds|dr|prof|fig|tab|approx|al|ch|sec|أ|د|م|ص|ج|ط|ت|هـ|أ\.د|ق\.م)$/i;
  /* -> [{ s, e }] over the whole text; never crosses a line break */
  function sentences(text) {
    var out = [], st = 0, n = text.length;
    function push(e) { var s = st; while (s < e && /\s/.test(text[s])) s++; var e2 = e; while (e2 > s && /\s/.test(text[e2 - 1])) e2--; if (e2 > s) out.push({ s: s, e: e2 }); st = e; }
    for (var i = 0; i < n; i++) {
      var ch = text[i];
      if (ch === '\n') { push(i); st = i + 1; continue; }
      if (ch === '.' || ch === '!' || ch === '?' || ch === '؟') {
        if (ch === '.' && /\d/.test(text[i - 1] || '') && /\d/.test(text[i + 1] || '')) continue;
        if (ch === '.' && (ABBR.test(text.slice(Math.max(st, i - 8), i)) || /(?:^|[\s(])[A-Z]$/.test(text.slice(Math.max(st, i - 2), i)))) continue;
        var j = i + 1; while (j < n && /[.!?؟"'”»)\]]/.test(text[j])) j++;
        if (j < n && !/\s/.test(text[j])) continue;
        push(j); i = j - 1;
      }
    }
    push(n);
    return out;
  }
  function quotes(text) {
    var spans = [], pairs = [['“', '”'], ['«', '»'], ['„', '“'], ['﴿', '﴾']], i;
    pairs.forEach(function (p) { var at = -1; for (i = 0; i < text.length; i++) { if (text[i] === p[0] && at < 0) at = i; else if (text[i] === p[1] && at >= 0) { spans.push([at, i + 1]); at = -1; } else if (text[i] === '\n' && at >= 0) at = -1; } });
    var open = -1; for (i = 0; i < text.length; i++) if (text[i] === '"') { if (open < 0) open = i; else { spans.push([open, i + 1]); open = -1; } } else if (text[i] === '\n') open = -1;
    return spans.sort(function (a, b) { return a[0] - b[0]; });
  }
  function digits(s) { return String(s).replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); }).replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); }); }
  var YR = '(?:1[89]\\d{2}|20\\d{2})[a-zأ-ي]?|n\\.\\s?d\\.|د\\.\\s?ت\\.?';
  var PAREN = /\(([^()\n]{2,240})\)/g;
  var NARR = new RegExp('([A-Z][A-Za-z\'’\\-]+(?:\\s+(?:et al\\.|and|&)\\s*(?:[A-Z][A-Za-z\'’\\-]+)?)?|[\\u0621-\\u064A]{2,}(?:\\s+(?:و)?[\\u0621-\\u064A]{2,})?(?:\\s+وآخرون|\\s+وآخرين|\\s+وزملاؤه)?)\\s*\\(\\s*(' + YR + ')\\s*\\)', 'g');
  var VERBS = {}; 'اشار واشار ذكر وذكر يري ويري وجد ووجد توصل وتوصل اكد واكد بين وبين اوضح واوضح قام وقام عرف وعرف يشير ويشير يذكر ويذكر دراسه ودراسه بحث وبحث نتائج ونتائج حسب وحسب وفق ووفق قال وقال اورد واورد'.split(' ').forEach(function (w) { VERBS[w] = 1; });
  function surnames(s) { return tokens(s).filter(function (t) { return !STOP[t.n] && !VERBS[t.n] && !/^(?:et|al|and|وآخرون|وآخرين|وزملاوه|اخرون|اخرين|وزملاوه)$/.test(t.n) && !/^\d/.test(t.n) && t.n.length > 1; }).map(function (t) { return t.n.replace(/^ال(?=..)/, ''); }); }
  /* -> [{ s, e, names: [normalised], year, kind: 'apa' | 'narrative' | 'numeric' }] */
  function citations(text) {
    var T = digits(text), out = [], m;
    PAREN.lastIndex = 0;
    while ((m = PAREN.exec(T))) {
      var inner = m[1];
      if (!new RegExp(YR).test(inner)) { if (/^\s*\d+(?:\s*[,–-]\s*\d+)*\s*$/.test(inner)) out.push({ s: m.index, e: m.index + m[0].length, names: [], year: null, kind: 'numeric' }); continue; }
      inner.split(/[;؛]/).forEach(function (part) {
        var y = new RegExp('(' + YR + ')').exec(part); if (!y) return;
        var who = part.slice(0, y.index).replace(/[,،]\s*$/, '').replace(/\b(?:see|e\.g\.|cf\.)\s*/gi, '').replace(/^\s*(?:انظر|راجع)\s+/, '');
        out.push({ s: m.index, e: m.index + m[0].length, names: surnames(who), year: /^\d{4}/.test(y[1]) ? +y[1].slice(0, 4) : null, kind: 'apa' });
      });
    }
    NARR.lastIndex = 0;
    while ((m = NARR.exec(T))) out.push({ s: m.index, e: m.index + m[0].length, names: surnames(m[1]), year: /^\d{4}/.test(m[2]) ? +m[2].slice(0, 4) : null, kind: 'narrative' });
    var re = /\[\d+(?:\s*[,–-]\s*\d+)*\]/g; while ((m = re.exec(T))) out.push({ s: m.index, e: m.index + m[0].length, names: [], year: null, kind: 'numeric' });
    var narr = out.filter(function (c) { return c.kind === 'narrative'; });
    out = out.filter(function (c) { return !(c.kind === 'apa' && !c.names.length && narr.some(function (x) { return c.s >= x.s && c.e <= x.e; })); });
    return out.sort(function (a, b) { return a.s - b.s; });
  }
  var REF_HEAD = /^\s*(?:\d+[.\-)]?\s*)?(?:references|reference list|bibliography|works cited|المراجع|قائمة المراجع|المصادر والمراجع|المصادر|مراجع البحث|ثبت المراجع)\s*:?\s*$/i;
  /* Character range of the references section: from the last such heading to the end (or to an appendix heading). */
  function refsRange(text) {
    var lines = text.split('\n'), pos = 0, starts = [], at = -1;
    lines.forEach(function (l) { starts.push(pos); pos += l.length + 1; });
    for (var i = lines.length - 1; i >= 0; i--) if (lines[i].length < 60 && REF_HEAD.test(lines[i])) { at = i; break; }
    if (at < 0) return null;
    var end = text.length;
    for (var j = at + 1; j < lines.length; j++) if (/^\s*(?:appendix|appendices|الملاحق|ملحق)(?=[\s:.\d]|$)/i.test(lines[j])) { end = starts[j]; break; }
    return [starts[at], end];
  }

  /* ---------- the document as the engine sees it ---------- */
  function prepare(text, o) {
    o = o || {};
    text = String(text || '');
    var toks = tokens(text), sents = sentences(text), qs = quotes(text), cites = citations(text), refs = o.refs === undefined ? refsRange(text) : o.refs;
    var ar = toks.filter(function (t) { return t.ar; }).length, lang = ar > toks.length * 0.6 ? 'ar' : ar < toks.length * 0.2 ? 'en' : 'mixed';
    var si = 0, tokSent = toks.map(function (t) { while (si < sents.length - 1 && sents[si].e <= t.a) si++; return si; });
    sents.forEach(function (s) { s.formula = FORMULA.test(text.slice(s.s, s.e)); s.refs = !!(refs && s.s >= refs[0] && s.s < refs[1]); });
    var lines = []; var p0 = 0; text.split('\n').forEach(function (l) { lines.push([p0, p0 + l.length]); p0 += l.length + 1; });
    var li = 0, tokLine = toks.map(function (t) { while (li < lines.length - 1 && lines[li][1] < t.a) li++; return li; });
    var sentToks = sents.map(function () { return []; }); tokSent.forEach(function (si2, i) { sentToks[si2].push(i); });
    return { text: text, toks: toks, sents: sents, quotes: qs, cites: cites, refs: refs, lang: lang, words: toks.length, tokSent: tokSent, tokLine: tokLine, sentToks: sentToks };
  }

  /* ---------- fingerprints and alignment ---------- */
  function h32(s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
  function kOf(lang) { return lang === 'en' ? PARAMS.kEn : PARAMS.kAr; }
  function grams(toks, k) { var out = []; for (var i = 0; i + k <= toks.length; i++) { var s = toks[i].s; for (var j = 1; j < k; j++) s += ' ' + toks[i + j].s; out.push(h32(s)); } return out; }
  /* Index of a source: every k-gram (sources are short abstracts or the user's own files). */
  function indexSource(toks, k) { var idx = {}, g = grams(toks, k); g.forEach(function (h, i) { var l = idx[h] || (idx[h] = []); if (l.length < 60) l.push(i); }); return idx; }
  /* Passages shared by the document D (prepared) and a source S ({ toks, idx, k }). */
  function align(D, S) {
    var k = S.k, dt = D.toks, st = S.toks, runs = [], seen = {}, dg = grams(dt, k);
    dg.forEach(function (h, i) {
      var list = S.idx[h]; if (!list) return;
      list.forEach(function (j) {
        if (seen[i + ':' + (j - i)]) return;
        for (var q = 0; q < k; q++) if (dt[i + q].s !== st[j + q].s) return;
        var a = i, b = j; while (a > 0 && b > 0 && dt[a - 1].s === st[b - 1].s && D.tokLine[a - 1] === D.tokLine[i]) { a--; b--; }
        var e = i + k, f = j + k; while (e < dt.length && f < st.length && dt[e].s === st[f].s && D.tokLine[e] === D.tokLine[i]) { e++; f++; }
        for (var z = a; z < e; z++) seen[z + ':' + (j - i)] = 1;
        runs.push({ d0: a, d1: e, s0: b, s1: f });
      });
    });
    runs.sort(function (x, y) { return x.d0 - y.d0 || y.d1 - x.d1; });
    var out = [];
    runs.forEach(function (r) {
      var c = out[out.length - 1];
      if (c && r.d0 >= c.d0 && r.d1 <= c.d1) return;
      if (c && D.tokLine[r.d0] === D.tokLine[c.d0] && r.d0 <= c.d1 + PARAMS.gap && r.d0 >= c.d0 && r.s0 >= c.s0 && r.s0 <= c.s1 + PARAMS.gap) { c.d1 = Math.max(c.d1, r.d1); c.s1 = Math.max(c.s1, r.s1); c.runs.push(r); c.matched += Math.max(0, r.d1 - Math.max(r.d0, c.lastEnd)); c.lastEnd = Math.max(c.lastEnd, r.d1); return; }
      out.push({ d0: r.d0, d1: r.d1, s0: r.s0, s1: r.s1, runs: [r], matched: r.d1 - r.d0, lastEnd: r.d1 });
    });
    return out.filter(function (p) { return p.matched >= PARAMS.min; }).map(function (p) {
      var span = p.d1 - p.d0, same = 0;
      p.runs.forEach(function (r) { for (var z = r.d0; z < r.d1; z++) if (dt[z].n === st[r.s0 + z - r.d0].n) same++; });
      p.kind = p.runs.length === 1 && same >= 0.9 * span ? 'verbatim' : 'near';
      p.words = span; p.cover = p.matched / span;
      p.hl = p.runs.map(function (r) { return [dt[r.d0].a, dt[r.d1 - 1].b, st[r.s0].a, st[r.s1 - 1].b]; });
      return p;
    });
  }
  /* Sentences whose content words mostly appear in one source sentence: possible close paraphrase (low confidence). */
  function vocab(D, S, covered) {
    var out = [], ss = sentences(S.text).map(function (s) { return { s: s, set: {} }; }), k = 0;
    S.toks.forEach(function (t) { while (k < ss.length - 1 && ss[k].s.e <= t.a) k++; if (ss[k] && content(t)) ss[k].set[t.s] = 1; });
    D.sents.forEach(function (s, si) {
      if (s.refs || s.formula) return;
      var idx = D.sentToks[si];
      if (!idx.length || idx.filter(function (i) { return covered[i]; }).length > idx.length / 2) return;
      var cs = {}; idx.forEach(function (i) { if (content(D.toks[i])) cs[D.toks[i].s] = 1; });
      var keys = Object.keys(cs); if (keys.length < 8) return;
      var best = null; ss.forEach(function (x) { var c = keys.filter(function (w) { return x.set[w]; }).length; if (!best || c > best.c) best = { c: c, x: x }; });
      if (best && best.c >= 6 && best.c / keys.length >= 0.6) out.push({ d0: idx[0], d1: idx[idx.length - 1] + 1, sa: best.x.s.s, sb: best.x.s.e, shared: best.c, of: keys.length, kind: 'vocab', words: idx.length });
    });
    return out;
  }
  function source(text, meta) { var toks = tokens(text), ar = toks.filter(function (t) { return t.ar; }).length, k = ar > toks.length / 2 ? PARAMS.kAr : PARAMS.kEn; return Object.assign({ text: text, toks: toks, k: k, idx: indexSource(toks, k) }, meta || {}); }

  /* ---------- the query plan ---------- */
  function distinct(D, si) { return D.sentToks[si]; }
  function boilerHit(stems) { var str = ' ' + stems.join(' ') + ' '; return boilerTokens().some(function (b) { return str.indexOf(' ' + b.join(' ') + ' ') > -1; }); }
  function surface(D, a, b) { return D.text.slice(D.toks[a].a, D.toks[b - 1].b).replace(/[ً-ٰٟـ​-‏‪-‮⁦-⁩­]/g, '').replace(/[^\p{L}\p{N}\s'’-]+/gu, ' ').replace(/\s+/g, ' ').trim(); }
  /* -> { queries: [{ id, mode: 'phrase'|'keywords'|'semantic', text, words, from: [s, e], si }], sent, share, skipped } */
  function plan(D, o) {
    o = o || {};
    var maxShare = o.share || PARAMS.share, words = D.words || 1, nPhrase = Math.min(o.maxPhrase || 24, Math.max(1, Math.ceil(words / 150))), nKw = Math.min(o.maxKw || 8, Math.max(1, Math.ceil(words / 400)));
    var skipped = { refs: 0, formula: 0, short: 0, quoted: 0, boiler: 0, repeat: 0 }, cand = [], sdf = {}, seenText = {};
    /* in how many sentences each stem occurs: words repeated all over the document say little about a source */
    D.sentToks.forEach(function (idx) { var u = {}; idx.forEach(function (i) { u[D.toks[i].s] = 1; }); Object.keys(u).forEach(function (k) { sdf[k] = (sdf[k] || 0) + 1; }); });
    D.sents.forEach(function (s, si) {
      if (s.refs) { skipped.refs++; return; }
      if (s.formula) { skipped.formula++; return; }
      var idx = distinct(D, si); if (idx.length < 8) { skipped.short++; return; }
      var inQ = 0; D.quotes.forEach(function (q) { inQ += Math.max(0, Math.min(s.e, q[1]) - Math.max(s.s, q[0])); });
      var cited = D.cites.some(function (c) { return c.s >= s.s && c.s <= s.e + 2; });
      if (inQ > 0.8 * (s.e - s.s) && cited) { skipped.quoted++; return; }
      var cont = idx.filter(function (i) { return content(D.toks[i]); });
      var stems = idx.map(function (i) { return D.toks[i].s; });
      var boiler = boilerHit(stems); if (boiler && cont.length < 10) { skipped.boiler++; return; }
      var key = stems.join(' '); if (seenText[key]) { skipped.repeat++; return; } seenText[key] = 1;
      var score = cont.reduce(function (a, i) { return a + Math.min(9, D.toks[i].s.length) / (1 + Math.log(sdf[D.toks[i].s] || 1)); }, 0) / Math.sqrt(idx.length) + (cited ? 0 : 3) - (boiler ? 6 : 0);
      cand.push({ si: si, idx: idx, cont: cont, score: score });
    });
    cand.sort(function (a, b) { return b.score - a.score; });
    var Q = [], sent = 0, limit = Math.floor(maxShare * words);
    var texts = {};
    function add(q) { var k = q.mode + '|' + q.text.toLowerCase(); if (texts[k] || sent + q.words > limit) return false; texts[k] = 1; sent += q.words; Q.push(q); return true; }
    /* exact phrases: the window of 8 words with the most content words, not starting or ending on a stopword */
    for (var c = 0; c < cand.length && Q.filter(function (q) { return q.mode === 'phrase'; }).length < nPhrase; c++) {
      var x = cand[c], best = null, W = Math.min(8, x.idx.length);
      for (var w = 0; w + W <= x.idx.length; w++) {
        var win = x.idx.slice(w, w + W), sc = win.filter(function (i) { return content(D.toks[i]); }).length - (STOP[D.toks[win[0]].n] ? 1 : 0) - (STOP[D.toks[win[W - 1]].n] ? 1 : 0);
        if (!best || sc > best.sc) best = { sc: sc, a: win[0], b: win[W - 1] + 1 };
      }
      var txt = surface(D, best.a, best.b);
      add({ id: 'q' + Q.length, mode: 'phrase', text: txt, words: best.b - best.a, from: [D.toks[best.a].a, D.toks[best.b - 1].b], si: x.si });
    }
    /* keywords: the longest content words of sentences not yet covered by a phrase, in their order */
    var used = {}; Q.forEach(function (q) { used[q.si] = 1; });
    for (var c2 = 0; c2 < cand.length && Q.filter(function (q) { return q.mode === 'keywords'; }).length < nKw; c2++) {
      var y = cand[c2]; if (used[y.si] || y.cont.length < 5) continue;
      var pick = y.cont.slice().sort(function (p, q) { return D.toks[q].s.length - D.toks[p].s.length; }).slice(0, 6).sort(function (p, q) { return p - q; });
      var kt = pick.map(function (i) { return surface(D, i, i + 1); }).join(' ');
      if (add({ id: 'q' + Q.length, mode: 'keywords', text: kt, words: pick.length, from: [D.toks[y.idx[0]].a, D.toks[y.idx[y.idx.length - 1]].b], si: y.si })) used[y.si] = 1;
    }
    /* semantic (English passages only, and only when asked for: it costs more and needs the user's key) */
    if (o.semantic) {
      var nSem = Math.min(o.maxSemantic || 5, cand.length);
      for (var c3 = 0, k3 = 0; c3 < cand.length && k3 < nSem; c3++) {
        var z = cand[c3]; if (z.idx.some(function (i) { return D.toks[i].ar; })) continue;
        var tx = surface(D, z.idx[0], z.idx[z.idx.length - 1] + 1).slice(0, 600);
        if (add({ id: 'q' + Q.length, mode: 'semantic', text: tx, words: z.idx.length, from: [D.toks[z.idx[0]].a, D.toks[z.idx[z.idx.length - 1]].b], si: z.si })) k3++;
      }
    }
    return { queries: Q, sent: sent, share: sent / words, limit: limit, skipped: skipped, words: words, budget: { phrase: nPhrase, keywords: nKw } };
  }

  /* ---------- OpenAlex ---------- */
  var API = 'https://api.openalex.org/works';
  var SELECT = 'id,doi,title,display_name,publication_year,authorships,primary_location,abstract_inverted_index,language,is_retracted';
  function url(q, key) {
    var p = [];
    if (q.mode === 'phrase') p.push('search.exact=' + encodeURIComponent('"' + q.text + '"'));
    else if (q.mode === 'semantic') p.push('search.semantic=' + encodeURIComponent(q.text));
    else p.push('search=' + encodeURIComponent(q.text));
    p.push('select=' + encodeURIComponent(SELECT), 'per-page=' + PARAMS.perQuery, 'include_pulled=true');
    if (key) p.push('api_key=' + encodeURIComponent(key));
    return API + '?' + p.join('&');
  }
  function abstractOf(inv) {
    if (!inv || typeof inv !== 'object') return '';
    var w = []; Object.keys(inv).forEach(function (word) { var ps = inv[word]; if (Array.isArray(ps)) ps.forEach(function (p) { if (typeof p === 'number' && p >= 0 && p < 20000) w[p] = word; }); });
    return w.filter(function (x) { return x != null; }).join(' ');
  }
  function candidate(w) {
    w = w && typeof w === 'object' ? w : {};
    var id = /^https:\/\/openalex\.org\/W\d+$/.test(w.id || '') ? w.id : '', src = w.primary_location && w.primary_location.source;
    var abs = abstractOf(w.abstract_inverted_index), title = String(w.title || w.display_name || '').replace(/<[^>]+>/g, '');
    return { id: 'openalex:' + id.split('/').pop(), url: id, source: 'openalex', title: title,
      authors: Array.isArray(w.authorships) ? w.authorships.map(function (a) { return a && a.author ? String(a.author.display_name || '') : ''; }).filter(Boolean).slice(0, 20) : [],
      year: typeof w.publication_year === 'number' ? w.publication_year : null, venue: src ? String(src.display_name || '') : null,
      doi: /^https:\/\/doi\.org\/10\.\S+$/i.test(w.doi || '') ? w.doi : null, lang: typeof w.language === 'string' ? w.language : null, retracted: w.is_retracted === true,
      oa: { is: !!(w.primary_location && w.primary_location.is_oa), license: w.primary_location && w.primary_location.license || null },
      text: { kind: abs ? 'abstract' : 'title', value: abs ? title + '\n' + abs : title, truncated: false }, hits: [] };
  }
  function ask(fetchFn, u, timeout) {
    return new Promise(function (resolve) {
      var done = false, ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var tm = setTimeout(function () { if (ctl) ctl.abort(); fin({ err: 'time' }); }, timeout || 20000);
      function fin(x) { if (done) return; done = true; clearTimeout(tm); resolve(x); }
      var rq; try { rq = fetchFn(u, ctl ? { signal: ctl.signal } : {}); } catch (e) { return fin({ err: 'net' }); }
      rq.then(function (r) {
        if (r.status === 429) return fin({ err: 'limit' });
        if (r.status === 401 || r.status === 403) return fin({ err: 'auth' });
        if (r.status === 400 || r.status === 404) return fin({ err: 'bad' });
        if (!r.ok) return fin({ err: 'server' });
        return r.json().then(function (j) { if (!j || !Array.isArray(j.results)) return fin({ err: 'shape' }); fin({ json: j }); }, function () { fin({ err: 'shape' }); });
      }, function () { fin({ err: 'net' }); });
    });
  }
  /* Runs the planned queries one at a time. o: { fetch, key, wait(ms), progress(i, n), stopped() }. Never throws. */
  async function search(queries, o) {
    var cands = {}, order = [], done = { phrase: 0, keywords: 0, semantic: 0 }, failed = 0, err = '', hosts = {};
    for (var i = 0; i < queries.length; i++) {
      if (o.stopped && o.stopped()) { err = err || 'stopped'; break; }
      var q = queries[i], u = url(q, o.key); hosts[new URL(u).host] = 1;
      var a = await ask(o.fetch, u, o.timeout);
      if (a.err) { failed++; if (a.err === 'limit' || a.err === 'auth' || a.err === 'net') { err = a.err; break; } continue; }
      done[q.mode]++;
      a.json.results.slice(0, PARAMS.perQuery).forEach(function (w, rank) { var c = candidate(w); if (!c.url) return; if (!cands[c.id]) { cands[c.id] = c; order.push(c.id); } cands[c.id].hits.push({ q: q.id, rank: rank }); });
      if (o.progress) o.progress(i + 1, queries.length);
      if (o.wait && i < queries.length - 1) await o.wait(q.mode === 'semantic' ? 1100 : 250);
    }
    return { candidates: order.map(function (id) { return cands[id]; }), done: done, failed: failed, err: err, hosts: Object.keys(hosts) };
  }

  /* ---------- citation-aware categories ---------- */
  var ORDER = ['uncited', 'quoted_uncited', 'cited_unquoted', 'para', 'cited_other', 'quoted_cited', 'cited_para', 'own', 'common'];
  var ACTION = { uncited: 1, quoted_uncited: 1, cited_unquoted: 1, para: 1 };
  function inQuotes(D, a, b) { var inside = 0; D.quotes.forEach(function (q) { inside += Math.max(0, Math.min(b, q[1]) - Math.max(a, q[0])); }); return inside >= 0.8 * (b - a) || /["“«﴿]\s*$/.test(D.text.slice(Math.max(0, a - 3), a)) && /^\s*["”»﴾]/.test(D.text.slice(b, b + 3)); }
  /* The citations that belong to a passage: inside it, in its sentence, or right after it in the same line. */
  function citesFor(D, a, b) {
    var s0 = null, s1 = null; D.sents.forEach(function (s) { if (s.e > a && s.s < b) { if (s0 == null) s0 = s.s; s1 = s.e; } });
    if (s0 == null) { s0 = a; s1 = b; }
    var lineEnd = D.text.indexOf('\n', b); if (lineEnd < 0) lineEnd = D.text.length;
    var after = Math.min(lineEnd, Math.max(s1, b) + 60);
    return D.cites.filter(function (c) { return c.e > s0 && c.s < after; });
  }
  function nameOk(names, authors) {
    var fam = []; authors.forEach(function (n) { tokens(n).forEach(function (t) { fam.push(t.n.replace(/^ال(?=..)/, '')); }); });
    return names.some(function (x) { return x.length > 1 && fam.indexOf(x) > -1; });
  }
  /* 'same' | 'different' | 'unknown' between the citations and a candidate's authors and year */
  function citeMatch(cs, cand) {
    if (!cand || !cand.authors || !cand.authors.length) return 'unknown';
    var apa = cs.filter(function (c) { return c.kind !== 'numeric'; }); if (!apa.length) return 'unknown';
    return apa.some(function (c) { return nameOk(c.names, cand.authors) && (!c.year || !cand.year || Math.abs(c.year - cand.year) <= 1); }) ? 'same' : 'different';
  }
  function common(D, p) {
    if (D.sents.some(function (s) { return s.formula && s.e > D.toks[p.d0].a && s.s < D.toks[p.d1 - 1].b; })) return 'formula';
    if (p.words <= 14 && boilerHit(D.toks.slice(p.d0, p.d1).map(function (t) { return t.s; }))) return 'boiler';
    return '';
  }
  function classify(D, p, src) {
    var a = D.toks[p.d0].a, b = D.toks[p.d1 - 1].b, cs = citesFor(D, a, b), quoted = inQuotes(D, a, b), cited = cs.length > 0, cm = cited && src.kind === 'openalex' ? citeMatch(cs, src) : 'unknown';
    var why = common(D, p), cat;
    if (why) cat = 'common';
    else if (src.kind === 'own') cat = 'own';
    else if (p.kind === 'vocab') cat = !cited ? 'para' : cm === 'different' ? 'cited_other' : 'cited_para';
    else if (cited && cm === 'different') cat = 'cited_other';
    else if (quoted && cited) cat = 'quoted_cited';
    else if (cited) cat = 'cited_unquoted';
    else if (quoted) cat = 'quoted_uncited';
    else cat = 'uncited';
    return { cat: cat, a: a, b: b, quoted: quoted, cited: cited, citeMatch: cm, common: why, cites: cs.map(function (c) { return D.text.slice(c.s, c.e); }) };
  }

  /* ---------- the whole run (after retrieval) ---------- */
  /* D: prepared document; files: [{ name, kind: 'own'|'paper'|'batch'|'project', text }]; cands: OpenAlex candidates */
  function compareAll(D, files, cands) {
    var matches = [], covered = {};
    function one(text, meta) {
      var S = source(text, meta);
      align(D, S).forEach(function (p) {
        if (D.refs && D.toks[p.d0].a >= D.refs[0] && D.toks[p.d0].a < D.refs[1]) return;
        for (var z = p.d0; z < p.d1; z++) covered[z] = 1;
        var c = classify(D, p, S);
        matches.push({ id: '', doc: [c.a, c.b], d0: p.d0, d1: p.d1, src: meta.sid, cand: meta.cid || null, candRange: [S.toks[p.s0].a, S.toks[p.s1 - 1].b], kind: p.kind, category: c.cat, words: p.words, matched: p.matched,
          evidence: { runs: p.runs.length, cover: p.cover, quoted: c.quoted, cited: c.cited, citeMatch: c.citeMatch, common: c.common, cites: c.cites }, hl: p.hl });
      });
      return S;
    }
    var srcs = [];
    (files || []).forEach(function (f, i) { if (!f || !f.text) return; srcs.push({ sid: 'f' + i, S: one(f.text, { sid: 'f' + i, kind: f.kind === 'own' || f.kind === 'project' ? 'own' : 'file', name: f.name, fileKind: f.kind }) }); });
    (cands || []).forEach(function (c, i) { if (!c || !c.text || !c.text.value) return; srcs.push({ sid: 'c' + i, S: one(c.text.value, Object.assign({ sid: 'c' + i, cid: c.id, kind: 'openalex' }, { authors: c.authors, year: c.year })) }); });
    /* vocabulary overlap, only where no word-for-word passage was found */
    srcs.forEach(function (x) {
      if (x.S.kind === 'own') return;
      vocab(D, x.S, covered).forEach(function (p) {
        var c = classify(D, p, x.S); if (c.citeMatch === 'same') return; for (var z = p.d0; z < p.d1; z++) covered[z] = covered[z] || 2;
        matches.push({ id: '', doc: [c.a, c.b], d0: p.d0, d1: p.d1, src: x.sid, cand: x.S.cid || null, candRange: [p.sa, p.sb], kind: 'vocab', category: c.cat, words: p.words, matched: p.shared,
          evidence: { shared: p.shared, of: p.of, quoted: c.quoted, cited: c.cited, citeMatch: c.citeMatch, common: c.common, cites: c.cites }, hl: [] });
      });
    });
    matches.sort(function (x, y) { return x.doc[0] - y.doc[0] || ORDER.indexOf(x.category) - ORDER.indexOf(y.category); });
    matches.forEach(function (m, i) { m.id = 'm' + i; });
    return matches;
  }
  /* Word totals per category; a word covered by several passages counts once, under its most serious category. */
  function totals(D, matches) {
    var best = {}, t = {};
    ORDER.forEach(function (c) { t[c] = { words: 0, passages: 0 }; });
    var rank = function (c) { return ORDER.indexOf(c); };
    matches.forEach(function (m) { t[m.category].passages++; for (var z = m.d0; z < m.d1; z++) if (best[z] == null || rank(m.category) < rank(best[z])) best[z] = m.category; });
    var action = 0; Object.keys(best).forEach(function (z) { t[best[z]].words++; if (ACTION[best[z]]) action++; });
    return { byCat: t, actionWords: action, coveredWords: Object.keys(best).length };
  }
  /* The report: what was searched, what was not, what left the device, and what was found. */
  function report(o) {
    var D = o.doc, files = o.files || [], s = o.search || null, pl = o.plan || null, cands = s ? s.candidates : [];
    var ms = compareAll(D, files, cands), tt = totals(D, ms);
    var withAbs = cands.filter(function (c) { return c.text.kind === 'abstract'; }).length;
    var layers = [
      { id: 'L0', searched: files.length > 0, sources: [{ id: 'files', files: files.length, words: files.reduce(function (a, f) { return a + tokens(f.text).length; }, 0), own: files.filter(function (f) { return f.kind === 'own' || f.kind === 'project'; }).length }] },
      { id: 'L1a', searched: !!(s && (s.done.phrase + s.done.keywords + s.done.semantic) > 0), sources: [{ id: 'openalex', planned: pl ? pl.queries.length : 0, queries: s ? s.done : { phrase: 0, keywords: 0, semantic: 0 }, failed: s ? s.failed : 0, err: s ? s.err : (o.offline ? 'off' : ''),
        candidates: cands.length, textKinds: { abstract: withAbs, title: cands.length - withAbs } }] }
    ];
    var notSearched = ['paywalled', 'theses', 'books', 'web', 'indexes', 'commercial', 'private', 'translation'];
    if (!layers[0].searched) notSearched.unshift('files');
    if (!layers[1].searched) notSearched.unshift('openalex');
    return { v: 1, engine: { version: VERSION, params: PARAMS }, createdAt: o.at || new Date().toISOString(), docHash: h32(D.text).toString(36), words: D.words, lang: D.lang,
      layers: layers, notSearched: notSearched, sentShare: s && pl ? pl.share : 0, sentWords: s && pl ? pl.sent : 0, queries: s && pl ? pl.queries.map(function (q) { return { mode: q.mode, text: q.text, words: q.words }; }) : [],
      matches: ms, candidates: cands, files: files.map(function (f) { return { name: f.name, kind: f.kind }; }), totals: tt.byCat, actionWords: tt.actionWords, coveredWords: tt.coveredWords, skipped: pl ? pl.skipped : null };
  }

  I.orig = { VERSION: VERSION, PARAMS: PARAMS, normalise: normalise, lightNorm: lightNorm, stemAr: stemAr, stemEn: stemEn, stem: stem, tokens: tokens, content: content, sentences: sentences, quotes: quotes, citations: citations,
    refsRange: refsRange, prepare: prepare, source: source, align: align, vocab: vocab, plan: plan, url: url, abstractOf: abstractOf, candidate: candidate, search: search, citeMatch: citeMatch, classify: classify,
    compareAll: compareAll, totals: totals, report: report, ORDER: ORDER, ACTION: ACTION, FORMULA: FORMULA, SELECT: SELECT, API: API };
  if (typeof module !== 'undefined' && module.exports) module.exports = I;
})(typeof window !== 'undefined' ? window : globalThis);
