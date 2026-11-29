/* Screens of «كاشف التزييف» (#integrity/fake[/data|/refs]) and of the originality pre-check (#integrity/orig).
   Loaded by mod-integrity.js on those routes only; it passes a host object with the section's session, storage,
   file readers and drawing helpers. Every text goes through Hub.t (keys "ig." in data/integrity-i18n.js), so these
   screens follow the interface language and direction. All user text is escaped; no inline styles. */
(function () {
  'use strict';
  var H = window.Hub, esc = H.esc, $ = H.$, $$ = H.$$;
  function II() { return window.HubIntegrity; }
  function T(k, v) { return H.t('ig.' + k, v); }
  function t(k, v) { return esc(T(k, v)); }
  var X = null;
  function tr(k, v) { return X.rich(T(k, v)); }
  function list(k) { return T(k).split('|'); }
  function num(x, d) { return x == null || !isFinite(x) ? '—' : (+x).toFixed(d == null ? 2 : d); }
  function bdi(s) { return '<bdi class="num" dir="ltr">' + esc(s) + '</bdi>'; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function stamp(iso) { var d = new Date(iso), p = function (n) { return (n < 10 ? '0' : '') + n; }; return isNaN(d) ? '' : p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); }
  function ltrDir() { if (H.arabicOnly) H.arabicOnly(false); }

  /* ---------- sources quoted in the help text ---------- */
  function L(href, label) { return '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer" dir="ltr">' + esc(label) + '</a>'; }
  var CITE = {
    grim: 'Brown, N. J. L., & Heathers, J. A. J. (2017). The GRIM test. <i>Social Psychological and Personality Science, 8</i>(4), 363–369. ' + L('https://doi.org/10.1177/1948550616673876', 'doi:10.1177/1948550616673876'),
    grimmer: 'Anaya, J. (2016). The GRIMMER test. <i>PeerJ Preprints</i> 4:e2400v1. ' + L('https://doi.org/10.7287/peerj.preprints.2400v1', 'doi:10.7287/peerj.preprints.2400v1') + ' · Allard, A. (2018). Analytic-GRIMMER. · The scrutiny R package (Jung): the smallest possible sum of squares.',
    bounds: 'Hussey, I. (2026). strait: Bounds checks for reported summary statistics. ' + L('https://doi.org/10.5281/zenodo.21439905', 'doi:10.5281/zenodo.21439905'),
    sprite: 'Heathers, J. A. J., Anaya, J., van der Zee, T., & Brown, N. J. L. (2018). Recovering data from summary statistics: SPRITE. <i>PeerJ Preprints</i> 6:e26968v1. ' + L('https://doi.org/10.7287/peerj.preprints.26968v1', 'doi:10.7287/peerj.preprints.26968v1'),
    df: 'Nuijten, M. B., et al. (2016). The prevalence of statistical reporting errors in psychology (1985–2013). <i>Behavior Research Methods</i>. ' + L('https://doi.org/10.3758/s13428-015-0664-2', 'doi:10.3758/s13428-015-0664-2'),
    es: 'Lakens, D. (2013). Calculating and reporting effect sizes to facilitate cumulative science. <i>Frontiers in Psychology, 4</i>, 863.',
    dup: 'Kuriakose, N., & Robbins, M. (2016). Don’t get duped: Fraud through duplication in public opinion surveys. <i>Statistical Journal of the IAOS, 32</i>(3). ' + L('https://papers.ssrn.com/abstract=2580502', 'SSRN 2580502') + ' · Simmons, K., Mercer, A., Schwarzer, S., & Kennedy, C. (2016). Evaluating a new proposal for detecting data falsification in surveys. Pew Research Center. ' + L('https://www.pewresearch.org/methods/2016/02/23/evaluating-a-new-proposal-for-detecting-data-falsification-in-surveys-2/', 'pewresearch.org'),
    flat: 'Johnson, J. A. (2005). <i>Journal of Research in Personality, 39</i>, 103–129. · Curran, P. G. (2016). Methods for the detection of carelessly invalid responses in survey data. <i>Journal of Experimental Social Psychology, 66</i>, 4–19.',
    digits: 'Mosimann, J. E., Wiseman, C. V., & Edelman, R. E. (1995). Data fabrication: Can people generate random digits? <i>Accountability in Research, 4</i>(1), 31–55. ' + L('https://doi.org/10.1080/08989629508573866', 'doi:10.1080/08989629508573866') + ' · ' + L('https://ori.hhs.gov/statistical-forensics-check', 'ORI: Check rightmost digits'),
    refs: L('https://help.openalex.org/data/works/attributes/', 'OpenAlex: is_retracted, pull notices') + ' · ' + L('https://help.openalex.org/data/source-lists/', 'OpenAlex: source lists (allow lists)'),
    pred: L('https://doaj.org', 'DOAJ') + ' · ' + L('https://thinkchecksubmit.org', 'Think. Check. Submit.') + ' · ' + L('https://retractionwatch.com/2017/01/17/bealls-list-potential-predatory-publishers-go-dark', 'Retraction Watch, 17 January 2017'),
    ai: 'Liang, W., et al. (2023). GPT detectors are biased against non-native English writers. <i>Patterns</i>. ' + L('https://arxiv.org/abs/2304.02819', 'arXiv:2304.02819') + ' · Dugan, L., et al. (2024). RAID. ACL 2024. ' + L('https://aclanthology.org/2024.acl-long.674', 'aclanthology 2024.acl-long.674') + ' · Ar-APT (2025). ' + L('https://arxiv.org/abs/2511.16690', 'arXiv:2511.16690'),
    engine: 'Larkey, L. S., Ballesteros, L., & Connell, M. E. (2007). Light stemming for Arabic information retrieval. · Harman, D. (1991). How effective is suffixing? · Schleimer, S., Wilkerson, D. S., & Aiken, A. (2003). Winnowing.'
  };

  /* ---------- drawings ---------- */
  var MARK = {
    ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m7.5 12.3 3 3 6-6.3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    flag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8Q13.6 10.4 22.2 12 13.6 13.6 12 22.2 10.4 13.6 1.8 12 10.4 10.4 12 1.8Z" fill="currentColor"/></svg>',
    na: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 3"/><path d="M8 12h8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v6M12 7.2v.1" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'
  };
  var ART = {
    fake: '<svg viewBox="0 0 160 110" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M12 96h136"/><path d="M28 96V62M50 96V40M72 96V52M94 96V30M116 96V58"/></g><circle cx="134" cy="26" r="15" fill="none" stroke="currentColor" stroke-width="3"/><path d="M134 18v9M134 33v.5" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><path d="M94 20q2 6 8 8-6 2-8 8-2-6-8-8 6-2 8-8z" fill="currentColor"/></svg>',
    orig: '<svg viewBox="0 0 160 110" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><rect x="14" y="14" width="56" height="76" rx="6"/><rect x="90" y="22" width="56" height="76" rx="6" stroke-dasharray="5 5"/><path d="M24 30h36M24 42h28M24 70h36M100 38h36M100 50h28M100 82h30"/></g><rect x="22" y="52" width="40" height="9" rx="3" fill="currentColor"/><rect x="98" y="60" width="40" height="9" rx="3" fill="currentColor" opacity=".55"/><path d="M66 56c10 0 14 8 28 8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="3 4"/></svg>'
  };
  /* bar chart of counts (values on the x axis), with a text summary for screen readers */
  function bars(pairs, label, cls) {
    var max = Math.max.apply(null, pairs.map(function (p) { return p[1]; }).concat([1])), n = pairs.length, W = 30 * n + 10, Hh = 120;
    var g = pairs.map(function (p, i) {
      var h = Math.round(84 * p[1] / max), x = 8 + i * 30, y = 96 - h;
      return '<rect class="minteg-bar-r" x="' + x + '" y="' + y + '" width="22" height="' + Math.max(h, p[1] ? 2 : 0) + '" rx="3"/><text class="minteg-bar-n" x="' + (x + 11) + '" y="' + (y - 5) + '" text-anchor="middle">' + p[1] + '</text><text class="minteg-bar-x" x="' + (x + 11) + '" y="113" text-anchor="middle">' + esc(p[0]) + '</text>';
    }).join('');
    var sum = pairs.map(function (p) { return p[0] + ': ' + p[1]; }).join('، ');
    return '<figure class="minteg-chart ' + (cls || '') + '"><svg dir="ltr" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="' + esc(label + ' — ' + sum) + '"><line class="minteg-bar-base" x1="4" x2="' + (W - 4) + '" y1="96.5" y2="96.5"/>' + g + '</svg><figcaption>' + esc(label) + '</figcaption></figure>';
  }
  function countsBars(counts, lo, hi, items, label) {
    var keys = [], step = 1 / (items || 1);
    for (var v = lo; v <= hi + 1e-9; v += step) keys.push(+v.toFixed(4));
    if (keys.length > 16) { var c2 = {}; Object.keys(counts).forEach(function (k) { var r = Math.round(+k); c2[r] = (c2[r] || 0) + counts[k]; }); counts = c2; keys = []; for (var w = lo; w <= hi; w++) keys.push(w); }
    return bars(keys.map(function (k) { return [String(k), counts[k] || counts[String(k)] || 0]; }), label);
  }

  /* ---------- a signal card ---------- */
  var ST = { ok: 'st.ok', flag: 'st.flag', na: 'st.na', info: 'st.info' };
  function sig(o) {
    return '<li class="minteg-sig is-' + o.st + '"' + (o.id ? ' id="' + esc(o.id) + '"' : '') + '><span class="minteg-sig-mark">' + MARK[o.st] + '</span><div class="minteg-sig-b">' +
      '<p class="minteg-sig-k">' + t(ST[o.st]) + '</p><h3>' + o.title + '</h3>' + (o.result ? '<p class="minteg-sig-r">' + o.result + '</p>' : '') + (o.extra || '') +
      (o.st === 'flag' && o.inn ? '<div class="minteg-sig-inn"><p>' + t('innocent') + '</p><ul>' + o.inn.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '') +
      (o.caution ? '<p class="minteg-sig-c"><b>' + t('caution') + ':</b> ' + esc(o.caution) + '</p>' : '') +
      (o.how ? '<details class="minteg-how"><summary>' + t('how') + '</summary><p>' + esc(o.how) + '</p>' + (o.cite ? '<p class="minteg-cite" dir="ltr" lang="en">' + o.cite + '</p>' : '') + '</details>' : '') + '</div></li>';
  }
  function field(id, label, val, o) {
    o = o || {};
    return '<label for="' + id + '" class="minteg-fk-f' + (o.cls ? ' ' + o.cls : '') + '"><span>' + esc(label) + (o.hint ? '<span class="hint">' + esc(o.hint) + '</span>' : '') + '</span><input id="' + id + '" type="text" dir="ltr" autocomplete="off" inputmode="' + (o.int ? 'numeric' : 'decimal') + '" value="' + esc(val == null ? '' : val) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '></label>';
  }
  function select(id, label, opts, cur) { return '<label for="' + id + '" class="minteg-fk-f"><span>' + esc(label) + '</span><select id="' + id + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(cur) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>'; }
  function val(main, id) { var el = $('#' + id, main); return el ? el.value.trim() : ''; }
  function header(kicker, h1, lead) { return '<header class="head minteg-head"><p class="minteg-eyebrow">' + t(kicker) + '</p><h1 class="mega" data-reveal="words">' + T(h1) + '</h1><p class="lead">' + t(lead) + '</p></header>'; }
  function note() { return '<p class="minteg-note" role="note">' + X.ic('flag') + '<span>' + t('note') + '</span></p>'; }

  /* =================================================================== «كاشف التزييف» */
  var FK_TABS = [['', 'fk.tab.stats'], ['data', 'fk.tab.data'], ['refs', 'fk.tab.refs']];
  function fake(main, sub, host) {
    X = host; ltrDir();
    sub = sub === 'data' || sub === 'refs' ? sub : '';
    var S = X.ses.fk || (X.ses.fk = { d: { mean: '', sd: '', n: '', items: '1', lo: '', hi: '', pop: '0' }, p: { pct: '', N: '' }, t: { design: 't-ind', stat: '', df1: '', df2: '', k: '', n1: '', n2: '', N: '', esk: 'd', esv: '' }, data: null });
    main.innerHTML = X.shell('minteg-fk', X.crumb('#integrity', T('crumb')) + header('fk.kicker', 'fk.h1', 'fk.lead') + note() +
      '<nav class="minteg-tabs" aria-label="' + t('fk.tabs') + '">' + FK_TABS.map(function (x) { return '<a href="#integrity/fake' + (x[0] ? '/' + x[0] : '') + '"' + (x[0] === sub ? ' aria-current="page"' : '') + '>' + t(x[1]) + '</a>'; }).join('') + '</nav><div id="fk-body"></div>');
    var body = $('#fk-body', main);
    if (sub === 'data') fkData(body, S); else if (sub === 'refs') fkRefs(body, main); else fkStats(body, S);
  }

  /* ---------- reported numbers ---------- */
  function fkStats(box, S) {
    var d = S.d, doc = X.ses.doc, means = doc && X.ses.st ? X.ses.st.means.filter(function (m) { return m.n; }).slice(0, 30) : [];
    var fromDoc = means.length ? '<details class="minteg-fk-doc"' + (d.mean ? '' : ' open') + '><summary>' + t('fk.fromdoc') + ' <span class="num muted">(' + means.length + ')</span></summary><p class="small muted">' + t('fk.fromdoc.s', { name: doc.name }) + '</p><ul class="minteg-fk-doclist">' +
      means.map(function (m, i) { return '<li><span dir="ltr" class="minteg-ltr">M = ' + esc(m.ms) + (m.sd ? ', SD = ' + esc(m.sd) : '') + ', n = ' + m.n + '</span><span class="muted small">' + t('fk.para', { n: m.para + 1 }) + '</span><button type="button" class="btn ghost" data-use="' + i + '">' + t('fk.use') + '</button></li>'; }).join('') + '</ul></details>' : '';
    box.innerHTML = '<section class="minteg-fk-calc" aria-labelledby="fk-d-h"><div class="minteg-fk-calc-in"><h2 id="fk-d-h" class="minteg-sec">' + t('fk.d.h') + '</h2><p class="muted minteg-sec-lead">' + t('fk.d.lead') + '</p>' + fromDoc +
      '<form id="fk-d" class="minteg-fk-form" novalidate><div class="minteg-fk-grid">' +
        field('fk-mean', T('fk.mean'), d.mean) + field('fk-sd', T('fk.sd'), d.sd) + field('fk-n', T('fk.n'), d.n, { int: true }) +
        field('fk-items', T('fk.items'), d.items, { int: true, hint: T('fk.items.h') }) + field('fk-lo', T('fk.lo'), d.lo, { hint: T('fk.scale.h') }) + field('fk-hi', T('fk.hi'), d.hi) +
        select('fk-pop', T('fk.sdtype'), [['0', T('fk.sd.sample')], ['1', T('fk.sd.pop')]], d.pop) +
      '</div><p class="minteg-fk-go"><button class="btn primary" type="submit">' + t('fk.check') + '</button></p><p class="err" id="fk-d-err" role="alert"></p></form></div>' +
      '<ol class="minteg-sigs" id="fk-d-out" aria-live="polite"></ol></section>' +
      '<div class="minteg-fk-two"><section class="minteg-fk-card" aria-labelledby="fk-p-h"><h2 id="fk-p-h" class="minteg-sec">' + t('fk.p.h') + '</h2><p class="muted small">' + t('fk.p.lead') + '</p>' +
        '<form id="fk-p" class="minteg-fk-form" novalidate><div class="minteg-fk-grid is-2">' + field('fk-pct', T('fk.pct'), S.p.pct) + field('fk-N', T('fk.N'), S.p.N, { int: true }) + '</div><p class="minteg-fk-go"><button class="btn" type="submit">' + t('fk.check') + '</button></p></form><ol class="minteg-sigs" id="fk-p-out" aria-live="polite"></ol></section>' +
      '<section class="minteg-fk-card" aria-labelledby="fk-t-h"><h2 id="fk-t-h" class="minteg-sec">' + t('fk.t.h') + '</h2><p class="muted small">' + t('fk.t.lead') + '</p><form id="fk-t" class="minteg-fk-form" novalidate>' +
        '<div class="minteg-fk-grid is-2">' + select('fk-design', T('fk.design'), ['t-ind', 't-paired', 't-one', 'r', 'anova', 'reg', 'chi'].map(function (k) { return [k, T('fk.d.' + k)]; }), S.t.design) + field('fk-NN', T('fk.N'), S.t.N, { int: true }) +
        field('fk-stat', T('fk.stat'), S.t.stat) + field('fk-df1', T('fk.df1'), S.t.df1) + field('fk-df2', T('fk.df2'), S.t.df2, { cls: 'is-F' }) + field('fk-k', T('fk.k'), S.t.k, { int: true, cls: 'is-anova' }) +
        field('fk-n1', T('fk.n1') + ' (' + T('fk.opt') + ')', S.t.n1, { int: true, cls: 'is-ind' }) + field('fk-n2', T('fk.n2') + ' (' + T('fk.opt') + ')', S.t.n2, { int: true, cls: 'is-ind' }) +
        select('fk-esk', T('fk.esk'), [['d', "Cohen's d"], ['g', "Hedges' g"], ['dz', 'dz'], ['r', 'r'], ['etap', 'ηp²'], ['phi', 'φ']], S.t.esk) + field('fk-esv', T('fk.es') + ' (' + T('fk.opt') + ')', S.t.esv) +
        '</div><p class="minteg-fk-go"><button class="btn" type="submit">' + t('fk.check') + '</button></p></form><ol class="minteg-sigs" id="fk-t-out" aria-live="polite"></ol></section></div>';
    function designUI() { var dz = $('#fk-design', box).value; box.querySelector('#fk-t').setAttribute('data-design', dz); $('#fk-df1', box).previousElementSibling.textContent = dz === 'anova' || dz === 'reg' ? T('fk.df1.F') : T('fk.df1'); }
    $('#fk-design', box).addEventListener('change', designUI); designUI();
    $$('[data-use]', box).forEach(function (b) { b.addEventListener('click', function () { var m = means[+b.getAttribute('data-use')]; $('#fk-mean', box).value = m.ms; $('#fk-sd', box).value = m.sd || ''; $('#fk-n', box).value = m.n; $('#fk-items', box).value = m.itemsUsed || m.items || 1; runD(); $('#fk-d-out', box).scrollIntoView({ block: 'nearest' }); }); });
    $('#fk-d', box).addEventListener('submit', function (e) { e.preventDefault(); runD(); });
    $('#fk-p', box).addEventListener('submit', function (e) { e.preventDefault(); runP(); });
    $('#fk-t', box).addEventListener('submit', function (e) { e.preventDefault(); runT(); });
    function runD() {
      var F = II().fake;
      d.mean = val(box, 'fk-mean'); d.sd = val(box, 'fk-sd'); d.n = val(box, 'fk-n'); d.items = val(box, 'fk-items') || '1'; d.lo = val(box, 'fk-lo'); d.hi = val(box, 'fk-hi'); d.pop = $('#fk-pop', box).value;
      var n = parseInt(F.clean(d.n), 10), items = Math.max(1, parseInt(F.clean(d.items), 10) || 1), err = $('#fk-d-err', box), out = $('#fk-d-out', box);
      if (!/^-?\d*\.?\d+$/.test(F.clean(d.mean)) || !(n >= 1)) { err.textContent = T('fk.need'); out.innerHTML = ''; return; }
      err.textContent = '';
      var lo = d.lo === '' ? null : +F.clean(d.lo), hi = d.hi === '' ? null : +F.clean(d.hi), sd = d.sd === '' ? null : F.clean(d.sd), pop = d.pop === '1';
      var r = F.descriptives({ mean: F.clean(d.mean), sd: sd, n: n, items: items, lo: lo, hi: hi, pop: pop, k: 3 });
      out.innerHTML = descCards(r, { mean: F.clean(d.mean), sd: sd, n: n, items: items, lo: lo, hi: hi });
    }
    function runP() {
      var F = II().fake; S.p.pct = val(box, 'fk-pct'); S.p.N = val(box, 'fk-N');
      var N = parseInt(F.clean(S.p.N), 10), p = F.clean(S.p.pct).replace('%', ''), out = $('#fk-p-out', box);
      if (!/^\d*\.?\d+$/.test(p) || !(N >= 1)) { out.innerHTML = '<li class="err">' + t('fk.need') + '</li>'; return; }
      var g = F.grim(p, N, { pct: true }), card;
      if (g.err === 'pct-range') card = { st: 'flag', result: tr('fk.p.range') };
      else if (!g.testable) card = { st: 'na', result: tr('fk.grim.na', { N: g.N, p: Math.pow(10, g.d) }) };
      else if (g.ok) card = { st: 'ok', result: tr('fk.p.ok', { k: g.sums[0], N: N, p: p }) };
      else card = { st: 'flag', result: tr('fk.p.bad', { N: N, p: p, near: g.near.map(function (x) { return x.sum + '/' + N + ' = ' + x.mean + '%'; }).join('، ') }), inn: list('fk.p.inn') };
      out.innerHTML = sig(Object.assign({ title: t('fk.grim.t'), how: T('fk.grim.how'), cite: CITE.grim }, card));
    }
    function runT() {
      var F = II().fake, o = S.t; ['design', 'stat', 'df1', 'df2', 'k', 'n1', 'n2', 'esk', 'esv'].forEach(function (k) { o[k] = val(box, 'fk-' + k); }); o.N = val(box, 'fk-NN');
      var out = $('#fk-t-out', box), cards = [], dz = o.design, N = parseInt(F.clean(o.N), 10), df1 = +F.clean(o.df1), df2 = o.df2 === '' ? null : +F.clean(o.df2);
      if (dz !== 'chi' && N >= 2 && df1 > 0) {
        var dc = F.dfCheck({ design: dz, N: N, df1: df1, df2: df2, k: o.k === '' ? null : +F.clean(o.k) });
        if (dc.ok !== null) {
          var key = { match: 'fk.df.match', higher: 'fk.df.higher', lower: 'fk.df.lower', fraction: 'fk.df.fraction' }[dc.status];
          var res = tr(key, { e: dc.expected, N: N, df: dc.df });
          if (dc.df1Status === 'mismatch') res += ' ' + tr('fk.df.k', { k: o.k, e: dc.df1Exp, df: df1 });
          cards.push(sig({ st: dc.status === 'higher' || dc.df1Status ? 'flag' : dc.status === 'lower' ? 'info' : 'ok', title: t('fk.df.t'), result: res, inn: list('fk.df.inn'), how: T('fk.df.how'), cite: CITE.df }));
        }
      }
      if (o.esv) {
        var type = dz === 'anova' || dz === 'reg' ? 'F' : dz === 'chi' ? 'chi' : dz === 'r' ? 'r' : 't';
        var ec = type === 'r' ? { ok: null, err: 'pair' } : F.esCheck({ type: type, stat: F.clean(o.stat), df1: df1, df2: df2, N: N, n1: o.n1, n2: o.n2, design: dz === 't-paired' || dz === 't-one' ? 'paired' : 'ind', es: { k: o.esk, v: F.clean(o.esv) } });
        if (ec.ok === null) cards.push(sig({ st: 'na', title: t('fk.es.t'), result: tr('fk.es.pair'), how: T('fk.es.how'), cite: CITE.es }));
        else {
          var exp = ec.expected[1] === Infinity ? T('fk.es.min', { v: num(ec.expected[0], 3) }) : Math.abs(ec.expected[1] - ec.expected[0]) < 0.0015 ? num(ec.expected[0], 3) : num(ec.expected[0], 3) + '–' + num(ec.expected[1], 3);
          cards.push(sig({ st: ec.ok ? 'ok' : 'flag', title: t('fk.es.t'), result: tr(ec.ok ? 'fk.es.ok' : ec.below ? 'fk.es.below' : 'fk.es.above', { exp: exp, v: o.esv }), inn: list('fk.es.inn'), how: T('fk.es.how'), cite: CITE.es }));
        }
      }
      out.innerHTML = cards.join('') || '<li class="err">' + t('fk.need') + '</li>';
    }
    if (d.mean) runD();
  }
  function descCards(r, o) {
    var C = [], g = r.grim, dM = II().fake.dec(o.mean), dS = o.sd ? II().fake.dec(o.sd) : 2, Nlab = o.items > 1 ? o.n + ' × ' + o.items + ' = ' + g.N : String(g.N);
    if (!g.testable) C.push(sig({ st: 'na', title: t('fk.grim.t'), result: tr('fk.grim.na', { N: g.N, p: Math.pow(10, g.d) }), how: T('fk.grim.how'), cite: CITE.grim }));
    else if (g.ok) C.push(sig({ st: 'ok', title: t('fk.grim.t'), result: tr('fk.grim.ok', { s: g.sums[0], N: Nlab, m: num(g.sums[0] / g.N, dM + 2) }), how: T('fk.grim.how'), cite: CITE.grim }));
    else C.push(sig({ st: 'flag', title: t('fk.grim.t'), result: tr('fk.grim.bad', { m: o.mean, N: Nlab, lo: num(g.lo, 2), hi: num(g.hi, 2), near: g.near.map(function (x) { return x.mean.toFixed(dM); }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join('، ') }), inn: list('fk.grim.inn'), how: T('fk.grim.how'), cite: CITE.grim }));
    var gm = r.grimmer;
    if (gm && gm.ok !== null) {
      if (gm.reason === 'grim') C.push(sig({ st: 'na', title: t('fk.gm.t'), result: tr('fk.gm.grim'), how: T('fk.gm.how'), cite: CITE.grimmer }));
      else if (gm.ok) C.push(sig({ st: 'ok', title: t('fk.gm.t'), result: tr('fk.gm.ok', { q: gm.witness.sumsq, s: gm.witness.sum }) + (gm.testable ? '' : ' ' + tr('fk.gm.weak')), how: T('fk.gm.how'), cite: CITE.grimmer }));
      else C.push(sig({ st: 'flag', title: t('fk.gm.t'), result: tr('fk.gm.' + gm.reason), inn: list('fk.gm.inn'), how: T('fk.gm.how'), cite: CITE.grimmer }));
    }
    if (r.bounds && r.bounds.ok !== null) {
      var b = r.bounds, ti = t('fk.b.t', { lo: o.lo, hi: o.hi });
      if (r.range) {
        var rg = r.range, rs = rg.reason;
        if (rs === 'mean-range') C.push(sig({ st: 'flag', title: ti, result: tr('fk.b.mean', { m: o.mean, lo: o.lo, hi: o.hi }), inn: list('fk.b.inn'), how: T('fk.b.how'), cite: CITE.bounds }));
        else if (rs === 'sd-high' || rs === 'sd-low') C.push(sig({ st: 'flag', title: ti, result: tr(rs === 'sd-high' ? 'fk.b.high' : 'fk.b.low', { max: num(rg.abs ? b.absMax : b.sdMax, dS + 1), min: num(b.sdMin, dS + 1), sd: o.sd }), inn: list('fk.b.inn'), how: T('fk.b.how'), cite: CITE.bounds }));
        else C.push(sig({ st: 'ok', title: ti, result: tr('fk.b.ok', { min: num(b.sdMin, dS + 1), max: num(b.sdMax, dS + 1) }), how: T('fk.b.how'), cite: CITE.bounds }));
      } else if (!b.meanIn) C.push(sig({ st: 'flag', title: ti, result: tr('fk.b.mean', { m: o.mean, lo: o.lo, hi: o.hi }), inn: list('fk.b.inn'), how: T('fk.b.how'), cite: CITE.bounds }));
      else C.push(sig({ st: 'info', title: ti, result: tr('fk.b.ok', { min: num(b.sdMin, 2), max: num(b.sdMax, 2) }), how: T('fk.b.how'), cite: CITE.bounds }));
    }
    var x = r.exact;
    if (x && x.status !== 'error' && !(x.status === 'impossible' && x.reason === 'grim')) {
      if (x.status === 'possible') C.push(sig({ st: 'ok', title: t('fk.x.t'), result: tr('fk.x.ok', { n: o.n, m: num(x.mean, dM + 1), sd: num(x.sd, dS + 1) }), extra: '<div class="minteg-fk-sprite">' + countsBars(x.witness, o.lo, o.hi, o.items, T('fk.chart', { i: '·' })) + '</div>', how: T('fk.x.how'), cite: CITE.bounds }));
      else if (x.status === 'impossible') C.push(sig({ st: 'flag', title: t('fk.x.t'), result: tr('fk.x.bad', { n: o.n }), inn: list('fk.gm.inn').concat(list('fk.b.inn').slice(0, 1)), how: T('fk.x.how'), cite: CITE.bounds }));
      else C.push(sig({ st: 'na', title: t('fk.x.t'), result: tr('fk.x.unk'), how: T('fk.x.how'), cite: CITE.bounds }));
    }
    if (r.sprite && r.sprite.samples.length) C.push(sig({ st: 'info', title: t('fk.sp.t'), result: tr('fk.sp.s', { k: r.sprite.samples.length }), extra: '<div class="minteg-fk-sprite">' + r.sprite.samples.map(function (s, i) { return countsBars(s.counts, o.lo, o.hi, o.items, T('fk.chart', { i: i + 1 })); }).join('') + '</div>', how: T('fk.sp.how'), cite: CITE.sprite }));
    return C.join('');
  }

  /* ---------- the data file ---------- */
  var ROLES = ['item', 'num', 'id', 'time', 'text'];
  function fkData(box, S) {
    var st = S.data;
    box.innerHTML = '<section class="minteg-fk-data" aria-labelledby="fk-x-h"><div class="minteg-fk-calc-in"><h2 id="fk-x-h" class="minteg-sec">' + t('fk.data.h') + '</h2><p class="muted minteg-sec-lead">' + t('fk.data.lead') + '</p>' +
      '<input type="file" id="fk-file" class="minteg-offscreen" accept=".csv,.tsv,.txt,.xlsx,text/csv,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet">' +
      '<label class="minteg-drop is-slim" for="fk-file" id="fk-drop"><span class="minteg-drop-ic">' + X.ic('up') + '</span><span class="minteg-drop-t">' + t('fk.data.open') + '</span><span class="minteg-drop-h">' + t('fk.data.types') + '</span></label>' +
      '<p class="minteg-local">' + X.ic('lock') + t('local') + '</p><p class="minteg-status" id="fk-x-stat" role="status" aria-live="polite" hidden></p><p class="err" id="fk-x-err" role="alert"></p></div><div id="fk-x-body"></div></section>';
    var input = $('#fk-file', box), drop = $('#fk-drop', box), err = $('#fk-x-err', box);
    function take(file) {
      if (!file) return;
      err.textContent = '';
      var ext = (file.name.split('.').pop() || '').toLowerCase();
      if (['csv', 'tsv', 'txt', 'xlsx'].indexOf(ext) < 0) { err.textContent = T('fk.data.err.type'); return; }
      if (file.size > 20e6) { err.textContent = T('fk.data.err.size'); return; }
      file.arrayBuffer().then(function (buf) {
        var u8 = new Uint8Array(buf), F = II().fake;
        if (ext === 'xlsx') return X.needFflate().then(function (ff) { var r = F.readXLSX(u8, ff); return { rows: r.rows, sheet: r.sheet }; });
        return { rows: F.parseCSV(X.decodeText(u8), ext === 'tsv' ? '\t' : '').rows, sheet: '' };
      }).then(function (r) {
        if (!r.rows.length) { err.textContent = T('fk.data.err.empty'); return; }
        var Tb = II().fake.table(r.rows), sc = II().fake.guessScale(Tb);
        S.data = { name: file.name, sheet: r.sheet, T: Tb, roles: Tb.cols.map(function (c) { return c.role; }), lo: sc ? sc.lo : '', hi: sc ? sc.hi : '', res: null };
        draw();
      }).catch(function () { err.textContent = T('fk.data.err.read'); });
    }
    input.addEventListener('change', function () { take(input.files && input.files[0]); input.value = ''; });
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('is-over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('is-over'); }); });
    drop.addEventListener('drop', function (e) { take(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]); });
    function draw() {
      st = S.data; var out = $('#fk-x-body', box); if (!st) { out.innerHTML = ''; return; }
      var Tb = st.T;
      out.innerHTML = '<div class="minteg-fk-cols"><p class="minteg-fk-read"><b dir="auto">' + esc(st.name) + '</b> · ' + tr('fk.data.read', { r: Tb.body.length, c: Tb.head.length, sheet: st.sheet ? T('fk.data.sheet', { s: st.sheet }) : '' }) + '</p>' +
        '<h3 class="minteg-sec">' + t('fk.data.cols') + '</h3><p class="small muted">' + t('fk.data.cols.s') + '</p>' +
        '<div class="minteg-tablewrap"><table class="minteg-fk-tab"><thead><tr><th scope="col">' + t('fk.col') + '</th><th scope="col">' + t('fk.role') + '</th><th scope="col">' + t('fk.vals') + '</th></tr></thead><tbody>' +
        Tb.cols.map(function (c, i) {
          return '<tr><th scope="row" dir="auto">' + esc(c.name) + '</th><td><label class="sr" for="fk-r' + i + '">' + t('fk.role') + ': ' + esc(c.name) + '</label><select id="fk-r' + i + '" data-role="' + i + '">' + ROLES.map(function (r) { return '<option value="' + r + '"' + (st.roles[i] === r ? ' selected' : '') + '>' + t('fk.role.' + r) + '</option>'; }).join('') + '</select></td>' +
            '<td class="minteg-fk-vals">' + (c.num ? bdi(num(c.min, c.dec) + ' – ' + num(c.max, c.dec)) + ' ' : '') + '<span class="muted small">' + t('fk.distinct', { n: c.distinct }) + '</span></td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="minteg-fk-grid is-3">' + field('fk-xlo', T('fk.lo'), st.lo, { int: true }) + field('fk-xhi', T('fk.hi'), st.hi, { int: true }) + '<p class="minteg-fk-go"><button class="btn primary" type="button" id="fk-xrun">' + t('fk.data.run') + '</button></p></div><p class="err" id="fk-x-err2" role="alert"></p></div>' +
        '<ol class="minteg-sigs" id="fk-x-out" aria-live="polite">' + (st.res ? dataCards(st) : '') + '</ol>';
      $$('[data-role]', out).forEach(function (s2) { s2.addEventListener('change', function () { st.roles[+s2.getAttribute('data-role')] = s2.value; }); });
      $('#fk-xrun', out).addEventListener('click', function () {
        st.lo = val(out, 'fk-xlo'); st.hi = val(out, 'fk-xhi');
        var items = [], nums = []; st.roles.forEach(function (r, i) { if (r === 'item') items.push(i); else if (r === 'num') nums.push(i); });
        if (items.length < 2 && !nums.length) { $('#fk-x-err2', out).textContent = T('fk.data.noitems'); return; }
        var lo = st.lo === '' ? null : +II().fake.clean(st.lo), hi = st.hi === '' ? null : +II().fake.clean(st.hi);
        st.res = II().fake.dataChecks(st.T, { items: items, num: nums, lo: lo, hi: hi });
        st.resLo = lo; st.resHi = hi;
        $('#fk-x-out', out).innerHTML = dataCards(st);
        $('#fk-x-out', out).scrollIntoView({ block: 'nearest' });
      });
    }
    draw();
  }
  function rowsList(rows, max) {
    max = max || 30; var shown = rows.slice(0, max).map(function (r) { return bdi(String(r)); }).join('، ');
    return shown + (rows.length > max ? ' ' + t('more', { n: rows.length - max }) : '');
  }
  function dataCards(st) {
    var R = st.res, C = [];
    if (R.items >= 2 || R.dup.cols) {
      C.push(sig({ st: R.dup.groups.length ? 'flag' : 'ok', title: t('fk.dup.t'), result: R.dup.groups.length ? tr('fk.dup.bad', { g: R.dup.groups.length, c: R.dup.cols, r: R.dup.rows }) : tr('fk.dup.ok', { c: R.dup.cols }),
        extra: R.dup.groups.length ? '<ul class="minteg-fk-rows">' + R.dup.groups.slice(0, 20).map(function (g) { return '<li>' + t('rows') + ': ' + rowsList(g) + '</li>'; }).join('') + '</ul>' : '', inn: list('fk.dup.inn'), how: T('fk.dup.how'), cite: CITE.dup }));
    }
    if (R.near.ran) {
      var pct = Math.round(R.near.thr * 100), hist = R.near.hist, labels = ['<50', '50+', '70+', '85+', '95+', '100'];
      C.push(sig({ st: R.near.total ? 'flag' : 'ok', title: t('fk.near.t'), result: (R.near.total ? tr('fk.near.bad', { p: R.near.total, t: pct, m: R.near.of }) : tr('fk.near.ok', { t: pct, m: R.near.of })) + (R.near.at85 ? ' ' + tr('fk.near.85', { n: R.near.at85 }) : ''),
        extra: (R.near.pairs.length ? '<ul class="minteg-fk-rows">' + R.near.pairs.slice(0, 15).map(function (p) { return '<li>' + bdi(p.a + ' ↔ ' + p.b) + ' · ' + bdi(p.same + '/' + p.of) + '</li>'; }).join('') + '</ul>' : '') + bars(labels.map(function (l, i) { return [l, hist[i]]; }), T('fk.near.hist'), 'is-wide'),
        caution: T('fk.near.caution'), inn: list('fk.dup.inn'), how: T('fk.near.how'), cite: CITE.dup }));
    } else if (R.items >= 2) C.push(sig({ st: 'na', title: t('fk.near.t'), result: tr('fk.near.na'), how: T('fk.near.how'), cite: CITE.dup }));
    if (R.flat.ran) {
      var fr = R.flat.rows;
      C.push(sig({ st: fr.length ? 'flag' : R.flat.runsTotal ? 'info' : 'ok', title: t('fk.flat.t'), result: (fr.length ? tr('fk.flat.bad', { n: fr.length }) : tr('fk.flat.ok')) + (R.flat.runsTotal ? ' ' + tr('fk.flat.runs', { n: R.flat.runsTotal }) : ''),
        extra: (fr.length ? '<ul class="minteg-fk-rows"><li>' + t('rows') + ': ' + rowsList(fr.map(function (x) { return x.row + ' (' + x.value + ')'; })) + '</li></ul>' : '') + (R.flat.runs.length ? '<ul class="minteg-fk-rows"><li>' + rowsList(R.flat.runs.map(function (x) { return x.row + ': ' + x.run + '/' + x.of; }), 15) + '</li></ul>' : ''),
        inn: list('fk.flat.inn'), how: T('fk.flat.how'), cite: CITE.flat }));
    } else if (R.items) C.push(sig({ st: 'na', title: t('fk.flat.t'), result: tr('fk.flat.na'), how: T('fk.flat.how'), cite: CITE.flat }));
    if (R.range.ran) {
      var rr = R.range, codes = Object.keys(rr.codes);
      C.push(sig({ st: rr.total ? 'flag' : 'ok', title: t('fk.range.t'), result: (rr.total ? tr('fk.range.bad', { n: rr.total, lo: rr.lo, hi: rr.hi }) : tr('fk.range.ok', { lo: rr.lo, hi: rr.hi })) + (codes.length ? ' ' + tr('fk.range.codes', { c: codes.join('، ') }) : ''),
        extra: rr.total ? '<ul class="minteg-fk-rows">' + rr.cells.slice(0, 20).map(function (c) { return '<li>' + t('row', { n: c.row }) + ' · <bdi dir="auto">' + esc(c.col) + '</bdi> · ' + bdi(c.value) + ' · ' + t('fk.range.why.' + c.why) + '</li>'; }).join('') + (rr.total > 20 ? '<li>' + t('more', { n: rr.total - 20 }) + '</li>' : '') + '</ul>' : '', inn: list('fk.range.inn') }));
    }
    if (!R.digits.length) C.push(sig({ st: 'na', title: t('fk.dig.t'), result: tr('fk.dig.none'), how: T('fk.dig.how'), cite: CITE.digits }));
    R.digits.forEach(function (dg) {
      if (!dg.ran) { C.push(sig({ st: 'na', title: t('fk.dig.t'), result: tr('fk.dig.na', { col: dg.col, n: dg.n }), how: T('fk.dig.how'), cite: CITE.digits })); return; }
      var bad = dg.p != null && dg.p < 0.01;
      C.push(sig({ st: bad ? 'flag' : 'ok', title: t('fk.dig.t'), result: tr(bad ? 'fk.dig.bad' : 'fk.dig.ok', { col: dg.col, df: dg.df, chi: num(dg.chi2, 1), p: dg.p < 0.001 ? '< .001' : num(dg.p, 3).replace(/^0/, ''), n: dg.n }) + (dg.small ? ' ' + tr('fk.dig.small') : ''),
        extra: bars(dg.counts.map(function (c, i) { return [String(i), c]; }), T('fk.dig.chart', { col: dg.col })), caution: T('fk.dig.caution'), how: T('fk.dig.how'), cite: CITE.digits }));
    });
    return C.join('');
  }

  /* ---------- references ---------- */
  function fkRefs(box, main) {
    var doc = X.ses.doc, key = (H.data('explore') || {}).key || '';
    var oneForm = '<details class="minteg-fk-one"' + (doc ? '' : ' open') + '><summary>' + t('fk.refs.one') + '</summary><form id="fk-one" class="minteg-fk-form" novalidate><label for="fk-one-q" class="minteg-fk-f is-wide"><span>' + t('fk.refs.one.l') + '</span><input id="fk-one-q" type="text" dir="auto" autocomplete="off" placeholder="10.1177/1948550616673876"></label><p class="minteg-fk-go"><button class="btn" type="submit">' + t('fk.check') + '</button></p></form><ol class="minteg-sigs" id="fk-one-out" aria-live="polite"></ol></details>';
    var pred = '<aside class="minteg-fk-pred" aria-labelledby="fk-pred-h"><h2 id="fk-pred-h">' + t('fk.pred.h') + '</h2><p>' + t('fk.pred.s') + '</p><p class="minteg-cite" dir="ltr" lang="en">' + CITE.pred + '</p></aside>';
    var head = '<div class="minteg-fk-calc-in"><h2 class="minteg-sec">' + t('fk.refs.h') + '</h2><p class="muted minteg-sec-lead">' + t('fk.refs.lead') + '</p><p class="minteg-local">' + X.ic('link') + t('fk.refs.sent') + '</p></div>';
    if (!doc) {
      box.innerHTML = '<section class="minteg-fk-refs">' + head + '<p class="minteg-cover">' + t('open.doc') + ' · <a href="#integrity">' + t('or.open.home') + '</a></p>' + oneForm + '</section>' + pred;
      bindOne(box, key); return;
    }
    var M = X.ses.M, V = X.ses.V, vr = X.ses.vr, counts = { verified: 0, partial: 0, 'doi-other': 0, notfound: 0, retracted: 0, wait: 0 };
    M.refs.forEach(function (r) { var v = V[r.i]; if (!v || v.status === 'error') counts.wait++; else { if (counts[v.status] != null) counts[v.status]++; if (v.work && v.work.retracted) counts.retracted++; } });
    var done = M.refs.length - counts.wait;
    var sum = '<ul class="minteg-fk-sum" aria-label="' + t('fk.refs.sum') + '">' + ['retracted', 'doi-other', 'partial', 'notfound', 'verified', 'wait'].map(function (k) { return '<li class="k-' + k + '"><b class="num">' + counts[k] + '</b><span>' + t('fk.r.' + k) + '</span></li>'; }).join('') + '</ul>';
    var cards = M.refs.map(function (r) { return refCard(r, V[r.i]); }).join('');
    box.innerHTML = '<section class="minteg-fk-refs">' + head + (M.refs.length ? sum + '<div class="minteg-fk-verify"><button class="btn primary" type="button" id="fk-verify"' + (vr.on ? ' disabled' : '') + '>' + t(done ? 'fk.refs.again' : 'fk.refs.go') + '</button>' +
      (vr.on ? '<button class="btn ghost" type="button" id="fk-vstop">' + t('stop') + '</button>' : '') + '<p class="minteg-status' + (vr.on ? '' : ' is-done') + '" id="fk-vstat" role="status" aria-live="polite"' + (vr.on || vr.err ? '' : ' hidden') + '>' + esc(vr.err || (vr.on ? T('fk.refs.progress', { n: vr.n, t: vr.of }) : '')) + '</p>' +
      (key ? '' : '<p class="small muted">' + T('or.key.n') + '</p>') + '</div><ol class="minteg-sigs minteg-fk-reflist">' + cards + '</ol>' : '<p class="minteg-cover">' + t('fk.refs.none') + '</p>') + oneForm + '</section>' + pred;
    var vb = $('#fk-verify', box); if (vb) vb.addEventListener('click', function () { X.verifyAll(main, function () { if (/^#integrity\/fake\/refs/.test(location.hash)) fkRefs(box, main); }, function (n, of) { var s = $('#fk-vstat', box); if (s) { s.hidden = false; s.textContent = T('fk.refs.progress', { n: n, t: of }); } }); fkRefs(box, main); });
    var sb = $('#fk-vstop', box); if (sb) sb.addEventListener('click', function () { X.ses.vr.stop = true; });
    bindOne(box, key);
  }
  function refStatus(v) { if (!v || v.status === 'error') return 'wait'; if (v.work && v.work.retracted) return 'retracted'; return v.status; }
  function refCard(r, v) {
    var s = refStatus(v), st = s === 'verified' ? 'ok' : s === 'wait' || s === 'skip' ? 'na' : 'flag', ev = [], inn = null;
    if (v && v.work) {
      var w = v.work;
      ev.push(T('fk.r.inindex', { t: w.title + (w.year ? ' (' + w.year + ')' : '') + (w.venue ? ', ' + w.venue : '') }));
      if (v.ts != null && r.title && v.ts < 0.9) ev.push(T('fk.r.title', { p: Math.round(v.ts * 100) }));
      if (v.firstOk === false) ev.push(T('fk.r.first', { a: r.first }));
      if (v.yd) ev.push(T('fk.r.year', { a: r.year, b: w.year }));
      if (w.doaj === true) ev.push(T('fk.r.doaj.y')); else if (w.doaj === false) ev.push(T('fk.r.doaj.n'));
      if (w.lists) ev.push(w.lists.length ? T('fk.r.lists', { n: w.lists.length, l: w.lists.slice(0, 8).join(', ') + (w.lists.length > 8 ? '…' : '') }) : T('fk.r.nolists'));
    }
    if (s === 'retracted') inn = list('fk.r.ret.inn'); else if (s === 'notfound') inn = list('fk.r.nf.inn'); else if (s === 'partial' || s === 'doi-other') inn = list('fk.r.mis.inn');
    var links = v && v.work ? '<p class="minteg-fk-links">' + (v.work.id ? '<a href="' + esc(v.work.id) + '" target="_blank" rel="noopener noreferrer">' + X.ic('link') + t('or.src.open') + '</a>' : '') + (v.work.notices || []).map(function (n) { return '<a href="' + esc(n.id) + '" target="_blank" rel="noopener noreferrer">' + X.ic('link') + t('fk.r.notice') + '</a>'; }).join('') + '</p>' : '';
    return sig({ st: st, title: '<span class="minteg-fk-refn num">' + (r.i + 1) + '</span> <span dir="auto">' + esc(r.text.length > 220 ? r.text.slice(0, 220) + '…' : r.text) + '</span>', result: '<span class="minteg-vs">' + t('fk.r.' + s) + '</span>' + (r.doi ? ' <span dir="ltr" class="minteg-ltr small">doi:' + esc(r.doi) + '</span>' : ''),
      extra: (ev.length ? '<ul class="minteg-fk-ev">' + ev.map(function (e) { return '<li>' + X.rich(e) + '</li>'; }).join('') + '</ul>' : '') + links, inn: inn, how: st === 'na' ? '' : T('fk.refs.lead'), cite: CITE.refs });
  }
  function bindOne(box, key) {
    var f = $('#fk-one', box); if (!f) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = val(box, 'fk-one-q'), out = $('#fk-one-out', box); if (q.length < 8) return;
      var m = /\b(10\.\d{4,9}\/\S+)/.exec(q), r = { i: 0, text: q, doi: m ? m[1].replace(/[.,;)\]]+$/, '').toLowerCase() : '', title: m ? '' : q, first: '', year: '', venue: '', ar: /[؀-ۿ]/.test(q) };
      out.innerHTML = '<li class="minteg-status" role="status">' + t('loading') + '</li>';
      II().refs.verifyOne(r, { fetch: window.fetch.bind(window), key: key, wait: function () { return wait(220); } }).then(function (v) {
        if (v.status === 'error') { out.innerHTML = '<li class="err">' + esc(II().refs.ERR[v.err] || II().refs.ERR.net) + '</li>'; return; }
        out.innerHTML = refCard(r, v);
      });
    });
  }

  /* =================================================================== originality */
  function O() { return II().orig; }
  function origState() { return X.ses.or || (X.ses.or = { oa: true, sem: false, keep: false, report: null, running: false, stop: false, pasted: null, files: [], prog: '' }); }
  /* The text being checked: the open document (with its reference list located by the references check) or pasted text. */
  function current() {
    var st = origState(), doc = X.ses.doc;
    if (st.pasted) return { name: st.pasted.name, text: st.pasted.text, refs: undefined };
    if (!doc) return null;
    var refs = null;
    try { var l = II().refs.findList(doc); if (l && l.from >= 0) refs = [doc.starts[Math.max(0, l.head >= 0 ? l.head : l.from)], l.to < doc.paras.length ? doc.starts[l.to] : doc.text.length]; } catch (e) { refs = undefined; }
    return { name: doc.name, text: doc.text, refs: refs };
  }
  function filesNow() {
    var fs = X.ses.sources.map(function (s) { return { name: s.name, kind: s.kind, text: s.text }; });
    if (X.D().opt.projects) II().sim.projectSources(H.state().projects).forEach(function (p) { fs.push({ name: p.name, kind: 'project', text: p.text }); });
    return fs;
  }
  function orig(main, sub, host) {
    X = host; ltrDir();
    var st = origState(), cur = current(), key = (H.data('explore') || {}).key || '';
    var D = cur ? O().prepare(cur.text, { refs: cur.refs }) : null;
    var semOk = !!key && D && D.lang !== 'ar';
    var plan = D ? O().plan(D, { semantic: st.sem && semOk }) : null;
    var files = filesNow();
    var textCard = '<section class="minteg-or-text" aria-labelledby="or-t-h"><h2 id="or-t-h" class="minteg-or-h">' + t('or.text.h') + '</h2>' + (cur ? '<p class="minteg-or-doc"><span class="minteg-or-docart">' + X.ART.file + '</span><span>' + X.rich(T('or.text.cur', { name: cur.name, w: D.words })) + '</span></p>' : '<p class="muted">' + t('or.text.none') + '</p><p><a class="btn" href="#integrity">' + t('or.open.home') + '</a></p>') +
      '<details class="minteg-paste"' + (cur ? '' : ' open') + '><summary>' + X.ic('paste') + t('or.paste') + '</summary><label for="or-ptext" class="sr">' + t('or.paste') + '</label><textarea id="or-ptext" rows="6" dir="auto"></textarea><p class="row"><button class="btn" type="button" id="or-pgo">' + t('or.paste.go') + '</button></p><p class="err" id="or-perr" role="alert"></p></details></section>';
    var l0 = '<section class="minteg-or-layer is-l0" aria-labelledby="or-l0-h"><p class="minteg-or-tag">' + t('or.l0.tag') + '</p><h2 id="or-l0-h" class="minteg-or-h">' + t('or.l0.h') + '</h2><p class="small muted">' + t('or.l0.s') + '</p>' +
      (X.ses.sources.length ? '<ul class="minteg-or-files">' + X.ses.sources.map(function (s, i) { return '<li><span dir="auto">' + esc(s.name) + '</span><span class="muted small">' + t('or.kind.' + s.kind) + ' · ' + bdi(X.nf(s.words)) + '</span><button type="button" class="btn icon" data-orrm="' + i + '" aria-label="' + t('or.l0.rm', { name: s.name }) + '">' + H.ic('close') + '</button></li>'; }).join('') + '</ul>' : '<p class="muted small">' + t('or.l0.none') + '</p>') +
      '<div class="minteg-or-add"><label for="or-kind" class="minteg-fk-f"><span>' + t('or.l0.kind') + '</span><select id="or-kind">' + ['own', 'paper', 'batch'].map(function (k) { return '<option value="' + k + '"' + (k === 'paper' ? ' selected' : '') + '>' + t('or.kind.' + k) + '</option>'; }).join('') + '</select></label>' +
      '<input type="file" id="or-file" class="minteg-offscreen" multiple accept=".docx,.pdf,.txt"><label class="btn minteg-filebtn" for="or-file">' + X.ic('up') + t('or.l0.add') + '</label></div><p class="minteg-status" id="or-fstat" role="status" aria-live="polite" hidden></p><p class="err" id="or-ferr" role="alert"></p></section>';
    var share = plan ? Math.round(plan.share * 1000) / 10 : 0;
    var l1 = '<section class="minteg-or-layer is-l1" aria-labelledby="or-l1-h"><p class="minteg-or-tag">' + t('or.l1.tag') + '</p><h2 id="or-l1-h" class="minteg-or-h">' + t('or.l1.h') + '</h2><p class="small muted">' + t('or.l1.s') + '</p>' +
      '<label class="check" for="or-oa"><input type="checkbox" id="or-oa"' + (st.oa ? ' checked' : '') + '><span>' + t('or.l1.on') + '</span></label>' +
      (semOk ? '<label class="check" for="or-sem"><input type="checkbox" id="or-sem"' + (st.sem ? ' checked' : '') + '><span>' + t('or.sem') + '</span></label>' : '') +
      (plan && st.oa ? '<p class="minteg-or-send">' + X.ic('link') + '<span>' + (plan.queries.length ? tr('or.send', { n: plan.queries.length, w: plan.sent, p: share }) : tr('or.send.0')) + '</span></p>' +
        (plan.queries.length ? '<details class="minteg-or-q"><summary>' + t('or.send.list') + '</summary><ol>' + plan.queries.map(function (q) { return '<li><span class="minteg-or-mode">' + t('or.mode.' + q.mode) + '</span> <q dir="auto">' + esc(q.text) + '</q></li>'; }).join('') + '</ol></details>' : '') : '') +
      '<p class="small muted">' + (key ? t('or.key.y') : T('or.key.n')) + '</p></section>';
    var runbar = '<div class="minteg-or-run"><button class="btn primary big" type="button" id="or-run"' + (!D || st.running ? ' disabled' : '') + '>' + t(st.report ? 'or.run.again' : 'or.run') + '</button>' + (st.running ? '<button class="btn ghost" type="button" id="or-stop">' + t('stop') + '</button>' : '') +
      '<p class="minteg-status" id="or-stat" role="status" aria-live="polite"' + (st.running ? '' : ' hidden') + '>' + esc(st.prog || '') + '</p><p class="err" id="or-err" role="alert"></p></div>';
    main.innerHTML = X.shell('minteg-or', X.crumb('#integrity', T('crumb')) + header('or.kicker', 'or.h1', 'or.lead') + note() +
      '<div class="minteg-or-setup minteg-noprint">' + textCard + '<div class="minteg-or-layers">' + l0 + l1 + '</div>' + runbar + '</div>' +
      '<div id="or-report">' + (st.report ? reportHTML(st) : '') + '</div>' + savedHTML() +
      '<aside class="minteg-or-ai minteg-noprint" aria-labelledby="or-ai-h"><h2 id="or-ai-h">' + t('or.ai.h') + '</h2><p>' + t('or.ai.s') + '</p><p class="minteg-cite" dir="ltr" lang="en">' + CITE.ai + '</p><p><a class="btn" href="#integrity/auth">' + t('or.ai.link') + '</a></p></aside>');
    bindOrig(main, st, D, plan, key, cur);
  }
  function rerender(main) { if (/^#integrity\/orig/.test(location.hash)) orig(main, '', X); }
  function bindOrig(main, st, D, plan, key, cur) {
    var pg = $('#or-pgo', main);
    if (pg) pg.addEventListener('click', function () {
      var txt = $('#or-ptext', main).value; if (O().tokens(txt).length < 40) { $('#or-perr', main).textContent = T('or.paste.short'); return; }
      st.pasted = { name: T('or.paste'), text: txt }; st.report = null; rerender(main);
    });
    $('#or-oa', main).addEventListener('change', function () { st.oa = this.checked; rerender(main); });
    var sm = $('#or-sem', main); if (sm) sm.addEventListener('change', function () { st.sem = this.checked; rerender(main); });
    $$('[data-orrm]', main).forEach(function (b) { b.addEventListener('click', function () { X.ses.sources.splice(+b.getAttribute('data-orrm'), 1); X.simRun(); rerender(main); }); });
    $('#or-file', main).addEventListener('change', function () {
      var fl = Array.prototype.slice.call(this.files || []), kind = $('#or-kind', main).value, err = $('#or-ferr', main); this.value = '';
      if (!fl.length) return;
      var s = $('#or-fstat', main); s.hidden = false; s.textContent = T('loading');
      fl.reduce(function (p, f) { return p.then(function () { return X.readSource(f, kind).catch(function (e) { err.textContent = '«' + f.name + '»: ' + X.errText(e); }); }); }, Promise.resolve()).then(function () { X.simRun(); var keep = err.textContent; rerender(main); if (keep) $('#or-ferr', main).textContent = keep; });
    });
    var stop = $('#or-stop', main); if (stop) stop.addEventListener('click', function () { st.stop = true; });
    $('#or-run', main).addEventListener('click', function () {
      var files = filesNow();
      if (!files.length && !st.oa) { $('#or-err', main).textContent = T('or.run.need'); return; }
      run(main, st, D, plan, key, cur, files);
    });
    bindReport(main, st);
  }
  function run(main, st, D, plan, key, cur, files) {
    st.running = true; st.stop = false; st.prog = T('or.comparing'); rerender(main);
    var useOA = st.oa && plan.queries.length;
    var p = useOA ? O().search(plan.queries, { fetch: window.fetch.bind(window), key: key, wait: wait, progress: function (i, n) { st.prog = T('or.progress', { n: i, t: n }); var s = $('#or-stat'); if (s) s.textContent = st.prog; }, stopped: function () { return st.stop; } }) : Promise.resolve(null);
    p.then(function (s) {
      var rep = O().report({ doc: D, files: files, search: s, plan: s ? plan : null, offline: !st.oa });
      st.report = rep; st.files = files; st.D = D; st.name = cur.name; st.running = false; st.prog = '';
      st.err = s && s.err ? s.err : '';
      rerender(main);
      var el = $('#or-report', main); if (el) el.scrollIntoView({ block: 'start' });
    });
  }
  function srcText(st, m) { if (m.src[0] === 'f') { var f = st.files[+m.src.slice(1)]; return f ? f.text : ''; } var c = st.report.candidates[+m.src.slice(1)]; return c ? c.text.value : ''; }
  function srcCard(st, m) {
    if (m.src[0] === 'f') { var f = st.files[+m.src.slice(1)] || {}; return '<p class="minteg-or-src">' + X.ic('lock') + '<span>' + X.rich(T('or.src.file', { name: f.name || '' })) + ' · ' + t('or.kind.' + (f.kind || 'paper')) + '</span></p>'; }
    var c = st.report.candidates[+m.src.slice(1)] || {};
    var who = (c.authors || []).slice(0, 3).join(', ') + ((c.authors || []).length > 3 ? ' et al.' : '');
    return '<div class="minteg-or-src is-oa"><p class="minteg-or-srct" dir="auto">' + esc(c.title || '') + '</p><p class="small muted" dir="auto">' + esc([who, c.year, c.venue].filter(Boolean).join(' · ')) + '</p>' +
      '<p class="small">' + (c.retracted ? '<span class="minteg-vs vs-bad">' + t('or.src.retracted') + '</span> ' : '') + t(c.text && c.text.kind === 'abstract' ? 'or.src.abstract' : 'or.src.title') + (c.url ? ' · <a href="' + esc(c.url) + '" target="_blank" rel="noopener noreferrer">' + t('or.src.open') + '</a>' : '') + (c.doi ? ' · <a href="' + esc(c.doi) + '" target="_blank" rel="noopener noreferrer" dir="ltr">' + esc(c.doi.replace('https://doi.org/', 'doi:')) + '</a>' : '') + '</p></div>';
  }
  /* the passage with highlights and a little context, never past its own line (paragraph) */
  function marked(text, s, e, spans, pad) {
    var ls = text.lastIndexOf('\n', s - 1) + 1, le = text.indexOf('\n', e); if (le < 0) le = text.length;
    var a = Math.max(ls, s - pad), b = Math.min(le, e + pad);
    while (a > ls && /\S/.test(text[a - 1])) a--;
    while (b < le && /\S/.test(text[b])) b++;
    var out = a > ls ? '…' : '', at = a;
    spans.filter(function (x) { return x[1] > a && x[0] < b; }).sort(function (x, y) { return x[0] - y[0]; }).forEach(function (x) { var x0 = Math.max(x[0], at), x1 = Math.min(x[1], b); if (x1 <= x0) return; out += esc(text.slice(at, x0)) + '<mark>' + esc(text.slice(x0, x1)) + '</mark>'; at = x1; });
    return out + esc(text.slice(at, b)) + (b < le ? '…' : '');
  }
  function passage(st, m) {
    var D = st.D, st2 = srcText(st, m), ev = [];
    var dSpans = m.kind === 'vocab' ? [m.doc] : m.hl.map(function (h) { return [h[0], h[1]]; }), sSpans = m.kind === 'vocab' ? [m.candRange] : m.hl.map(function (h) { return [h[2], h[3]]; });
    if (m.kind === 'vocab') ev.push(T('or.ev.vocab', { m: m.evidence.shared, n: m.evidence.of })); else ev.push(m.kind === 'verbatim' ? T('or.ev.verbatim', { n: m.words }) : T('or.ev.near', { m: m.matched, n: m.words }));
    if (m.evidence.common) ev.push(T('or.ev.' + m.evidence.common));
    ev.push(T(m.evidence.quoted ? 'or.ev.q1' : 'or.ev.q0'));
    ev.push(m.evidence.cited ? T('or.ev.c1', { c: m.evidence.cites.slice(0, 2).join(' ') }) : T('or.ev.c0'));
    if (m.evidence.citeMatch === 'same') ev.push(T('or.ev.same')); else if (m.evidence.citeMatch === 'different') ev.push(T('or.ev.diff'));
    return '<li class="minteg-or-p c-' + m.category + '" id="or-' + m.id + '"><div class="minteg-side"><figure><figcaption>' + t('or.yours') + '</figcaption><blockquote dir="auto">' + marked(D.text, m.doc[0], m.doc[1], dSpans, 60) + '</blockquote></figure>' +
      '<figure><figcaption>' + t('or.theirs') + '</figcaption><blockquote dir="auto">' + marked(st2, m.candRange[0], m.candRange[1], sSpans, 60) + '</blockquote></figure></div>' + srcCard(st, m) +
      '<ul class="minteg-fk-ev">' + ev.map(function (e) { return '<li>' + X.rich(e) + '</li>'; }).join('') + '</ul><p class="minteg-or-act"><b>' + t('or.act.' + m.category) + '</b>' + (m.category === 'quoted_cited' && m.words > 40 ? '' : '') + '</p></li>';
  }
  function coverage(rep, st) {
    var L0 = rep.layers[0].sources[0], L1 = rep.layers[1].sources[0], did = [], q = L1.queries, nq = q.phrase + q.keywords + q.semantic;
    if (rep.layers[0].searched) did.push(T('or.cov.files', { n: L0.files, w: L0.words, own: L0.own ? T('or.cov.own', { n: L0.own }) : '' }));
    if (rep.layers[1].searched) did.push(T('or.cov.oa', { q: nq, ph: q.phrase, kw: q.keywords, sem: q.semantic ? T('or.cov.sem', { n: q.semantic }) : '', c: L1.candidates, a: L1.textKinds.abstract, t: L1.textKinds.title }));
    if (L1.err && L1.err !== 'off') did.push(T('or.cov.oa.err', { why: T('or.why.' + L1.err), q: nq, p: L1.planned }));
    var sent = rep.sentWords ? T('or.cov.sent.y', { n: rep.queries.length, w: rep.sentWords, p: Math.round(rep.sentShare * 1000) / 10 }) : T('or.cov.sent.n');
    return { did: did, didnt: rep.notSearched.map(function (k) { return T('or.ns.' + k); }), mean: T('or.cov.meaning'), sent: sent, skipped: rep.skipped ? T('or.cov.skipped', { r: rep.skipped.refs, f: rep.skipped.formula, b: rep.skipped.boiler }) : '', engine: T('or.engine', { v: rep.engine.version }) };
  }
  function coverageText(rep, st) { var c = coverage(rep, st); return [T('or.cov.did') + ': ' + c.did.join(' ') , T('or.cov.didnt') + ': ' + c.didnt.join('؛ '), T('or.cov.mean') + ': ' + c.mean, T('or.cov.sent') + ': ' + c.sent].join('\n'); }
  function reportHTML(st) {
    var rep = st.report, cats = O().ORDER, by = {}, cov = coverage(rep, st);
    rep.matches.forEach(function (m) { (by[m.category] = by[m.category] || []).push(m); });
    var ledger = cats.filter(function (c) { return c !== 'common' && rep.totals[c].passages; }).map(function (c) { return '<li class="c-' + c + (O().ACTION[c] ? ' is-act' : '') + '"><span class="minteg-or-dot" aria-hidden="true"></span><a href="#or-g-' + c + '" data-jump="or-g-' + c + '">' + t('or.cat.' + c) + '</a><span class="num">' + t('or.words', { n: rep.totals[c].words }) + '</span><span class="num muted">' + t('or.passages', { n: rep.totals[c].passages }) + '</span></li>'; }).join('');
    var groups = cats.filter(function (c) { return c !== 'common' && by[c]; }).map(function (c) { return '<section class="minteg-or-g" id="or-g-' + c + '" aria-labelledby="or-gh-' + c + '"><h3 id="or-gh-' + c + '" class="c-' + c + '"><span class="minteg-or-dot" aria-hidden="true"></span><span>' + t('or.cat.' + c) + ' <span class="num muted">(' + by[c].length + ')</span></span></h3><ol class="minteg-or-ps">' + by[c].slice(0, 60).map(function (m) { return passage(st, m); }).join('') + '</ol></section>'; }).join('');
    var common = by.common ? '<details class="minteg-or-common"><summary>' + t('or.show.common', { n: by.common.length }) + '</summary><ol class="minteg-or-ps">' + by.common.slice(0, 40).map(function (m) { return passage(st, m); }).join('') + '</ol></details>' : '';
    var errNote = st.err && st.err !== 'off' ? '<p class="minteg-or-warn" role="status">' + t('or.err.' + (st.err === 'time' || st.err === 'server' || st.err === 'bad' || st.err === 'shape' ? 'net' : st.err)) + '</p>' : '';
    return '<section class="minteg-or-rep" aria-labelledby="or-rep-h"><header class="minteg-or-rephead"><p class="minteg-eyebrow">' + t('or.print.h') + '</p><h2 id="or-rep-h" class="minteg-sec">' + t('or.rep.h') + '</h2><p class="small muted">' + X.rich(T('or.rep.when', { name: st.name, w: rep.words, at: stamp(rep.createdAt) })) + '</p></header>' + errNote +
      '<div class="minteg-or-sum"><div class="minteg-or-act-n"><p class="minteg-or-big">' + tr('or.action', { n: rep.actionWords }) + '</p><p class="small">' + t('or.action.s') + '</p></div>' + (ledger ? '<ul class="minteg-or-ledger">' + ledger + '</ul>' : '<p class="minteg-or-none">' + t('or.none') + '</p>') + '</div>' +
      groups + common +
      '<section class="minteg-or-cov" aria-labelledby="or-cov-h"><h3 id="or-cov-h">' + t('or.cov.h') + '</h3><dl><div><dt>' + t('or.cov.did') + '</dt><dd>' + (cov.did.length ? cov.did.map(function (x) { return '<p>' + X.rich(x) + '</p>'; }).join('') : '—') + '</dd></div>' +
        '<div><dt>' + t('or.cov.didnt') + '</dt><dd><ul>' + cov.didnt.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></dd></div><div><dt>' + t('or.cov.mean') + '</dt><dd>' + esc(cov.mean) + '</dd></div>' +
        '<div><dt>' + t('or.cov.sent') + '</dt><dd>' + X.rich(cov.sent) + (cov.skipped ? '<p class="small muted">' + X.rich(cov.skipped) + '</p>' : '') + '</dd></div></dl><p class="small muted">' + X.rich(cov.engine) + '</p><p class="minteg-cite" dir="ltr" lang="en">' + CITE.engine + '</p></section>' +
      '<div class="minteg-or-out minteg-noprint"><button class="btn primary" type="button" id="or-print">' + H.ic('print') + t('print') + '</button><button class="btn" type="button" id="or-json">' + H.ic('download') + t('json') + '</button>' +
        '<label class="check" for="or-keep"><input type="checkbox" id="or-keep"' + (st.keep ? ' checked' : '') + '><span>' + t('or.save.text') + '</span></label><button class="btn ghost" type="button" id="or-save">' + t('or.save') + '</button></div></section>';
  }
  function saved() { var d = X.D(); if (!Array.isArray(d.orig)) d.orig = []; return d.orig; }
  function savedHTML() {
    var s = saved(); if (!s.length) return '';
    return '<section class="minteg-or-saved minteg-noprint" aria-labelledby="or-sv-h"><h2 id="or-sv-h" class="minteg-or-h">' + t('or.saved.h') + '</h2><ul>' + s.map(function (r, i) {
      return '<li><span dir="auto">' + esc(r.name) + '</span><span class="muted small">' + bdi(stamp(r.at)) + ' · ' + X.rich(T('or.action', { n: r.actionWords })) + (r.passages ? ' · ' + bdi(String(r.passages.length)) : '') + '</span><button type="button" class="btn ghost" data-orsv="' + i + '">' + t('or.saved.rm') + '</button></li>';
    }).join('') + '</ul></section>';
  }
  function bindReport(main, st) {
    var pr = $('#or-print', main); if (pr) pr.addEventListener('click', function () { window.print(); });
    var js = $('#or-json', main);
    if (js) js.addEventListener('click', function () {
      var rep = st.report, o = JSON.parse(JSON.stringify(rep));
      o.tool = 'OSOM — ' + T('or.print.h'); o.note = T('note'); o.document = { name: st.name, words: rep.words, processedLocally: true }; o.coverageText = coverageText(rep, st);
      o.matches.forEach(function (m) { m.text = st.D.text.slice(m.doc[0], m.doc[1]); delete m.hl; });
      o.candidates = o.candidates.map(function (c) { return { id: c.id, title: c.title, authors: c.authors, year: c.year, venue: c.venue, doi: c.doi, url: c.url, textKind: c.text.kind, retracted: c.retracted }; });
      X.download('osom-originality-' + rep.createdAt.slice(0, 10) + '.json', JSON.stringify(o, null, 2), 'application/json');
    });
    var kp = $('#or-keep', main); if (kp) kp.addEventListener('change', function () { st.keep = kp.checked; });
    var sv = $('#or-save', main);
    if (sv) sv.addEventListener('click', function () {
      var rep = st.report, s = saved(), it = { at: rep.createdAt, name: st.name, words: rep.words, actionWords: rep.actionWords, totals: rep.totals, layers: rep.layers, notSearched: rep.notSearched, sentShare: rep.sentShare, engine: rep.engine.version };
      if (st.keep) it.passages = rep.matches.map(function (m) { return { category: m.category, text: st.D.text.slice(m.doc[0], m.doc[1]).slice(0, 600) }; });
      s.unshift(it); while (s.length > 5) s.pop(); H.save(); H.toast(T('or.save')); rerender(main);
    });
    $$('[data-orsv]', main).forEach(function (b) { b.addEventListener('click', function () { saved().splice(+b.getAttribute('data-orsv'), 1); H.save(); rerender(main); }); });
    $$('[data-jump]', main).forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); var el = document.getElementById(a.getAttribute('data-jump')); if (el) { el.scrollIntoView({ block: 'start' }); var h = $('h3', el); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } } }); });
  }

  /* home: the two cards that lead here */
  function homeCards() {
    var hT = T;
    return '<section class="minteg-deep" aria-labelledby="mi-deep-h"><div class="minteg-deep-head"><h2 id="mi-deep-h" class="minteg-sec">' + esc(hT('home.h')) + '</h2><p class="muted">' + esc(hT('home.lead')) + '</p></div><div class="minteg-deep-grid">' +
      ['fake', 'orig'].map(function (k) { return '<a class="minteg-deep-card is-' + k + '" href="#integrity/' + k + '"><span class="minteg-deep-art">' + ART[k] + '</span><strong>' + esc(hT('home.' + k + '.t')) + '</strong><span class="minteg-deep-s">' + esc(hT('home.' + k + '.s')) + '</span><span class="minteg-deep-f" dir="auto">' + esc(hT('home.' + k + '.f')) + '</span></a>'; }).join('') + '</div></section>';
  }

  var HI = window.HubIntegrity = window.HubIntegrity || {};
  HI.ui2 = { fake: fake, orig: orig, homeCards: homeCards, ART: ART };
})();
