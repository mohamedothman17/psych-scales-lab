// End-of-run report: plain text for the terminal and Markdown for the GitHub Actions summary.

function pct(n, d) { return d ? Math.round((100 * n) / d) + '%' : '-'; }

export function summarise(stats) {
  const t = { requests: 0, seen: 0, new: 0, duplicate: 0, updated: 0, abstracts: 0, ar: 0, mixed: 0, fulltext: 0, robots: 0, errors: {} };
  for (const s of stats) {
    t.requests += s.requests;
    t.seen += s.records.seen;
    t.new += s.records.new;
    t.duplicate += s.records.duplicate;
    t.updated += s.records.updated;
    t.abstracts += s.abstracts;
    t.ar += s.byLanguage.ar || 0;
    t.mixed += s.byLanguage.mixed || 0;
    t.fulltext += s.fulltext.fingerprinted;
    t.robots += s.robotsSkipped;
    for (const [k, v] of Object.entries(s.errors)) t.errors[k] = (t.errors[k] || 0) + v;
  }
  return t;
}

const label = (s) => (s.job && s.job !== s.source && !s.source.startsWith('site:') ? `${s.job} (${s.source})` : s.source);

function errStr(e) { const k = Object.entries(e); return k.length ? k.map(([a, b]) => `${a}:${b}`).join(' ') : '-'; }

export function textReport(stats, { dryRun = false, manifest = null } = {}) {
  const rows = [['source', 'req', 'seen', 'new', 'dup', 'upd', 'abstr', 'arabic', 'OA-FT', 'robots', 'status', 'errors']];
  for (const s of stats) {
    const status = s.skipped ? 'skipped' : s.completed ? 'complete' : s.stoppedAtMax ? 'at --max' : 'stopped';
    rows.push([label(s), s.requests, s.records.seen, s.records.new, s.records.duplicate, s.records.updated, pct(s.abstracts, s.records.seen),
      pct((s.byLanguage.ar || 0), s.records.seen), s.fulltext.fingerprinted, s.robotsSkipped, status, errStr(s.errors)].map(String));
  }
  const t = summarise(stats);
  rows.push(['TOTAL', t.requests, t.seen, t.new, t.duplicate, t.updated, pct(t.abstracts, t.seen), pct(t.ar, t.seen), t.fulltext, t.robots, '', errStr(t.errors)].map(String));
  const w = rows[0].map((_, i) => Math.max(...rows.map((r) => r[i].length)));
  const lines = rows.map((r) => r.map((c, i) => c.padEnd(w[i])).join('  '));
  lines.splice(1, 0, w.map((n) => '-'.repeat(n)).join('  '));
  const out = ['', dryRun ? 'Harvest report (dry run: nothing written)' : 'Harvest report', ...lines];
  for (const s of stats) {
    const notes = [];
    if (s.skipped) notes.push('skipped: ' + s.skipped);
    if (s.totalAvailable != null) notes.push(`available at source: ${s.totalAvailable}`);
    if (s.records.mixed) notes.push(`mixed-language: ${s.byLanguage.mixed}`);
    const f = s.fulltext;
    const ft = [['eligible', f.eligible], ['fingerprinted', f.fingerprinted], ['stored', f.stored], ['limit', f.skippedLimit], ['robots', f.robotsDisallowed], ['host-unreachable', f.unreachable || 0], ['errors', f.errors], ['not-permitted', f.notPermitted], ['not-OA', f.notOa], ['licence-unclear', f.licenceUnclear], ['NC-licence', f.nonCommercial]].filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join(', ');
    if (ft) notes.push('full text: ' + ft);
    const langs = Object.entries(s.byLanguage).map(([k, v]) => `${k} ${v}`).join(', ');
    if (langs) notes.push('languages: ' + langs);
    if (s.records.filteredLanguage) notes.push(`dropped by language filter: ${s.records.filteredLanguage}`);
    if (s.records.deleted) notes.push(`deleted upstream: ${s.records.deleted}`);
    if (s.journals) notes.push(`journals checked/registered: ${s.journals}`);
    for (const e of s.errorSamples.slice(0, 3)) notes.push(`${e.type}: ${e.message}`);
    if (notes.length) out.push('', `  ${label(s)}`, ...notes.map((n) => '    ' + n));
  }
  if (manifest) out.push('', `Index now holds ${manifest.counts.records} records (${manifest.counts.abstracts} with abstracts, ${manifest.counts.bodyFingerprintSets} OA full texts fingerprinted); by language: ${Object.entries(manifest.counts.byLanguage).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  return out.join('\n');
}

export function markdownReport(stats, { manifest = null } = {}) {
  const head = '| source | requests | seen | new | duplicate | updated | abstracts | Arabic | OA full texts | robots-skipped | status | errors |\n|---|---|---|---|---|---|---|---|---|---|---|---|';
  const rows = stats.map((s) => `| ${label(s)} | ${s.requests} | ${s.records.seen} | ${s.records.new} | ${s.records.duplicate} | ${s.records.updated} | ${pct(s.abstracts, s.records.seen)} | ${pct(s.byLanguage.ar || 0, s.records.seen)} | ${s.fulltext.fingerprinted} | ${s.robotsSkipped} | ${s.skipped ? 'skipped: ' + s.skipped : s.completed ? 'complete' : s.stoppedAtMax ? 'at max' : 'stopped'} | ${errStr(s.errors)} |`);
  const tail = manifest ? `\n\nIndex: ${manifest.counts.records} records, ${manifest.counts.abstracts} with abstracts, ${manifest.counts.bodyFingerprintSets} OA full texts fingerprinted.` : '';
  return '## Harvest report\n\n' + head + '\n' + rows.join('\n') + tail + '\n';
}
