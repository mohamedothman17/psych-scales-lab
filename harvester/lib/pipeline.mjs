// Runs one source adapter: normalises records, de-duplicates them against the index, decides on
// full text under the licence rule, computes fingerprints, writes shards and keeps checkpoints.

import { makeRecord, contentHash } from './record.mjs';
import { fulltextDecision, isNonCommercial } from './licence.mjs';
import { fingerprintText } from './fingerprint.mjs';
import { jatsBodyText, jatsLicence, pdfText, htmlText } from './fulltext.mjs';
import { normLicence, isOpenLicence } from './licence.mjs';
import { upsertJournal, setFlag, indexingFor } from './journals.mjs';
import { Checkpoint, jobKey } from './checkpoint.mjs';

const SERVER_SIDE_LANG = new Set(['doaj', 'europepmc', 'openalex', 'pubmed', 'eric']);
const INCREMENTAL = new Set(['doaj', 'europepmc', 'openalex', 'crossref', 'pubmed', 'eric', 's2', 'oai']);

export function newSourceStats(name) {
  return {
    source: name, startedAt: new Date().toISOString(), finishedAt: null, completed: false, stoppedAtMax: false, skipped: null,
    requests: 0, pages: 0, totalAvailable: null,
    records: { seen: 0, new: 0, duplicate: 0, updated: 0, filteredLanguage: 0, minimal: 0, deleted: 0, unparsed: 0 },
    abstracts: 0, byLanguage: {},
    fulltext: { eligible: 0, fingerprinted: 0, stored: 0, skippedLimit: 0, robotsDisallowed: 0, errors: 0, notPermitted: 0, notOa: 0, licenceUnclear: 0, nonCommercial: 0 },
    robotsSkipped: 0, journals: 0, errors: {}, errorSamples: [],
  };
}

function noteError(st, e, url) {
  const t = e.type || 'error';
  st.errors[t] = (st.errors[t] || 0) + 1;
  if (st.errorSamples.length < 8) st.errorSamples.push({ type: t, message: String(e.message || e).slice(0, 300), url: url || e.url || '' });
}

async function fetchFulltext(ctx, ft) {
  if (ft.kind === 'text') return ft.text;
  if (ft.kind === 'jats') {
    const res = await ctx.http.getText(ft.url, { api: true, accept: 'application/xml,text/xml', maxBytes: ctx.maxBytes });
    const lic = normLicence(jatsLicence(res.text));
    if (lic && !isOpenLicence(lic)) { const e = new Error('JATS licence is not an open licence: ' + lic); e.type = 'licence-mismatch'; throw e; }
    return jatsBodyText(res.text);
  }
  if (ft.kind === 'pdf') {
    const res = await ctx.http.getBuffer(ft.url, { accept: 'application/pdf', maxBytes: ctx.maxBytes });
    if (!/pdf/i.test(res.contentType) && res.buffer.subarray(0, 5).toString('latin1') !== '%PDF-') {
      if (/html/i.test(res.contentType)) return htmlText(res.buffer.toString('utf8'));
      const e = new Error('not a PDF: ' + res.contentType); e.type = 'not-pdf'; throw e;
    }
    return pdfText(res.buffer);
  }
  if (ft.kind === 'html') {
    const res = await ctx.http.getText(ft.url, { accept: 'text/html' });
    return htmlText(res.text);
  }
  return '';
}

export async function runSource(p) {
  const { name, adapter, opts, env, http, store, index, registry, log, outDir, dryRun, fresh, site, fp } = p;
  const st = newSourceStats(site ? 'site:' + site.id : name);
  const key = jobKey([name, site && site.id, opts.endpoint, opts.set, opts.query, opts.lang, opts.subject, opts.mode, opts.issn, opts.prefix, opts.doajType]);
  const cp = new Checkpoint(outDir, key, { dryRun, fresh });
  const reqBefore = http.stats.requests;
  const robotsBefore = http.stats.robotsSkipped;
  const max = opts.max || Infinity;
  const maxFulltext = opts.maxFulltext ?? 25;
  let ftCount = 0;
  const ctx = {
    http, opts: { ...opts }, env, log, registry, index, site,
    resume: fresh ? null : cp.resumeState(),
    lastCompleted: cp.get('lastCompleted'),
    maxBytes: opts.maxBytes,
    error: (e, url) => noteError(st, e, url),
  };
  if (ctx.resume) log('  resuming an interrupted run of this job');
  // Incremental runs: without an explicit --from, continue from the last completed run of this job
  // (or the job's startFrom on its first run). An interrupted run resumes from its own saved state.
  if (!ctx.opts.from && !ctx.resume && INCREMENTAL.has(name)) {
    const since = ctx.lastCompleted ? ctx.lastCompleted.slice(0, 10) : opts.startFrom;
    if (since) { ctx.opts.from = since; log(`  incremental from ${since}`); }
  }
  const langs = (opts.lang || '').split(',').filter(Boolean);
  const clientLangFilter = langs.length && !SERVER_SIDE_LANG.has(name);

  const gen = adapter.harvest(ctx);
  try {
    for await (const item of gen) {
      if (item.skippedSource) { st.skipped = item.reason; break; }
      if (item.deleted) { st.records.deleted += 1; continue; }
      if (item.skipped) { st.records.unparsed += 1; continue; }
      if (item.journalOnly) { st.journals += 1; continue; }
      if (item.pageDone) {
        st.pages += 1;
        if (item.total != null) st.totalAvailable = item.total;
        store.flush();
        if (item.state) cp.progress(item.state);
        continue;
      }
      if (!item.record) continue;

      // journal registry and indexing flags
      let j = null;
      // Journals enter the registry by ISSN; title-only entries only from configured journal sites.
      if (item.journal && ((item.journal.issns || []).length || (item.journal.title && item.journal.url))) {
        j = upsertJournal(registry, item.journal, st.source);
        if (j && item.journal.isInDoaj != null && j.doaj?.source !== 'doaj-api') setFlag(j, 'doaj', Boolean(item.journal.isInDoaj), 'openalex', 'OpenAlex source.is_in_doaj');
      }

      const rec = makeRecord({ ...item.record, robotsAllowed: true });
      const idx = indexingFor(registry, rec.issns);
      for (const f of ['doaj', 'scopus', 'wos']) if (rec.indexing[f] == null) rec.indexing[f] = idx[f];

      if (clientLangFilter && !langs.includes(rec.language) && rec.language !== 'mixed') { st.records.filteredLanguage += 1; continue; }

      if (p.forget && (p.forget.ids.has(rec.id) || (rec.doi && p.forget.dois.has(rec.doi)))) { st.records.forgotten = (st.records.forgotten || 0) + 1; continue; }
      if (item.flagOnly && !index.find(rec)) continue;
      st.records.seen += 1;
      if (item.minimal) st.records.minimal += 1;

      // full text under the licence rule
      const existing = index.find(rec);
      const alreadyDone = existing && ['fingerprinted', 'stored'].includes(existing.fulltextStatus);
      if (alreadyDone) rec.fulltextStatus = existing.fulltextStatus;
      else if (item.fulltext) {
        const d = fulltextDecision(rec, item.fulltextPolicy || 'allow');
        if (!d.ok) rec.fulltextStatus = d.status;
        else if (ftCount >= maxFulltext) { rec.fulltextStatus = 'skipped-limit'; st.fulltext.skippedLimit += 1; }
        else {
          st.fulltext.eligible += 1;
          ftCount += 1;
          try {
            const text = await fetchFulltext(ctx, item.fulltext);
            const f = fingerprintText(text, fp);
            if (f.fp.length < 5) { rec.fulltextStatus = 'error'; noteError(st, { type: 'empty-fulltext', message: 'no usable text extracted' }, item.fulltext.url); st.fulltext.errors += 1; }
            else {
              store.writeFingerprints({ id: rec.id, part: 'body', k: fp.k, w: fp.w, n: f.n, fp: f.fp, licence: rec.licence });
              if (p.storeFulltext) { store.writeFulltext({ id: rec.id, licence: rec.licence, url: item.fulltext.url || '', text }); rec.fulltextStatus = 'stored'; st.fulltext.stored += 1; }
              else rec.fulltextStatus = 'fingerprinted';
              st.fulltext.fingerprinted += 1;
              if (isNonCommercial(rec.licence)) st.fulltext.nonCommercial += 1;
            }
          } catch (e) {
            if (e.type === 'robots') { rec.fulltextStatus = 'robots-disallowed'; st.fulltext.robotsDisallowed += 1; }
            else if (['robots-unreachable', 'proxy-blocked', 'host-blocked', 'conn-reset', 'dns', 'conn-refused', 'tls', 'timeout'].includes(e.type)) { rec.fulltextStatus = 'error'; st.fulltext.unreachable = (st.fulltext.unreachable || 0) + 1; }
            else { rec.fulltextStatus = 'error'; st.fulltext.errors += 1; }
            noteError(st, e, item.fulltext.url);
          }
        }
      } else if (rec.fulltextStatus === 'none' && !rec.oa) rec.fulltextStatus = 'not-oa';
      if (rec.fulltextStatus === 'not-permitted') st.fulltext.notPermitted += 1;
      if (rec.fulltextStatus === 'not-oa') st.fulltext.notOa += 1;
      if (rec.fulltextStatus === 'licence-unclear') st.fulltext.licenceUnclear += 1;

      const before = existing ? existing.hash + '|' + existing.fulltextStatus : '';
      const { status, record } = index.upsert(rec);
      if (status !== 'new' && ['fingerprinted', 'stored'].includes(rec.fulltextStatus) && record.fulltextStatus !== rec.fulltextStatus) record.fulltextStatus = rec.fulltextStatus;
      record.hash = contentHash(record);
      const changed = status === 'new' || before !== record.hash + '|' + record.fulltextStatus;
      st.records[status === 'new' ? 'new' : changed ? 'updated' : 'duplicate'] += 1;
      if (record.abstract) st.abstracts += 1;
      st.byLanguage[record.language] = (st.byLanguage[record.language] || 0) + 1;

      if (changed) {
        if (record.abstract && (status === 'new' || !existing || existing.abstract !== record.abstract)) {
          const f = fingerprintText(record.abstract, fp);
          if (f.fp.length) store.writeFingerprints({ id: record.id, part: 'abstract', k: fp.k, w: fp.w, n: f.n, fp: f.fp });
        }
        store.writeRecord(record);
      }
      if (st.records.seen >= max) { st.stoppedAtMax = true; break; }
    }
    const nothingButErrors = st.records.seen === 0 && st.journals === 0 && Object.keys(st.errors).length > 0;
    if (!st.stoppedAtMax && !st.skipped && !nothingButErrors && !Object.keys(st.errors).some((t) => ['quota'].includes(t))) {
      st.completed = true;
      cp.complete(st.startedAt);
    }
  } catch (e) {
    noteError(st, e);
    log(`  stopped: ${e.type || 'error'}: ${e.message}`);
  } finally {
    try { await gen.return?.(); } catch {}
    store.flush();
    st.requests = http.stats.requests - reqBefore;
    st.robotsSkipped = http.stats.robotsSkipped - robotsBefore;
    st.finishedAt = new Date().toISOString();
  }
  return st;
}
