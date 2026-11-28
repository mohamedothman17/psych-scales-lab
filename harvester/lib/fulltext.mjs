// Full-text extraction for open-access items: JATS XML body, PDF (pdfjs-dist, optional) and HTML.
// Callers must already have decided that the item's licence allows this (lib/licence.mjs).

import { parseXml, findAll, txt, attr, first } from './xml.mjs';
import { cleanText, stripTags } from './text.mjs';
import { extractMainText } from './meta.mjs';

// Body text of a JATS article; references, tables, figures, formulas and citation markers are left out.
// The body is cut out first, so elements such as <fig-count/> in the front matter cannot confuse the cleaning.
export function jatsBodyText(xml) {
  const m = /<body[\s>][\s\S]*<\/body>/.exec(String(xml || ''));
  if (!m) return '';
  const body = m[0]
    .replace(/<(ref-list|table-wrap|fig|fig-group|disp-formula|inline-formula|supplementary-material)(\s[^>]*)?\/>/g, ' ')
    .replace(/<(ref-list|table-wrap|fig-group|fig|disp-formula|supplementary-material)(\s[^>]*)?>[\s\S]*?<\/\1>/g, ' ')
    .replace(/<xref(\s[^>]*)?\/>/g, '')
    .replace(/<xref(\s[^>]*)?>[\s\S]*?<\/xref>/g, '');
  return stripTags(body);
}

export function jatsLicence(xml) {
  const doc = parseXml(xml);
  const lic = first(doc, 'license');
  if (!lic) return '';
  return attr(lic, 'href') || txt(lic);
}

export function jatsAbstract(xml) {
  const doc = parseXml(xml);
  return findAll(doc, 'abstract').map(txt).join(' ');
}

let pdfjs = null;
let pdfjsTried = false;
export async function loadPdfjs() {
  if (pdfjsTried) return pdfjs;
  pdfjsTried = true;
  try { pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs'); } catch { pdfjs = null; }
  return pdfjs;
}

// Returns text or throws { type: 'pdf-parser-missing' | 'pdf-error' }.
export async function pdfText(buffer, { maxPages = 60 } = {}) {
  const lib = await loadPdfjs();
  if (!lib) { const e = new Error('pdfjs-dist is not installed'); e.type = 'pdf-parser-missing'; throw e; }
  try {
    const doc = await lib.getDocument({ data: new Uint8Array(buffer), isEvalSupported: false, disableFontFace: true, useSystemFonts: false, verbosity: 0 }).promise;
    const parts = [];
    for (let p = 1; p <= Math.min(doc.numPages, maxPages); p++) {
      const page = await doc.getPage(p);
      const tc = await page.getTextContent();
      parts.push(tc.items.map((i) => i.str).join(' '));
    }
    await doc.destroy();
    return cleanText(parts.join('\n'));
  } catch (err) {
    const e = new Error('PDF text extraction failed: ' + err.message); e.type = 'pdf-error'; throw e;
  }
}

export function htmlText(html) {
  return extractMainText(html);
}
