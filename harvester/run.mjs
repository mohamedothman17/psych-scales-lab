#!/usr/bin/env node
// OSMO harvester command line.
//
//   node harvester/run.mjs --source doaj --query "psychology" --lang ar --max 200
//   node harvester/run.mjs --source oai --endpoint https://oaipmh.arxiv.org/oai --set q-bio:q-bio:NC --from 2025-01-01
//   node harvester/run.mjs --site harvester/sites/example-ojs.json
//   node harvester/run.mjs --plan harvester/sources.json            (all enabled jobs)
//   node harvester/run.mjs --source scopus-list --file scopus_sources.csv
//   add --dry-run to fetch and report without writing anything.
// See harvester/README.md for every option.

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));

// Behind an HTTPS proxy, Node's fetch needs NODE_USE_ENV_PROXY=1 (Node 22.21+ / 24.5+). Re-run once with it.
function ensureProxy() {
  const [maj, min] = process.versions.node.split('.').map(Number);
  const supports = maj > 24 || (maj === 24 && min >= 5) || (maj === 22 && min >= 21) || maj === 23;
  if ((process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY && supports) {
    const r = spawnSync(process.execPath, ['--no-warnings', ...process.argv.slice(1)], { stdio: 'inherit', env: { ...process.env, NODE_USE_ENV_PROXY: '1' } });
    process.exit(r.status == null ? 1 : r.status);
  }
}

const OPTIONS = {
  source: { type: 'string' }, site: { type: 'string' }, plan: { type: 'string' }, job: { type: 'string', multiple: true },
  query: { type: 'string' }, lang: { type: 'string' }, subject: { type: 'string' }, max: { type: 'string' },
  'max-fulltext': { type: 'string' }, endpoint: { type: 'string' }, set: { type: 'string' }, from: { type: 'string' },
  until: { type: 'string' }, format: { type: 'string' }, 'list-sets': { type: 'boolean' }, identify: { type: 'boolean' },
  mode: { type: 'string' }, issn: { type: 'string' }, prefix: { type: 'string' }, 'doaj-type': { type: 'string' },
  'oa-only': { type: 'boolean' }, 'dry-run': { type: 'boolean' }, out: { type: 'string' }, journals: { type: 'string' },
  fresh: { type: 'boolean' }, 'store-fulltext': { type: 'boolean' }, 'fp-k': { type: 'string' }, 'fp-w': { type: 'string' },
  'rate-ms': { type: 'string' }, 'timeout-ms': { type: 'string' }, 'max-bytes': { type: 'string' }, file: { type: 'string' },
  'summary-md': { type: 'string' }, force: { type: 'boolean' }, quiet: { type: 'boolean' }, help: { type: 'boolean' },
  'since-year': { type: 'string' }, licence: { type: 'string' }, forget: { type: 'string', multiple: true }, reason: { type: 'string' },
};

const HELP = `OSMO harvester
  --source <doaj|oai|europepmc|openalex|crossref|scopus|wos|s2|pubmed|eric|scopus-list>
  --site <sites/x.json>   --plan <sources.json> [--job name ...]
  --query Q  --lang ar|en  --subject psychology,education  --max N  --max-fulltext N  --from YYYY-MM-DD
  OAI: --endpoint URL --set SPEC --format PREFIX --until DATE --identify --list-sets
  DOAJ: --doaj-type articles|journals   Crossref: --issn X --prefix 10.21608   Scopus/WoS: --mode serials|dois|search|journals
  --forget <id|DOI> [--reason text]   remove a record now and block it from future harvests
  --dry-run  --fresh (ignore checkpoints)  --out DIR  --journals FILE  --store-fulltext (keep OA body text; off by default)
  --fp-k 5 --fp-w 4  --rate-ms 3000  --timeout-ms 30000  --max-bytes 20000000  --summary-md FILE  --force (run a disabled site)`;

async function main() {
  ensureProxy();
  const { values: a } = parseArgs({ options: OPTIONS, allowPositionals: false, strict: true });
  if (a.help || (!a.source && !a.site && !a.plan && !a.forget)) { console.log(HELP); return; }

  const { createHttp } = await import('./lib/http.mjs');
  const { RateLimiter } = await import('./lib/ratelimit.mjs');
  const { Store, loadRecords, writeManifest, runId, loadForgetList, saveForgetList } = await import('./lib/store.mjs');
  const { DedupIndex } = await import('./lib/dedup.mjs');
  const { loadRegistry, saveRegistry, parseScopusList, applyScopusList } = await import('./lib/journals.mjs');
  const { runSource } = await import('./lib/pipeline.mjs');
  const { textReport, markdownReport } = await import('./lib/report.mjs');
  const { DEFAULT_FP, FP_SCHEME } = await import('./lib/fingerprint.mjs');
  const { ADAPTERS } = await import('./adapters/index.mjs');
  const { loadSiteConfig } = await import('./adapters/site.mjs');

  const outDir = path.resolve(a.out || path.join(HERE, 'out'));
  const registryFile = path.resolve(a.journals || path.join(HERE, 'journals.json'));
  const dryRun = Boolean(a['dry-run']);
  const log = a.quiet ? () => {} : (...m) => console.log(...m);
  const registry = loadRegistry(registryFile);

  // Remove records on request (an author, a journal or the owner asks): tombstones + a block list.
  if (a.forget) {
    const { normDoi } = await import('./lib/record.mjs');
    const recs = await loadRecords(outDir);
    const forget = loadForgetList(outDir);
    const store = new Store(outDir, { run: runId(), dryRun });
    let n = 0;
    for (const key of a.forget) {
      const doi = normDoi(key);
      for (const r of recs.values()) {
        if (r.id !== key && !(doi && r.doi === doi)) continue;
        store.writeRecord({ id: r.id, deleted: true, harvestedAt: new Date().toISOString() });
        for (const part of ['abstract', 'body']) store.writeFingerprints({ id: r.id, part, fp: [] });
        forget.ids.add(r.id);
        if (r.doi) forget.dois.add(r.doi);
        n += 1;
      }
      if (doi) forget.dois.add(doi);
      forget.entries.push({ key, at: new Date().toISOString(), reason: a.reason || '' });
    }
    store.flush();
    if (!dryRun) { saveForgetList(outDir, forget); await writeManifest(outDir, { fpParams: { k: Number(a['fp-k'] || 5), w: Number(a['fp-w'] || 4) }, scheme: 'osmo-wkgram-sha256-64' }); }
    log(`Forgot ${n} record(s); their ids and DOIs will not be harvested again.`);
    return;
  }

  if (a.source === 'scopus-list') {
    if (!a.file) throw new Error('--source scopus-list needs --file <Scopus source list exported as CSV>');
    const list = parseScopusList(fs.readFileSync(a.file, 'utf8'));
    const res = applyScopusList(registry, list, { sourceName: 'scopus-source-list:' + path.basename(a.file) });
    log(`Scopus list: ${list.size} ISSNs; registry journals flagged indexed ${res.flagged}, inactive ${res.inactive}, not listed ${res.absent}`);
    if (!dryRun) {
      fs.mkdirSync(path.join(outDir, 'lists'), { recursive: true });
      fs.writeFileSync(path.join(outDir, 'lists', 'scopus-issns.json'), JSON.stringify({ file: path.basename(a.file), imported: new Date().toISOString(), issns: Object.fromEntries(list) }));
      saveRegistry(registryFile, registry);
    }
    return;
  }

  let plan = null;
  let jobs = [];
  if (a.plan) {
    plan = JSON.parse(fs.readFileSync(a.plan, 'utf8'));
    const pick = a.job && a.job.length ? new Set(a.job) : null;
    jobs = (plan.jobs || []).filter((j) => (pick ? pick.has(j.name) : j.enabled !== false));
  } else {
    jobs = [{ name: a.site ? 'site' : a.source, source: a.site ? 'site' : a.source, site: a.site }];
  }
  const cli = {
    query: a.query, lang: a.lang, subject: a.subject, endpoint: a.endpoint, set: a.set, from: a.from, until: a.until,
    format: a.format, mode: a.mode, issn: a.issn, prefix: a.prefix, doajType: a['doaj-type'], oaOnly: a['oa-only'],
    force: a.force, sinceYear: a['since-year'], licence: a.licence,
    max: a.max ? Number(a.max) : undefined, maxFulltext: a['max-fulltext'] != null ? Number(a['max-fulltext']) : undefined,
  };
  const defaults = plan?.defaults || {};
  const fp = { k: Number(a['fp-k'] || defaults.fpK || DEFAULT_FP.k), w: Number(a['fp-w'] || defaults.fpW || DEFAULT_FP.w) };
  const limiter = new RateLimiter({ defaultIntervalMs: Number(a['rate-ms'] || defaults.rateMs || 3000), hostIntervals: plan?.hostIntervalsMs || {} });
  const http = createHttp({
    limiter,
    timeoutMs: Number(a['timeout-ms'] || defaults.timeoutMs || 30000),
    maxBytes: Number(a['max-bytes'] || defaults.maxBytes || 20 * 1024 * 1024),
    log,
  });

  // OAI utility verbs
  if (a.identify || a['list-sets']) {
    const oai = await import('./adapters/oai.mjs');
    const ctx = { http, log, opts: {} };
    if (a.identify) console.log(JSON.stringify(await oai.identify(ctx, a.endpoint), null, 2));
    if (a['list-sets']) for await (const s of oai.listSets(ctx, a.endpoint)) console.log(`${s.setSpec}\t${s.setName}`);
    return;
  }

  const run = runId();
  const index = new DedupIndex();
  const existing = await loadRecords(outDir);
  for (const r of existing.values()) index.add(r);
  if (existing.size) log(`Index: ${existing.size} existing records loaded from ${outDir}`);
  const store = new Store(outDir, { run, dryRun });
  const forgetList = loadForgetList(outDir);
  const allStats = [];
  const env = process.env;

  for (const job of jobs) {
    const source = job.source || (job.site ? 'site' : '');
    const adapter = ADAPTERS[source];
    if (!adapter) { console.error(`unknown source: ${source}`); continue; }
    const jobOpts = { ...defaults.options, ...job, ...Object.fromEntries(Object.entries(cli).filter(([, v]) => v !== undefined)) };
    if (jobOpts.max == null) jobOpts.max = defaults.max;
    if (jobOpts.maxFulltext == null) jobOpts.maxFulltext = defaults.maxFulltext;
    let site = null;
    if (source === 'site') {
      const file = path.resolve(job.site && !a.plan ? job.site : path.join(HERE, job.site));
      site = loadSiteConfig(fs.existsSync(file) ? file : path.resolve(job.site));
    }
    log(`\n== ${job.name || source}${site ? ' (' + site.id + ')' : ''}${dryRun ? ' [dry run]' : ''}`);
    const st = await runSource({
      name: source, adapter, opts: jobOpts, env, http, store, index, registry, log, outDir, dryRun,
      fresh: Boolean(a.fresh), site, fp, storeFulltext: Boolean(a['store-fulltext'] || defaults.storeFulltext), forget: forgetList,
    });
    st.job = job.name || source;
    allStats.push(st);
  }

  let manifest = null;
  if (!dryRun) {
    saveRegistry(registryFile, registry);
    manifest = await writeManifest(outDir, {
      fpParams: fp, scheme: FP_SCHEME, minimiseFulltext: !(a['store-fulltext'] || defaults.storeFulltext),
      lastRun: { run, at: new Date().toISOString(), jobs: allStats.map((s) => ({ job: s.job, source: s.source, seen: s.records.seen, new: s.records.new, completed: s.completed })) },
    });
    fs.mkdirSync(path.join(outDir, 'reports'), { recursive: true });
    fs.writeFileSync(path.join(outDir, 'reports', `report-${run}.json`), JSON.stringify({ run, stats: allStats, http: { requests: http.stats.requests, bytes: http.stats.bytes, byHost: http.stats.byHost, blockedHosts: Object.fromEntries(http.blockedHosts) } }, null, 2));
  }
  console.log(textReport(allStats, { dryRun, manifest }));
  if (http.blockedHosts.size) console.log('\nHosts not used further in this run: ' + [...http.blockedHosts].map(([h, r]) => `${h} (${r})`).join('; '));
  if (a['summary-md']) fs.appendFileSync(a['summary-md'], markdownReport(allStats, { manifest }));
}

main().catch((e) => { console.error(e.stack || String(e)); process.exit(1); });
