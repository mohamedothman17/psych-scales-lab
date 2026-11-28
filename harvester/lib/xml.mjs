// Thin wrapper around fast-xml-parser with settings suited to OAI-PMH, JATS, MARCXML and feeds.
// Values stay strings (ISSNs, DOIs and years must not turn into numbers); namespace prefixes are removed.

import { XMLParser } from 'fast-xml-parser';

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  removeNSPrefix: true,
  textNodeName: '#text',
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: true,
  processEntities: true,
  htmlEntities: true,
  ignoreDeclaration: true,
  ignorePiTags: true,
});

export function parseXml(text) {
  return parser.parse(String(text || ''));
}

// Always an array.
export function arr(x) {
  if (x == null) return [];
  return Array.isArray(x) ? x : [x];
}

// Text content of a parsed node (string, {#text}, nested mixed content, or array of those).
export function txt(node) {
  if (node == null) return '';
  if (typeof node === 'string' || typeof node === 'number' || typeof node === 'boolean') return String(node);
  if (Array.isArray(node)) return node.map(txt).filter(Boolean).join(' ');
  if (typeof node === 'object') {
    const parts = [];
    for (const [k, v] of Object.entries(node)) {
      if (k.startsWith('@_')) continue;
      parts.push(txt(v));
    }
    return parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  }
  return '';
}

export function attr(node, name) {
  if (!node || typeof node !== 'object') return '';
  const v = node['@_' + name];
  return v == null ? '' : String(v);
}

// Find all descendants with a given tag name (after namespace removal).
export function findAll(node, name, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) { for (const n of node) findAll(n, name, out); return out; }
  for (const [k, v] of Object.entries(node)) {
    if (k.startsWith('@_')) continue;
    if (k === name) out.push(...arr(v));
    if (v && typeof v === 'object') findAll(v, name, out);
  }
  return out;
}

export function first(node, name) {
  return findAll(node, name)[0];
}
