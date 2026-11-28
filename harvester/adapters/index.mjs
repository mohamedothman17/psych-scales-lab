// Registry of source adapters. Each adapter exports `info` and an async generator `harvest(ctx)`.
import * as oai from './oai.mjs';
import * as doaj from './doaj.mjs';
import * as europepmc from './europepmc.mjs';
import * as openalex from './openalex.mjs';
import * as crossref from './crossref.mjs';
import * as scopus from './scopus.mjs';
import * as wos from './wos.mjs';
import * as s2 from './semanticscholar.mjs';
import * as pubmed from './pubmed.mjs';
import * as eric from './eric.mjs';
import * as site from './site.mjs';

export const ADAPTERS = { oai, doaj, europepmc, openalex, crossref, scopus, wos, s2, pubmed, eric, site };
