// Generic OAI-PMH 2.0 harvester (OJS journals, DSpace and other repositories, arXiv).
// Identify -> ListMetadataFormats -> ListRecords with resumptionToken paging; incremental by `from`.
// Metadata formats: JATS (OJS), arXiv, MARCXML and oai_dc, in that order of preference when offered.

import { parseXml, arr, txt, attr, findAll, first } from '../lib/xml.mjs';
import { HarvestError } from '../lib/http.mjs';
import { findIssns, normDoi } from '../lib/record.mjs';
import { isOpenLicence, normLicence } from '../lib/licence.mjs';

export const info = { name: 'oai', label: 'OAI-PMH', needs: [] };

const FORMAT_PREFERENCE = ['jats', 'oai_jats', 'arXiv', 'marcxml', 'marc21', 'MARC21slim', 'oai_dc'];

export function oaiUrl(endpoint, params) {
  const u = new URL(endpoint);
  for (const [k, v] of Object.entries(params)) if (v) u.searchParams.set(k, v);
  return u.href;
}

export function parseOai(text) {
  const doc = parseXml(text);
  const root = doc['OAI-PMH'];
  if (!root) throw new HarvestError('bad-oai', 'response is not OAI-PMH XML');
  const errors = arr(root.error).map((e) => ({ code: attr(e, 'code'), message: txt(e) }));
  return { root, errors, responseDate: txt(root.responseDate) };
}

async function oaiRequest(ctx, endpoint, params) {
  const res = await ctx.http.getText(oaiUrl(endpoint, params), { accept: 'text/xml,application/xml' });
  return parseOai(res.text);
}

export async function identify(ctx, endpoint) {
  const { root, errors } = await oaiRequest(ctx, endpoint, { verb: 'Identify' });
  if (errors.length) throw new HarvestError('oai-error', errors.map((e) => e.code + ': ' + e.message).join('; '));
  const id = root.Identify || {};
  const descText = txt(id.description);
  return {
    repositoryName: txt(id.repositoryName),
    baseURL: txt(id.baseURL),
    granularity: txt(id.granularity) || 'YYYY-MM-DD',
    earliestDatestamp: txt(id.earliestDatestamp),
    deletedRecord: txt(id.deletedRecord),
    adminEmail: '',
    // Repository-declared data policy, e.g. arXiv: "Full-content harvesting not permitted".
    fulltextForbidden: /full[- ]?(content|text)[^.]{0,40}not permitted|not permitted[^.]{0,40}full/i.test(descText),
    policyText: descText.slice(0, 600),
  };
}

export async function listMetadataFormats(ctx, endpoint) {
  const { root, errors } = await oaiRequest(ctx, endpoint, { verb: 'ListMetadataFormats' });
  if (errors.length) throw new HarvestError('oai-error', errors.map((e) => e.code).join('; '));
  return arr(root.ListMetadataFormats?.metadataFormat).map((f) => txt(f.metadataPrefix));
}

export async function* listSets(ctx, endpoint) {
  let token = '';
  for (let page = 0; page < 50; page++) {
    const { root, errors } = await oaiRequest(ctx, endpoint, token ? { verb: 'ListSets', resumptionToken: token } : { verb: 'ListSets' });
    if (errors.length) { if (errors[0].code === 'noSetHierarchy') return; throw new HarvestError('oai-error', errors[0].code); }
    for (const s of arr(root.ListSets?.set)) yield { setSpec: txt(s.setSpec), setName: txt(s.setName) };
    token = txt(root.ListSets?.resumptionToken);
    if (!token) return;
  }
}

export function chooseFormat(offered, wanted) {
  if (wanted) {
    if (offered.length && !offered.includes(wanted)) throw new HarvestError('oai-error', `format ${wanted} not offered (offered: ${offered.join(', ')})`);
    return wanted;
  }
  for (const f of FORMAT_PREFERENCE) if (offered.includes(f)) return f;
  return 'oai_dc';
}

function dateForGranularity(d, granularity) {
  if (!d) return '';
  const s = String(d);
  return /hh:mm:ss/i.test(granularity || '') ? (s.length === 10 ? s + 'T00:00:00Z' : s) : s.slice(0, 10);
}

// ---------- metadata mappers ----------

const isDoi = (s) => /(^|doi\.org\/|doi:\s*)10\.\d{4,9}\//i.test(s);
const isUrl = (s) => /^https?:\/\//i.test(s);
const pdfLike = (s) => /\.pdf(\?|$)|\/download\/|bitstream\/.+\.pdf/i.test(s);

function ojsDownload(u) {
  // OJS galley view URL /article/view/<article>/<galley> -> /article/download/<article>/<galley>
  return /\/article\/view\/\d+\/\d+/.test(u) ? u.replace('/article/view/', '/article/download/') : u;
}

export function mapOaiDc(dc) {
  const T = (k) => arr(dc[k]).map(txt).map((s) => s.trim()).filter(Boolean);
  const ids = T('identifier');
  const rel = T('relation');
  const src = T('source');
  const rights = T('rights');
  const descs = [...new Set(T('description'))];
  const doiStr = [...ids, ...rel].find(isDoi) || '';
  const landing = ids.find((x) => isUrl(x) && !isDoi(x)) || (doiStr ? 'https://doi.org/' + normDoi(doiStr) : '');
  const pdf = [...rel, ...ids].filter(isUrl).find((x) => pdfLike(x) || /\/article\/view\/\d+\/\d+/.test(x)) || '';
  const licence = rights.find((x) => /creativecommons|\bcc[- ]?by|\bcc0|licen[cs]e|public domain/i.test(x)) || rights[0] || '';
  const dates = T('date');
  return {
    title: T('title')[0] || '',
    authors: T('creator').map((name) => ({ name })),
    abstract: descs.join('\n\n'),
    doi: doiStr,
    date: dates.find((d) => /^\d{4}-\d{2}-\d{2}/.test(d)) || dates[0] || '',
    journal: (src.find((s) => !/^\d{4}-\d{3}[\dXx]$/.test(s)) || '').split(';')[0].trim(),
    issns: findIssns(src, ids),
    languageDeclared: T('language')[0] || '',
    keywords: T('subject').flatMap((s) => s.split(/\s*[;؛،]\s*/)),
    url: landing,
    pdfUrl: pdf ? ojsDownload(pdf) : '',
    licence,
    type: T('type').join(' '),
  };
}

function jatsName(c) {
  const n = c.name || first(c, 'name');
  if (n) {
    const given = txt(n['given-names']);
    const sur = txt(n.surname);
    return [given, sur].filter(Boolean).join(' ');
  }
  return txt(c['string-name']) || txt(c.collab);
}

export function mapJats(article) {
  const front = article.front || {};
  const jm = front['journal-meta'] || {};
  const am = front['article-meta'] || {};
  const affById = new Map();
  for (const a of [...findAll(am, 'aff'), ...findAll(front, 'aff')]) {
    const id = attr(a, 'id');
    const text = txt(Object.fromEntries(Object.entries(typeof a === 'object' ? a : { '#text': a }).filter(([k]) => k !== 'label')));
    if (id && !affById.has(id)) affById.set(id, text);
  }
  const authors = [];
  for (const cg of arr(am['contrib-group'])) {
    for (const c of arr(cg.contrib)) {
      if (attr(c, 'contrib-type') && attr(c, 'contrib-type') !== 'author') continue;
      const name = jatsName(c);
      if (!name) continue;
      const affs = [];
      for (const x of arr(c.xref)) if (attr(x, 'ref-type') === 'aff' && affById.has(attr(x, 'rid'))) affs.push(affById.get(attr(x, 'rid')));
      for (const a of arr(c.aff)) affs.push(txt(a));
      authors.push({ name, affiliation: affs.join('; ') });
    }
  }
  const ids = arr(am['article-id']);
  const doi = txt(ids.find((i) => attr(i, 'pub-id-type') === 'doi'));
  const pd = arr(am['pub-date']).sort((a, b) => (attr(a, 'pub-type') === 'epub' || attr(a, 'date-type') === 'pub' ? -1 : 0) - (attr(b, 'pub-type') === 'epub' || attr(b, 'date-type') === 'pub' ? -1 : 0))[0];
  const date = pd ? [txt(pd.year), txt(pd.month).padStart(2, '0'), txt(pd.day).padStart(2, '0')].filter((x) => x && x !== '00').join('-') : '';
  const lic = first(am, 'license');
  const selfUris = arr(am['self-uri']);
  const pdf = selfUris.find((s) => /pdf/i.test(attr(s, 'content-type')) || pdfLike(attr(s, 'href')));
  const landing = selfUris.find((s) => !pdf || s !== pdf);
  return {
    title: txt(am['title-group']?.['article-title']),
    authors,
    abstract: findAll(am, 'abstract').map(txt).join('\n\n') || findAll(am, 'trans-abstract').map(txt).join('\n\n'),
    doi,
    date,
    journal: txt(jm['journal-title-group']?.['journal-title'] || jm['journal-title']),
    issns: findIssns(arr(jm.issn).map(txt)),
    publisher: txt(jm.publisher?.['publisher-name']),
    languageDeclared: attr(article, 'lang'),
    keywords: findAll(am, 'kwd').map(txt),
    url: landing ? attr(landing, 'href') : '',
    pdfUrl: pdf ? attr(pdf, 'href') : '',
    licence: lic ? attr(lic, 'href') || txt(lic) : '',
  };
}

export function mapMarc(rec) {
  const fields = arr(rec.datafield);
  const sub = (tag, code) => fields.filter((f) => attr(f, 'tag') === tag).flatMap((f) => arr(f.subfield).filter((s) => attr(s, 'code') === code).map(txt));
  const authors = [];
  for (const f of fields.filter((f) => ['100', '700'].includes(attr(f, 'tag')))) {
    const subs = arr(f.subfield);
    const name = txt(subs.find((s) => attr(s, 'code') === 'a')).replace(/[,.]$/, '');
    const aff = txt(subs.find((s) => attr(s, 'code') === 'u'));
    if (name) authors.push({ name, affiliation: aff });
  }
  const doi = fields.filter((f) => attr(f, 'tag') === '024' && /doi/i.test(txt(arr(f.subfield).find((s) => attr(s, 'code') === '2')))).map((f) => txt(arr(f.subfield).find((s) => attr(s, 'code') === 'a')))[0]
    || sub('856', 'u').find(isDoi) || '';
  const urls = sub('856', 'u');
  return {
    title: [sub('245', 'a')[0], sub('245', 'b')[0]].filter(Boolean).join(' ').replace(/\s*[/:]\s*$/, ''),
    authors,
    abstract: sub('520', 'a').join('\n\n'),
    doi,
    date: sub('264', 'c')[0] || sub('260', 'c')[0] || '',
    journal: sub('773', 't')[0] || '',
    issns: findIssns(sub('022', 'a'), sub('773', 'x')),
    languageDeclared: sub('041', 'a')[0] || '',
    keywords: [...sub('650', 'a'), ...sub('653', 'a')],
    url: urls.find((u) => !pdfLike(u)) || urls[0] || '',
    pdfUrl: urls.find(pdfLike) || '',
    licence: sub('540', 'u')[0] || sub('540', 'a')[0] || sub('506', 'a')[0] || '',
  };
}

export function mapArxiv(a) {
  const authors = arr(a.authors?.author).map((x) => ({
    name: [txt(x.forenames), txt(x.keyname), txt(x.suffix)].filter(Boolean).join(' '),
    affiliation: arr(x.affiliation).map(txt).join('; '),
  }));
  const id = txt(a.id);
  return {
    title: txt(a.title),
    authors,
    abstract: txt(a.abstract),
    doi: txt(a.doi),
    date: txt(a.created) || txt(a.updated),
    journal: txt(a['journal-ref']) ? 'arXiv (' + txt(a['journal-ref']).slice(0, 120) + ')' : 'arXiv',
    issns: [],
    languageDeclared: 'en',
    keywords: txt(a.categories).split(/\s+/).filter(Boolean),
    url: id ? 'https://arxiv.org/abs/' + id : '',
    pdfUrl: id ? 'https://arxiv.org/pdf/' + id : '',
    licence: txt(a.license),
  };
}

export function mapMetadata(format, metadata) {
  if (!metadata || typeof metadata !== 'object') return null;
  if (format === 'oai_dc') return metadata.dc ? mapOaiDc(metadata.dc) : null;
  if (format === 'arXiv') return metadata.arXiv ? mapArxiv(metadata.arXiv) : null;
  if (/jats/i.test(format)) return metadata.article ? mapJats(metadata.article) : null;
  if (/marc/i.test(format)) return metadata.record ? mapMarc(metadata.record) : null;
  const key = Object.keys(metadata).find((k) => !k.startsWith('@_'));
  return key === 'dc' ? mapOaiDc(metadata.dc) : null;
}

// ---------- harvest ----------

export async function* harvest(ctx) {
  const o = ctx.opts;
  const endpoint = o.endpoint;
  if (!endpoint) throw new HarvestError('config', 'OAI-PMH needs --endpoint <url>');
  const host = new URL(endpoint).host;
  const ident = await identify(ctx, endpoint);
  ctx.log(`  repository: ${ident.repositoryName || '?'} (granularity ${ident.granularity}, earliest ${ident.earliestDatestamp || '?'})`);
  const forbidFulltext = ident.fulltextForbidden || /(^|\.)arxiv\.org$/.test(host) || o.metadataOnly;
  if (forbidFulltext) ctx.log('  full text: not collected (repository terms: metadata harvesting only)');
  let offered = [];
  try { offered = await listMetadataFormats(ctx, endpoint); } catch (e) { ctx.log('  ListMetadataFormats failed, using oai_dc: ' + e.message); }
  const format = chooseFormat(offered, o.format);
  ctx.log(`  metadata format: ${format}${offered.length ? ' (offered: ' + offered.join(', ') + ')' : ''}`);

  const resume = ctx.resume;
  let from = o.from || (resume && resume.from) || (ctx.lastCompleted ? ctx.lastCompleted.slice(0, 10) : '');
  let token = resume && resume.format === format && resume.set === (o.set || '') ? resume.token : '';
  let lastDatestamp = (resume && resume.lastDatestamp) || '';
  if (token) ctx.log('  resuming from saved resumptionToken');
  else if (from) ctx.log(`  incremental from ${from}`);

  for (let page = 0; page < 100000; page++) {
    const params = token
      ? { verb: 'ListRecords', resumptionToken: token }
      : { verb: 'ListRecords', metadataPrefix: format, set: o.set || '', from: dateForGranularity(from, ident.granularity), until: dateForGranularity(o.until, ident.granularity) };
    const { root, errors } = await oaiRequest(ctx, endpoint, params);
    if (errors.length) {
      const code = errors[0].code;
      if (code === 'noRecordsMatch') { ctx.log('  no records match'); return; }
      if (code === 'badResumptionToken' && token) {
        ctx.log('  resumptionToken expired; restarting from the last datestamp seen');
        token = '';
        from = lastDatestamp ? lastDatestamp.slice(0, 10) : from;
        continue;
      }
      throw new HarvestError('oai-error', `${code}: ${errors[0].message}`);
    }
    const lr = root.ListRecords || {};
    for (const rec of arr(lr.record)) {
      const header = rec.header || {};
      const identifier = txt(header.identifier);
      const datestamp = txt(header.datestamp);
      if (datestamp > lastDatestamp) lastDatestamp = datestamp;
      if (attr(header, 'status') === 'deleted') { yield { deleted: identifier }; continue; }
      const m = mapMetadata(format, rec.metadata);
      if (!m) { yield { skipped: identifier, reason: 'unparsed-metadata' }; continue; }
      const licence = m.licence ? normLicence(m.licence) : (o.licence ? normLicence(o.licence) : '');
      const oa = isOpenLicence(licence) || Boolean(o.oa);
      const fulltext = forbidFulltext ? null : m.pdfUrl ? { kind: 'pdf', url: m.pdfUrl } : null;
      yield {
        record: {
          ...m,
          source: o.sourceLabel || (host.includes('arxiv.org') ? 'arxiv' : 'oai:' + host),
          sourceId: identifier,
          licence: m.licence || o.licence || '',
          oa,
          fulltextStatus: forbidFulltext ? 'not-permitted' : undefined,
        },
        fulltext,
        fulltextPolicy: forbidFulltext ? 'metadata-only' : 'allow',
        journal: m.journal || m.issns.length ? { title: m.journal, issns: m.issns, publisher: m.publisher || '', languages: m.languageDeclared ? [m.languageDeclared] : [] } : null,
        sets: arr(header.setSpec).map(txt),
      };
    }
    const rt = lr.resumptionToken;
    token = txt(rt);
    const size = attr(rt, 'completeListSize');
    yield { pageDone: true, state: { token, format, set: o.set || '', from, lastDatestamp }, total: size ? Number(size) : null };
    if (!token) return;
  }
}
