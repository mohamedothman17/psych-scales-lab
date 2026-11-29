/* «تدريب على المقابلة»: the offline interview trainer.
   #cases/talk          choose one of the four mild training scenarios (sleep, gaming, test anxiety and attention,
                        a parent's phone use)
   #cases/talk/<id>     a scripted parent and child: the trainee picks questions from a bank of 16 within a budget, each
                        returns its scripted answer; at the end, scored feedback (areas opened, must-ask questions,
                        leading questions, what was missed) drawn with HubCharts from the real counts of this interview.
   The score rule lives in HubCasesScen.talkScore so the Node checks test the same code. Attempts stay on this device
   (Hub.data('cases').talk, v: 2). Nothing is sent anywhere.

   Hook for phase B (online role-play through the assistant). This file never makes a network request and never calls
   the hook. Phase B may register window.HubCasesTalkOnline = { ready: function () -> boolean,
   reply: function (session, text) -> Promise<{ to: 'p' | 'c', a: string }> }, where session is the object session()
   builds below (scenario id, who is speaking, the opening line, the budget, the questions put so far with their scripted
   answers). online.available() only reports whether such a hook is registered. The scripted bank stays the scoring key:
   a free question typed online is matched to the nearest scripted question before it counts. */
(function () {
  'use strict';
  var ONLY = ['sleep', 'gaming', 'anxattn', 'techno'], made = null;
  window.HubCasesTalk = function (A) {
    if (made) return made;
    var H = A.H, esc = H.esc, X = window.HubCasesDx, SC = window.HubCasesScen, u = window.HubCasesUI.u, RS = window.HubCasesReason(A);
    function D() { var d = A.D(); if (!Array.isArray(d.talk)) d.talk = []; return d; }
    function byId(id) { return ONLY.indexOf(id) < 0 ? null : SC.SC.filter(function (s) { return s.id === id && s.talk; })[0] || null; }
    function list() { return ONLY.map(byId).filter(Boolean); }
    function tries(id) { return D().talk.filter(function (a) { return a.id === id && a.v === 2; }); }
    function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
    /* The bank in a fixed mixed order (the same on every visit), so weak and leading questions are not grouped. */
    function order(s, to) { return s.talk.qs.filter(function (q) { return q.to === to; }).sort(function (a, b) { return hash(s.id + a.id) - hash(s.id + b.id); }); }
    /* The scripted answers carry the speaker; the chat shows the speaker once. */
    function said(a) { return String(a).replace(/^(الأم|الأب|«[^»]{1,4}»)\s*:\s*/, ''); }
    function session(s, asked) { var T = s.talk; return { id: s.id, who: T.who, open: T.open, budget: T.budget, asked: asked.map(function (q) { return { id: q.id, to: q.to, q: q.q, a: q.a }; }) }; }
    var online = {
      available: function () { var o = window.HubCasesTalkOnline; return !!(o && typeof o.ready === 'function' && typeof o.reply === 'function'); },
      session: session
    };
    function tag(cls, text) { return '<span class="mcases-kind2 ' + cls + '">' + esc(text) + '</span>'; }

    /* ---------- the four scenarios ---------- */
    function vList() {
      var h = A.crumb([['#cases', 'الحالات'], ['', u('tk.h')]]) + '<header class="head mcases-tkh"><p class="mcases-kicker">' + esc(u('tk.kick')) + '</p><h1 class="mega" data-reveal="words">' + esc(u('tk.t1')) + ' <em>' + esc(u('tk.t2')) + '</em></h1><p class="lead">' + esc(u('tk.lead')) + '</p><p class="mcases-fict">' + esc(SC.FICT) + ' ' + esc(u('tk.offline')) + '</p></header>';
      h += '<section class="mcases-sec" aria-labelledby="tk-pick-h"><h2 id="tk-pick-h">' + esc(u('tk.pick')) + '</h2><ul class="mcases-tl mcases-tkl" data-stagger="50">' + list().map(function (s, i) {
        var t = tries(s.id), best = t.length ? Math.max.apply(null, t.map(function (x) { return x.score; })) : null;
        return '<li><a class="t' + (i % 4) + '" href="#cases/talk/' + s.id + '"><span class="num" aria-hidden="true">' + (i + 1) + '</span><strong>' + esc(s.t) + '</strong><span class="mcases-tkw">' + esc(s.talk.who.p + ' · ' + s.talk.who.c) + '</span><small>' + esc(u('tk.card', { n: s.talk.qs.length, b: s.talk.budget })) + '</small><small class="mcases-tkb">' + esc(best == null ? u('talk.never') : u('tk.best', { s: best }) + ' · ' + u('tk.tries', { n: t.length })) + '</small></a></li>';
      }).join('') + '</ul></section>';
      h += '<section class="mcases-sec mcases-tkwhat" aria-labelledby="tk-what-h"><h2 id="tk-what-h">' + esc(u('tk.what')) + '</h2><p>' + esc(u('tk.areas')) + '</p><dl class="mcases-tkareas">' + SC.AREAS.map(function (a, i) {
        return '<div><dt><span class="num" aria-hidden="true">' + (i + 1) + '</span>' + esc(a[1]) + ' <span class="mcases-en" lang="en" dir="ltr">(' + esc(a[3]) + ')</span></dt><dd>' + esc(a[4]) + '</dd></div>';
      }).join('') + '</dl><p class="mcases-tkrule">' + esc(u('tk.rule')) + '</p><p class="small muted">' + esc(u('tk.kinds')) + '</p></section>';
      h += '<p class="mcases-next"><a class="btn" href="#cases/lib">' + esc(u('lib.h')) + '</a><a class="btn" href="#cases/care">' + esc(u('care.h')) + '</a></p>';
      A.paint(h);
    }

    /* ---------- one interview ---------- */
    function qList(cls, qs, extra) { return '<ul class="mcases-fb2 ' + cls + '">' + qs.map(function (q) { return '<li><q>' + esc(q.q) + '</q><span>' + esc(q.why) + '</span>' + (extra ? extra(q) : '') + '</li>'; }).join('') + '</ul>'; }
    function results(s, asked) {
      var T = s.talk, R = SC.talkScore(T, asked), raw = 10 * R.areas + 5 * R.musts - 10 * R.lead;
      var musts = T.qs.filter(function (q) { return q.must; }), missed = musts.filter(function (q) { return asked.indexOf(q) < 0; });
      var lead = asked.filter(function (q) { return q.lead; }), weak = asked.filter(function (q) { return q.weak; }), good = asked.filter(function (q) { return !q.lead && !q.weak; });
      var gaps = SC.AREAS.filter(function (a) { return !R.cover[a[0]]; });
      var B = RS.board({ els: SC.els(s, X.FROM, asked), marks: {}, age: s.age, chk: null }), reached = T.top.filter(function (id) { var l = B.by[id] && B.by[id].label; return l === 'strong' || l === 'mid'; });
      var h = '<section class="mcases-res mcases-tkres" id="mcases-talkres" tabindex="-1" aria-labelledby="tk-res-h"><h2 id="tk-res-h" class="sr">' + esc(u('tk.score')) + '</h2>' +
        '<div class="mcases-score four"><div><b class="num" id="tk-score">' + R.score + '</b><span>' + esc(u('tk.score')) + '</span></div><div><b class="num" id="tk-areas">' + esc(u('lib.of', { n: R.areas, m: R.areasOf })) + '</b><span>' + esc(u('tk.areasn', { m: R.areasOf })) + '</span></div>' +
        '<div><b class="num" id="tk-musts">' + esc(u('lib.of', { n: R.musts, m: R.mustsOf })) + '</b><span>' + esc(u('talk.musts')) + '</span></div><div><b class="num" id="tk-lead">' + R.lead + '</b><span>' + esc(u('tk.leadn')) + '</span></div></div>' +
        '<p class="small muted mcases-tkhow">' + esc(u('tk.how', { a: R.areas, m: R.musts, l: R.lead, raw: raw, s: R.score })) + '</p>';
      h += '<div class="mcases-tkcharts"><figure class="mcases-tkc"><figcaption><h3>' + esc(u('tk.c1')) + '</h3></figcaption>' +
        H.charts.bars({ bars: SC.AREAS.map(function (a) { return { label: a[1], tick: a[2], n: R.cover[a[0]] }; }), label: u('tk.c1'), whatWord: u('tk.c1w'), valueWord: u('tk.c1v') }) + '<p class="small muted">' + esc(u('tk.c1n')) + '</p></figure>' +
        '<figure class="mcases-tkc"><figcaption><h3>' + esc(u('tk.c2')) + '</h3></figcaption>' +
        H.charts.bars({ bars: [{ label: u('tk.good'), tick: u('tk.good'), n: R.good }, { label: u('tk.weak'), tick: u('tk.weak'), n: R.weak }, { label: u('tk.lead2'), tick: u('tk.lead2'), n: R.lead, hi: true }], label: u('tk.c2'), whatWord: u('tk.c2w'), valueWord: u('tk.c2v') }) + '</figure></div>';
      h += '<h3>' + esc(u('tk.missa')) + '</h3>' + (gaps.length ? '<ul class="mcases-fb2 miss mcases-tkgaps">' + gaps.map(function (a) {
        var q = T.qs.filter(function (x) { return !x.lead && (x.ar || []).indexOf(a[0]) > -1 && asked.indexOf(x) < 0; })[0];
        return '<li data-area="' + a[0] + '"><b>' + esc(a[1]) + '</b><span>' + esc(a[4]) + '</span>' + (q ? '<span class="mcases-would">' + esc(u('tk.would')) + ' <q>' + esc(q.q) + '</q></span>' : '') + '</li>';
      }).join('') + '</ul>' : '<p class="mcases-ok">' + esc(u('tk.alla')) + '</p>');
      h += '<h3>' + esc(u('talk.missed')) + '</h3>' + (missed.length ? qList('miss mcases-tkmiss', missed) : '<p class="mcases-ok">' + esc(u('talk.allmust')) + '</p>');
      h += '<h3>' + esc(u('tk.leadh')) + '</h3>' + (lead.length ? qList('bad mcases-tklead', lead) : '<p class="mcases-ok">' + esc(u('tk.nolead')) + '</p>');
      if (weak.length) h += '<h3>' + esc(u('tk.weakh')) + '</h3>' + qList('weak', weak);
      if (good.length) h += '<h3>' + esc(u('tk.goodh')) + '</h3>' + qList('good', good);
      h += '<h3>' + esc(u('talk.board')) + '</h3><p class="small muted" id="tk-reached">' + esc(u('lib.of', { n: reached.length, m: T.top.length })) + ' ' + esc(u('talk.reached')) + '. ' + esc(u('talk.boardnote')) + '</p><details class="mcases-tkboard"><summary>' + esc(u('tk.board')) + '</summary>' + RS.boardHtml(B, true, false) + '</details>' +
        '<p class="row mcases-resend"><button class="btn" type="button" data-act="again">' + esc(u('talk.again')) + '</button><a class="btn" href="#cases/lib/' + s.id + '">' + esc(u('talk.tocase')) + '</a><a class="btn primary" href="#cases/talk">' + esc(u('tk.other')) + '</a></p></section>';
      return h;
    }
    function vTalk(s) {
      var T = s.talk, d = D(), asked = [], done = false;
      function btn(q) { var was = asked.indexOf(q) > -1, left = T.budget - asked.length; return '<button type="button" class="mcases-tq' + (was ? ' was' : '') + '" data-act="ask" data-id="' + esc(q.id) + '"' + (was || !left ? ' disabled' : '') + '>' + esc(q.q) + '</button>'; }
      function msg(cls, who, text) { return '<li class="' + cls + '"><b>' + esc(who) + '</b><p>' + esc(text) + '</p></li>'; }
      function draw() {
        var left = T.budget - asked.length, last = asked[asked.length - 1];
        var cells = H.charts.cells({ items: Array.apply(null, Array(T.budget)).map(function (x, i) { return { label: String(i + 1), done: i < asked.length }; }), compact: true, label: u('talk.budget', { n: asked.length, m: T.budget }), doneWord: u('talk.used'), hereWord: u('talk.next'), todoWord: u('talk.free') });
        var h = A.crumb([['#cases', 'الحالات'], ['#cases/talk', u('tk.h')], ['', s.t]]) + '<article class="mcases-talk"><header class="mcases-sch"><p class="mcases-sct">' + tag('k-fict', u('lib.fict')) + tag('k-talk', u('talk.scripted')) + '</p><h1>' + esc(u('tk.h1', { t: s.t })) + '</h1><p class="lead">' + esc(u('tk.ilead', { n: T.budget, m: T.qs.length })) + '</p><p class="mcases-fict">' + esc(SC.FICT) + ' ' + esc(u('talk.offline')) + '</p></header>';
        var chat = '<ol class="mcases-msgs">' + msg('m-p', T.who.p, said(T.open)) + asked.map(function (q) {
          return msg('m-me', u('talk.you'), q.q) + msg('m-' + q.to, q.to === 'c' ? T.who.c : T.who.p, said(q.a));
        }).join('') + '</ol>';
        if (done) { A.paint(h + results(s, asked) + '<details class="mcases-chat mcases-tkchat"><summary>' + esc(u('tk.chat', { n: asked.length })) + '</summary>' + chat + '</details></article>', handlers); return; }
        h += '<div class="mcases-talkg"><section class="mcases-chat" aria-labelledby="tk-chat-h"><h2 id="tk-chat-h">' + esc(u('talk.chat')) + '</h2>' + chat + '</section>';
        h += '<section class="mcases-qbank" aria-labelledby="tk-ask-h"><div class="mcases-budget"><h2 id="tk-ask-h">' + esc(u('talk.ask')) + '</h2><p class="num" id="talk-left">' + esc(u('talk.left', { n: left })) + '</p>' + cells + '</div>' +
            '<div class="mcases-last" aria-live="polite">' + (last ? '<p class="mcases-lastq">' + esc(last.q) + '</p><p><b>' + esc(last.to === 'c' ? T.who.c : T.who.p) + ':</b> ' + esc(said(last.a)) + '</p>' : '') + '</div>' +
            ['p', 'c'].map(function (to) { var qs = order(s, to); return qs.length ? '<div class="mcases-qg"><h3>' + esc(u('tk.to', { w: to === 'c' ? T.who.c : T.who.p })) + '</h3>' + qs.map(btn).join('') + '</div>' : ''; }).join('') +
            '<p class="row mcases-tend"><button class="btn primary" type="button" data-act="end"' + (asked.length ? '' : ' disabled') + '>' + esc(u('talk.end')) + '</button></p></section></div>';
        A.paint(h + '</article>', handlers);
      }
      var handlers = { click: function (act, t) {
          if (act === 'ask') { var q = T.qs.filter(function (x) { return x.id === t.getAttribute('data-id'); })[0]; if (q && asked.indexOf(q) < 0 && asked.length < T.budget) { asked.push(q); draw(); A.refocus(asked.length < T.budget ? '.mcases-tq:not([disabled])' : '[data-act=end]'); } }
          else if (act === 'end' && asked.length) { done = true; d.talk.push({ id: s.id, d: H.today(), asked: asked.map(function (q) { return q.id; }), score: SC.talkScore(T, asked).score, v: 2 }); if (d.talk.length > 300) d.talk.shift(); H.save(); draw(); A.refocus('#mcases-talkres'); }
          else if (act === 'again') { asked = []; done = false; draw(); A.refocus('.mcases-tq'); }
      } };
      draw();
    }

    function view(parts) { var s = byId((parts && parts[0]) || ''); if (!s) return vList(); vTalk(s); }
    made = { view: view, session: session, score: SC.talkScore, online: online, ONLY: ONLY, order: order };
    return made;
  };
})();
