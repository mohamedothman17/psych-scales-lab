// Text normalisation, language detection and tokenisation.
// The Arabic folding matches OSMO's hub code (hub/mod-cases.js normCh, hub/data/assistant-core.js norm):
// strip harakat U+064B-U+065F, superscript alef U+0670 and tatweel U+0640; أ إ آ ٱ -> ا; ى -> ي; ة -> ه;
// ؤ -> و; ئ -> ي; Arabic-Indic and Persian digits -> ASCII; lower case.
// NFKC runs first so that presentation forms from PDF text (U+FB50-U+FEFF) fold to ordinary letters.

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

export function normAr(s) {
  return String(s == null ? '' : s)
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ً-ٰٟـۖ-ۭ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (c) => String(AR_DIGITS.indexOf(c)))
    .replace(/[۰-۹]/g, (c) => String(FA_DIGITS.indexOf(c)));
}

// Normalised text for matching: letters and digits only, single spaces.
export function normText(s) {
  return normAr(s).replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\s+/g, ' ').trim();
}

// Collapse whitespace and strip control characters, keeping the text readable.
export function cleanText(s) {
  return String(s == null ? '' : s)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stripTags(s) {
  return cleanText(
    String(s == null ? '' : s)
      .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<\/(p|div|sec|title|li|h\d)>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&#(\d+);/g, (_, n) => safeChar(Number(n)))
      .replace(/&#x([0-9a-f]+);/gi, (_, n) => safeChar(parseInt(n, 16)))
  );
}
function safeChar(n) {
  try { return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ' '; } catch { return ' '; }
}

const AR_RE = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/g;
const LAT_RE = /[A-Za-zÀ-ɏ]/g;
const EN_STOP = new Set('the of and to in a is that for with as on by this are was were be from or an at which we our these study results'.split(' '));

// Returns 'ar', 'en', 'mixed', 'other' (another Latin-script language) or 'und'.
export function detectLanguage(...parts) {
  const s = parts.filter(Boolean).join(' ');
  const ar = (s.match(AR_RE) || []).length;
  const lat = (s.match(LAT_RE) || []).length;
  if (ar + lat < 12) return 'und';
  const share = ar / (ar + lat);
  if (share >= 0.85) return 'ar';
  if (share > 0.15) return 'mixed';
  const words = s.toLowerCase().match(/[a-z]+/g) || [];
  if (!words.length) return 'und';
  const stop = words.filter((w) => EN_STOP.has(w)).length;
  return stop / words.length >= 0.06 || words.length < 8 ? 'en' : 'other';
}

// Map assorted language declarations (ISO 639-1/2, names, DOAJ codes) to a short code.
const LANG_MAP = {
  ar: 'ar', ara: 'ar', arabic: 'ar', 'العربية': 'ar', en: 'en', eng: 'en', english: 'en',
  fr: 'fr', fre: 'fr', fra: 'fr', french: 'fr', de: 'de', ger: 'de', deu: 'de', german: 'de',
  es: 'es', spa: 'es', spanish: 'es', tr: 'tr', tur: 'tr', turkish: 'tr', fa: 'fa', per: 'fa', fas: 'fa', persian: 'fa',
};
export function langCode(v) {
  if (!v) return '';
  const k = String(v).trim().toLowerCase().split(/[-_;,\s]/)[0];
  return LANG_MAP[k] || (k.length === 2 ? k : '');
}

// ---------- tokens for fingerprints and bag-of-stems overlap ----------
const AR_STOP_RAW = 'في من على الى إلى عن مع ان أن او أو ثم قد لا ما هذا هذه ذلك تلك التي الذي الذين كان كانت هو هي هم بين كل بعض عند لدى حيث كما ايضا أيضا وقد وهو وهي وفي ومن الي';
const AR_STOP = new Set(AR_STOP_RAW.split(' ').map(normText));
const EN_STOPWORDS = new Set(('a an the of and or to in on for with as by at from into than then that this these those is are was were be been being it its '
  + 'we our their there which who whom whose what when where how not no but also can may such using use used').split(' '));

const AR_PRE = ['وال', 'بال', 'كال', 'فال', 'لل', 'ال', 'و', 'ف', 'ب', 'ل'];
const AR_SUF = ['ها', 'ان', 'ات', 'ون', 'ين', 'يه', 'يا', 'ه', 'ي'];

// Light10-style Arabic stripper, the same rules as the originality design's experiment.
export function lightStemAr(w) {
  let t = w;
  for (const p of AR_PRE) if (t.startsWith(p) && t.length - p.length >= 3) { t = t.slice(p.length); break; }
  for (let i = 0; i < 2; i++) {
    for (const s of AR_SUF) if (t.endsWith(s) && t.length - s.length >= 3) { t = t.slice(0, -s.length); break; }
  }
  return t;
}

// Very light English suffix stripping, deterministic and dependency free.
export function lightStemEn(w) {
  if (w.length <= 4) return w;
  if (w.endsWith('ies') && w.length > 5) return w.slice(0, -3) + 'y';
  for (const s of ['ingly', 'edly', 'ing', 'ed', 'ly', 'es', 's']) {
    if (w.endsWith(s) && w.length - s.length >= 4 && !(s === 's' && w.endsWith('ss'))) return w.slice(0, -s.length);
  }
  return w;
}

export function tokens(text, { stem = true, stop = true } = {}) {
  const out = [];
  for (const w of normText(text).split(' ')) {
    if (!w) continue;
    const isAr = /[ء-ي]/.test(w);
    if (stop && (isAr ? AR_STOP.has(w) : EN_STOPWORDS.has(w))) continue;
    if (!isAr && w.length < 2 && !/\d/.test(w)) continue;
    out.push(stem ? (isAr ? lightStemAr(w) : lightStemEn(w)) : w);
  }
  return out;
}
