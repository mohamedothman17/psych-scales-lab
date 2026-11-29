/* Three tabs of a case: «التشخيصات المحتملة» (several candidate diagnoses with transparent evidence strength),
   «الرؤية» (formulation: 5P, lenses, what would change my mind, next question, sequencing, prognosis) and
   «النمط المتكرر» (recurring patterns across dated records). Everything is a hypothesis for a qualified specialist.
   Loaded on demand by mod-cases.js; reads only what this device stores and sends nothing. */
(function () {
  'use strict';
  var made = null;
  window.HubCasesReason = function (A) {
    if (made) return made;
    var H = A.H, esc = H.esc, $ = H.$, $$ = H.$$, E = window.HubCasesEngine, X = window.HubCasesDx, u = window.HubCasesUI.u, SHOW = window.HubCasesUI.SHOW;
    var LB = { strong: u('lb.strong'), mid: u('lb.mid'), weak: u('lb.weak'), insuf: u('lb.insuf'), out: u('lb.out') };
    var SRC = { spec: [u('src.spec.l'), u('src.spec')], parent: [u('src.parent.l'), u('src.parent')], teacher: [u('src.teacher.l'), u('src.teacher')], child: [u('src.child.l'), u('src.child')], obs: [u('src.obs.l'), u('src.obs')] };
    var DXBY = {}; X.DX.forEach(function (d) { DXBY[d.id] = d; });
    function fl(k) { var f = X.F[k.replace(/^!/, '')]; return f ? f[0] : k; }
    function gateLabel(d, k) { var g = (d.gates || []).filter(function (x) { return x[0] === k; })[0]; return g && g[1] ? g[1] : fl(k); }
    function dxName(id) { var d = DXBY[id]; return d ? d.ar : id; }

    /* ---------- from a stored case to elements the engine reads ---------- */
    function derive(c) {
      var els = [], F = X.FROM, places = {};
      function add(k, inf, neg) {
        els.push({ k: k, inf: inf, neg: !!neg });
        if (neg) return;
        (F.imply[k] || []).forEach(function (j) { els.push({ k: j, inf: inf }); });
        (F.deny[k] || []).forEach(function (j) { els.push({ k: j, inf: inf, neg: true }); });
      }
      (c.chips || []).forEach(function (x) {
        var inf = x.inf || 'spec';
        if (x.k) { add(x.k, inf); (F.key[x.k] || []).forEach(function (j) { add(j, inf); }); if (x.c === 'set') places[x.k] = 1; }
        (x.t || []).forEach(function (t) { (F.tag[t] || []).forEach(function (j) { add(j, inf); }); });
      });
      Object.keys(c.deny || {}).forEach(function (inf) { (c.deny[inf] || []).forEach(function (k) { add(k, inf, true); }); });
      if (places.home && places.school) add('multi', 'spec');
      var chk = (c.intake || {}).chk || {};
      if (chk.hear === 'prob') add('hearingcue', 'spec'); if (chk.vis === 'prob') add('visioncue', 'spec');
      if (chk.sleep === 'prob') add('sleepcue', 'spec'); if (chk.health === 'prob') add('paincue', 'spec');
      if (['hear', 'vis', 'health'].every(function (k) { return chk[k] === 'ok'; })) add('checkedok', 'spec');
      return els;
    }
    /* A board: feature states, the assessed candidates and the live ones. input: {els, marks, age, chk, risk} */
    function board(inp) {
      var S = E.states(inp.els, inp.marks || {}), ctx = { age: inp.age }, res = E.assess(X.DX, S, ctx, X.EXCL), by = {};
      res.forEach(function (r) { by[r.id] = r; });
      var live = res.filter(function (r) { return r.label === 'strong' || r.label === 'mid' || r.label === 'weak'; });
      return { S: S, ctx: ctx, res: res, by: by, live: live, inp: inp };
    }
    function caseBoard(c) { return board({ els: derive(c), marks: c.dxm || {}, age: (c.intake || {}).age, chk: (c.intake || {}).chk || {}, risk: A.risks(c).length }); }
    function val(B, k) { return E.val(B.S, k); }

    /* ---------- pieces ---------- */
    /* the label with a four-cell meter: the number of filled cells is the level (strong 4 … insufficient 1, ruled out 0) */
    var LV = { strong: 4, mid: 3, weak: 2, insuf: 1, out: 0 };
    function badge(l) { return '<span class="mcases-lb l-' + l + '"><span class="m" aria-hidden="true">' + [1, 2, 3, 4].map(function (i) { return '<i' + (i <= LV[l] ? ' class="on"' : '') + '></i>'; }).join('') + '</span><b>' + esc(LB[l]) + '</b></span>'; }
    function ruleText(r) {
      var d = DXBY[r.id], v = { k: r.k, K: r.K, need: r.need, g: r.gMet, n: r.nsrc, u: r.gUnk, c: (r.coreMiss || []).map(function (k) { return '«' + fl(k) + '»'; }).join('، ') };
      if (r.why === 'excl') return u('rule.excl') + ' ' + r.excl.map(function (x) { return x.why; }).join(' ');
      if (r.why === 'hard') return u('rule.hard', { g: r.hard.map(function (k) { return '«' + gateLabel(d, k) + '»'; }).join('، ') });
      if (r.why === 'few') return u('rule.few', v);
      if (r.why === 'nocore') return u('rule.nocore', v);
      if (r.why === 'all') return u('rule.all', v);
      var bits = (r.short || []).map(function (s) { return u('rule.' + s, v); });
      return u(r.why === 'most' ? 'rule.most' : 'rule.part', v) + (bits.length ? ' ' + bits.join('، ') + '.' : '');
    }
    function srcLetters(list) { return list.map(function (i) { var s = SRC[i] || [i, i]; return '<i class="mcases-inf i-' + esc(i) + '" title="' + esc(s[1]) + '" aria-label="' + esc(s[1]) + '">' + esc(s[0]) + '</i>'; }).join(''); }
    /* one feature row: a button that cycles the specialist's mark (unknown -> present -> absent -> as told), or plain text when read-only */
    function frow(B, k, ro, card, invert, core) {
      var key = k.replace(/^!/, ''), st = B.S[key], v = E.val(B.S, key), shown = invert ? (v === 'y' ? 'n' : v === 'n' ? 'y' : '?') : v, mark = (B.inp.marks || {})[key];
      var say = shown === 'y' ? u('f.y') : shown === 'n' ? u('f.n') : u('f.u');
      var lbl = invert ? u('f.not', { f: fl(key) }) : fl(key);
      var inner = '<b class="st" aria-hidden="true">' + (shown === 'y' ? '✓' : shown === 'n' ? '✕' : '؟') + '</b><span class="tx">' + esc(lbl) + (core ? ' <span class="mcases-core">' + esc(u('dx.core')) + '</span>' : '') + '</span><span class="who">' + (st && st.src.length && v === 'y' ? srcLetters(st.src) : '') + (st && st.neg.length ? '<small>' + esc(u('f.denied')) + ' ' + srcLetters(st.neg) + '</small>' : '') + (mark ? '<small class="mk">' + esc(u('f.mark')) + '</small>' : '') + '</span>';
      if (ro) return '<li class="mcases-frow v-' + shown + '"><span class="mcases-fb">' + inner + '</span></li>';
      return '<li class="mcases-frow v-' + shown + '"><button type="button" class="mcases-fb" data-act="mark" data-k="' + esc(key) + '" data-card="' + esc(card) + '" aria-label="' + esc(lbl + ': ' + say + '. ' + u('f.cycle')) + '">' + inner + '</button></li>';
    }
    function medLine(B, d) {
      if (!(d.med || []).length) return '';
      var chk = B.inp.chk;
      return '<div class="mcases-dxmed"><h4>' + esc(u('dx.med')) + '</h4><ul>' + d.med.map(function (m) {
        var M = X.MED[m], s = chk ? chk[M[1]] : null, t = !chk ? u('med.ask') : s === 'ok' ? u('med.ok') : s === 'prob' ? u('med.prob') : u('med.no');
        return '<li class="m-' + (!chk ? 'ask' : s || 'no') + '"><span>' + esc(M[0]) + '</span><b>' + esc(t) + '</b></li>';
      }).join('') + '</ul></div>';
    }
    function rateLine(d) {
      var R = d.rate && X.RATES[d.rate]; if (!R) return '';
      return '<p class="mcases-rate small">' + esc(u('dx.rate', { p: R[0], l: R[3], lo: R[1], hi: R[2] })) + ' <a href="' + esc(X.RATES.url) + '" target="_blank" rel="noopener noreferrer">' + esc(X.RATES.cite) + '</a> ' + esc(u('dx.rate2')) + '</p>';
    }
    function card(B, r, ro) {
      var d = DXBY[r.id], id = 'dx-' + d.id, open = r.label === 'strong' || r.label === 'mid';
      var codes = d.kind === 'dx' ? '<dl class="mcases-codes"><div><dt>DSM-5-TR</dt><dd><span dir="ltr" lang="en">' + esc(d.dsm[0]) + '</span> <b class="num" dir="ltr">' + esc(d.dsm[1]) + '</b></dd></div><div><dt>ICD-11</dt><dd><span dir="ltr" lang="en">' + esc(d.icd[0]) + '</span> <b class="num" dir="ltr">' + esc(d.icd[1]) + '</b></dd></div></dl>' : '<p class="mcases-ctxk small">' + esc(u('dx.ctx')) + '</p>';
      return '<article class="mcases-dx l-' + r.label + '" id="' + id + '"><header><div><h3>' + esc(d.ar) + ' <span class="en" dir="ltr" lang="en">(' + esc(d.en) + ')</span></h3>' + codes + '</div>' + badge(r.label) + '</header>' +
        '<p class="mcases-rule"><span class="k">' + esc(u('dx.rulek')) + '</span>' + esc(ruleText(r)) + '</p>' +
        '<details' + (open ? ' open' : '') + '><summary>' + esc(u('dx.detail', { k: r.k, K: r.K })) + '</summary><div class="mcases-dxcols"><div><h4>' + esc(u('dx.key')) + ' <span class="num">' + r.k + '/' + r.K + '</span></h4><ul class="mcases-fl">' + r.key.map(function (x) { return frow(B, x.k, ro, id, false, (d.core || []).indexOf(x.k) > -1); }).join('') + '</ul></div>' +
        (r.gates.length ? '<div><h4>' + esc(u('dx.gates')) + '</h4><ul class="mcases-fl">' + r.gates.map(function (g) {
          if (g.k === '@age') return '<li class="mcases-frow v-' + g.v + '"><span class="mcases-fb"><b class="st" aria-hidden="true">' + (g.v === 'y' ? '✓' : g.v === 'n' ? '✕' : '؟') + '</b><span class="tx">' + esc(gateLabel(d, g.k)) + '</span><span class="who"><small>' + esc(B.ctx.age ? u('dx.age', { a: B.ctx.age }) : u('dx.noage')) + '</small></span></span></li>';
          return frow(B, g.k, ro, id, g.k.charAt(0) === '!');
        }).join('') + '</ul>' + (r.gates.some(function (g) { var dg = d.gates.filter(function (x) { return x[0] === g.k; })[0]; return dg && dg[2]; }) ? '<p class="small muted">' + esc(u('dx.hardnote')) + '</p>' : '') + '</div>' : '') +
        (r.against.length ? '<div><h4>' + esc(u('dx.against')) + '</h4><ul class="mcases-fl">' + r.against.map(function (x) { return frow(B, x.k, ro, id); }).join('') + '</ul></div>' : '') + '</div>' +
        medLine(B, d) + rateLine(d) + (d.tx ? '<p class="mcases-tx"><b>' + esc(u('dx.tx')) + '</b> ' + esc(d.tx) + '</p>' : '') + '</details></article>';
    }
    function counts(B) { var o = { strong: 0, mid: 0, weak: 0, insuf: 0, out: 0 }; B.res.forEach(function (r) { o[r.label]++; }); return o; }
    /* by default: every candidate with some weight (strong, moderate, weak) and those ruled out despite evidence */
    function shown(B, all) { return B.res.filter(function (r) { return all || r.label === 'strong' || r.label === 'mid' || r.label === 'weak' || (r.label === 'out' && r.k > 0); }); }
    function ruleBox() {
      return '<details class="mcases-rules"><summary>' + esc(u('dx.how')) + '</summary><ol>' + ['out', 'insuf', 'strong', 'mid', 'weak'].map(function (l) { return '<li>' + badge(l) + '<span>' + esc(u('how.' + l)) + '</span></li>'; }).join('') + '<li><span class="mcases-core">' + esc(u('dx.core')) + '</span><span>' + esc(u('how.core')) + '</span></li></ol><p class="small muted">' + esc(u('how.note')) + '</p></details>';
    }
    function exclList(B) {
      var xs = []; B.res.forEach(function (r) { r.excl.forEach(function (x) { xs.push('<li><b>' + esc(dxName(x.by)) + '</b> ← <b>' + esc(dxName(r.id)) + '</b>: ' + esc(x.why) + '</li>'); }); });
      var hard = B.res.filter(function (r) { return r.why === 'hard' && r.k > 0; }).map(function (r) { return '<li><b>' + esc(dxName(r.id)) + '</b>: ' + esc(ruleText(r)) + '</li>'; });
      return xs.length || hard.length ? '<ul class="mcases-xl">' + xs.join('') + hard.join('') + '</ul>' : '<p class="muted small">' + esc(u('dx.noexcl')) + '</p>';
    }
    function pairList(B) {
      var live = {}; B.res.forEach(function (r) { if (r.label !== 'insuf' || r.k > 0) live[r.id] = r; });
      var items = X.PAIRS.filter(function (p) { return live[p[0]] && live[p[1]] && (live[p[0]].label !== 'insuf' || live[p[1]].label !== 'insuf'); });
      return items.length ? '<ul class="mcases-pairs">' + items.map(function (p) { return '<li><p><b>' + esc(dxName(p[0])) + '</b> <span aria-hidden="true">⇄</span><span class="sr">' + esc(u('pair.vs')) + '</span> <b>' + esc(dxName(p[1])) + '</b></p><p class="q">' + esc(p[2]) + '</p></li>'; }).join('') + '</ul>' : '<p class="muted small">' + esc(u('dx.nopairs')) + '</p>';
    }
    function coMap(B) {
      var live = {}; B.live.forEach(function (r) { live[r.id] = r; });
      var co = X.CO.filter(function (p) { return live[p[0]] && live[p[1]]; }), mim = X.PAIRS.filter(function (p) { return live[p[0]] && live[p[1]]; }), ex = [];
      B.res.forEach(function (r) { r.excl.forEach(function (x) { if (live[x.by]) ex.push([x.by, r.id]); }); });
      if (!co.length && !mim.length && !ex.length) return '<p class="muted small">' + esc(u('dx.nomap')) + '</p>';
      function li(p, cls, w) { return '<li class="' + cls + '"><b>' + esc(dxName(p[0])) + '</b><i aria-hidden="true"></i><span class="w">' + esc(w) + '</span><i aria-hidden="true"></i><b>' + esc(dxName(p[1])) + '</b></li>'; }
      return '<ul class="mcases-map">' + co.map(function (p) { return li(p, 'co', u('map.co')); }).join('') + mim.map(function (p) { return li(p, 'mim', u('map.mim')); }).join('') + ex.map(function (p) { return li(p, 'ex', u('map.ex')); }).join('') + '</ul><p class="small muted">' + esc(u('map.note')) + '</p>';
    }
    function warnings(B) {
      var liveIds = B.live.map(function (r) { return r.id; });
      return X.WARN.filter(function (w) {
        var a = w.dx ? w.dx.some(function (id) { return liveIds.indexOf(id) > -1; }) : false, f = w.f ? w.f.some(function (k) { return val(B, k) === 'y'; }) : false;
        if (!a && !f) return false;
        return !w.and || w.and.some(function (k) { return val(B, k) === 'y'; });
      }).map(function (w) { return w.t; });
    }
    function nextQ(B, ro, n) {
      var q = E.nextQuestions(X.DX, B.S, B.ctx, X.EXCL, n || 3);
      if (!q.length) return '<p class="muted small">' + esc(u('nq.none')) + '</p>';
      return '<ol class="mcases-nq">' + q.map(function (x, i) {
        var f = X.F[x.k] || [x.k, x.k];
        return '<li' + (i ? '' : ' class="top"') + '><p class="q">' + esc(f[1]) + '</p><p class="small">' + esc(u('nq.why', { n: x.changes, list: x.ids.map(dxName).join('، ') })) + '</p>' +
          (ro ? '' : '<p class="row"><button type="button" class="btn" data-act="setm" data-k="' + esc(x.k) + '" data-v="y">' + esc(u('nq.yes', { f: f[0] })) + '</button><button type="button" class="btn" data-act="setm" data-k="' + esc(x.k) + '" data-v="n">' + esc(u('nq.no')) + '</button></p>') + '</li>';
      }).join('') + '</ol><p class="small muted">' + esc(u('nq.how')) + '</p>';
    }
    /* the whole reasoning board, shared with the scenario library (read-only there) */
    function boardHtml(B, ro, all) {
      var cs = counts(B), list = shown(B, all), order = { strong: 0, mid: 1, weak: 2, out: 3, insuf: 4 };
      list.sort(function (a, b) { return order[a.label] - order[b.label] || b.k - a.k; });
      var ws = warnings(B);
      var hidden = all ? 0 : B.res.length - list.length;
      return '<div class="mcases-evh"><ul class="mcases-lbsum" aria-label="' + esc(u('dx.sum')) + '">' + ['strong', 'mid', 'weak', 'insuf', 'out'].map(function (l) { return '<li class="l-' + l + '">' + badge(l) + '<b class="num">' + cs[l] + '</b></li>'; }).join('') + '</ul>' + ruleBox() + '</div>' +
        (ws.length ? '<section class="mcases-warn" aria-label="' + esc(u('dx.warn')) + '"><h3>' + esc(u('dx.warn')) + '</h3><ul>' + ws.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></section>' : '') +
        '<div class="mcases-dxgrid"><div class="mcases-dxs">' + (list.length ? list.map(function (r) { return card(B, r, ro); }).join('') : '<div class="empty"><p class="empty-t">' + esc(u('dx.empty')) + '</p><p>' + esc(u('dx.empty2')) + '</p></div>') +
        (hidden ? '<p class="mcases-hid small muted">' + esc(u('dx.hidden', { n: hidden })) + '</p>' : '') + '</div>' +
        '<aside class="mcases-dxside" aria-label="' + esc(u('dx.side')) + '"><section class="mcases-side nq"><h2>' + esc(u('dx.nq')) + '</h2>' + nextQ(B, ro) + '</section>' +
        '<section class="mcases-side"><h2>' + esc(u('dx.pairs')) + '</h2>' + pairList(B) + '</section>' +
        '<section class="mcases-side"><h2>' + esc(u('dx.map')) + '</h2>' + coMap(B) + '</section>' +
        '<section class="mcases-side"><h2>' + esc(u('dx.excl')) + '</h2>' + exclList(B) + '</section></aside></div>';
    }
    function cycle(c, k) { c.dxm = c.dxm || {}; var m = c.dxm[k]; if (!m) c.dxm[k] = 'y'; else if (m === 'y') c.dxm[k] = 'n'; else delete c.dxm[k]; }

    /* ---------- tab: candidate diagnoses ---------- */
    var showAll = false;
    function tDx(c) {
      var B = caseBoard(c);
      var h = A.caseHead(c, 'dx') + '<header class="mcases-th"><h2>' + esc(u('dx.h')) + ' <em>' + esc(u('dx.h2')) + '</em></h2><p class="lead">' + esc(u('dx.lead')) + '</p></header>' +
        '<p class="mcases-notdx">' + H.ic('guide') + '<span>' + esc(u('dx.notdx')) + '</span></p>' +
        '<p class="row mcases-dxtools"><button type="button" class="btn" data-act="all" aria-pressed="' + showAll + '">' + esc(showAll ? u('dx.fewer') : u('dx.all')) + '</button>' + (Object.keys(c.dxm || {}).length ? '<button type="button" class="btn" data-act="clear">' + esc(u('dx.clear')) + '</button>' : '') + '</p>' +
        boardHtml(B, false, showAll) + '<p class="mcases-next"><a class="btn primary" href="#cases/c/' + c.id + '.vis">' + esc(u('next.vis')) + '</a></p>' + A.disclaimer();
      A.paint(h, { click: function (act, t) {
        if (act === 'mark') { var k = t.getAttribute('data-k'), cd = t.getAttribute('data-card'); cycle(c, k); H.save(); tDx(c); A.refocus('#' + cd + ' [data-k="' + k + '"]'); }
        else if (act === 'setm') { c.dxm = c.dxm || {}; c.dxm[t.getAttribute('data-k')] = t.getAttribute('data-v'); H.save(); tDx(c); A.refocus('.mcases-nq button'); }
        else if (act === 'all') { showAll = !showAll; tDx(c); A.refocus('[data-act=all]'); }
        else if (act === 'clear') { c.dxm = {}; H.save(); tDx(c); }
      } });
    }

    /* ---------- tab: «الرؤية» formulation ---------- */
    function labels(c, f) { var seen = {}; return (c.chips || []).filter(f).map(function (x) { return x.l; }).filter(function (l) { if (seen[l]) return false; seen[l] = 1; return true; }); }
    function tagged(x, list) { return (x.t || []).some(function (t) { return list.indexOf(t) > -1; }); }
    function drafts(c, B) {
      var ant = labels(c, function (x) { return x.c === 'ant'; }), beh = labels(c, function (x) { return x.c === 'beh'; }), con = labels(c, function (x) { return x.c === 'con'; });
      var fn = []; (c.chips || []).forEach(function (x) { if (x.c === 'con' || x.c === 'ant') (x.t || []).forEach(function (t) { var w = u('fn.' + t); if (w !== 'fn.' + t && fn.indexOf(w) < 0) fn.push(w); }); });
      var who = labels(c, function (x) { return x.c === 'who'; }), ctx = labels(c, function (x) { return x.c === 'ctx' && tagged(x, ['change', 'adult', 'bully', 'gain', 'model', 'attention']); });
      var age = (c.intake || {}).age, five = A.fiveDraft(c), live = B.live.filter(function (r) { return r.label !== 'weak'; }).map(function (r) { return dxName(r.id) + ' (' + LB[r.label] + ')'; });
      var dev = [age ? u('dv.age', { a: age }) : u('dv.noage')];
      if (val(B, 'early') === 'y' || val(B, 'long') === 'y') dev.push(u('dv.long')); else if (val(B, 'recent') === 'y') dev.push(u('dv.recent'));
      if (val(B, 'stressor') === 'y') dev.push(u('dv.trans', { x: labels(c, function (x) { return x.c === 'ctx' && tagged(x, ['change']); }).join('، ') || '…' }));
      dev.push(u('dv.skill'));
      var psy = [];
      labels(c, function (x) { return x.k === 'modelperson'; }).forEach(function (l) { psy.push(u('ps.ident', { x: l })); });
      if ((c.chips || []).some(function (x) { return x.k === 'newsib'; })) psy.push(u('ps.sib'));
      if (val(B, 'trauma') === 'y' || A.risks(c).length) psy.push(u('ps.aggr'));
      psy.push(u('ps.meaning'));
      return {
        cbt: u('cb.when', { a: ant.join('، ') || u('cb.a'), b: beh.join('، ') || u('cb.b'), c: con.join('، ') || u('cb.c') }) + (fn.length ? ' ' + u('cb.fn', { f: fn.join(' أو ') }) : '') + ' ' + u('cb.thought'),
        sys: u('sy.who', { w: who.join('، ') || u('sy.w') }) + (ctx.length ? ' ' + u('sy.ctx', { x: ctx.join('، ') }) : '') + ' ' + u('sy.q'),
        dev: dev.join(' '),
        psy: psy.join(' '),
        int: u('in.five', { a: five.predis || '…', b: five.precip || '…', c: five.perp || '…', d: five.prot || '…' }) + (live.length ? ' ' + u('in.dx', { x: live.join('، ') }) : ' ' + u('in.nodx'))
      };
    }
    function seqSteps(c, B) {
      var out = [], S = B.S, chk = (c.intake || {}).chk || {}, pending = [];
      if (A.risks(c).length || ['riskself', 'trauma', 'neglectctx', 'deepfake'].some(function (k) { return E.val(S, k) === 'y'; })) out.push(['safety']);
      B.live.forEach(function (r) { (DXBY[r.id].med || []).forEach(function (m) { var M = X.MED[m]; if (chk[M[1]] !== 'ok' && pending.indexOf(M[0]) < 0) pending.push(M[0]); }); });
      if (pending.length) out.push(['medical', pending.join('، ')]);
      if (['sleepcue', 'phonenight'].some(function (k) { return E.val(S, k) === 'y'; }) || (B.by.sleepdep && B.live.indexOf(B.by.sleepdep) > -1)) out.push(['sleep']);
      if (['stressor', 'parentphone', 'neglectctx', 'bully', 'deepfake'].some(function (k) { return E.val(S, k) === 'y'; })) out.push(['context']);
      var main = B.res.filter(function (r) { return r.label === 'strong' || r.label === 'mid'; });
      if (main.length) out.push(['main', main.map(function (r) { return dxName(r.id) + ': ' + DXBY[r.id].tx; })]);
      out.push(['measure']);
      if (main.some(function (r) { return DXBY[r.id].kind === 'dx'; })) out.push(['refer']);
      return out;
    }
    function tVis(c) {
      var B = caseBoard(c), dr = drafts(c, B), five = A.fiveDraft(c), vis = c.vis || {};
      var top = B.live.slice().sort(function (a, b) { return E.RANK[b.label] - E.RANK[a.label] || b.k - a.k; }).slice(0, 4);
      var h = A.caseHead(c, 'vis') + '<header class="mcases-th"><h2>' + esc(u('vis.h')) + ' <em>' + esc(u('vis.h2')) + '</em></h2><p class="lead">' + esc(u('vis.lead')) + '</p></header>' +
        '<p class="mcases-notdx">' + H.ic('guide') + '<span>' + esc(u('vis.hyp')) + '</span></p>';
      h += '<section class="mcases-sec"><div class="sec"><h2>' + esc(u('vis.5p')) + '</h2><button class="btn" type="button" data-act="five-reset">' + esc(u('vis.reset5')) + '</button></div><div class="mcases-5p">' + A.P5.map(function (p) { return '<div class="fld"><label for="vf-' + p[0] + '">' + esc(u('p5.' + p[0])) + '</label><textarea id="vf-' + p[0] + '">' + esc((c.five || {})[p[0]] != null ? c.five[p[0]] : five[p[0]]) + '</textarea></div>'; }).join('') + '</div></section>';
      h += '<section class="mcases-sec"><h2>' + esc(u('vis.lenses')) + '</h2><p class="small muted">' + esc(u('vis.lensnote')) + '</p><div class="mcases-lenses">' + X.LENS.map(function (L) {
        return '<article class="mcases-lens z-' + L.id + '"><h3>' + esc(L.t) + ' <span class="en" dir="ltr" lang="en">(' + esc(L.en) + ')</span></h3><ul class="mcases-ask">' + L.ask.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ul><div class="fld"><label for="vl-' + L.id + '">' + esc(u('vis.yours')) + '</label><textarea id="vl-' + L.id + '">' + esc(vis[L.id] != null ? vis[L.id] : dr[L.id]) + '</textarea></div><p class="row"><button class="btn" type="button" data-act="lens-reset" data-id="' + L.id + '">' + esc(u('vis.redraft')) + '</button></p></article>';
      }).join('') + '</div></section>';
      h += '<section class="mcases-sec"><h2>' + esc(u('vis.mind')) + '</h2>' + (top.length ? '<div class="mcases-minds">' + top.map(function (r) {
        var m = E.mindChangers(X.DX, B.S, B.ctx, X.EXCL, r.id, 4);
        return '<div class="mcases-mind"><h3>' + esc(dxName(r.id)) + ' ' + badge(r.label) + '</h3>' + (m.length ? '<ul>' + m.map(function (x) { return '<li class="' + (x.up ? 'up' : 'down') + '">' + esc(u(x.from === '?' ? 'mind.if' : 'mind.ifnot', { f: fl(x.k), v: x.to === 'y' ? u('mind.y') : u('mind.n') })) + ' <b>' + esc(LB[x.label]) + '</b></li>'; }).join('') + '</ul>' : '<p class="small muted">' + esc(u('mind.none')) + '</p>') + '</div>';
      }).join('') + '</div>' : '<p class="muted">' + esc(u('mind.empty')) + '</p>') + '</section>';
      h += '<section class="mcases-sec"><h2>' + esc(u('dx.nq')) + '</h2>' + nextQ(B, false, 1) + '</section>';
      h += '<section class="mcases-sec"><h2>' + esc(u('vis.seq')) + '</h2><ol class="mcases-seq">' + seqSteps(c, B).map(function (s) {
        var st = X.SEQ.filter(function (x) { return x.id === s[0]; })[0];
        return '<li class="s-' + s[0] + '"><h3>' + esc(st.t) + '</h3><p>' + esc(st.d) + '</p>' + (s[1] ? (Array.isArray(s[1]) ? '<ul>' + s[1].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<p class="small"><b>' + esc(u('seq.pending')) + '</b> ' + esc(s[1]) + '</p>') : '') + '</li>';
      }).join('') + '</ol></section>';
      var good = X.PROG.good.filter(function (p) { return E.val(B.S, p[0]) === 'y'; }).map(function (p) { return p[1]; }), bad = X.PROG.bad.filter(function (p) { return E.val(B.S, p[0]) === 'y'; }).map(function (p) { return p[1]; });
      if ((c.sessions || []).length) good.push(u('prog.sess'));
      if (B.live.filter(function (r) { return DXBY[r.id].kind === 'dx'; }).length >= 2) bad.push(u('prog.multi'));
      h += '<section class="mcases-sec"><h2>' + esc(u('vis.prog')) + '</h2><div class="mcases-prog"><div class="good"><h3>' + esc(u('prog.good')) + '</h3>' + (good.length ? '<ul>' + good.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<p class="small muted">' + esc(u('prog.none')) + '</p>') + '</div><div class="bad"><h3>' + esc(u('prog.bad')) + '</h3>' + (bad.length ? '<ul>' + bad.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<p class="small muted">' + esc(u('prog.none')) + '</p>') + '</div></div><p class="small muted">' + esc(u('prog.note')) + '</p></section>';
      h += '<p class="mcases-next"><a class="btn primary" href="#cases/c/' + c.id + '.handle">' + esc(u('next.handle')) + '</a></p>' + A.disclaimer();
      A.paint(h, { click: function (act, t) {
        if (act === 'five-reset') { c.five = {}; H.save(); tVis(c); }
        else if (act === 'lens-reset') { c.vis = c.vis || {}; delete c.vis[t.getAttribute('data-id')]; H.save(); tVis(c); A.refocus('#vl-' + t.getAttribute('data-id')); }
        else if (act === 'setm') { c.dxm = c.dxm || {}; c.dxm[t.getAttribute('data-k')] = t.getAttribute('data-v'); H.save(); tVis(c); }
      }, change: function (el) {
        var m = /^vf-(\w+)$/.exec(el.id); if (m) { c.five = c.five || {}; c.five[m[1]] = el.value; H.save(); H.toast(u('saved')); return; }
        m = /^vl-(\w+)$/.exec(el.id); if (m) { c.vis = c.vis || {}; c.vis[m[1]] = el.value; H.save(); H.toast(u('saved')); }
      } });
    }

    /* ---------- tab: «النمط المتكرر» recurring patterns ---------- */
    var WD = [6, 0, 1, 2, 3, 4, 5], TB = ['am', 'noon', 'pm', 'night'], withSess = false;
    function incidents(c) {
      var list = (c.abc || []).map(function (e, i) { return { d: e.d, t: e.t || '', act: e.act || '', p: e.p || '', who: e.who || '', a: e.a || '', c: e.c || '', b: e.b || '', src: 'abc', i: i }; });
      if (withSess) (c.sessions || []).forEach(function (s) { if (s.mood === 1 || s.eng === 1) list.push({ d: s.d, t: '', act: u('pt.sessact'), p: u('pt.sessp'), who: u('src.spec'), a: '', c: '', b: s.note || u('pt.hard'), src: 'sess' }); });
      return list;
    }
    function show(dim, v) { if (dim === 'wd') return u('wd.' + v); if (dim === 'tb') return u('tb.' + v); return (SHOW[dim] && SHOW[dim][v]) || v; }
    function r1(x) { return Math.round(x * 10) / 10; }
    function tPat(c) {
      var inc = incidents(c), P = E.patterns(inc, { k: { a: A.ABC_A.length, c: A.ABC_C.length, p: 4 } }), dim = function (id) { return P.dims.filter(function (d) { return d.id === id; })[0]; };
      var acts = [], whos = []; (c.abc || []).forEach(function (e) { if (e.act && acts.indexOf(e.act) < 0) acts.push(e.act); if (e.who && whos.indexOf(e.who) < 0) whos.push(e.who); });
      var h = A.caseHead(c, 'pat') + '<header class="mcases-th"><h2>' + esc(u('pt.h')) + ' <em>' + esc(u('pt.h2')) + '</em></h2><p class="lead">' + esc(u('pt.lead')) + '</p></header>';
      h += '<section class="mcases-tool"><h3>' + esc(u('pt.add')) + '</h3><form class="mcases-abc mcases-ptf" id="mcases-ptf" novalidate>' +
        '<div class="fld"><label for="pt-d">' + esc(u('pt.d')) + '</label><input type="date" id="pt-d" value="' + H.today() + '"></div>' +
        '<div class="fld"><label for="pt-t">' + esc(u('pt.t')) + '</label><input type="time" id="pt-t"></div>' +
        '<div class="fld"><label for="pt-p">' + esc(u('pt.p')) + '</label><select id="pt-p">' + H.opts(A.PLACES.map(function (x) { return [x, show('p', x)]; }), A.PLACES[1]) + '</select></div>' +
        '<div class="fld"><label for="pt-act">' + esc(u('pt.act')) + '</label><input type="text" id="pt-act" list="pt-acts" maxlength="40" placeholder="' + esc(u('pt.actph')) + '"><datalist id="pt-acts">' + acts.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist></div>' +
        '<div class="fld"><label for="pt-who">' + esc(u('pt.who')) + '</label><input type="text" id="pt-who" list="pt-whos" maxlength="40" placeholder="' + esc(u('pt.whoph')) + '"><datalist id="pt-whos">' + whos.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist></div>' +
        '<div class="fld"><label for="pt-a">' + esc(u('pt.a')) + '</label><select id="pt-a"><option value="">' + esc(u('pt.pick')) + '</option>' + H.opts(A.ABC_A.map(function (x) { return [x, show('a', x)]; }), '') + '</select></div>' +
        '<div class="fld"><label for="pt-b">' + esc(u('pt.b')) + '</label><input type="text" id="pt-b" maxlength="80"></div>' +
        '<div class="fld"><label for="pt-c">' + esc(u('pt.c')) + '</label><select id="pt-c"><option value="">' + esc(u('pt.pick')) + '</option>' + H.opts(A.ABC_C.map(function (x) { return [x, show('c', x)]; }), '') + '</select></div>' +
        '<button class="btn primary" type="submit">' + esc(u('pt.save')) + '</button><p class="small err" role="alert" id="pt-err"></p></form>' +
        '<label class="check mcases-sess" for="pt-sess"><input type="checkbox" id="pt-sess"' + (withSess ? ' checked' : '') + '><span>' + esc(u('pt.withsess')) + '</span></label></section>';
      if (!P.n) { h += '<div class="empty"><p class="empty-t">' + esc(u('pt.empty')) + '</p><p>' + esc(u('pt.empty2')) + '</p></div>'; }
      else {
        var dates = inc.map(function (e) { return e.d; }).filter(Boolean).sort();
        h += '<section class="mcases-sec"><div class="sec"><h2>' + esc(u('pt.sum', { n: P.n })) + '</h2><span class="small muted">' + A.fmtD(dates[0]) + ' – ' + A.fmtD(dates[dates.length - 1]) + '</span></div>';
        h += '<div class="mcases-caut"><h3>' + esc(u('pt.caut')) + '</h3><ul>' + P.cautions.map(function (k) { return '<li>' + esc(u('ca.' + k, { n: P.n })) + '</li>'; }).join('') + '<li>' + esc(u('ca.chance')) + '</li></ul><p class="small"><b>' + esc(u('pt.rule')) + '</b> ' + esc(u('pt.ruletxt')) + '</p></div>';
        var flags = [];
        P.dims.forEach(function (d) { d.values.forEach(function (x) { if (x.flag) flags.push([d, x]); }); });
        h += '<h3 class="mcases-pth">' + esc(u('pt.hyps')) + '</h3>' + (flags.length ? '<ul class="mcases-pthyp">' + flags.map(function (f) { return '<li><p>' + esc(u('pt.hyp', { d: u('dim.' + f[0].id), v: show(f[0].id, f[1].v), n: f[1].n, of: f[0].known, e: r1(f[0].expected), k: f[0].k })) + '</p><p class="small muted">' + esc(u('pt.test.' + f[0].id)) + '</p></li>'; }).join('') + '</ul>' : '<p class="muted">' + esc(u('pt.noflag')) + '</p>');
        if (P.confounds.length) h += '<div class="mcases-conf"><h3>' + esc(u('pt.conf')) + '</h3><ul>' + P.confounds.map(function (x) { return '<li>' + esc(u('pt.confx', { a: u('dim.' + x.a.dim) + ': ' + show(x.a.dim, x.a.v), b: u('dim.' + x.b.dim) + ': ' + show(x.b.dim, x.b.v), n: x.both, m: x.small })) + '</li>'; }).join('') + '</ul></div>';
        h += '</section>';
        /* charts: real counts only */
        var wd = dim('wd'), tb = dim('tb');
        h += '<section class="mcases-sec mcases-pcharts"><div class="mcases-pc"><h3>' + esc(u('dim.wd')) + '</h3>' + H.charts.bars({ bars: WD.map(function (i) { var x = wd.values.filter(function (v) { return v.v === String(i); })[0]; return { label: u('wd.' + i), tick: u('wds.' + i), n: x ? x.n : 0, hi: !!(x && x.flag) }; }), label: u('pt.chwd'), whatWord: u('dim.wd'), valueWord: u('pt.count') }) + '<p class="small muted">' + esc(u('pt.even', { e: r1(wd.expected), n: wd.known, k: 7 })) + '</p></div>' +
          '<div class="mcases-pc"><h3>' + esc(u('dim.tb')) + '</h3>' + (tb.known ? H.charts.bars({ bars: TB.map(function (b) { var x = tb.values.filter(function (v) { return v.v === b; })[0]; return { label: u('tb.' + b), tick: u('tbs.' + b), n: x ? x.n : 0, hi: !!(x && x.flag) }; }), label: u('pt.chtb'), whatWord: u('dim.tb'), valueWord: u('pt.count') }) + '<p class="small muted">' + esc(u('pt.even', { e: r1(tb.expected), n: tb.known, k: 4 })) + '</p>' : '<p class="small muted">' + esc(u('pt.notime')) + '</p>') + '</div></section>';
        h += '<section class="mcases-sec"><h3>' + esc(u('pt.when')) + '</h3>' + H.charts.timeline({ events: inc.map(function (e) { return { d: e.d, label: (e.b || '') + (e.act ? ' · ' + e.act : ''), kind: e.src === 'sess' ? 'edit' : 'done' }; }), label: u('pt.when'), what: u('pt.b') }) + '</section>';
        h += '<section class="mcases-sec"><div class="mcases-pdims">' + ['act', 'p', 'who', 'a', 'c'].map(function (id) {
          var d = dim(id);
          return '<div class="mcases-pdim"><h3>' + esc(u('dim.' + id)) + ' <span class="small muted">' + esc(u('pt.known', { n: d.known, of: P.n })) + '</span></h3>' + (d.values.length ? '<ul class="mcases-bars">' + d.values.map(function (x) { return '<li' + (x.flag ? ' class="hi"' : '') + '><span>' + esc(show(id, x.v)) + (x.flag ? ' <b class="mcases-flag">' + esc(u('pt.flag')) + '</b>' : '') + '</span><b class="num">' + esc(u('pt.of', { n: x.n, of: d.known })) + '</b><i data-w="' + Math.round(100 * x.n / Math.max(1, d.known)) + '"></i></li>'; }).join('') + '</ul>' : '<p class="small muted">' + esc(u('pt.none')) + '</p>') + '</div>';
        }).join('') + '</div></section>';
        if (P.pairs.length) h += '<section class="mcases-sec"><h3>' + esc(u('pt.pairs')) + '</h3><ul class="mcases-bars">' + P.pairs.slice(0, 5).map(function (x) { return '<li><span>' + esc(show('a', x.a)) + ' ← ' + esc(show('c', x.c)) + '</span><b class="num">' + esc(u('pt.of', { n: x.n, of: P.pairN })) + '</b><i data-w="' + Math.round(100 * x.share) + '"></i></li>'; }).join('') + '</ul><p class="small muted">' + esc(u('pt.pairnote')) + '</p></section>';
        h += '<section class="mcases-sec"><h3>' + esc(u('pt.records')) + ' <span class="num">' + (c.abc || []).length + '</span></h3><div class="tablewrap"><table class="mcases-log"><thead><tr><th>' + esc(u('pt.d')) + '</th><th>' + esc(u('pt.t')) + '</th><th>' + esc(u('pt.p')) + '</th><th>' + esc(u('pt.act')) + '</th><th>' + esc(u('pt.who')) + '</th><th>' + esc(u('pt.a')) + '</th><th>' + esc(u('pt.b')) + '</th><th>' + esc(u('pt.c')) + '</th><th><span class="sr">' + esc(u('pt.del')) + '</span></th></tr></thead><tbody>' +
          (c.abc || []).map(function (e, i) { return '<tr><td>' + A.fmtD(e.d) + '</td><td class="num" dir="ltr">' + esc(e.t || '—') + '</td><td>' + esc(show('p', e.p)) + '</td><td>' + esc(e.act || '—') + '</td><td>' + esc(e.who || '—') + '</td><td>' + esc(show('a', e.a)) + '</td><td>' + esc(e.b) + '</td><td>' + esc(show('c', e.c)) + '</td><td><button class="btn icon" type="button" data-act="pt-del" data-i="' + i + '" aria-label="' + esc(u('pt.del')) + '">' + H.ic('trash') + '</button></td></tr>'; }).join('') + '</tbody></table></div></section>';
      }
      h += '<p class="mcases-next"><a class="btn primary" href="#cases/c/' + c.id + '.dx">' + esc(u('next.dx')) + '</a></p>' + A.disclaimer();
      A.paint(h, { click: function (act, t) {
        if (act === 'pt-del') { c.abc.splice(+t.getAttribute('data-i'), 1); H.save(); tPat(c); }
      }, change: function (el) { if (el.id === 'pt-sess') { withSess = el.checked; tPat(c); A.refocus('#pt-sess'); } },
      submit: function (f) {
        if (f.id !== 'mcases-ptf') return;
        function v(id) { var el = $('#' + id); return el ? el.value.trim() : ''; }
        var e = { d: v('pt-d') || H.today(), t: v('pt-t'), p: v('pt-p'), act: v('pt-act'), who: v('pt-who'), a: v('pt-a'), b: v('pt-b'), c: v('pt-c') };
        if (!e.b || !e.a || !e.c) { $('#pt-err').textContent = u('pt.need'); A.refocus(!e.b ? '#pt-b' : !e.a ? '#pt-a' : '#pt-c'); return; }
        c.abc = c.abc || []; c.abc.push(e); H.save(); H.toast(u('logged')); tPat(c); A.refocus('#pt-b');
      } });
      $$('[data-w]', main()).forEach(function (el) { el.style.setProperty('--w', el.getAttribute('data-w') + '%'); });
    }
    function main() { return document.getElementById('main') || document.body; }

    made = { dx: tDx, vis: tVis, pat: tPat, derive: derive, board: board, caseBoard: caseBoard, boardHtml: boardHtml, badge: badge, ruleText: ruleText, nextQ: nextQ, warnings: warnings, dxName: dxName, LB: LB, SRC: SRC, cycle: cycle };
    return made;
  };
})();
