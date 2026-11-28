#!/usr/bin/env node
// Find records in the harvested index that match a text.
//   node harvester/query.mjs --text "..."            or  --file paper.txt  or  text on stdin
//   options: --out DIR (index folder, default harvester/out)  --top 10  --json

import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { loadIndex, queryText } from './lib/query.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const { values: a } = parseArgs({ options: { text: { type: 'string' }, file: { type: 'string' }, out: { type: 'string' }, top: { type: 'string' }, json: { type: 'boolean' } } });
  let text = a.text || (a.file ? fs.readFileSync(a.file, 'utf8') : '');
  if (!text && !process.stdin.isTTY) text = fs.readFileSync(0, 'utf8');
  if (!text.trim()) { console.error('give a text with --text, --file or stdin'); process.exit(2); }
  const outDir = path.resolve(a.out || path.join(HERE, 'out'));
  const idx = await loadIndex(outDir);
  if (!idx.records.size) { console.error(`no index found in ${outDir}; run run.mjs first`); process.exit(1); }
  const res = queryText(idx, text, { top: Number(a.top || 10) });
  if (a.json) { console.log(JSON.stringify(res, null, 2)); return; }
  console.log(`Query: ${res.query.tokens} tokens, ${res.query.fingerprints} fingerprints (k=${res.query.params.k}, w=${res.query.params.w}); index: ${res.indexSize} records`);
  if (!res.results.length) { console.log('No matching records.'); return; }
  res.results.forEach((r, i) => {
    console.log(`\n${i + 1}. [${r.kind}] ${r.title}`);
    console.log(`   ${[r.journal, r.year, r.language, r.source].filter(Boolean).join(' | ')}`);
    console.log(`   ${r.doi ? 'https://doi.org/' + r.doi : r.url}`);
    console.log(`   shared fingerprints ${r.sharedFingerprints}/${r.queryFingerprints} (query coverage ${(100 * r.queryCoverage).toFixed(0)}%, ${r.part} coverage ${(100 * r.docCoverage).toFixed(0)}%), stem overlap ${(100 * r.stemOverlap).toFixed(0)}%`);
  });
}

main().catch((e) => { console.error(e.stack || String(e)); process.exit(1); });
