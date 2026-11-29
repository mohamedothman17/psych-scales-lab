/* «صحة المعالج»: a private page for the specialist's own wellbeing (#cases/care).
   Five short handbook sections (signs to notice, supervision prompts, one practical step), an unscored reflection list
   that is not a measure, and a self-care plan the specialist writes, edits and deletes.
   Privacy: the plan is kept in this browser only, under its own key (KEY below), outside the hub state. The hub state
   (Hub.data) is copied to the cloud when accounts are switched on, so this page never writes to it. Nothing here makes
   a network request; the only outside link (the official ProQOL page) opens only if the reader follows it.
   ProQOL items are not reproduced: see /home/user/mock/mods/cases2/sources.md for the terms check. */
(function () {
  'use strict';
  var KEY = 'hub-care-v1', mem = null, made = null;
  var FIELDS = ['signs', 'refill', 'limits', 'people'];

  /* ---------- content (Modern Standard Arabic; English terms in brackets on first use) ---------- */
  var SECTIONS = [
    { id: 'burnout', t: 'الاحتراق الوظيفي', en: 'burnout',
      what: 'إنهاك يتراكم من ضغط عمل مزمن لم يُدَر جيدًا. تصفه منظمة الصحة العالمية في التصنيف الدولي للأمراض (ICD-11) ظاهرةً مهنية لا حالةً طبية، بثلاثة أبعاد: استنزاف الطاقة، والتباعد الذهني عن العمل أو السخرية منه، وتراجع الإحساس بالكفاءة.',
      signs: ['إرهاق لا تزيله الراحة أو الإجازة القصيرة.', 'برود أو ضيق تجاه العمل والعملاء لم يكن من عادتك.', 'إحساس بأن جهدك لا يُحدث فرقًا.', 'تأجيل الملفات والتقارير أكثر من المعتاد.', 'صعوبة في الانفصال عن العمل بعد انتهاء اليوم.'],
      prompts: ['ما الذي يستنزفني أكثر في الأسابيع الأخيرة: عدد الحالات، أم نوعها، أم الأعمال الإدارية؟', 'ما الذي ما زال يمنحني معنى في هذا العمل؟', 'ما الذي يمكن تغييره في جدولي خلال الشهر القادم؟'],
      step: 'راجع جدول أسبوعك مع مشرفك، واتفقا على سقف لعدد الحالات الجديدة، وعلى فاصل قصير بين الجلسات.' },
    { id: 'cf', t: 'إجهاد التعاطف', en: 'compassion fatigue',
      what: 'تعب يصيب قدرة المساعد على التعاطف بعد مدة طويلة من رعاية من يعانون. يقابله رضا التعاطف (compassion satisfaction)، أي الإحساس بقيمة ما تقدمه، وهو من أهم ما يحمي منه.',
      signs: ['صار الإصغاء إلى بعض العملاء أصعب عليك من قبل، أو تشعر بخدر تجاههم.', 'تهيّج سريع، في العمل أو في البيت.', 'تتجنب حالات بعينها أو تؤجل مواعيدها.', 'تشعر بالذنب حين تأخذ وقتًا للراحة.', 'تعب جسدي أو اضطراب في النوم.'],
      prompts: ['أي الحالات أجد صعوبة في الإصغاء إليها الآن، ولماذا؟', 'متى شعرت آخر مرة بالرضا عن عمل ساعدت فيه؟', 'من يدعمني خارج العمل؟'],
      step: 'اختم كل يوم عمل بطقس قصير للانتقال: مشي، أو ثلاث جمل في دفتر ثم إغلاقه.' },
    { id: 'vt', t: 'الصدمة غير المباشرة', en: 'vicarious trauma',
      what: 'تغيّر تدريجي في المساعد نفسه يأتي من تكرار الإصغاء لقصص صعبة. يظهر في أفكاره ونظرته ومشاعره، لا في حدث مرّ به هو.',
      signs: ['أفكار عن قصص العملاء تقتحم ذهنك في غير أوقات العمل.', 'تغيّرت نظرتك إلى الناس أو إلى العالم أو إلى الأمان.', 'تعب مستمر لا يفسّره حجم العمل وحده.', 'قلق زائد على أحبائك.', 'ابتعاد عن أشياء كانت تمنحك الراحة.'],
      prompts: ['ما الذي تغيّر في نظرتي إلى العالم منذ بدأت هذا العمل؟', 'متى تقتحمني أفكار عن العمل، وما الذي يساعدني حينها؟', 'كيف أوزّع الحالات الثقيلة على أسبوعي؟'],
      step: 'وزّع الحالات الثقيلة على أيام الأسبوع قدر الإمكان، واطلب إشرافًا منتظمًا حين يكثر الإصغاء لقصص صعبة.' },
    { id: 'ct', t: 'الطرح المضاد', en: 'countertransference',
      what: 'مشاعر المعالج وردود فعله تجاه العميل أو أسرته، وبعضها آتٍ من خبرته الشخصية. وجودها متوقع، وملاحظتها ومناقشتها في الإشراف تجعلها مفيدة بدل أن توجّه القرارات دون وعي.',
      signs: ['مشاعر قوية تجاه عميل أو ولي أمر: ضيق، أو حماية زائدة، أو رغبة في الإنقاذ.', 'تفكير كثير في حالة واحدة دون غيرها.', 'تمديد الجلسة أو تقصيرها دون سبب مهني.', 'حالة تذكّرك بشيء من حياتك.'],
      prompts: ['بمن يذكّرني هذا العميل أو ولي الأمر؟', 'ما الذي أشعر به قبل الجلسة وبعدها؟', 'هل تؤثر هذه المشاعر في قراراتي العلاجية؟'],
      step: 'دوّن مشاعرك بعد الجلسات الصعبة في سطرين، واعرضها على مشرفك قبل أن تتصرف بناءً عليها.' },
    { id: 'bound', t: 'الحدود المهنية', en: 'professional boundaries',
      what: 'إطار العلاقة العلاجية الذي يحمي العميل والمعالج معًا. تستحق ستة مواضع انتباهك، ولكل منها علامة تلاحظها.',
      areas: [['الهدايا', 'gifts', 'تردد في قبول هدية أو رفضها، أو هدايا تتكرر أو تكبر.'], ['الإفصاح عن الذات', 'self-disclosure', 'تتحدث عن نفسك لأنك تحتاج إلى ذلك، لا لأنه يخدم العميل.'], ['التواصل خارج الجلسات', 'contact outside sessions', 'رسائل في أوقات متأخرة، أو رقم شخصي، أو ردود فورية صارت متوقعة.'], ['العلاقات المزدوجة', 'dual relationships', 'عميل هو أيضًا قريبك أو جارك أو زميلك أو طالبك.'], ['الانغماس الزائد', 'over-involvement', 'تشعر بأنك الوحيد القادر على المساعدة، أو تحمل الحالة معك إلى البيت.'], ['الأجر والوقت', 'fees and time', 'استثناءات متكررة في الأجر أو المواعيد أو مدة الجلسة دون اتفاق واضح.']],
      other: 'وأي تجاوز آخر تحدده مدونة أخلاقيات مهنتك.',
      prompts: ['هل هذا القرار لمصلحة العميل أم لراحتي أنا؟', 'هل أستطيع أن أخبر مشرفي به دون حرج؟', 'هل اتفقنا في البداية بوضوح على المواعيد ووسيلة التواصل والأجر؟'],
      step: 'اكتب في بداية العمل مع كل حالة اتفاقًا قصيرًا عن المواعيد ووسيلة التواصل وأوقاتها والأجر، وراجعه حين يتغير شيء.' }
  ];
  /* Our own statements, unscored: each points to the section (or the plan) that may help. */
  var REFLECT = [
    ['r1', 'أشعر بالإرهاق قبل أن يبدأ يوم العمل.', 'burnout'],
    ['r2', 'صرت أؤجل الملفات والتقارير أكثر من المعتاد.', 'burnout'],
    ['r3', 'أشعر بأن جهدي لا يُحدث فرقًا.', 'burnout'],
    ['r4', 'صار الإصغاء إلى بعض العملاء أصعب عليّ من قبل.', 'cf'],
    ['r5', 'أشعر بالذنب حين آخذ وقتًا للراحة.', 'cf'],
    ['r6', 'تقتحم ذهني أفكار عن قصص العملاء في غير أوقات العمل.', 'vt'],
    ['r7', 'تغيّرت نظرتي إلى الناس أو إلى العالم منذ بدأت هذا العمل.', 'vt'],
    ['r8', 'أشعر بمشاعر قوية تجاه عميل بعينه أو أسرته، يصعب عليّ فهمها.', 'ct'],
    ['r9', 'أرد على رسائل العملاء في أوقات راحتي، أو أمنح استثناءات متكررة في المواعيد.', 'bound'],
    ['r10', 'لم أتحدث عن عملي مع مشرف أو زميل منذ مدة طويلة.', 'plan']
  ];
  var REFS = [
    ['World Health Organization. (2019). Burn-out an "occupational phenomenon": International Classification of Diseases.', 'https://www.who.int/news/item/28-05-2019-burn-out-an-occupational-phenomenon-international-classification-of-diseases'],
    ['Maslach, C., & Leiter, M. P. (2016). Understanding the burnout experience: Recent research and its implications for psychiatry. World Psychiatry, 15(2), 103–111.', 'https://doi.org/10.1002/wps.20311'],
    ['Stamm, B. H. (2009). Professional Quality of Life: Compassion Satisfaction and Fatigue Version 5 (ProQOL).', 'https://proqol.org/proqol-measure'],
    ['McCann, I. L., & Pearlman, L. A. (1990). Vicarious traumatization: A framework for understanding the psychological effects of working with victims. Journal of Traumatic Stress, 3(1), 131–149.', 'https://doi.org/10.1007/BF00975140'],
    ['Hayes, J. A., Gelso, C. J., & Hummel, A. M. (2011). Managing countertransference. Psychotherapy, 48(1), 88–97.', 'https://doi.org/10.1037/a0022182'],
    ['Gutheil, T. G., & Gabbard, G. O. (1993). The concept of boundaries in clinical practice: Theoretical and risk-management dimensions. American Journal of Psychiatry, 150(2), 188–196.', 'https://doi.org/10.1176/ajp.150.2.188']
  ];

  /* ---------- storage: this browser only ---------- */
  function load() {
    try { var j = JSON.parse(localStorage.getItem(KEY) || 'null'); return j && typeof j === 'object' ? j : {}; } catch (e) { return mem || {}; }
  }
  /* Nothing is kept once the plan is deleted: the key itself is removed. */
  function store(o) {
    mem = o;
    try { if (o && o.plan) localStorage.setItem(KEY, JSON.stringify(o)); else localStorage.removeItem(KEY); return true; } catch (e) { return false; }
  }
  function cleanPlan(p) {
    if (!p || typeof p !== 'object') return null;
    var o = {}, any = false;
    FIELDS.forEach(function (k) { var v = typeof p[k] === 'string' ? p[k].trim().slice(0, 1500) : ''; o[k] = v; if (v) any = true; });
    o.review = /^\d{4}-\d{2}-\d{2}$/.test(p.review || '') ? p.review : '';
    o.upd = /^\d{4}-\d{2}-\d{2}$/.test(p.upd || '') ? p.upd : '';
    return any ? o : null;
  }

  window.HubCasesCare = function (A) {
    if (made) return made;
    var H = A.H, esc = H.esc, $ = H.$, $$ = H.$$, u = window.HubCasesUI.u;
    var editing = false, confirmDel = false, err = '', ticks = {};
    function main() { return document.getElementById('main') || document.body; }
    function plan() { return cleanPlan(load().plan); }
    function secName(id) { if (id === 'plan') return u('care.plan.s'); var s = SECTIONS.filter(function (x) { return x.id === id; })[0]; return s ? s.t : ''; }

    function sectionHtml(s, i) {
      var h = '<section class="mcases-care-s c' + (i % 5) + '" id="care-' + s.id + '" tabindex="-1" aria-labelledby="care-' + s.id + '-h"><header><span class="mcases-care-n num" aria-hidden="true">' + (i + 1) + '</span><h2 id="care-' + s.id + '-h">' + esc(s.t) + ' <span class="mcases-en" lang="en" dir="ltr">(' + esc(s.en) + ')</span></h2></header><p class="mcases-care-what">' + esc(s.what) + '</p>';
      h += '<h3>' + esc(u('care.signs')) + '</h3>';
      if (s.areas) h += '<dl class="mcases-care-areas">' + s.areas.map(function (a) { return '<div><dt>' + esc(a[0]) + ' <span class="mcases-en" lang="en" dir="ltr">(' + esc(a[1]) + ')</span></dt><dd>' + esc(a[2]) + '</dd></div>'; }).join('') + '</dl><p class="mcases-care-other">' + esc(s.other) + '</p>';
      else h += '<ul class="mcases-care-signs">' + s.signs.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
      h += '<h3>' + esc(i ? u('care.prompts2') : u('care.prompts')) + '</h3><ol class="mcases-care-q">' + s.prompts.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
      return h + '<p class="mcases-care-step"><b>' + esc(u('care.step')) + '</b> ' + esc(s.step) + '</p></section>';
    }
    function pickedHtml() {
      var ids = REFLECT.filter(function (r) { return ticks[r[0]]; }), to = [];
      ids.forEach(function (r) { if (to.indexOf(r[2]) < 0) to.push(r[2]); });
      if (!to.length) return '<p class="small muted">' + esc(u('care.check.none')) + '</p>';
      return '<p>' + esc(u('care.check.picked')) + '</p><ul class="mcases-care-to">' + to.map(function (id) { return '<li><button type="button" class="btn" data-act="jump" data-to="care-' + id + '">' + esc(secName(id)) + '</button></li>'; }).join('') + '</ul><p class="small muted">' + esc(u('care.check.after')) + '</p>';
    }
    function planHtml() {
      var p = plan(), h = '<section class="mcases-care-plan" id="care-plan" tabindex="-1" aria-labelledby="care-plan-h"><h2 id="care-plan-h">' + esc(u('care.plan.h')) + ' <span class="mcases-en" lang="en" dir="ltr">(self-care plan)</span></h2><p class="small muted">' + esc(u('care.plan.lead')) + '</p>';
      if (editing || !p) {
        var v = editing && p ? p : {};
        if (!editing && !p) h += '<p class="mcases-care-none">' + esc(u('care.none')) + '</p>';
        h += '<form id="mcases-caref" class="mcases-care-form" novalidate>' + FIELDS.map(function (k) { return '<div class="fld">' + H.field('cp-' + k, u('care.f.' + k), v[k] || '', u('care.f.' + k + '.h'), 'area') + '</div>'; }).join('') +
          '<div class="fld">' + H.field('cp-review', u('care.f.review'), v.review || '', u('care.f.review.h'), 'date') + '</div>' +
          '<p class="small err" role="alert" id="cp-err">' + esc(err) + '</p><p class="row"><button class="btn primary" type="submit">' + esc(u('care.save')) + '</button>' + (editing ? '<button class="btn" type="button" data-act="cancel">' + esc(u('care.cancel')) + '</button>' : '') + '</p></form>';
      } else {
        h += '<dl class="mcases-care-mine">' + FIELDS.filter(function (k) { return p[k]; }).map(function (k) { return '<div><dt>' + esc(u('care.f.' + k)) + '</dt><dd>' + esc(p[k]) + '</dd></div>'; }).join('') + (p.review ? '<div><dt>' + esc(u('care.f.review')) + '</dt><dd>' + A.fmtD(p.review) + '</dd></div>' : '') + '</dl>' +
          (p.upd ? '<p class="small muted">' + esc(u('care.upd')) + ' ' + A.fmtD(p.upd) + '</p>' : '');
        if (confirmDel) h += '<div class="mcases-care-del" role="alertdialog" aria-labelledby="cp-delq"><p id="cp-delq">' + esc(u('care.delq')) + '</p><p class="row"><button class="btn danger" type="button" data-act="del-yes">' + esc(u('care.delyes')) + '</button><button class="btn" type="button" data-act="del-no">' + esc(u('care.cancel')) + '</button></p></div>';
        else h += '<p class="row"><button class="btn" type="button" data-act="edit">' + esc(u('care.edit')) + '</button><button class="btn" type="button" data-act="del">' + H.ic('trash') + esc(u('care.del')) + '</button></p>';
      }
      return h + '</section>';
    }

    function draw(focus) {
      var h = A.crumb([['#cases', 'الحالات'], ['', u('care.h')]]) +
        '<article class="mcases-care"><header class="head mcases-careh"><p class="mcases-kicker">' + esc(u('care.kick')) + '</p><h1 class="mega" data-reveal="words">' + esc(u('care.t1')) + ' <em>' + esc(u('care.t2')) + '</em></h1><p class="lead">' + esc(u('care.lead')) + '</p></header>' +
        '<p class="mcases-care-priv">' + H.ic('guide') + '<span>' + esc(u('care.private')) + '</span></p>' +
        '<nav class="mcases-care-toc" aria-label="' + esc(u('care.toc')) + '"><ul>' + SECTIONS.map(function (s) { return '<li><button type="button" data-act="jump" data-to="care-' + s.id + '">' + esc(s.t) + '</button></li>'; }).join('') +
        '<li><button type="button" data-act="jump" data-to="care-check">' + esc(u('care.check.h')) + '</button></li><li><button type="button" data-act="jump" data-to="care-plan">' + esc(u('care.plan.s')) + '</button></li></ul></nav>' +
        '<div class="mcases-care-grid">' + SECTIONS.map(sectionHtml).join('') + '</div>' +
        '<section class="mcases-care-check" id="care-check" tabindex="-1" aria-labelledby="care-check-h"><h2 id="care-check-h">' + esc(u('care.check.h')) + '</h2><p class="mcases-care-tag">' + esc(u('care.check.tag')) + '</p><p class="small muted">' + esc(u('care.check.lead')) + '</p>' +
        '<fieldset><legend class="sr">' + esc(u('care.check.h')) + '</legend><div class="mcases-pick mcases-care-pick">' + REFLECT.map(function (r) { return '<label><input type="checkbox" name="reflect" value="' + r[0] + '"' + (ticks[r[0]] ? ' checked' : '') + '><span>' + esc(r[1]) + '</span></label>'; }).join('') + '</div></fieldset>' +
        '<div class="mcases-care-res" id="care-res" aria-live="polite">' + pickedHtml() + '</div>' +
        '<p class="mcases-care-pq">' + esc(u('care.proqol')) + ' <a href="https://proqol.org/proqol-measure" target="_blank" rel="noopener noreferrer">' + esc(u('care.proqol.link')) + '</a></p></section>' +
        planHtml() +
        '<section class="mcases-sec"><h2>' + esc(u('care.refs')) + '</h2><ol class="mcases-refs mcases-care-refs" dir="ltr" lang="en">' + REFS.map(function (r) { return '<li>' + esc(r[0]) + ' <a href="' + esc(r[1]) + '" target="_blank" rel="noopener noreferrer">' + esc(r[1].replace(/^https:\/\//, '')) + '</a></li>'; }).join('') + '</ol></section>' +
        '<p class="mcases-care-close">' + esc(u('care.close')) + '</p>' +
        '<p class="mcases-next"><a class="btn" href="#cases/talk">' + esc(u('tk.h')) + '</a><a class="btn" href="#cases/lib">' + esc(u('lib.h')) + '</a></p></article>';
      A.paint(h, {
        click: function (act, t) {
          if (act === 'jump') { var el = document.getElementById(t.getAttribute('data-to')); if (el) { el.scrollIntoView({ block: 'start', behavior: H.calm() ? 'auto' : 'smooth' }); el.focus({ preventScroll: true }); } }
          else if (act === 'edit') { editing = true; confirmDel = false; err = ''; draw('#cp-signs'); }
          else if (act === 'cancel') { editing = false; err = ''; draw('#care-plan'); }
          else if (act === 'del') { confirmDel = true; draw('[data-act=del-no]'); }
          else if (act === 'del-no') { confirmDel = false; draw('[data-act=del]'); }
          else if (act === 'del-yes') { var o = load(); delete o.plan; store(o); confirmDel = false; editing = false; H.toast(u('care.deleted')); draw('#care-plan'); }
        },
        change: function (el) {
          if (el.name !== 'reflect') return;
          if (el.checked) ticks[el.value] = 1; else delete ticks[el.value];
          var r = $('#care-res', main()); if (r) r.innerHTML = pickedHtml();
        },
        submit: function (f) {
          if (f.id !== 'mcases-caref') return;
          var raw = {}; FIELDS.forEach(function (k) { raw[k] = $('#cp-' + k, f).value; });
          raw.review = $('#cp-review', f).value; raw.upd = H.today();
          var p = cleanPlan(raw);
          if (!p) { err = u('care.empty'); draw('#cp-signs'); return; }
          var o = load(); o.v = 1; o.plan = p;
          if (!store(o)) { H.toast(u('care.nosave')); return; }
          editing = false; err = ''; H.toast(u('care.saved')); draw('#care-plan');
        }
      });
      if (focus) A.refocus(focus);
    }
    function view() { editing = false; confirmDel = false; err = ''; ticks = {}; draw(); }
    made = { view: view, KEY: KEY, SECTIONS: SECTIONS, REFLECT: REFLECT, load: load };
    return made;
  };
})();
