// Licence normalisation and the full-text rule.
// Full text is processed only when an item is open access under a licence that permits copying:
// Creative Commons (any variant), CC0 or public domain. Free-to-read without a licence is not enough.
// NC variants are allowed for OSMO's non-commercial indexing and are flagged so they can be filtered
// if the use ever becomes commercial.

export function normLicence(input) {
  if (input == null) return '';
  const raw = Array.isArray(input) ? input.filter(Boolean).join(' ') : String(input);
  const s = raw.trim().toLowerCase();
  if (!s) return '';
  if (/publicdomain\/zero|\bcc0\b|cc-zero|cc zero/.test(s)) return 'CC0-1.0';
  if (/publicdomain\/mark|public domain/.test(s)) return 'PD';
  const url = /creativecommons\.org\/licen[cs]es\/([a-z-]+)\/(\d(?:\.\d)?)/.exec(s);
  if (url) return 'CC-' + url[1].toUpperCase() + '-' + url[2];
  const m = /\bcc[\s_-]*(by(?:[\s_-]*(?:nc|sa|nd)){0,3})(?:[\s_-]*(\d\.\d|\d))?/.exec(s.replace(/creative commons attribution/, 'cc by'));
  if (m) {
    const parts = m[1].split(/[\s_-]+/).filter(Boolean).map((p) => p.toUpperCase());
    return 'CC-' + parts.join('-') + (m[2] ? '-' + (m[2].includes('.') ? m[2] : m[2] + '.0') : '');
  }
  if (/creative commons/.test(s)) return 'CC-unspecified';
  if (/arxiv\.org\/licenses\/nonexclusive-distrib/.test(s)) return 'arXiv-nonexclusive-distrib-1.0';
  if (/all rights reserved|©|\(c\)|copyright/.test(s)) return 'all-rights-reserved';
  if (/^https?:\/\//.test(s)) return 'other:' + raw.trim();
  return 'other:' + raw.trim().slice(0, 80);
}

export function isOpenLicence(lic) {
  return /^CC-|^CC0|^PD$/.test(lic || '') && lic !== 'CC-unspecified';
}

export function isNonCommercial(lic) {
  return /-NC\b|-NC-/.test(lic || '');
}

// Decide whether full text may be fetched and processed for a record.
// sourcePolicy: 'allow' (default), 'metadata-only' (the source's own terms forbid full-content harvesting).
export function fulltextDecision(record, sourcePolicy = 'allow') {
  if (sourcePolicy === 'metadata-only') return { ok: false, status: 'not-permitted' };
  if (!record.oa) return { ok: false, status: 'not-oa' };
  if (!record.licence) return { ok: false, status: 'licence-unclear' };
  if (!isOpenLicence(record.licence)) return { ok: false, status: 'licence-unclear' };
  return { ok: true, status: 'eligible' };
}
