// Word k-gram winnowing fingerprints (Schleimer, Wilkerson and Aiken 2003).
// Tokens: OSMO Arabic normalisation + stop-word removal + light stemming (lib/text.mjs).
// Hash of a k-gram: the first 8 bytes of SHA-256 of the space-joined stems, as 16 hex digits.
// This is the unkeyed form the originality design (section 2.9) has the browser send to the Worker,
// which then applies its HMAC key; keeping the same form lets one index serve both.

import { createHash } from 'node:crypto';
import { tokens } from './text.mjs';

export const FP_SCHEME = 'osmo-wkgram-sha256-64';
export const DEFAULT_FP = { k: 5, w: 4 };

export function hashGram(s) {
  return createHash('sha256').update(s).digest('hex').slice(0, 16);
}

export function kgrams(toks, k) {
  const out = [];
  for (let i = 0; i + k <= toks.length; i++) out.push(hashGram(toks.slice(i, i + k).join(' ')));
  return out;
}

// Winnowing: in every window of w consecutive hashes keep the minimum (rightmost on ties).
// Returns [{h, i}] with i the k-gram position, without consecutive duplicates.
export function winnow(hashes, w) {
  const out = [];
  if (!hashes.length) return out;
  if (hashes.length <= w) {
    let m = 0;
    for (let j = 1; j < hashes.length; j++) if (hashes[j] <= hashes[m]) m = j;
    return [{ h: hashes[m], i: m }];
  }
  let last = -1;
  for (let s = 0; s + w <= hashes.length; s++) {
    let m = s;
    for (let j = s + 1; j < s + w; j++) if (hashes[j] <= hashes[m]) m = j;
    if (m !== last) { out.push({ h: hashes[m], i: m }); last = m; }
  }
  return out;
}

// Fingerprints of a text: unique hashes (order of first appearance) and the token count.
export function fingerprintText(text, { k = DEFAULT_FP.k, w = DEFAULT_FP.w } = {}) {
  const toks = tokens(text);
  if (toks.length < k) return { n: toks.length, fp: [], positions: [] };
  const picked = winnow(kgrams(toks, k), w);
  const seen = new Set();
  const fp = [];
  const positions = [];
  for (const p of picked) {
    if (seen.has(p.h)) continue;
    seen.add(p.h);
    fp.push(p.h);
    positions.push(p.i);
  }
  return { n: toks.length, fp, positions };
}

// Overlap between a query fingerprint set and a document's.
export function overlap(qSet, docFp) {
  let shared = 0;
  for (const h of docFp) if (qSet.has(h)) shared += 1;
  return {
    shared,
    queryCoverage: qSet.size ? shared / qSet.size : 0,
    docCoverage: docFp.length ? shared / docFp.length : 0,
    jaccard: shared / Math.max(1, qSet.size + docFp.length - shared),
  };
}
