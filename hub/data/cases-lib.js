/* Case library.
   #cases/lib            the list: documented classic cases and fictional composites by topic
   #cases/lib/<id>       read the four sources, choose where to start, then reveal the hidden truth, the misleading
                         details, what the rules make of the facts, and (classic cases) today's view and references
   #cases/lib/<id>.talk  kept for old links: opens the interview trainer at #cases/talk/<id> (data/cases-talk.js),
                         which exists only for the four mild scenarios.
   Attempts stay on this device. Nothing is sent anywhere. */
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
      var d = D(), talks = SC.SC.filter(function (s) { return s.talk; });
      var h = A.crumb([['#cases', 'الحالات'], ['', u('lib.h')]]) + '<header class="head mcases-libh"><p class="mcases-kicker">' + esc(u('lib.kick')) + '</p><h1 class="mega" data-reveal="words">' + esc(u('lib.t1')) + ' <em>' + esc(u('lib.t2')) + '</em></h1><p class="lead">' + esc(u('lib.lead')) + '</p></header>' +
        '<dl class="mcases-libkey"><div><dt>' + kindTag({ kind: 'classic' }) + '</dt><dd>' + esc(SC.CLASSIC) + '</dd></div><div><dt>' + kindTag({ kind: 'fict' }) + '</dt><dd>' + esc(SC.FICT) + '</dd></div></dl>';
      h += '<section class="mcases-talkstrip" aria-labelledby="lib-talk-h"><div><p class="mcases-kicker">' + esc(u('talk.kick')) + '</p><h2 id="lib-talk-h">' + esc(u('talk.strip')) + '</h2><p>' + esc(u('talk.stripd')) + '</p></div><ul>' + talks.map(function (s) {
        var t = d.talk.filter(function (a) { return a.id === s.id && a.v === 2; }), best = t.length ? Math.max.apply(null, t.map(function (x) { return x.score; })) : null;
        return '<li><a href="#cases/talk/' + s.id + '"><strong>' + esc(s.t) + '</strong><span>' + esc(s.talk.who.p + ' · ' + s.talk.who.c) + '</span><small>' + esc(best == null ? u('talk.never') : u('lib.talked', { s: best })) + '</small></a></li>';
      }).join('') + '</ul><p><a class="btn" href="#cases/talk">' + esc(u('tk.h')) + '</a></p></section>';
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
        h += '<section class="mcases-sec"><div class="sec"><h2>' + esc(u('lib.sources')) + '</h2>' + (s.talk ? '<a class="btn" href="#cases/talk/' + s.id + '">' + esc(u('lib.totalk')) + '</a>' : '') + '</div><p class="small muted">' + esc(u('lib.srcnote')) + '</p>' + sources(s, !!shown) + '</section>';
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
            '<p class="row mcases-resend"><button class="btn" type="button" data-act="again">' + esc(u('lib.again')) + '</button>' + (s.talk ? '<a class="btn" href="#cases/talk/' + s.id + '">' + esc(u('lib.totalk')) + '</a>' : '') + '<a class="btn primary" href="#cases/lib">' + esc(u('lib.other')) + '</a></p></section>';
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

    function view(parts) {
      var id = (parts[0] || ''), sub = parts[1] || '', s = byId(id);
      pick = null; shown = null; err = '';
      if (!s) return vList();
      if (sub === 'talk') { location.replace('#cases/talk/' + s.id); return; }
      vCase(s);
    }
    made = { view: view, els: els };
    return made;
  };
})();
