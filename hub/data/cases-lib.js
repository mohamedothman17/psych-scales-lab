/* Case library and the offline interview trainer.
   #cases/lib            the list: documented classic cases and fictional composites by topic
   #cases/lib/<id>       read the four sources, choose where to start, then reveal the hidden truth, the misleading
                         details, what the rules make of the facts, and (classic cases) today's view and references
   #cases/lib/<id>.talk  a scripted parent and child to interview with a question budget, then scored feedback
   Attempts stay on this device. Nothing is sent: online role-play through the assistant is a later phase, and the
   only hook for it is window.HubCasesTalkOnline, which this file never calls. */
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

    /* ---------- the list ---------- */
    function vList() {
      var d = D(), h = A.crumb([['#cases', 'الحالات'], ['', u('lib.h')]]) + '<header class="head mcases-libh"><p class="mcases-kicker">' + esc(u('lib.kick')) + '</p><h1 class="mega" data-reveal="words">' + esc(u('lib.t1')) + ' <em>' + esc(u('lib.t2')) + '</em></h1><p class="lead">' + esc(u('lib.lead')) + '</p></header>' +
        '<ul class="mcases-libkey"><li><span class="mcases-kind2 k-classic">' + esc(u('lib.classic')) + '</span>' + esc(SC.CLASSIC) + '</li><li><span class="mcases-kind2 k-fict">' + esc(u('lib.fict')) + '</span>' + esc(SC.FICT) + '</li></ul>';
      SC.TOPICS.forEach(function (tp) {
        var list = SC.SC.filter(function (s) { return s.topic === tp[0]; }); if (!list.length) return;
        h += '<section class="mcases-sec"><h2>' + esc(tp[1]) + ' <span class="num">' + list.length + '</span></h2><ul class="mcases-lib" data-stagger="50">' + list.map(function (s, i) {
          var n = d.lib.filter(function (a) { return a.id === s.id; }).length, t = d.talk.filter(function (a) { return a.id === s.id; });
          return '<li><a class="mcases-sc t' + (i % 4) + '" href="#cases/lib/' + s.id + '"><span class="mcases-sct">' + kindTag(s) + (s.talk ? '<span class="mcases-kind2 k-talk">' + esc(u('lib.hastalk')) + '</span>' : '') + '</span><strong>' + esc(s.t) + '</strong><small>' + meta(s) + '</small><span class="mcases-scl">' + esc(s.lead) + '</span><span class="mcases-scn small">' + esc(n ? u('lib.tried', { n: n }) : u('lib.new')) + (t.length ? ' · ' + esc(u('lib.talked', { s: Math.max.apply(null, t.map(function (x) { return x.score; })) })) : '') + '</span></a></li>';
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
      var d = D(), B = RS.board({ els: els(s), marks: {}, age: s.age, chk: null }), opts = [];
      B.res.forEach(function (r) { if (r.k > 0 || s.top.indexOf(r.id) > -1) opts.push(r.id); });
      s.top.forEach(function (id) { if (opts.indexOf(id) < 0) opts.push(id); });
      function draw() {
        var h = A.crumb([['#cases', 'الحالات'], ['#cases/lib', u('lib.h')], ['', s.t]]) + '<article class="mcases-scase"><header class="mcases-sch"><p>' + kindTag(s) + '</p><h1>' + esc(s.t) + '</h1><p class="small muted">' + meta(s) + '</p><p class="lead">' + esc(s.lead) + '</p><p class="mcases-fict">' + esc(s.kind === 'classic' ? SC.CLASSIC : SC.FICT) + '</p></header>';
        h += '<section class="mcases-sec"><div class="sec"><h2>' + esc(u('lib.sources')) + '</h2>' + (s.talk ? '<a class="btn" href="#cases/lib/' + s.id + '.talk">' + esc(u('lib.totalk')) + '</a>' : '') + '</div><p class="small muted">' + esc(u('lib.srcnote')) + '</p>' + sources(s, !!shown) + '</section>';
        if (!shown) {
          h += '<form id="mcases-libf" class="mcases-sec mcases-libf"><fieldset><legend>' + esc(u('lib.pick')) + '</legend><p class="small muted">' + esc(u('lib.pickn')) + '</p><div class="mcases-pick">' + opts.map(function (id) { return '<label><input type="checkbox" name="dx" value="' + id + '"' + (pick && pick.indexOf(id) > -1 ? ' checked' : '') + '><span>' + esc(RS.dxName(id)) + '</span></label>'; }).join('') + '<label><input type="checkbox" name="dx" value="none"><span>' + esc(u('lib.none')) + '</span></label></div></fieldset><p class="small err" role="alert">' + esc(err) + '</p><p><button class="btn primary big" type="submit">' + esc(u('lib.reveal')) + '</button></p></form>';
        } else {
          var top = s.top.length ? s.top : ['none'], hit = shown.filter(function (x) { return top.indexOf(x) > -1; }).length, extra = shown.filter(function (x) { return top.indexOf(x) < 0; });
          h += '<section class="mcases-res" id="mcases-libres"><div class="mcases-score"><div><b class="num">' + esc(u('lib.of', { n: hit, m: top.length })) + '</b><span>' + esc(u('lib.hit')) + '</span></div><div><b class="num">' + extra.length + '</b><span>' + esc(u('lib.extra')) + '</span></div></div>' +
            '<h2>' + esc(u('lib.truth')) + '</h2><p class="mcases-truth2">' + esc(s.truth) + '</p>' +
            '<h3>' + esc(u('lib.expert')) + '</h3><ul class="mcases-cmp">' + opts.concat(['none']).map(function (id) { var t = top.indexOf(id) > -1, y = shown.indexOf(id) > -1; return '<li class="' + (t ? 'strong' : '') + '"><span>' + esc(id === 'none' ? u('lib.none') : RS.dxName(id)) + '</span><b>' + esc(t ? u('lib.first') : u('lib.notfirst')) + '</b><i>' + esc(y ? u('lib.yours') : '') + '</i></li>'; }).join('') + '</ul>' +
            '<h3>' + esc(u('lib.mis')) + '</h3><ul class="mcases-misl">' + s.mis.map(function (m) { return '<li><q>' + esc(m[0]) + '</q><span>' + esc(m[1]) + '</span></li>'; }).join('') + '</ul>' +
            (s.lesson ? '<p class="mcases-lesson"><b>' + esc(u('lib.lesson')) + '</b> ' + esc(s.lesson) + '</p>' : '') +
            (s.kind === 'classic' ? '<h3>' + esc(u('lib.today')) + '</h3><p>' + esc(s.today) + '</p><h3>' + esc(u('lib.contested')) + '</h3><ul class="mcases-cont">' + s.contested.map(function (x) { return '<li><b class="mcases-ctag">' + esc(u('lib.ctag')) + '</b> ' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
            '<h3>' + esc(u('lib.rules')) + '</h3><p class="small muted">' + esc(u('lib.rulesnote')) + '</p>' + RS.boardHtml(B, true, false) +
            (s.refs ? '<h3>' + esc(u('lib.refs')) + '</h3><ol class="mcases-refs">' + s.refs.map(function (r) { return '<li><span dir="ltr" lang="en">' + esc(r[0]) + '</span>' + (r[1] ? ' <a href="' + esc(r[1]) + '" target="_blank" rel="noopener noreferrer" dir="ltr">' + esc(r[1].replace(/^https:\/\//, '')) + '</a>' : '') + '</li>'; }).join('') + '</ol><p class="small muted">' + esc(u('lib.refnote')) + '</p>' : '') +
            '<p class="row"><button class="btn" type="button" data-act="again">' + esc(u('lib.again')) + '</button>' + (s.talk ? '<a class="btn" href="#cases/lib/' + s.id + '.talk">' + esc(u('lib.totalk')) + '</a>' : '') + '<a class="btn primary" href="#cases/lib">' + esc(u('lib.other')) + '</a></p></section>';
        }
        A.paint(h + '</article>', {
          submit: function (f) {
            var v = $$('input[name=dx]:checked', f).map(function (x) { return x.value; });
            if (!v.length) { err = u('lib.needpick'); draw(); return; }
            if (v.length > 3) { err = u('lib.max3'); pick = v; draw(); return; }
            shown = v; err = ''; d.lib.push({ id: s.id, d: H.today(), pick: v }); if (d.lib.length > 300) d.lib.shift(); H.save(); draw(); A.refocus('#mcases-libres');
          },
          click: function (act) { if (act === 'again') { shown = null; pick = null; err = ''; draw(); } }
        });
        $$('[data-w]', document.getElementById('main') || document.body).forEach(function (el) { el.style.setProperty('--w', el.getAttribute('data-w') + '%'); });
      }
      draw();
    }

    /* ---------- the interview trainer ---------- */
    function vTalk(s) {
      var T = s.talk, d = D(), asked = [], done = false;
      var positives = T.qs.map(function (q) { return q.w; }).filter(function (w) { return w > 0; }).sort(function (a, b) { return b - a; }), max = positives.slice(0, T.budget).reduce(function (a, b) { return a + b; }, 0);
      function score() { var sum = asked.reduce(function (a, q) { return a + q.w; }, 0); return Math.max(0, Math.round(100 * sum / max)); }
      function draw() {
        var left = T.budget - asked.length, groups = [];
        T.qs.forEach(function (q) { if (groups.indexOf(q.g) < 0) groups.push(q.g); });
        var h = A.crumb([['#cases', 'الحالات'], ['#cases/lib', u('lib.h')], ['#cases/lib/' + s.id, s.t], ['', u('talk.h')]]) + '<article class="mcases-talk"><header class="mcases-sch"><p>' + kindTag(s) + '<span class="mcases-kind2 k-talk">' + esc(u('talk.scripted')) + '</span></p><h1>' + esc(u('talk.h1', { t: s.t })) + '</h1><p class="lead">' + esc(u('talk.lead', { n: T.budget })) + '</p><p class="mcases-fict">' + esc(SC.FICT) + ' ' + esc(u('talk.offline')) + '</p></header>';
        h += '<div class="mcases-talkg"><section class="mcases-chat" aria-live="polite"><h2>' + esc(u('talk.chat')) + '</h2><ol class="mcases-msgs"><li class="m-p"><b>' + esc(T.who.p) + '</b><p>' + esc(T.open) + '</p></li>' + asked.map(function (q) {
          return '<li class="m-me"><b>' + esc(u('talk.you')) + '</b><p>' + esc(q.q) + '</p></li><li class="m-' + q.to + '"><b>' + esc(q.to === 'c' ? T.who.c : T.who.p) + '</b><p>' + esc(q.a) + '</p></li>';
        }).join('') + '</ol></section>';
        if (!done) {
          h += '<section class="mcases-qbank"><h2>' + esc(u('talk.ask')) + ' <span class="mcases-left num" id="talk-left">' + esc(u('talk.left', { n: left })) + '</span></h2>' + groups.map(function (g) {
            return '<div class="mcases-qg"><h3>' + esc(g) + '</h3>' + T.qs.filter(function (q) { return q.g === g; }).map(function (q) { var was = asked.indexOf(q) > -1; return '<button type="button" class="mcases-q' + (was ? ' was' : '') + '" data-act="ask" data-id="' + q.id + '"' + (was || !left ? ' disabled' : '') + '><span class="to">' + esc(q.to === 'c' ? u('talk.toc') : u('talk.top')) + '</span>' + esc(q.q) + '</button>'; }).join('') + '</div>';
          }).join('') + '<p class="row"><button class="btn primary" type="button" data-act="end"' + (asked.length ? '' : ' disabled') + '>' + esc(u('talk.end')) + '</button></p>' +
            (window.HubCasesTalkOnline ? '<p class="small muted">' + esc(u('talk.onlinesoon')) + '</p>' : '') + '</section>';
        }
        h += '</div>';
        if (done) {
          var musts = T.qs.filter(function (q) { return q.must && asked.indexOf(q) < 0; }), bad = asked.filter(function (q) { return q.w < 0; }), good = asked.filter(function (q) { return q.w > 0; });
          var best = T.qs.filter(function (q) { return q.w > 0 && asked.indexOf(q) < 0; }).sort(function (a, b) { return b.w - a.w; })[0];
          var B = RS.board({ els: els(s, asked), marks: {}, age: s.age, chk: null });
          h += '<section class="mcases-res" id="mcases-talkres"><div class="mcases-score"><div><b class="num">' + score() + '%</b><span>' + esc(u('talk.score')) + '</span></div><div><b class="num">' + esc(u('lib.of', { n: T.qs.filter(function (q) { return q.must; }).length - musts.length, m: T.qs.filter(function (q) { return q.must; }).length })) + '</b><span>' + esc(u('talk.musts')) + '</span></div></div>' +
            '<p class="small muted">' + esc(u('talk.how', { max: max, n: T.budget })) + '</p>' +
            (musts.length ? '<h3>' + esc(u('talk.missed')) + '</h3><ul class="mcases-fb2 miss">' + musts.map(function (q) { return '<li><q>' + esc(q.q) + '</q><span>' + esc(q.why) + '</span></li>'; }).join('') + '</ul>' : '<p class="mcases-ok">' + esc(u('talk.allmust')) + '</p>') +
            (bad.length ? '<h3>' + esc(u('talk.bad')) + '</h3><ul class="mcases-fb2 bad">' + bad.map(function (q) { return '<li><q>' + esc(q.q) + '</q><span>' + esc(q.why) + '</span></li>'; }).join('') + '</ul>' : '') +
            (good.length ? '<h3>' + esc(u('talk.good')) + '</h3><ul class="mcases-fb2 good">' + good.map(function (q) { return '<li><q>' + esc(q.q) + '</q><span>' + esc(q.why) + '</span></li>'; }).join('') + '</ul>' : '') +
            (best ? '<p class="mcases-lesson"><b>' + esc(u('talk.best')) + '</b> «' + esc(best.q) + '» ' + esc(best.why) + '</p>' : '') +
            '<h3>' + esc(u('talk.board')) + '</h3><p class="small muted">' + esc(u('talk.boardnote')) + '</p>' + RS.boardHtml(B, true, false) +
            '<p class="row"><button class="btn" type="button" data-act="again">' + esc(u('talk.again')) + '</button><a class="btn primary" href="#cases/lib/' + s.id + '">' + esc(u('talk.tocase')) + '</a></p></section>';
        }
        A.paint(h + '</article>', { click: function (act, t) {
          if (act === 'ask') { var q = T.qs.filter(function (x) { return x.id === t.getAttribute('data-id'); })[0]; if (q && asked.indexOf(q) < 0 && asked.length < T.budget) { asked.push(q); draw(); A.refocus(asked.length < T.budget ? '.mcases-q:not([disabled])' : '[data-act=end]'); } }
          else if (act === 'end') { done = true; d.talk.push({ id: s.id, d: H.today(), asked: asked.map(function (q) { return q.id; }), score: score() }); if (d.talk.length > 300) d.talk.shift(); H.save(); draw(); A.refocus('#mcases-talkres'); }
          else if (act === 'again') { asked = []; done = false; draw(); }
        } });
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
    made = { view: view, els: els };
    return made;
  };
})();
