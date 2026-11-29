/* Case library and the offline interview trainer.
   #cases/lib            the list: documented classic cases and fictional composites by topic
   #cases/lib/<id>       read the four sources, choose where to start, then reveal the hidden truth, the misleading
                         details, what the rules make of the facts, and (classic cases) today's view and references
   #cases/lib/<id>.talk  a scripted parent and child to interview within a question budget, then scored feedback
   Attempts stay on this device. Nothing is sent anywhere.

   Hook for phase B (online role-play through the assistant). This file never calls a network and never calls the
   hook. Phase B may register window.HubCasesTalkOnline = { ready: function () -> boolean,
   reply: function (session, question) -> Promise<{ to: 'p' | 'c', a: string }> }, where session is the object that
   session() below builds (scenario id, who is speaking, the opening line, the questions put so far with their
   scripted answers, and the budget). The scripted bank stays the scoring key: a free question typed online is matched
   to the nearest scripted question before it counts. */
(function () {
  'use strict';
  var made = null;
  window.HubCasesLib = function (A) {
    if (made) return made;
    var H = A.H, esc = H.esc, $$ = H.$$, X = window.HubCasesDx, SC = window.HubCasesScen, u = window.HubCasesUI.u, RS = window.HubCasesReason(A);
    var ROLE = { parent: u('lib.parent'), teacher: u('lib.teacher'), child: u('lib.child'), obs: u('lib.obs') };
    function D() { var d = A.D(); if (!Array.isArray(d.lib)) d.lib = []; if (!Array.isArray(d.talk)) d.talk = []; return d; }
    function byId(id) { return SC.SC.filter(function (s) { return s.id === id; })[0] || null; }
    function els(s, asked) { return SC.els(s, X.FROM, asked); }
    function kindTag(s) { return '<span class="mcases-kind2 k-' + s.kind + '">' + esc(s.kind === 'classic' ? u('lib.classic') : u('lib.fict')) + '</span>'; }
    function meta(s) { return esc((s.year ? s.year + ' · ' : '') + s.ageT + (s.place ? ' · ' + s.place : '')); }
    function main() { return document.getElementById('main') || document.body; }

    /* ---------- the list ---------- */
    function vList() {
      var d = D(), talks = SC.SC.filter(function (s) { return s.talk; });
      var h = A.crumb([['#cases', 'الحالات'], ['', u('lib.h')]]) + '<header class="head mcases-libh"><p class="mcases-kicker">' + esc(u('lib.kick')) + '</p><h1 class="mega" data-reveal="words">' + esc(u('lib.t1')) + ' <em>' + esc(u('lib.t2')) + '</em></h1><p class="lead">' + esc(u('lib.lead')) + '</p></header>' +
        '<dl class="mcases-libkey"><div><dt>' + kindTag({ kind: 'classic' }) + '</dt><dd>' + esc(SC.CLASSIC) + '</dd></div><div><dt>' + kindTag({ kind: 'fict' }) + '</dt><dd>' + esc(SC.FICT) + '</dd></div></dl>';
      h += '<section class="mcases-talkstrip" aria-labelledby="lib-talk-h"><div><p class="mcases-kicker">' + esc(u('talk.kick')) + '</p><h2 id="lib-talk-h">' + esc(u('talk.strip')) + '</h2><p>' + esc(u('talk.stripd')) + '</p></div><ul>' + talks.map(function (s) {
        var t = d.talk.filter(function (a) { return a.id === s.id; }), best = t.length ? Math.max.apply(null, t.map(function (x) { return x.score; })) : null;
        return '<li><a href="#cases/lib/' + s.id + '.talk"><strong>' + esc(s.t) + '</strong><span>' + esc(s.talk.who.p + ' · ' + s.talk.who.c) + '</span><small>' + esc(best == null ? u('talk.never') : u('lib.talked', { s: best })) + '</small></a></li>';
      }).join('') + '</ul></section>';
      SC.TOPICS.forEach(function (tp) {
        var list = SC.SC.filter(function (s) { return s.topic === tp[0]; }); if (!list.length) return;
        h += '<section class="mcases-sec mcases-libsec"><div class="sec"><h2>' + esc(tp[1]) + '</h2><span class="num">' + list.length + '</span></div><ul class="mcases-lib' + (tp[0] === 'classic' ? ' classic' : '') + '" data-stagger="50">' + list.map(function (s, i) {
          var n = d.lib.filter(function (a) { return a.id === s.id; }).length;
          return '<li><a class="mcases-sc t' + (i % 4) + '" href="#cases/lib/' + s.id + '">' + (s.year ? '<span class="mcases-scy num" aria-hidden="true">' + esc(s.year.replace(/[^\d]/g, '')) + '</span>' : '') + '<span class="mcases-sct">' + kindTag(s) + (s.talk ? '<span class="mcases-kind2 k-talk">' + esc(u('lib.hastalk')) + '</span>' : '') + '</span><strong>' + esc(s.t) + '</strong><small>' + meta(s) + '</small><span class="mcases-scl">' + esc(s.lead) + '</span><span class="mcases-scn small">' + esc(n ? u('lib.tried', { n: n }) : u('lib.new')) + '</span></a></li>';
        }).join('') + '</ul></section>';
      });
      h += '<p class="mcases-next"><a class="btn" href="#cases/train">' + esc(u('lib.totrain')) + '</a><a class="btn" href="#cases/care">' + esc(u('lib.tocare')) + '</a></p>';
      A.paint(h);
    }

    /* ---------- a case ---------- */
    var pick = null, shown = null, err = '';
    function sources(s, reveal) {
      return '<div class="mcases-srcs">' + ['parent', 'teacher', 'child', 'obs'].map(function (role) {
        var sr = s.src.filter(function (x) { return x[0] === role; })[0];
        return '<section class="mcases-srcb r-' + role + '"><h3><i class="mcases-inf i-' + role + '" aria-hidden="true">' + esc(RS.SRC[role][0]) + '</i>' + esc(ROLE[role]) + '</h3>' + (sr ? '<p class="small muted mcases-srcw">' + esc(sr[1]) + '</p><ul>' + sr[2].map(function (f) {
          if (f.none) return '<li class="none">' + esc(f.none) + '</li>';
          return '<li' + (reveal && f.m ? ' class="mis"' : '') + '>' + esc(f.x) + (reveal && f.m ? ' <b class="mcases-mtag">' + esc(u('lib.mistag')) + '</b>' : '') + '</li>';
        }).join('') + '</ul>' : '<p class="small muted">' + esc(u('lib.nosrc')) + '</p>') + '</section>';
      }).join('') + '</div>';
    }
    function vCase(s) {
      var d = D(), B = RS.board({ els: els(s), marks: {}, age: s.age, chk: null }), opts = [], also = s.also || [];
      B.res.forEach(function (r) { if (r.k > 0) opts.push(r.id); });
      s.top.concat(also).forEach(function (id) { if (opts.indexOf(id) < 0) opts.push(id); });
      function draw() {
        var h = A.crumb([['#cases', 'الحالات'], ['#cases/lib', u('lib.h')], ['', s.t]]) + '<article class="mcases-scase"><header class="mcases-sch"><p class="mcases-sct">' + kindTag(s) + '</p><h1>' + esc(s.t) + '</h1><p class="small muted">' + meta(s) + '</p><p class="lead">' + esc(s.lead) + '</p><p class="mcases-fict">' + esc(s.kind === 'classic' ? SC.CLASSIC : SC.FICT) + '</p></header>';
        h += '<section class="mcases-sec"><div class="sec"><h2>' + esc(u('lib.sources')) + '</h2>' + (s.talk ? '<a class="btn" href="#cases/lib/' + s.id + '.talk">' + esc(u('lib.totalk')) + '</a>' : '') + '</div><p class="small muted">' + esc(u('lib.srcnote')) + '</p>' + sources(s, !!shown) + '</section>';
        if (!shown) {
          h += '<form id="mcases-libf" class="mcases-sec mcases-libf"><fieldset><legend>' + esc(u('lib.pick')) + '</legend><p class="small muted">' + esc(u('lib.pickn')) + '</p><div class="mcases-pick">' + opts.map(function (id) { return '<label><input type="checkbox" name="dx" value="' + esc(id) + '"' + (pick && pick.indexOf(id) > -1 ? ' checked' : '') + '><span>' + esc(RS.dxName(id)) + '</span></label>'; }).join('') + '<label><input type="checkbox" name="dx" value="none"' + (pick && pick.indexOf('none') > -1 ? ' checked' : '') + '><span>' + esc(u('lib.none')) + '</span></label></div></fieldset><p class="small err" role="alert">' + esc(err) + '</p><p><button class="btn primary big" type="submit">' + esc(u('lib.reveal')) + '</button></p></form>';
        } else {
          var top = s.top.length ? s.top : ['none'], hit = shown.filter(function (x) { return top.indexOf(x) > -1; }).length, extra = shown.filter(function (x) { return top.indexOf(x) < 0 && also.indexOf(x) < 0; });
          h += '<section class="mcases-res" id="mcases-libres" tabindex="-1"><div class="mcases-score"><div><b class="num">' + esc(u('lib.of', { n: hit, m: top.length })) + '</b><span>' + esc(u('lib.hit')) + '</span></div><div><b class="num">' + extra.length + '</b><span>' + esc(u('lib.extra')) + '</span></div></div>' +
            '<h2>' + esc(u('lib.truth')) + '</h2><p class="mcases-truth2">' + esc(s.truth) + '</p>' +
            '<h3>' + esc(u('lib.expert')) + '</h3><ul class="mcases-cmp">' + opts.concat(['none']).map(function (id) {
              var t = top.indexOf(id) > -1, o = also.indexOf(id) > -1, y = shown.indexOf(id) > -1;
              return '<li class="' + (t ? 'strong' : o ? 'also' : '') + '"><span>' + esc(id === 'none' ? u('lib.none') : RS.dxName(id)) + '</span><b>' + esc(t ? u('lib.first') : o ? u('lib.open') : u('lib.notfirst')) + '</b><i>' + esc(y ? u('lib.yours') : '') + '</i></li>';
            }).join('') + '</ul>' +
            '<h3>' + esc(u('lib.mis')) + '</h3><ul class="mcases-misl">' + s.mis.map(function (m) { return '<li><q>' + esc(m[0]) + '</q><span>' + esc(m[1]) + '</span></li>'; }).join('') + '</ul>' +
            (s.lesson ? '<p class="mcases-lesson"><b>' + esc(u('lib.lesson')) + '</b> ' + esc(s.lesson) + '</p>' : '') +
            (s.kind === 'classic' ? '<h3>' + esc(u('lib.today')) + '</h3><p class="mcases-today">' + esc(s.today) + '</p><h3>' + esc(u('lib.contested')) + '</h3><ul class="mcases-cont">' + s.contested.map(function (x) { return '<li><b class="mcases-ctag">' + esc(u('lib.ctag')) + '</b> ' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
            '<h3>' + esc(u('lib.rules')) + '</h3><p class="small muted">' + esc(u('lib.rulesnote')) + '</p>' + RS.boardHtml(B, true, false) +
            (s.refs ? '<h3>' + esc(u('lib.refs')) + '</h3><ol class="mcases-refs">' + s.refs.map(function (r) { return '<li><span dir="ltr" lang="en">' + esc(r[0]) + '</span>' + (r[1] ? ' <a href="' + esc(r[1]) + '" target="_blank" rel="noopener noreferrer" dir="ltr">' + esc(r[1].replace(/^https:\/\//, '')) + '</a>' : '') + '</li>'; }).join('') + '</ol><p class="small muted">' + esc(u('lib.refnote')) + '</p>' : '') +
            '<p class="row mcases-resend"><button class="btn" type="button" data-act="again">' + esc(u('lib.again')) + '</button>' + (s.talk ? '<a class="btn" href="#cases/lib/' + s.id + '.talk">' + esc(u('lib.totalk')) + '</a>' : '') + '<a class="btn primary" href="#cases/lib">' + esc(u('lib.other')) + '</a></p></section>';
        }
        A.paint(h + '</article>', {
          submit: function (f) {
            var v = $$('input[name=dx]:checked', f).map(function (x) { return x.value; });
            if (!v.length) { err = u('lib.needpick'); draw(); A.refocus('input[name=dx]'); return; }
            if (v.length > 3) { err = u('lib.max3'); pick = v; draw(); A.refocus('input[name=dx]:checked'); return; }
            shown = v; err = ''; d.lib.push({ id: s.id, d: H.today(), pick: v }); if (d.lib.length > 300) d.lib.shift(); H.save(); draw(); A.refocus('#mcases-libres');
          },
          click: function (act) { if (act === 'again') { shown = null; pick = null; err = ''; draw(); A.refocus('input[name=dx]'); } }
        });
      }
      draw();
    }

    /* ---------- the interview trainer ---------- */
    /* The transcript in the shape the phase-B hook would receive (see the note at the top). */
    function session(s, asked) { var T = s.talk; return { id: s.id, who: T.who, open: T.open, budget: T.budget, asked: asked.map(function (q) { return { id: q.id, to: q.to, q: q.q, a: q.a }; }) }; }
    /* Score: the weights of the questions asked (harmful ones are negative), as a share of the best interview possible
       within the budget (the highest positive weights). Never below zero. */
    function scoreOf(T, asked) {
      var max = SC.bestTalk(T).reduce(function (a, q) { return a + q.w; }, 0), sum = asked.reduce(function (a, q) { return a + q.w; }, 0);
      return { pct: Math.max(0, Math.round(100 * sum / max)), sum: sum, max: max };
    }
    function vTalk(s) {
      var T = s.talk, d = D(), asked = [], done = false, groups = [];
      T.qs.forEach(function (q) { if (groups.indexOf(q.g) < 0) groups.push(q.g); });
      function draw() {
        var left = T.budget - asked.length, sc = scoreOf(T, asked);
        var cells = H.charts.cells({ items: Array.apply(null, Array(T.budget)).map(function (x, i) { return { label: String(i + 1), done: i < asked.length }; }), compact: true, label: u('talk.budget', { n: asked.length, m: T.budget }), doneWord: u('talk.used'), hereWord: u('talk.next'), todoWord: u('talk.free') });
        var h = A.crumb([['#cases', 'الحالات'], ['#cases/lib', u('lib.h')], ['#cases/lib/' + s.id, s.t], ['', u('talk.h')]]) + '<article class="mcases-talk"><header class="mcases-sch"><p class="mcases-sct">' + kindTag(s) + '<span class="mcases-kind2 k-talk">' + esc(u('talk.scripted')) + '</span></p><h1>' + esc(u('talk.h1', { t: s.t })) + '</h1><p class="lead">' + esc(u('talk.lead', { n: T.budget })) + '</p><p class="mcases-fict">' + esc(SC.FICT) + ' ' + esc(u('talk.offline')) + '</p></header>';
        h += '<div class="mcases-talkg"><section class="mcases-chat"><h2>' + esc(u('talk.chat')) + '</h2><ol class="mcases-msgs" aria-live="polite"><li class="m-p"><b>' + esc(T.who.p) + '</b><p>' + esc(T.open) + '</p></li>' + asked.map(function (q) {
          return '<li class="m-me"><b>' + esc(u('talk.you')) + '</b><p>' + esc(q.q) + '</p></li><li class="m-' + q.to + '"><b>' + esc(q.to === 'c' ? T.who.c : T.who.p) + '</b><p>' + esc(q.a) + '</p></li>';
        }).join('') + '</ol></section>';
        if (!done) {
          h += '<section class="mcases-qbank"><div class="mcases-budget"><h2>' + esc(u('talk.ask')) + '</h2><p class="num" id="talk-left">' + esc(u('talk.left', { n: left })) + '</p>' + cells + '</div>' + groups.map(function (g) {
            return '<div class="mcases-qg"><h3>' + esc(g) + '</h3>' + T.qs.filter(function (q) { return q.g === g; }).map(function (q) { var was = asked.indexOf(q) > -1; return '<button type="button" class="mcases-tq' + (was ? ' was' : '') + '" data-act="ask" data-id="' + esc(q.id) + '"' + (was || !left ? ' disabled' : '') + '><span class="to">' + esc(q.to === 'c' ? u('talk.toc') : u('talk.top')) + '</span><span class="q">' + esc(q.q) + '</span></button>'; }).join('') + '</div>';
          }).join('') + '<p class="row mcases-tend"><button class="btn primary" type="button" data-act="end"' + (asked.length ? '' : ' disabled') + '>' + esc(u('talk.end')) + '</button></p></section>';
        }
        h += '</div>';
        if (done) {
          var musts = T.qs.filter(function (q) { return q.must; }), missed = musts.filter(function (q) { return asked.indexOf(q) < 0; }), bad = asked.filter(function (q) { return q.w < 0; }), good = asked.filter(function (q) { return q.w > 0; });
          var best = T.qs.filter(function (q) { return q.w > 0 && asked.indexOf(q) < 0; }).sort(function (a, b) { return b.w - a.w; })[0];
          var B = RS.board({ els: els(s, asked), marks: {}, age: s.age, chk: null }), reached = T.top.filter(function (id) { var l = B.by[id] && B.by[id].label; return l === 'strong' || l === 'mid'; });
          h += '<section class="mcases-res" id="mcases-talkres" tabindex="-1"><div class="mcases-score three"><div><b class="num">' + sc.pct + '%</b><span>' + esc(u('talk.score')) + '</span></div><div><b class="num">' + esc(u('lib.of', { n: musts.length - missed.length, m: musts.length })) + '</b><span>' + esc(u('talk.musts')) + '</span></div><div><b class="num">' + esc(u('lib.of', { n: reached.length, m: T.top.length })) + '</b><span>' + esc(u('talk.reached')) + '</span></div></div>' +
            '<p class="small muted">' + esc(u('talk.how', { sum: sc.sum, max: sc.max, n: T.budget })) + '</p>' +
            (missed.length ? '<h3>' + esc(u('talk.missed')) + '</h3><ul class="mcases-fb2 miss">' + missed.map(function (q) { return '<li><q>' + esc(q.q) + '</q><span>' + esc(q.why) + '</span></li>'; }).join('') + '</ul>' : '<p class="mcases-ok">' + esc(u('talk.allmust')) + '</p>') +
            (bad.length ? '<h3>' + esc(u('talk.bad')) + '</h3><ul class="mcases-fb2 bad">' + bad.map(function (q) { return '<li><q>' + esc(q.q) + '</q><span>' + esc(q.why) + '</span></li>'; }).join('') + '</ul>' : '') +
            (good.length ? '<h3>' + esc(u('talk.good')) + '</h3><ul class="mcases-fb2 good">' + good.map(function (q) { return '<li><q>' + esc(q.q) + '</q><span>' + esc(q.why) + '</span></li>'; }).join('') + '</ul>' : '') +
            (best ? '<p class="mcases-lesson"><b>' + esc(u('talk.best')) + '</b> «' + esc(best.q) + '» ' + esc(best.why) + '</p>' : '') +
            '<h3>' + esc(u('talk.board')) + '</h3><p class="small muted">' + esc(u('talk.boardnote')) + '</p>' + RS.boardHtml(B, true, false) +
            '<p class="row mcases-resend"><button class="btn" type="button" data-act="again">' + esc(u('talk.again')) + '</button><a class="btn primary" href="#cases/lib/' + s.id + '">' + esc(u('talk.tocase')) + '</a></p></section>';
        }
        A.paint(h + '</article>', { click: function (act, t) {
          if (act === 'ask') { var q = T.qs.filter(function (x) { return x.id === t.getAttribute('data-id'); })[0]; if (q && asked.indexOf(q) < 0 && asked.length < T.budget) { asked.push(q); draw(); A.refocus(asked.length < T.budget ? '.mcases-tq:not([disabled])' : '[data-act=end]'); } }
          else if (act === 'end') { done = true; d.talk.push({ id: s.id, d: H.today(), asked: asked.map(function (q) { return q.id; }), score: scoreOf(T, asked).pct }); if (d.talk.length > 300) d.talk.shift(); H.save(); draw(); A.refocus('#mcases-talkres'); }
          else if (act === 'again') { asked = []; done = false; draw(); A.refocus('.mcases-tq'); }
        } });
        $$('[data-w]', main()).forEach(function (el) { el.style.setProperty('--w', el.getAttribute('data-w') + '%'); });
      }
      draw();
    }

    function view(parts) {
      var id = (parts[0] || ''), sub = parts[1] || '', s = byId(id);
      pick = null; shown = null; err = '';
      if (!s) return vList();
      if (sub === 'talk' && s.talk) return vTalk(s);
      vCase(s);
    }
    made = { view: view, els: els, session: session, scoreOf: scoreOf };
    return made;
  };
})();
