# OSOM harvester

A small Node program that builds OSOM's private index of scholarly content: metadata and abstracts
from open sources, full text only for open-access items under an open licence, and winnowing
fingerprints for the originality engine (`/home/user/mock/design/osmo-originality-design.md`,
layer L1/L5) and for the literature and «جديد العلم» features.

The Arabic section for the owner is at the end: [بالعربي](#بالعربي-لصاحب-المنصة).

## Rules the code enforces

- **Public and lawful only.** Official APIs and OAI-PMH endpoints, and article pages that anyone can
  open. No logins, no paywalls, no captcha or challenge solving, no shadow libraries (Sci-Hub,
  LibGen, Anna's Archive), no scraping of Scopus or Web of Science websites.
- **Full text only under an open licence.** A record's full text is fetched and processed only when
  it is open access *and* its licence is Creative Commons, CC0 or public domain (`lib/licence.mjs`).
  "Free to read" is not enough (ERIC PDFs stay links). Sources whose terms forbid full-content
  harvesting are metadata only (arXiv says so in its OAI-PMH `Identify` response). NC licences are
  counted separately in the report so they can be filtered if OSOM's use ever becomes commercial.
- **Minimisation.** By default full text is turned into fingerprints and thrown away; only
  `--store-fulltext` keeps body text. Personal data stops at author names and affiliations as
  printed in the scholarly record: e-mail addresses, phone numbers and ORCID URLs inside those
  strings are removed. `--forget <id|DOI>` removes a record and blocks it from future harvests.
- **robots.txt (RFC 9309).** Checked for every URL, every redirect hop included. Groups, the product
  token `OSMO-Harvester`, `Allow`/`Disallow` with `*` and `$`, longest match, `Crawl-delay`.
  A 404 robots.txt allows all; 401/403 is treated as a block; 5xx, 429 or no answer means "disallow
  everything for now". A `Crawl-delay` above 60 s makes us skip the host rather than ignore it.
- **Politeness.** User-Agent `OSMO-Harvester/0.1 (+https://mohamedothman17.github.io/psych-scales-lab/hub/)`;
  one request per 3 s per host by default (higher only where a documented API limit allows it,
  set in `sources.json`); 429/503/5xx back off exponentially and honour `Retry-After` (a wait longer
  than 10 min stops the source instead); 30 s timeout; 20 MB response cap; 4 retries.
  A 403 or a challenge page from a website stops all use of that host for the run.
- **Scopus and Web of Science**: API only, with the owner's own keys and entitlement, and only the
  fields their terms allow (identifiers and the "indexed" flag by default, never their abstracts).

## Quick start

```bash
cd harvester
npm ci                       # fast-xml-parser, linkedom; pdfjs-dist is optional (PDF text)
npm test                     # unit tests on saved fixtures, no network
node run.mjs --source doaj --query "psychology" --lang ar --max 200
node run.mjs --source oai --endpoint https://oaipmh.arxiv.org/oai --set q-bio:q-bio:NC --from 2025-01-01
node run.mjs --site sites/my-journal.json
node run.mjs --plan sources.json            # every enabled job, as the weekly Action does
node run.mjs --plan sources.json --job europepmc-ar --dry-run
node query.mjs --text "نص فقرة أو ملخص للمقارنة"   # or --file paper.txt, or stdin; --json
```

Node 20 or newer (22 recommended; the Action uses 22). Behind an HTTPS proxy, Node's `fetch` needs
`NODE_USE_ENV_PROXY=1` (Node 22.21+); `run.mjs` sets it for itself when `HTTPS_PROXY` is set.

Main options: `--max N` records per job, `--max-fulltext N` (default 25), `--from YYYY-MM-DD`,
`--lang ar|en`, `--subject psychology,education`, `--dry-run` (fetch and report, write nothing),
`--fresh` (ignore checkpoints), `--out DIR` (default `harvester/out`), `--journals FILE`
(default `harvester/journals.json`), `--fp-k 5 --fp-w 4`, `--rate-ms 3000`, `--timeout-ms`,
`--max-bytes`, `--summary-md FILE`. OAI extras: `--identify`, `--list-sets`, `--format`, `--set`,
`--until`. `node run.mjs --help` lists everything.

Every job keeps a checkpoint in `out/state/` after each page (OAI resumption token, API cursor,
DOAJ partition). An interrupted run continues where it stopped; a completed job's next run is
incremental from the date it last completed (or the job's `startFrom` on its first run).

## Sources

| Adapter | What it collects | Key / env | Notes |
|---|---|---|---|
| `oai` | Any OAI-PMH 2.0 repository: OJS journals, DSpace theses, DOAJ (`https://doaj.org/oai.article`), arXiv | none | Identify, ListMetadataFormats, ListSets, ListRecords with resumptionToken, `from`/`until`; JATS > arXiv > MARCXML > oai_dc; deleted records skipped; expired token restarts from the last datestamp |
| `doaj` | DOAJ API v4 articles and journals (subject, language filters) | none | `https://doaj.org/api/search/...`, max 50 per page, 2 req/s documented; a query reaches only 1000 results, so full runs split by year and month; licences come from the journal record |
| `europepmc` | Europe PMC REST search (`resultType=core`, cursorMark) and `/{PMCID}/fullTextXML` | none | www.ebi.ac.uk sets `Crawl-delay: 10`, which is honoured; JATS body text without references, tables and figures |
| `openalex` | OpenAlex works, field Psychology / subfield Education, language, country | `OPENALEX_API_KEY` | key required since Feb 2026 (free key: $1/day of usage); abstracts rebuilt from the inverted index; `is_in_doaj` feeds the registry |
| `crossref` | Crossref works by ISSN, DOI prefix (EKB journals use `10.21608`), or every registry journal matching a filter | `CROSSREF_MAILTO` | polite pool; OA only for a Creative Commons VoR licence |
| `scopus` | Elsevier APIs: Serial Title (journal indexed?), Abstract Retrieval `view=META` (DOI indexed?), Scopus Search (identifiers) | `SCOPUS_API_KEY`, `SCOPUS_INSTTOKEN` | skips with a message when no key; stores identifiers and flags only (`SCOPUS_STORE=metadata` adds title/first author/year) |
| `wos` | Web of Science Starter API: journal flag by ISSN (`IS=`), or document search | `WOS_API_KEY` | free plan 50 requests/day, 1/s; identifiers and flags only by default |
| `s2` | Semantic Scholar bulk paper search | `S2_API_KEY` (optional) | API licence: attribution, non-commercial |
| `pubmed` | PubMed via E-utilities (psychology, psychiatry, behaviour, mental disorders, education, psychometrics MeSH) | `NCBI_API_KEY`, `NCBI_EMAIL` (optional) | 3 req/s without key, 10 with |
| `eric` | ERIC (US Dept. of Education) | none | full-text PDFs recorded as links only (no reuse licence) |
| `site` | Journal websites without an API, one config per site in `sites/` | none | OAI if the site has it, else sitemap, RSS/Atom or bounded link-following; Highwire `citation_*`, Dublin Core and schema.org JSON-LD; text fallback only for openly accessible pages |
| `scopus-list` | Import a Scopus "Source title list" saved as CSV | none | flags registry journals as indexed / inactive / not listed |

**APA PsycINFO / PsycNET**: licensed. APA does not allow mining without written permission, and
PsycInfo data requests give metadata and abstracts only, case by case. There is no adapter; add one
only if the owner obtains API access in writing.

## Output

```
out/records-<run>-<nnn>.jsonl.gz       unified records (latest version of a record wins)
out/fingerprints-<run>-<nnn>.jsonl.gz  {id, part: abstract|body, k, w, n, fp: [16-hex ...]}
out/fulltext-<run>-<nnn>.jsonl.gz      only with --store-fulltext
out/manifest.json                      counts per source and language, fingerprint parameters, shards, runs
out/reports/report-<run>.json          per-job statistics, HTTP use, hosts blocked in that run
out/state/*.json                       checkpoints
out/forget.json                        records removed on request
journals.json                          the journal registry (see below)
```

Record fields: `id, source, sourceId, doi, title, authors[{name, affiliation}], year, date, journal,
issn, issns, language (ar | en | mixed | other | und, detected from title + abstract),
languageDeclared, abstract, keywords, url, pdfUrl, licence (normalised, e.g. CC-BY-NC-4.0), oa,
fulltextStatus, harvestedAt, robotsAllowed, indexing {doaj, scopus, wos}, alsoIn, hash`.
`fulltextStatus` is one of `none, not-oa, licence-unclear, not-permitted, skipped-limit,
robots-disallowed, error, fingerprinted, stored`.

De-duplication: by DOI, then by normalised title + year + first author (longest name token, so
"Seif Eldin AG" and "A. G. Seif Eldin" agree). A duplicate fills gaps in the first copy (abstract,
licence, PDF link, affiliations, flags) and is listed in `alsoIn`.

Fingerprints (scheme `osmo-wkgram-sha256-64`, an identifier kept from the first name): OSOM's Arabic normalisation (NFKC; harakat, Quranic
marks and tatweel removed; أ إ آ ٱ → ا; ى → ي; ة → ه; ؤ → و; ئ → ي; Arabic-Indic digits → ASCII,
the same folding as `hub/mod-cases.js`), stop words removed, light stemming (the design's Light10
stripper), word 5-grams hashed with SHA-256 truncated to 64 bits, winnowing window 4. The hash is
the unkeyed value the design has the browser send to the Worker (section 2.9), which then applies
its HMAC key, so the same values can feed the Worker's index. The design's own deposit index uses
stem 3-grams; `--fp-k 3` produces those if the engine settles on them. Parameters are recorded in
the manifest and `query.mjs` reads them from there.

`query.mjs` ranks records by shared fingerprints (copy, partial copy) and adds an IDF-weighted
bag-of-stems overlap over abstracts, which catches light paraphrase as "paraphrase-candidate". It
loads the whole index into memory, which is fine for tens of thousands of records; past that the
fingerprints belong in the Worker's D1 index or in sorted shard files.

## Journal registry (`journals.json`)

One entry per journal: title, alternative titles, ISSNs, publisher, country, languages, URL,
subjects, and four flags (`doaj`, `oa`, `scopus`, `wos`), each `{value, source, checked, evidence}`.
`value: null` means not checked; `false` means checked and not found. Sources: `doaj-api`,
`openalex`, `scopus-serial-title-api`, `scopus-search-api`, `scopus-source-list:<file>`,
`wos-starter-api`. A positive result from a direct check is not overwritten by a weaker negative.
Records get `indexing.{doaj,scopus,wos}` from the registry when they are written; the registry is
the source of truth for later display («مجلة مفهرسة في Scopus» with the evidence and date).

The committed `journals.json` is a seed made from the live runs on 28 Nov 2026: the 270 DOAJ journals
publishing in Arabic in psychology or education, plus the journals of the articles harvested from
DOAJ and Europe PMC (315 with ISSNs). Its Scopus and WoS flags are still unchecked (`null`). The
Action keeps its own updated copy inside the index artifact.

## Adding a journal website

1. If the journal runs OJS (URLs with `/index.php/<journal>/`), it almost always has OAI-PMH at
   `/index.php/<journal>/oai`. Try `node run.mjs --source oai --endpoint <that URL> --identify`.
   If it answers, use `discovery: "oai"`.
2. Otherwise copy `sites/_template.json` to `sites/<id>.json`, fill in the base URL, hosts, allowed
   paths, the article URL pattern and the discovery method (sitemap, rss or links).
3. Read the site's terms and licence statement and record them in `licenceNote` and `termsUrl`.
   Keep `fulltext: "none"` unless the journal publishes under an open licence.
4. `node run.mjs --site sites/<id>.json --max 20 --dry-run`, look at the report, then run for real
   and add a job to `sources.json`.

`sites/journals.ekb.eg.json` is disabled (see the live test below). Most EKB journals in psychology
and education are already reachable through DOAJ and Crossref (prefix 10.21608) without touching
the platform.

## GitHub Actions (`.github/workflows/harvest.yml`)

Weekly (Sundays 02:23 UTC) and on manual dispatch (optional job names, record limit, dry run).
It installs, runs the unit tests, downloads the previous run's index artifact, runs the enabled jobs
of `sources.json`, writes the report to the run summary, and uploads `harvest-index` (kept 90 days).
Nothing is committed to the repository.

- Secrets (Settings → Secrets and variables → Actions): `OPENALEX_API_KEY`, `CROSSREF_MAILTO`,
  `SCOPUS_API_KEY`, `SCOPUS_INSTTOKEN`, `WOS_API_KEY`, `S2_API_KEY`, `NCBI_API_KEY`, `NCBI_EMAIL`,
  and `HARVEST_ARCHIVE_KEY`. Every key is optional; a missing one only skips or slows its source.
- **Set `HARVEST_ARCHIVE_KEY`** (a long random passphrase). Artifacts of a public repository can be
  downloaded by any signed-in GitHub user; with the key, the index is encrypted (AES-256, PBKDF2)
  and the next run decrypts it. Keep the passphrase outside GitHub too, or the index cannot be opened.
- Scheduled workflows only run from the default branch, and GitHub disables them after 60 days
  without repository activity.
- The artifact is a stop-gap. When the index grows, move it to private storage, for example a
  Cloudflare R2 bucket (the Worker already lives on Cloudflare), or push fingerprints straight into
  the Worker's D1 index as the design describes.
- `main` is published to GitHub Pages by `sync-pages.yml`, so once merged the `harvester/` code and
  `journals.json` become public files on the site. They contain no secrets or harvested texts.

## Running on your own computer

Install Node.js 22 LTS from https://nodejs.org, then:

```bash
git clone https://github.com/mohamedothman17/psych-scales-lab.git
cd psych-scales-lab/harvester
npm ci
node run.mjs --plan sources.json --max 50
node query.mjs --text "..."
```

Keys go in environment variables for the session (`export SCOPUS_API_KEY=...` on macOS/Linux,
`set SCOPUS_API_KEY=...` in Windows cmd, `$env:SCOPUS_API_KEY="..."` in PowerShell); never in a file
that is committed. On a university network the Scopus key works with the university's IP-based
entitlement. Running from an Egyptian connection is also the way to test the EKB journals platform.

## Tests

`npm test` runs node:test suites on saved fixtures (real responses captured from DOAJ, Europe PMC
and arXiv on 28 Nov 2026, and documented response shapes for the others): robots.txt parsing,
rate limiter and HTTP retries/backoff/size caps/redirects/blocks, OAI-PMH paging, resumption and
expired tokens, metadata mappers (oai_dc, JATS, MARCXML, arXiv), Highwire/DC/JSON-LD extraction and
the text fallback, site discovery, normalisation, language detection, licences, de-duplication,
fingerprints, store and manifest, journal registry and Scopus list import, every adapter
(Scopus and WoS included, with and without keys), query, and `--forget`.

## Live test from the development sandbox (28 Nov 2026)

Small runs only (limits of 5 to 100 records per job), 28 Nov 2026, into a scratch index. 16 runs,
97 HTTP requests in total. Hosts allowed from the sandbox: doaj.org, www.ebi.ac.uk, oaipmh.arxiv.org.

| Job | Requests | Records seen | New | Abstracts | Arabic / mixed | OA full texts |
|---|---|---|---|---|---|---|
| DOAJ journals, Arabic, psychology + education | 7 | 270 journals into the registry | | | | |
| DOAJ articles `--query psychology --lang ar` | 6 | 100 | 93 | 66% | 36% / 54% | 0 (10 PDFs on *.journals.ekb.eg unreachable) |
| DOAJ articles, Arabic, psychology + education | 4 | 100 | 67 (33 duplicates of the previous job) | 93% | 50% / 29% | not attempted |
| DOAJ articles, English, psychology | 8 | 50 | 50 | 98% | 0% | not attempted |
| Europe PMC `LANG:ara` psychology | 2 | 20 | 20 | 20% | 0% (English titles and abstracts) | 0 (none OA) |
| Europe PMC OA, psychology and Egypt/Arab | 22 + 22 | 60, then re-run 60 | 60, then 20 updated | 97% | 0% | 13, then 20 more = 33 (JATS, CC licences; 10 are NC) |
| arXiv q-bio.NC / cs.CL / physics.soc-ph | 4 + 4 + 4 | 100 + 50 + 50 | 200 | 100% | 0% | 0: arXiv's data policy forbids full-content harvesting |
| DOAJ OAI-PMH, LCC:Psychology set | 4 | 40 | 40 | 95% | 0% | 0 (licence not in oai_dc) |
| DOAJ `--query psychology --lang ar`, second run | 4 | 100 | 57 (43 duplicates) | 39% | 75% / 21% | resumed from its checkpoint |

Index after the runs: 587 unique records (730 seen, 123 duplicates, 20 updated), 498 with abstracts
(85%), 183 Arabic or mixed Arabic/English (31%; 69% of the DOAJ records), 33 OA full texts
fingerprinted, 200 arXiv records marked `not-permitted`, 1.4 MB on disk. The journal registry holds
315 journals with ISSNs: 276 flagged DOAJ, 271 publishing in Arabic, 66 Egyptian, 65 hosted on
journals.ekb.eg; their DOAJ licences are mostly CC BY-NC 4.0 (125) and CC BY 4.0 (62).
robots.txt: no URL on these hosts was disallowed; www.ebi.ac.uk's `Crawl-delay: 10` was applied.

What failed and why:
- **journals.ekb.eg**: the egress proxy opened the tunnel, then the server reset the connection at
  the TLS ClientHello (`conn-reset`, also with curl). The journal subdomains (e.g.
  jfeb.journals.ekb.eg, where DOAJ's PDF links point) are outside the sandbox allowlist
  (`proxy-blocked`). Nothing was fetched; `sites/journals.ekb.eg.json` stays disabled.
- **api.openalex.org, api.crossref.org, api.elsevier.com and the other API hosts**: refused by the
  sandbox proxy (403). The adapters stop cleanly; they are tested on fixtures and will run in the
  Action.
- **Scopus, Web of Science**: skipped with a message (no keys).
- A first Europe PMC run left 7 OA full texts empty: JATS `<fig-count/>` in the front matter fooled
  the body extractor. Fixed, covered by a test, and the re-run fingerprinted them.

`query.mjs` on real abstracts from this index (k = 5, w = 4):

| Query | Top result | Shared fingerprints | Stem overlap | Verdict |
|---|---|---|---|---|
| First two sentences of an Arabic DOAJ abstract (Port Said Faculty of Education journal, TPS strategy and mindfulness) | that article | 19/19 | 100% | copy |
| The same passage lightly paraphrased in Arabic (synonyms, reordering) | that article | 0/13 | 71% | paraphrase-candidate |
| Three sentences of an English Europe PMC abstract (cognitive screening in Egypt) | that article | 12/12 | 100% | copy |
| The same, lightly paraphrased in English | that article | 2/15 | 75% | partial-copy |
| A paragraph from the body of an OA article (Arabic Trichotillomania Scale, Health Science Reports) | that article (body fingerprints) | 22/31 | 10% | copy |

No other record reached a threshold for these queries. With k = 3 the Arabic paraphrase keeps 3/15
shared fingerprints and with k = 5 none, so paraphrase depends on the stem-overlap signal (and,
later, the embeddings in the originality design).

What the Action can do that the sandbox could not: OpenAlex (with a key), Crossref (including the
EKB DOI prefix 10.21608 and every Arabic registry journal by ISSN), PubMed, ERIC, Semantic Scholar,
Scopus and Web of Science (with keys), and full-text PDFs from publisher hosts where the licence is
open. journals.ekb.eg may refuse GitHub's US data-centre addresses as well; run it from Egypt.

---

## بالعربي (لصاحب المنصة)

### الأداة دي بتعمل إيه؟

بتلف على مصادر علمية مفتوحة وبتجمع منها **بيانات الأبحاث وملخصاتها** (العنوان، المؤلفين وجهاتهم،
السنة، المجلة، الـ DOI، الملخص، الكلمات المفتاحية، الترخيص). ولو البحث **مفتوح المصدر برخصة بتسمح**
(Creative Commons أو ما شابه)، بتقرا النص الكامل وتعمله «بصمات» (أرقام مختصرة) وترمي النص نفسه،
علشان محرّك الأصالة في أوسوم OSOM يقدر يقارن بيها. وكمان بتبني سجل للمجلات: المجلة دي في DOAJ؟ مفهرسة في
Scopus؟ في Web of Science؟ وكل علامة مكتوب جنبها جت منين واتأكدنا منها إمتى.

المصادر: DOAJ (وفيه آلاف الأبحاث العربية في علم النفس والتربية، أغلبها من مجلات بنك المعرفة)،
Europe PMC، arXiv، OpenAlex، Crossref، PubMed، ERIC، Semantic Scholar، ومستودعات OAI-PMH بتاعة
المجلات (OJS) ومستودعات الرسائل (DSpace)، ومواقع المجلات نفسها بملف إعداد لكل مجلة. وScopus
وWeb of Science عن طريق واجهاتهم الرسمية بس، بمفاتيحك إنت.

### القواعد القانونية (متبرمجة في الكود، مش اختيارية)

- بناخد اللي متاح للعامة بس، من واجهات رسمية أو صفحات أي حد يقدر يفتحها. مفيش تسجيل دخول، ولا
  تخطّي اشتراكات أو كابتشا أو حظر، ولا Sci-Hub ولا LibGen ولا Anna's Archive، ولا سحب من موقع
  Scopus أو Web of Science.
- النص الكامل بس لو البحث مفتوح **وبرخصة مفتوحة**. «متاح للقراءة ببلاش» مش كفاية. وarXiv شروطه
  بتمنع سحب النصوص الكاملة، فبناخد منه البيانات والملخص بس.
- بنحترم ملف robots.txt لكل موقع، وبنستنى بين كل طلب والتاني (3 ثواني افتراضي، و10 ثواني لموقع
  Europe PMC لأنه طالب كده)، ولو موقع قال «استنى» بنستنى، ولو قفل الباب في وشنا بنسيبه.
- البيانات الشخصية: اسم المؤلف وجهته زي ما هم منشورين في البحث، وبس. الإيميلات وأرقام التليفونات
  بتتشال تلقائي. ولو مؤلف طلب نشيل بحثه: `node run.mjs --forget <DOI>` بيشيله وبيمنع رجوعه.
- من Scopus وWeb of Science بنخزّن الأرقام التعريفية وعلامة «مفهرس» بس، مش ملخصاتهم، لأن شروطهم
  كده. الملخصات بنجيبها من المصادر المفتوحة بالـ DOI.

### المفاتيح اللي محتاج تعملها (كلها اختيارية، بس من غيرها المصدر بيتخطّى أو يبقى أبطأ)

| المفتاح | بيفتح إيه | منين |
|---|---|---|
| `OPENALEX_API_KEY` | OpenAlex (مجاني، حوالي دولار في اليوم استخدام) | https://openalex.org/settings/api |
| `CROSSREF_MAILTO` | مش مفتاح: إيميل تواصل علشان Crossref يحطنا في «الطابور المؤدب» | https://www.crossref.org/documentation/retrieve-metadata/rest-api/access-and-authentication/ |
| `SCOPUS_API_KEY` | Scopus (Serial Title وSearch وAbstract Retrieval) | https://dev.elsevier.com (اعمل حساب وبعدين «Create API Key») |
| `SCOPUS_INSTTOKEN` | صلاحية الجامعة من برّه شبكتها (اختياري) | من مكتبة الجامعة أو مسؤول Scopus عندكم |
| `WOS_API_KEY` | Web of Science Starter (الخطة المجانية 50 طلب في اليوم) | https://developer.clarivate.com/apis/wos-starter |
| `S2_API_KEY` | Semantic Scholar (اختياري) | https://www.semanticscholar.org/product/api |
| `NCBI_API_KEY` / `NCBI_EMAIL` | PubMed أسرع (اختياري) | من إعدادات حسابك في NCBI، الشرح: https://support.nlm.nih.gov/knowledgebase/article/KA-05318/en-us |
| `HARVEST_ARCHIVE_KEY` | كلمة سر طويلة بتشفّر الفهرس في GitHub (مهم) | إنت بتختارها، واحتفظ بيها برّه GitHub كمان |

**عن Scopus وبنك المعرفة:** مفتاح Elsevier الشخصي بيدّي الملخصات بس لما الطلب يطلع من شبكة جامعة
مشتركة أو معاه Insttoken. بنك المعرفة المصري شريك Elsevier من 2016، ووسّع الشراكة في يونيو 2025 بأدوات بحث جديدة،
لكن ملقيتش تأكيد إنه بيدّي صلاحية واجهة Scopus البرمجية للباحثين، فاسأل مكتبة كليتك. وقائمة مجلات
Scopus الرسمية بتتنزّل من جوّه Scopus (صفحة Sources، بعد الدخول من الجامعة) أو من
https://www.elsevier.com/resources/scopus-titlelists ، احفظها CSV وشغّل:
`node run.mjs --source scopus-list --file scopus_sources.csv`.

المفاتيح بتتحط في GitHub: Settings ← Secrets and variables ← Actions ← New repository secret، بنفس
الأسماء اللي فوق. وعلى جهازك بتتحط في الترمينال قبل التشغيل، ومتتكتبش أبداً في ملف في المستودع.

### إزاي تضيف مجلة

1. لو رابط المجلة فيه `/index.php/` (يعني شغّالة على OJS)، غالباً عندها OAI-PMH. جرّب:
   `node run.mjs --source oai --endpoint https://<المجلة>/index.php/<اسمها>/oai --identify`
2. لو مفيش، انسخ `sites/_template.json` باسم المجلة واملا البيانات (الرابط، المسارات المسموحة،
   شكل رابط المقال، الترخيص زي ما المجلة كاتباه).
3. جرّب الأول من غير ما تكتب حاجة: `node run.mjs --site sites/<المجلة>.json --max 20 --dry-run`
4. لو تمام، ضيفها في `sources.json`.

مجلات بنك المعرفة (journals.ekb.eg) اتجربت من هنا والسيرفر قفل الاتصال، فملف إعدادها مقفول لحد
ما تجرّبها من جهازك في مصر. لكن أغلبها موجود أصلاً في DOAJ وCrossref، والأداة بتجمعها من هناك.

### تشغّلها على جهازك إزاي

نزّل Node.js 22 من https://nodejs.org ، وبعدين في الترمينال:

```
git clone https://github.com/mohamedothman17/psych-scales-lab.git
cd psych-scales-lab/harvester
npm ci
node run.mjs --source doaj --lang ar --max 100
node query.mjs --text "الصق هنا فقرة عايز تعرف لها مصدر"
```

### الداتا بتروح فين؟

- على جهازك: في فولدر `harvester/out` (مش بيترفع على GitHub).
- في GitHub: كل أسبوع الـ Action بيشتغل لوحده، وبيحط الفهرس كـ «artifact» في صفحة التشغيل
  (Actions ← Harvest scholarly index) لمدة 90 يوم، ومش بيتحط في المستودع نفسه. حط
  `HARVEST_ARCHIVE_KEY` علشان يتشفّر، لأن المستودع عام.
- لما الفهرس يكبر، المكان الطبيعي ليه تخزين خاص زي Cloudflare R2 أو قاعدة D1 اللي في تصميم محرّك
  الأصالة. ده قرار ليك.
