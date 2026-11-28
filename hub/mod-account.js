/* Accounts UI: a registration per role, sign-in, the account page, the device-to-account choice,
   and the parent-specialist link panels on «أولادي». The account logic itself lives in accounts.js. */
(function () {
  'use strict';
  var H = window.Hub, A = window.HubAccounts, esc = H.esc, $ = H.$, $$ = H.$$, ic = H.ic;
  var main;
  var R = H.roles;

  /* ---------- consent: plain Egyptian Arabic, versioned (A.CONSENT_VERSION) ---------- */
  var COMMON = [
    'إدارة المنصة تقدر تشوف البيانات اللي متخزنة في حسابك، علشان الإشراف والدعم الفني بس، وكل مرة حد من الإدارة بيفتح بيانات حساب بتتسجل.',
    'أنشطة الأطفال على المنصة مش اختبارات ولا تشخيص، ونتايجها وصف للعب مش حكم على الطفل.',
    'تقدر تمسح بياناتك في أي وقت من صفحة «حسابي» بزرار «امسح بياناتي»، أو تطلب المسح من إدارة المنصة وهنمسحها.'
  ];
  var CONSENT = {
    researcher: ['مشروعاتك وملفك بيتحفظوا في حسابك علشان تكمّل من أي جهاز.', 'ما تكتبش أسماء المشاركين في بحثك ولا أي بيانات تعرّف بيهم.'].concat(COMMON),
    student: ['مشروعاتك وتدريباتك بتتحفظ في حسابك علشان تكمّل من أي جهاز.', 'اللي هنا للتعلّم، ومش بديل عن إشراف أستاذك.'].concat(COMMON),
    specialist: ['الحالات بتتحفظ في حسابك. استخدم كود للطفل بدل اسمه الكامل.', 'لو ولي أمر ربط طفله بحسابك، هتشوف سجل الطفل وأنشطته طول ما الربط شغّال بس، وولي الأمر يقدر يلغيه في أي وقت.'].concat(COMMON),
    parent: ['الحساب ده لمتابعة أولادك بس، ومينفعش يتضاف له دور تاني. لو بتشتغل كباحث أو أخصائي اعمل حساب تاني بإيميل مختلف.', 'بيانات أولادك مش بتظهر لأي أخصائي إلا لو إنت اديته كود ربط، وتقدر تلغي الربط في أي وقت.'].concat(COMMON)
  };
  var DECLARE = 'أقر إني مؤهل للشغل مع الأطفال بحكم دراستي أو تدريبي أو شغلي، وإني هتعامل مع بياناتهم بسرية.';
  var LEVELS = ['ليسانس/بكالوريوس', 'دبلوم', 'ماجستير', 'دكتوراه', 'بعد الدكتوراه', 'ممارس من غير دراسة حالية'];
  var PROFS = ['أخصائي نفسي', 'أخصائي تخاطب', 'أخصائي تنمية مهارات', 'أخصائي تربية خاصة', 'أخصائي اجتماعي', 'معلم تربية خاصة', 'تخصص تاني'];
  var YEARS = ['أولى', 'تانية', 'تالتة', 'رابعة', 'دراسات عليا'];
  var RELS = ['أم', 'أب', 'وصي قانوني', 'قريب مسؤول عن الطفل'];
  var JOIN = {
    researcher: { tone: 'night', name: 'باحث', who: 'ماجستير أو دكتوراه أو باحث مستقل.', gets: ['مشروعك من السؤال لخطة التحليل', 'مرشد الاختبار الإحصائي', 'الأدبيات والفرص وأدوات القرار'], btn: 'سجّل كباحث' },
    student: { tone: 'violet', name: 'طالب', who: 'بتدرس علم نفس وعاوز تتعلم بالتجربة.', gets: ['مشروع صغير خطوة بخطوة', 'مكتبة النظريات بمواقفها', 'المعامل والمساعد'], btn: 'سجّل كطالب' },
    specialist: { tone: 'sun', name: 'أخصائي', who: 'بتتابع أطفال أو حالات.', gets: ['محاكي الحالات والخطط', 'متابعة الأطفال وأنشطتهم', 'ربط بحسابات أولياء الأمور بإذنهم'], btn: 'سجّل كأخصائي' },
    parent: { tone: 'mint', name: 'ولي أمر', who: 'لابنك أو بنتك من أولى لسادسة ابتدائي.', gets: ['أنشطة قصيرة تنمّي القدرات', 'متابعة بسيطة من غير درجات', 'تحكي للأخصائي وتستلم تقريره'], btn: 'سجّل كولي أمر' }
  };
  function glyph(role) {
    if (role === 'researcher') return '<svg class="macct-glyph" viewBox="-60 -60 120 120" aria-hidden="true" focusable="false"><path class="g-l" d="M-40-18 0 8 34-30M0 8-16 42"/><use href="#star4" x="-52" y="-30" width="24" height="24"/><use href="#star4" x="-16" y="-8" width="32" height="32"/><use href="#star4" x="24" y="-40" width="20" height="20"/><use href="#star4" x="-26" y="32" width="18" height="18"/></svg>';
    if (role === 'student') return '<svg class="macct-glyph" viewBox="-60 -60 120 120" aria-hidden="true" focusable="false"><polygon class="g-f" points="0,-50 14.7,-20.2 47.6,-15.5 23.8,7.7 29.4,40.5 0,25 -29.4,40.5 -23.8,7.7 -47.6,-15.5 -14.7,-20.2"/><circle class="g-c" r="12"/></svg>';
    if (role === 'specialist') return '<svg class="macct-glyph" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><circle class="g-r" cx="60" cy="60" r="50"/><circle class="g-r" cx="56" cy="64" r="33"/><circle class="g-c" cx="52" cy="68" r="15"/></svg>';
    return '<svg class="macct-glyph" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><rect class="g-c" x="14" y="56" width="50" height="50" rx="12"/><path class="g-f" d="M66 104a26 26 0 0 1 52 0z"/><path class="g-l2" d="M40 50 62 12l22 38z"/></svg>';
  }

  function first(n) { return String(n || '').trim().split(/\s+/)[0]; }
  function nextHash() { var n = ''; try { n = sessionStorage.getItem('hub-next') || ''; sessionStorage.removeItem('hub-next'); } catch (e) {} return n && H.can(n) ? n : '#home'; }
  function paint(h) { main.innerHTML = h; }
  function errOf(e) { return e && e.code === 'parent-exclusive' ? 'حساب ولي الأمر منفصل ومينفعش يتجمع مع دور تاني.' : e && e.code === 'not-active' ? 'الحسابات لسه متفعّلتش.' : A.msg(e); }
  function busy(btn, on) { if (!btn) return; btn.disabled = on; btn.setAttribute('aria-busy', on ? 'true' : 'false'); }

  /* ---------- small modal ---------- */
  function ask(title, body, buttons) {
    return new Promise(function (res) {
      var d = document.createElement('dialog'); d.className = 'macct-dlg';
      d.innerHTML = '<h2>' + title + '</h2>' + body + '<p class="row macct-dlg-end">' + buttons.map(function (b, i) { return '<button type="button" class="btn' + (b[2] ? ' ' + b[2] : '') + '" data-i="' + i + '">' + b[1] + '</button>'; }).join('') + '</p>';
      document.body.appendChild(d);
      var done = function (v) { ask.last = {}; $$('input,select,textarea', d).forEach(function (el) { if (el.id) ask.last[el.id] = el.value; }); if (d.open && d.close) d.close(); d.remove(); res(v); };
      $$('[data-i]', d).forEach(function (b) { b.addEventListener('click', function () { done(buttons[+b.getAttribute('data-i')][0]); }); });
      d.addEventListener('cancel', function (e) { e.preventDefault(); done(buttons[buttons.length - 1][0]); });
      if (d.showModal) d.showModal(); else d.setAttribute('open', '');
      var f = $('[data-i="0"]', d); if (f) f.focus();
    });
  }

  /* ---------- not active yet ---------- */
  function offCard() {
    return '<section class="macct-off card"><h2>الحسابات لسه متفعّلتش</h2><p>المنصة شغّالة دلوقتي على الجهاز ده بس، وكل اللي بتعمله بيتحفظ عليه. أول ما الحسابات تتفعّل هتقدر تسجّل حسابك وتنقل بيانات الجهاز ليه.</p><p class="small muted">لصاحب المنصة: خطوات التفعيل في ملف <bdi dir="ltr">hub/SETUP-ACCOUNTS.md</bdi> في GitHub.</p>' + (A.mode() === 'local' ? '<p><button class="btn" type="button" id="macct-retry">جرّب تاني</button></p>' : '') + '</section>';
  }
  function bindOff() { var b = $('#macct-retry'); if (b) b.addEventListener('click', function () { busy(b, true); A.start().then(function () { H.go('#account'); route(); }, function () { busy(b, false); H.toast('لسه متفعّلتش'); }); }); }

  /* ---------- the four ways in ---------- */
  function joinChooser(title, lead) {
    return '<header class="head"><h1 class="mega" data-reveal="words">' + title + '</h1><p class="lead">' + lead + '</p></header><div class="macct-join">' + ['researcher', 'student', 'specialist', 'parent'].map(function (r, i) {
      var j = JOIN[r];
      return '<a class="macct-way t-' + j.tone + '" href="#account/join/' + r + '" data-d="' + (i * 70) + '">' + glyph(r) + '<span class="macct-way-n">' + j.name + '</span><span class="macct-way-w">' + j.who + '</span><ul>' + j.gets.map(function (g) { return '<li>' + g + '</li>'; }).join('') + '</ul><span class="macct-way-go">' + j.btn + ic('fwd') + '</span></a>';
    }).join('') + '</div><p class="macct-note small">حساب ولي الأمر منفصل: بيشوف صفحات أولاده بس. الباحث والأخصائي والطالب ممكن يبقوا في حساب واحد وتبدّل بينهم.</p>';
  }

  function roleFields(role, w) {
    var p = (w && w.profile && w.profile[role]) || {};
    if (role === 'researcher') return '<div class="two"><div class="fld">' + H.sel('j-level', 'المرحلة الدراسية', LEVELS, p.level || '') + '</div><div class="fld">' + H.field('j-field', 'التخصص', p.field || '', 'مثال: علم نفس تربوي، قياس وتقويم') + '</div></div><div class="fld">' + H.field('j-inst', 'الجامعة أو المؤسسة', p.institution || '', 'اختياري') + '</div>';
    if (role === 'specialist') return '<div class="two"><div class="fld">' + H.sel('j-prof', 'التخصص المهني', PROFS, p.profession || '') + '</div><div class="fld">' + H.field('j-work', 'مكان الشغل', p.workplace || '', 'اختياري: مركز، مدرسة، عيادة') + '</div></div><label class="check macct-declare" for="j-qual"><input type="checkbox" id="j-qual"><span>' + DECLARE + '</span></label>';
    if (role === 'student') return '<div class="two"><div class="fld">' + H.field('j-uni', 'الجامعة', p.university || '', 'اختياري') + '</div><div class="fld">' + H.sel('j-year', 'السنة', YEARS, p.year || '', 'اختياري') + '</div></div>';
    return '<div class="fld">' + H.sel('j-rel', 'صلتك بالطفل', RELS, p.relation || '') + '</div>';
  }
  function readFields(role) {
    var v = function (id) { var el = $('#' + id); return el ? el.value.trim() : ''; };
    if (role === 'researcher') return { f: { level: v('j-level'), field: v('j-field'), institution: v('j-inst') }, err: !v('j-level') ? 'اختار مرحلتك الدراسية.' : !v('j-field') ? 'اكتب تخصصك.' : '' };
    if (role === 'specialist') return { f: { profession: v('j-prof'), workplace: v('j-work') }, err: !v('j-prof') ? 'اختار تخصصك المهني.' : !$('#j-qual').checked ? 'لازم الإقرار علشان تتعامل مع بيانات أطفال.' : '' };
    if (role === 'student') return { f: { university: v('j-uni'), year: v('j-year') }, err: '' };
    return { f: { relation: v('j-rel') }, err: !v('j-rel') ? 'اختار صلتك بالطفل.' : '' };
  }
  function consentBox(role) {
    return '<section class="macct-consent" aria-labelledby="cs-t"><h2 id="cs-t">قبل ما تسجّل، اقرا ده</h2><ol>' + CONSENT[role].map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol><p class="small muted">نسخة الموافقة <bdi dir="ltr" class="num">' + A.CONSENT_VERSION + '</bdi></p><label class="check" for="j-ok"><input type="checkbox" id="j-ok"><span>قريت الكلام ده وموافق عليه.</span></label></section>';
  }

  /* Registration for one role. Signed-in accounts without a role finish here too (no email/password then). */
  function vJoin(role, adding) {
    var w = H.who(), j = JOIN[role];
    if (!j) return paint(joinChooser('اعمل حسابك', 'لكل دور تسجيل خاص بيه وأقسام خاصة بيه. اختار اللي يناسبك.'));
    if (w.signedIn && !w.incomplete && !adding) { H.go(w.roles.indexOf(role) > -1 ? '#account' : '#account/add/' + role); return; }
    if (adding && (w.roles.indexOf('parent') > -1 || role === 'parent')) { paint('<header class="head"><h1>مينفعش تضيف الدور ده</h1><p class="lead">حساب ولي الأمر منفصل: مينفعش يتضاف له دور تاني، ومينفعش حساب مهني ياخد دور ولي أمر. اعمل حساب تاني بإيميل مختلف.</p><p class="row"><a class="btn" href="#account">رجوع لحسابي</a></p></header>'); return; }
    if (adding && w.roles.indexOf(role) > -1) { H.go('#account'); return; }
    var fresh = !w.signedIn;
    var h = '<div class="macct-reg"><aside class="macct-side t-' + j.tone + '">' + glyph(role) + '<p class="macct-side-k">' + (adding ? 'إضافة دور' : 'تسجيل') + '</p><h1 class="macct-side-t">' + j.name + '</h1><p>' + j.who + '</p><ul>' + j.gets.map(function (g) { return '<li>' + g + '</li>'; }).join('') + '</ul>' + (role === 'parent' ? '<p class="macct-side-n">حساب ولي الأمر بيشوف صفحات أولاده بس.</p>' : '') + '</aside>' +
      '<form class="card form macct-form" id="macct-join" novalidate>' + (A.mode() === 'on' ? '' : offCard()) +
      '<div class="fld">' + H.field('j-name', role === 'parent' ? 'اسمك (ولي الأمر)' : 'اسمك', w.name || '', 'زي ما تحب يظهر في المنصة') + '</div>' + roleFields(role, w) +
      (fresh ? '<div class="two"><div class="fld"><label for="j-email">الإيميل</label><input type="email" id="j-email" dir="ltr" autocomplete="email" inputmode="email"></div><div class="fld"><label for="j-pw">كلمة السر<span class="hint">8 حروف وأرقام على الأقل</span></label><input type="password" id="j-pw" dir="ltr" autocomplete="new-password"></div></div>' : '') +
      consentBox(role) + '<p class="err" role="alert" id="j-err"></p><p class="form-end row"><button class="btn primary big" type="submit">' + (adding ? 'ضيف الدور' : fresh ? 'اعمل الحساب' : 'كمّل التسجيل') + '</button>' +
      (fresh ? '<button class="btn" type="button" id="j-google">' + gMark() + 'سجّل بحساب Google</button>' : '') + '</p>' + (fresh ? '<p class="small">عندك حساب؟ <a href="#account/signin">ادخل</a></p>' : '') + '</form></div>';
    paint(h); bindOff();
    var err = $('#j-err');
    function check(needPw) {
      var name = $('#j-name').value.trim(), rf = readFields(role), m = !name ? 'اكتب اسمك.' : rf.err;
      if (!m && needPw) { var em = $('#j-email').value.trim(), pw = $('#j-pw').value; m = !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em) ? 'اكتب إيميل صحيح.' : !(pw.length >= 8 && /\d/.test(pw) && /[^\d\s]/.test(pw)) ? 'كلمة السر لازم تبقى 8 حروف على الأقل وفيها أرقام وحروف.' : ''; }
      if (!m && !$('#j-ok').checked) m = 'لازم توافق على الكلام اللي فوق علشان نعمل الحساب.';
      err.textContent = m; return m ? null : { name: name, f: rf.f };
    }
    function after(x) {
      seedProfile(role, x.f);
      if (fresh) H.go('#account/welcome');
      else { H.toast(adding ? 'اتضاف الدور' : 'اتسجّلت'); H.go(adding ? '#home' : nextHash()); }
    }
    $('#macct-join').addEventListener('submit', function (e) {
      e.preventDefault(); var x = check(fresh); if (!x) return;
      var btn = $('#macct-join [type=submit]'); busy(btn, true);
      var p = fresh ? A.signUp($('#j-email').value.trim(), $('#j-pw').value, role, x.name, x.f) : A.register(role, x.name, x.f);
      p.then(function () { after(x); }, function (e2) { busy(btn, false); err.textContent = errOf(e2); });
    });
    var g = $('#j-google');
    if (g) g.addEventListener('click', function () {
      var x = check(false); if (!x) return;
      try { sessionStorage.setItem('hub-join', JSON.stringify({ role: role, name: x.name, f: x.f })); } catch (e) {}
      busy(g, true);
      A.google().then(function (r) { if (r && r.redirect) return; return finishGoogle(); }, function (e2) { busy(g, false); err.textContent = errOf(e2); });
    });
  }
  function gMark() { return '<svg class="ic" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M16.5 10.2c0-.5 0-1-.1-1.4H10v2.7h3.7a3.2 3.2 0 0 1-1.4 2.1v1.7h2.2c1.3-1.2 2-3 2-5.1zM10 17c1.9 0 3.4-.6 4.5-1.7l-2.2-1.7c-.6.4-1.4.7-2.3.7-1.8 0-3.3-1.2-3.8-2.8H4v1.8A7 7 0 0 0 10 17zM6.2 11.5a4.200 4.200 0 0 1 0-2.700V7H4a7 7 0 0 0 0 6.300zM10 5.700c1 0 1.900.300 2.600 1l2-2A7 7 0 0 0 4 7l2.200 1.800C6.700 7 8.200 5.700 10 5.700z"/></svg>'; }
  /* After Google sign-in from a registration form: write the role chosen before leaving. */
  function finishGoogle() {
    var x = null; try { x = JSON.parse(sessionStorage.getItem('hub-join') || 'null'); sessionStorage.removeItem('hub-join'); } catch (e) {}
    return waitUser().then(function (w) {
      if (!x || !w.signedIn) return;
      if (!w.incomplete) { H.toast('أهلًا بيك'); H.go(nextHash()); return; }
      return A.register(x.role, x.name, x.f).then(function () { seedProfile(x.role, x.f); H.toast('اتعمل حسابك'); H.go(nextHash()); }, function (e) { H.toast(errOf(e)); H.go('#account'); });
    });
  }
  function waitUser() { return new Promise(function (res) { var n = 0; (function t() { var w = H.who(); if ((w.signedIn && A.ready()) || ++n > 60) return res(w); setTimeout(t, 150); })(); }); }
  function seedProfile(role, f) {
    var S = H.state(); if (!S.profile || typeof S.profile !== 'object') S.profile = {};
    if (role === 'researcher' || role === 'student') { if (!S.profile.level && f.level) S.profile.level = f.level; if (!S.profile.field && f.field) S.profile.field = f.field; H.save(); }
  }
  function done(text) {
    var w = H.who();
    paint('<section class="macct-done"><svg class="macct-done-art" viewBox="-60 -60 120 120" aria-hidden="true" focusable="false"><circle class="d-r" r="54"/><circle class="d-r d2" r="38"/><use href="#star4" x="-18" y="-18" width="36" height="36"/></svg><h1 class="mega">أهلًا <em>' + esc(first(w.name) || 'بيك') + '</em></h1><p class="lead">' + text + '</p><p class="small"><bdi dir="ltr">' + esc(w.email || '') + '</bdi></p><p class="row"><a class="btn primary big" href="' + esc(nextHash()) + '">يلا نبدأ</a><a class="btn" href="#account">حسابي</a></p></section>');
  }

  /* ---------- sign in ---------- */
  function vSignin() {
    var w = H.who(); if (w.signedIn) { H.go(w.incomplete ? '#account' : nextHash()); return; }
    paint('<div class="macct-in"><header class="head"><h1 class="mega" data-reveal="words">ادخل <em>حسابك</em></h1><p class="lead">نفس الحساب بتاع المعامل لو عندك واحد. لو أول مرة، اعمل حساب على مقاس دورك.</p></header>' + (A.mode() === 'on' ? '' : offCard()) +
      '<form class="card form macct-form" id="macct-in" novalidate><div class="fld"><label for="s-email">الإيميل</label><input type="email" id="s-email" dir="ltr" autocomplete="email" inputmode="email"></div><div class="fld"><label for="s-pw">كلمة السر</label><input type="password" id="s-pw" dir="ltr" autocomplete="current-password"></div><p class="err" role="alert" id="s-err"></p>' +
      '<p class="form-end row"><button class="btn primary big" type="submit">ادخل</button><button class="btn" type="button" id="s-google">' + gMark() + 'ادخل بحساب Google</button></p><p class="row small"><button class="linkbtn" type="button" id="s-reset">نسيت كلمة السر</button><span class="muted">·</span><a href="#account/join">اعمل حساب جديد</a></p></form></div>');
    bindOff();
    var err = $('#s-err');
    $('#macct-in').addEventListener('submit', function (e) {
      e.preventDefault(); var em = $('#s-email').value.trim(), pw = $('#s-pw').value;
      if (!em || !pw) { err.textContent = 'اكتب الإيميل وكلمة السر.'; return; }
      var b = $('#macct-in [type=submit]'); busy(b, true);
      A.signIn(em, pw).then(function () { return waitUser(); }).then(function (w2) { H.toast('أهلًا بيك'); H.go(w2.incomplete ? '#account' : nextHash()); }, function (e2) { busy(b, false); err.textContent = errOf(e2); });
    });
    $('#s-google').addEventListener('click', function () { var b = this; busy(b, true); A.google().then(function (r) { if (r && r.redirect) return; return waitUser().then(function (w2) { H.go(w2.incomplete ? '#account' : nextHash()); }); }, function (e2) { busy(b, false); err.textContent = errOf(e2); }); });
    $('#s-reset').addEventListener('click', function () {
      var em = $('#s-email').value.trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { err.textContent = 'اكتب إيميلك فوق الأول، وبعدين دوس «نسيت كلمة السر».'; $('#s-email').focus(); return; }
      A.reset(em).then(function () { err.textContent = ''; H.toast('لو الإيميل ده عليه حساب، هتوصلك رسالة فيها لينك لكلمة سر جديدة.'); }, function (e2) { err.textContent = errOf(e2); });
    });
  }

  /* ---------- the account page ---------- */
  var SYNC_LONG = { ok: 'كل بياناتك مترفوعة في حسابك.', idle: 'كل بياناتك مترفوعة في حسابك.', pending: 'فيه تغييرات هتترفع بعد ثواني.', saving: 'بنرفع آخر تغييراتك دلوقتي.', offline: 'مفيش نت دلوقتي. كل حاجة محفوظة على الجهاز، وهترتفع أول ما النت يرجع.', error: 'مقدرناش نرفع آخر تغييراتك. هي محفوظة على الجهاز ومش هتضيع.', paused: 'مستنيين اختيارك عن بيانات الجهاز.' };
  function vAccount() {
    var w = H.who();
    if (A.mode() !== 'on') { paint('<header class="head"><h1 class="mega">حسابي</h1></header>' + offCard()); bindOff(); return; }
    if (!w.signedIn) {
      if (!A.ready()) { paint('<header class="head"><h1>حسابي</h1><p class="lead" role="status">لحظة…</p></header>'); A.start().then(function () { setTimeout(route, 400); }, function () { route(); }); return; }
      paint(joinChooser('حسابك <em>على مقاسك</em>', 'لكل دور تسجيل خاص بيه، وكل حساب بيشوف الأقسام بتاعته بس.') + '<p class="row macct-have"><span>عندك حساب؟</span><a class="btn primary" href="#account/signin">ادخل</a></p>'); return;
    }
    if (w.incomplete) { paint(joinChooser('اختار <em>دورك</em>', 'دخلت بحساب ' + esc(w.email) + '. فاضل تختار دورك وتكمّل بياناتك.')); return; }
    var sy = A.sync(), parent = w.roles.indexOf('parent') > -1, add = parent ? [] : A.PRO.filter(function (r) { return w.roles.indexOf(r) < 0; }), stash = A.stashed();
    var h = '<header class="head macct-head"><p class="macct-kicker">حسابي</p><h1 class="mega">' + esc(w.name || 'حسابي') + '</h1><p class="lead"><bdi dir="ltr">' + esc(w.email) + '</bdi> · ' + (w.verified ? '<span class="macct-ok">' + ic('check') + 'الإيميل متأكد</span>' : '<span class="macct-warn">الإيميل لسه متأكدش</span>') + '</p></header>';
    if (!w.verified) h += '<section class="notice macct-verify"><p>افتح رسالة التأكيد اللي على إيميلك. التأكيد مطلوب لربط الأطفال بالأخصائي ولصلاحيات الإدارة.</p><p class="row"><button class="btn" type="button" id="a-resend">ابعت الرسالة تاني</button><button class="btn" type="button" id="a-recheck">أكدت خلاص</button></p></section>';
    if (w.invite) h += '<section class="block tile sun macct-invite"><h2 class="block-label">دعوة للإدارة</h2><p>صاحب المنصة دعاك لدور «' + esc(H.adminRoles[w.invite.hubRole] || '') + '».</p><p class="row"><button class="btn inked" type="button" id="a-accept">اقبل الدعوة</button></p></section>';
    h += '<div class="macct-grid"><div class="macct-col">';
    h += '<section class="macct-roles block tile violet"><h2 class="block-label">' + (parent ? 'نوع الحساب' : 'أدوارك') + '</h2><ul>' + w.roles.map(function (r) { return '<li' + (r === w.role ? ' class="on"' : '') + '><span>' + R[r] + '</span>' + (r === w.role ? '<b>' + ic('check') + 'الدور الحالي</b>' : '<button class="btn onblock" type="button" data-sw="' + r + '">بدّل له</button>') + '</li>'; }).join('') + '</ul>' +
      (parent ? '<p class="small">حساب ولي الأمر مخصص لأولادك بس، ومينفعش يتضاف له دور تاني.</p>' : add.length ? '<p class="row">' + add.map(function (r) { return '<a class="btn onblock" href="#account/add/' + r + '">' + ic('plus') + 'ضيف دور ' + R[r] + '</a>'; }).join('') + '</p>' : '') +
      (w.admin ? '<p class="row"><a class="btn inked" href="#admin">' + ic('ops') + 'لوحة الإدارة (' + esc(H.adminRoles[w.admin]) + ')</a></p>' : '') + '</section>';
    h += '<section class="macct-out card"><h2>الخروج</h2><p class="small">هنتأكد إن كل حاجة اترفعت، وبعدين نشيل بياناتك من الجهاز ده. الخروج بيخرجك كمان من المعامل على المتصفح ده.</p><p class="row"><button class="btn" type="button" id="a-out">اخرج</button></p></section>';
    h += '</div><div class="macct-col">';
    h += '<section class="macct-sync card" aria-live="polite"><h2>المزامنة</h2><p class="macct-sync-s"><i class="sync-dot s-' + (sy.online ? sy.state : 'offline') + '" aria-hidden="true"></i>' + (SYNC_LONG[sy.online ? sy.state : 'offline'] || '') + '</p>' + (sy.why === 'quota' ? '<p class="small">الحد اليومي المجاني للتخزين خلص. هنحاول تاني بعد شوية.</p>' : sy.why === 'big' ? '<p class="small">جزء من بياناتك كبير قوي على الرفع. هو محفوظ على الجهاز.</p>' : '') + '<p class="row"><button class="btn" type="button" id="a-sync">زامن دلوقتي</button></p>' +
      (stash ? '<p class="small">فيه بيانات من الجهاز ده اتحفظت جنب لما دخلت (<span class="num">' + A.weight(stash.S) + '</span> عنصر).</p><p class="row"><button class="btn" type="button" id="a-stash">انقلها لحسابي</button></p>' : '') + '</section>';
    h += '<section class="macct-data card"><h2>بياناتك</h2><p class="small">إدارة المنصة تقدر تشوف البيانات اللي في حسابك للإشراف والدعم، وكل فتح بيتسجل. تقدر تنزّل نسخة أو تمسحها في أي وقت.</p><p class="row"><button class="btn" type="button" id="a-export">' + ic('download') + 'نزّل نسخة من بياناتي</button><button class="btn danger" type="button" id="a-del">' + ic('trash') + 'امسح بياناتي</button></p>' +
      '<details class="macct-cons"><summary>الموافقات اللي وافقت عليها</summary>' + w.roles.map(function (r) { return '<h3>' + R[r] + ' <span class="small muted num" dir="ltr">' + esc(w.consents[r] || '') + '</span></h3><ol>' + CONSENT[r].map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol>'; }).join('') + '</details></section>';
    h += '</div></div>';
    paint(h);
    $$('[data-sw]', main).forEach(function (b) { b.addEventListener('click', function () { A.switchRole(b.getAttribute('data-sw')); H.toast('بقيت ' + R[b.getAttribute('data-sw')]); H.go('#home'); }); });
    var x;
    if ((x = $('#a-resend'))) x.addEventListener('click', function () { A.resend().then(function () { H.toast('اتبعتت. شوف البريد أو الـ Spam.'); }, function (e) { H.toast(errOf(e)); }); });
    if ((x = $('#a-recheck'))) x.addEventListener('click', function () { A.refreshUser().then(function () { route(); if (!H.who().verified) H.toast('لسه متأكدش. افتح اللينك اللي في الرسالة الأول.'); }); });
    if ((x = $('#a-accept'))) x.addEventListener('click', function () { A.acceptInvite().then(function (r) { H.toast('بقيت ' + H.adminRoles[r]); route(); }, function (e) { H.toast(errOf(e)); }); });
    $('#a-sync').addEventListener('click', function () { var b = this; busy(b, true); A.flush(10000).then(function (ok) { busy(b, false); H.toast(ok ? 'كل حاجة مترفوعة' : 'لسه فيه حاجات مترفعتش. هنكمّل لوحدنا.'); route(); }); });
    if ((x = $('#a-stash'))) x.addEventListener('click', function () { var s = A.stashed(); if (!s) return; var S = H.state(), dp = A.partsOf(s.S, parent); Object.keys(dp).forEach(function (k) { var cur = A.partsOf(S, parent)[k]; if (k === 'core') S.profile = A.mergeVals(S.profile || {}, (dp.core || {}).profile || {}); else if (k === 'projects') S.projects = A.mergeVals(cur || [], dp[k]); else if (k === 'kids') S.kids = A.mergeVals(cur || [], dp[k]); else { var m = k.slice(5); S.mods[m] = cur ? A.mergeVals(cur, dp[k]) : dp[k]; } }); A.dropStash(); H.save(); H.toast('اتنقلت لحسابك'); route(); });
    $('#a-export').addEventListener('click', function () { var d = A.exportMine(); download('osmo-' + H.today() + '.json', JSON.stringify(d, null, 2)); });
    $('#a-out').addEventListener('click', signOutFlow);
    bindDelete();
  }
  /* Deleting needs the email typed back: the dialog keeps its input until a button is pressed. */
  function bindDelete() {
    var b = $('#a-del'); if (!b) return;
    var c = b.cloneNode(true); b.parentNode.replaceChild(c, b);
    c.addEventListener('click', function () {
      var d = document.createElement('dialog'); d.className = 'macct-dlg';
      d.innerHTML = '<h2>تمسح بياناتك؟</h2><p>هنمسح حسابك وكل بياناته من السحابة ومن الجهاز ده، ونلغي أي ربط بأخصائي أو ولي أمر. الخطوة دي مينفعش ترجع فيها. لو عاوز نسخة، نزّلها الأول.</p><label for="del-c">اكتب إيميلك للتأكيد</label><input id="del-c" type="email" dir="ltr" autocomplete="off"><p class="err" role="alert" id="del-e"></p><p class="row macct-dlg-end"><button type="button" class="btn danger" id="del-go">امسح نهائي</button><button type="button" class="btn" id="del-no">إلغاء</button></p>';
      document.body.appendChild(d);
      var close = function () { if (d.open && d.close) d.close(); d.remove(); };
      $('#del-no', d).addEventListener('click', close); d.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
      $('#del-go', d).addEventListener('click', function () {
        if ($('#del-c', d).value.trim().toLowerCase() !== H.who().email) { $('#del-e', d).textContent = 'الإيميل مش مطابق.'; return; }
        var g = this; busy(g, true);
        A.deleteMine().then(function (r) { close(); H.toast(r.account ? 'اتمسح حسابك وبياناته' : 'اتمسحت بياناتك. الحساب نفسه محتاج دخول جديد علشان يتمسح.'); H.go('#home'); }, function (e) { busy(g, false); $('#del-e', d).textContent = errOf(e); });
      });
      if (d.showModal) d.showModal(); else d.setAttribute('open', '');
      $('#del-c', d).focus();
    });
  }
  function signOutFlow() {
    var b = $('#a-out'); busy(b, true);
    A.signOut(false).then(function (r) {
      if (r.ok) { H.toast('خرجت. بياناتك في حسابك.'); H.go('#home'); return; }
      return ask('فيه تغييرات لسه مترفعتش', '<p>غالبًا النت مقطوع. لو خرجت دلوقتي هنسيب نسخة مقفولة على الجهاز ده، وأول ما تدخل تاني هنا هترتفع. محدش هيشوفها من غير ما يدخل بحسابك.</p>', [['wait', 'استنى وجرّب تاني', 'primary'], ['force', 'اخرج وسيب النسخة المقفولة']]).then(function (v) {
        if (v !== 'force') { busy(b, false); return; }
        return A.signOut(true).then(function () { H.toast('خرجت'); H.go('#home'); });
      });
    }, function (e) { busy(b, false); H.toast(errOf(e)); });
  }
  function download(name, text) {
    var a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    API.lastDownload = { name: name, text: text };
  }

  /* ---------- the device-to-account choice, right after the first sign-in on a device ---------- */
  function migrate(info, cb) {
    var bits = []; if (info.projects) bits.push(H.plural(info.projects, 'مشروع واحد', 'مشروعين', 'مشاريع', 'مشروع')); if (info.kids) bits.push(H.plural(info.kids, 'طفل واحد', 'طفلين', 'أطفال', 'طفل'));
    var body = '<p>على الجهاز ده فيه بيانات اتعملت من غير حساب' + (bits.length ? ': ' + bits.join(' و') : '') + (info.parts ? '، وحاجات محفوظة في أقسام المنصة' : '') + '.</p>' +
      '<ul class="macct-mig"><li><strong>انقلها لحسابي:</strong> ' + (info.cloud ? 'هتنضاف لبيانات حسابك. مفيش حاجة في حسابك هتتمسح.' : 'هتبقى في حسابك وتتزامن مع أجهزتك.') + (info.parent ? ' حساب ولي الأمر بياخد بيانات الأطفال بس؛ أي مشاريع بحثية هتفضل على الجهاز.' : '') + '</li>' +
      '<li><strong>افتح حسابي بس:</strong> بيانات الجهاز هتتحفظ جنب على الجهاز ده ومش هتدخل حسابك. تقدر تنقلها بعدين من «حسابي».</li></ul>';
    ask('بيانات الجهاز ده', body, [['merge', 'انقلها لحسابي', 'primary'], ['cloud', 'افتح حسابي بس']]).then(cb);
  }

  /* ---------- «أولادي»: link a child to a specialist (parent), or open linked children (specialist) ---------- */
  var SCOPE_SAY = { record: 'بيانات الطفل الأساسية والروايات اللي هتبعتها', activity: 'سجل الأنشطة واللعب', progress: 'يبعتلك تقارير التقدّم' };
  function family(m) {
    var w = H.who(); main = m;
    var box = document.createElement('section'); box.className = 'macct-links'; box.id = 'macct-links';
    var old = $('#macct-links', m); if (old) old.remove();
    var kidsEl = $('.kids', m); if (kidsEl) kidsEl.parentNode.insertBefore(box, kidsEl.nextSibling); else m.appendChild(box);
    box.innerHTML = '<p class="small muted" role="status">بنجيب الربط…</p>';
    if (w.role === 'parent') parentLinks(box, w); else specLinks(box, w);
  }
  function fmt(ms) { if (!ms) return '—'; var d = new Date(ms); return H.fmtDate(d.toISOString().slice(0, 10)); }
  function parentLinks(box, w) {
    var kids = H.state().kids || [];
    if (!kids.length) { box.innerHTML = ''; return; }
    Promise.all([A.links.list().catch(function () { return []; }), A.links.codes().catch(function () { return []; })]).then(function (r) {
      var links = r[0], codes = r[1].filter(function (c) { return c.expires > Date.now(); });
      A.links.pushAll().catch(function () {});
      var h = '<div class="sec"><h2>الربط بالأخصائي</h2></div><p class="small">الكود بيخلّي أخصائي واحد يشوف اللي تختاره عن طفل واحد. الكود بيشتغل مرة واحدة وخلال يومين. تقدر تلغي الربط في أي وقت.</p>';
      h += kids.map(function (k) {
        var ls = links.filter(function (l) { return l.childId === k.id; }), cs = codes.filter(function (c) { return c.childId === k.id; });
        return '<article class="macct-kidlink card" data-kid="' + esc(k.id) + '"><h3>' + esc(k.child) + '</h3>' +
          (ls.length ? '<ul class="macct-ll">' + ls.map(function (l) { return '<li><span>' + (l.status === 'active' ? '<b class="macct-ok">' + ic('check') + 'مربوط بأخصائي</b>' : '<b class="muted">الربط اتلغى</b>') + ' · من ' + fmt(l.createdAt && l.createdAt.toMillis ? l.createdAt.toMillis() : 0) + '</span>' + (l.status === 'active' ? '<button class="btn danger" type="button" data-revoke="' + esc(l.id) + '">الغي الربط</button>' : '') + '<div class="macct-reps" data-reps="' + esc(l.id) + '"></div></li>'; }).join('') + '</ul>' : '') +
          (cs.length ? cs.map(function (c) { return '<p class="macct-code"><span>كود مستني الأخصائي:</span> <bdi dir="ltr" class="num">' + esc(c.id) + '</bdi> <span class="small muted">لحد ' + fmt(c.expires) + '</span> <button class="btn" type="button" data-drop="' + esc(c.id) + '">الغيه</button></p>'; }).join('') : '') +
          (w.verified ? '<details class="macct-mk"><summary>اعمل كود ربط لـ ' + esc(first(k.child)) + '</summary><fieldset><legend>الأخصائي هيشوف إيه؟</legend>' + ['record', 'activity', 'progress'].map(function (s) { return '<label class="check"><input type="checkbox" name="sc-' + esc(k.id) + '" value="' + s + '" checked><span>' + SCOPE_SAY[s] + '</span></label>'; }).join('') + '</fieldset><p class="row"><button class="btn primary" type="button" data-mk="' + esc(k.id) + '">اعمل الكود</button></p><div class="macct-newcode" aria-live="polite"></div></details>' : '<p class="small">علشان تعمل كود ربط، أكّد إيميلك الأول من <a href="#account">حسابي</a>.</p>') + '</article>';
      }).join('');
      box.innerHTML = h;
      links.forEach(function (l) { var el = $('[data-reps="' + l.id + '"]', box); if (!el) return; A.links.reports(l.id).then(function (rs) { if (!rs.length) return; el.innerHTML = '<h4>تقارير من الأخصائي</h4>' + rs.map(function (x) { return '<article class="macct-rep"><p class="small muted">' + fmt(x.at) + '</p>' + reportHtml(x.title, x.text) + '</article>'; }).join(''); }, function () {}); });
      $$('[data-mk]', box).forEach(function (b) { b.addEventListener('click', function () {
        var kid = kids.filter(function (k) { return k.id === b.getAttribute('data-mk'); })[0], sc = $$('input[name="sc-' + kid.id + '"]:checked', box).map(function (i) { return i.value; });
        if (!sc.length) { H.toast('اختار حاجة واحدة على الأقل'); return; }
        busy(b, true);
        A.links.makeCode(kid, sc).then(function (r) { var out = b.closest('details').querySelector('.macct-newcode'); out.innerHTML = '<p>ابعت الكود ده للأخصائي:</p><p class="macct-big num" dir="ltr">' + esc(r.code.slice(0, 5) + ' ' + r.code.slice(5)) + '</p><p class="small muted">بيشتغل مرة واحدة لحد ' + fmt(r.expires) + '.</p><p class="row"><button class="btn" type="button" data-copy="' + esc(r.code) + '">انسخ الكود</button></p>'; busy(b, false); bindCopy(out); }, function (e) { busy(b, false); H.toast(errOf(e)); });
      }); });
      $$('[data-revoke]', box).forEach(function (b) { b.addEventListener('click', function () { ask('تلغي الربط؟', '<p>الأخصائي مش هيقدر يشوف بيانات الطفل ولا أنشطته تاني، ومش هيقدر يبعت تقارير جديدة. التقارير اللي وصلتك هتفضل عندك.</p>', [['yes', 'الغي الربط', 'danger'], ['no', 'رجوع']]).then(function (v) { if (v !== 'yes') return; A.links.revoke(b.getAttribute('data-revoke')).then(function () { H.toast('اتلغى الربط'); family(main); }, function (e) { H.toast(errOf(e)); }); }); }); });
      $$('[data-drop]', box).forEach(function (b) { b.addEventListener('click', function () { A.links.dropCode(b.getAttribute('data-drop')).then(function () { family(main); }, function (e) { H.toast(errOf(e)); }); }); });
    });
  }
  function bindCopy(root) { $$('[data-copy]', root).forEach(function (b) { b.addEventListener('click', function () { var t = b.getAttribute('data-copy'); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { H.toast('اتنسخ'); }, function () { H.toast(t); }); else H.toast(t); }); }); }
  /* Reports are plain text: lines starting with «# » are headings, «- » list items. Everything is escaped. */
  function reportHtml(title, text) {
    var h = '<h5>' + esc(title) + '</h5>', list = false;
    String(text || '').split('\n').forEach(function (ln) {
      var t = ln.trim(); if (!t) return;
      if (/^- /.test(t)) { if (!list) { h += '<ul>'; list = true; } h += '<li>' + esc(t.slice(2)) + '</li>'; return; }
      if (list) { h += '</ul>'; list = false; }
      h += /^# /.test(t) ? '<h6>' + esc(t.slice(2)) + '</h6>' : '<p>' + esc(t) + '</p>';
    });
    return h + (list ? '</ul>' : '');
  }
  function specLinks(box, w) {
    A.links.list().then(function (links) {
      var act = links.filter(function (l) { return l.status === 'active'; }), old = links.filter(function (l) { return l.status !== 'active'; });
      var h = '<div class="sec"><h2>أطفال مربوطين بحسابات أولياء أمورهم</h2></div>' +
        (w.verified ? '<form class="card form macct-redeem" id="macct-redeem" novalidate><label for="lk-code">عندك كود ربط من ولي أمر؟</label><div class="row"><input id="lk-code" dir="ltr" autocomplete="off" spellcheck="false" placeholder="ABCDE 23456" maxlength="14"><button class="btn primary" type="submit">اربط</button></div><p class="err" role="alert" id="lk-err"></p></form>' : '<p class="small">علشان تستخدم كود ربط، أكّد إيميلك الأول من <a href="#account">حسابي</a>.</p>');
      h += act.length ? '<ul class="macct-kids">' + act.map(function (l) { return '<li class="card" data-link="' + esc(l.id) + '"><div class="macct-kid-h"><h3>' + esc(l.child) + '</h3><span class="small muted">مربوط من ' + fmt(l.createdAt && l.createdAt.toMillis ? l.createdAt.toMillis() : 0) + ' · يشمل: ' + l.scopes.map(function (s) { return { record: 'البيانات', activity: 'الأنشطة', progress: 'التقارير' }[s]; }).join('، ') + '</span></div><p class="row"><button class="btn" type="button" data-open="' + esc(l.id) + '" aria-expanded="false">اعرض السجل والأنشطة</button><button class="btn danger" type="button" data-revoke="' + esc(l.id) + '">الغي الربط</button></p><div class="macct-child" hidden></div></li>'; }).join('') + '</ul>' : '<p class="small muted">لسه مفيش أطفال مربوطين.</p>';
      if (old.length) h += '<p class="small muted">روابط اتلغت: <span class="num">' + old.length + '</span></p>';
      box.innerHTML = h;
      var f = $('#macct-redeem', box);
      if (f) f.addEventListener('submit', function (e) {
        e.preventDefault(); var b = $('[type=submit]', f); busy(b, true);
        A.links.redeem($('#lk-code', f).value).then(function (r) { H.toast('اتربطت بـ ' + r.child); family(main); }, function (e2) { busy(b, false); $('#lk-err', f).textContent = e2 && e2.code === 'bad-code' ? 'الكود غلط أو اتستخدم قبل كده.' : e2 && e2.code === 'expired-code' ? 'الكود انتهى. اطلب من ولي الأمر كود جديد.' : errOf(e2); });
      });
      $$('[data-open]', box).forEach(function (b) { b.addEventListener('click', function () {
        var li = b.closest('li'), pane = $('.macct-child', li), open = pane.hidden;
        pane.hidden = !open; b.setAttribute('aria-expanded', String(open)); if (!open) return;
        pane.innerHTML = '<p class="small muted" role="status">بنجيب البيانات…</p>';
        A.links.child(b.getAttribute('data-open')).then(function (d) { pane.innerHTML = childView(d); }, function (e) { pane.innerHTML = '<p class="err">' + esc(errOf(e)) + '</p>'; });
      }); });
      $$('[data-revoke]', box).forEach(function (b) { b.addEventListener('click', function () { ask('تلغي الربط؟', '<p>مش هتقدر تشوف بيانات الطفل ولا أنشطته تاني، ومش هتقدر تبعت تقارير جديدة لولي الأمر.</p>', [['yes', 'الغي الربط', 'danger'], ['no', 'رجوع']]).then(function (v) { if (v !== 'yes') return; A.links.revoke(b.getAttribute('data-revoke')).then(function () { H.toast('اتلغى الربط'); family(main); }, function (e) { H.toast(errOf(e)); }); }); }); });
    }, function (e) { box.innerHTML = '<p class="err">' + esc(errOf(e)) + '</p>'; });
  }
  var ACT_NAMES = { stars: 'النجوم المختفية', gng: 'استنى وانطلق', pattern: 'كمّل النمط', flip: 'القاعدة اتقلبت', tower: 'البرج' };
  function childView(d) {
    var r = d.record, a = d.activity, h = '';
    if (r && r.child) h += '<dl class="macct-dl"><dt>الاسم الأول</dt><dd>' + esc(r.child.name) + '</dd><dt>السن</dt><dd class="num">' + esc(r.child.age) + '</dd><dt>الصف</dt><dd>' + esc(r.child.grade) + '</dd><dt>موافقة ولي الأمر</dt><dd>' + H.fmtDate(r.child.consent) + '</dd><dt>روايات ولي الأمر</dt><dd class="num">' + ((r.accounts || []).length) + '</dd></dl>' + ((r.accounts || []).length ? '<p class="small"><a href="#cases">افتح محاكي الحالات</a> واستورد الروايات من «من الحسابات المربوطة».</p>' : '');
    else h += '<p class="small muted">بيانات الطفل لسه موصلتش. بتوصل لوحدها أول ما ولي الأمر يفتح المنصة.</p>';
    var log = a && Array.isArray(a.log) ? a.log : null;
    if (log && log.length) {
      var names = window.HubKids && window.HubKids.ACTS ? window.HubKids.ACTS : null;
      h += '<table class="macct-act"><caption>آخر ' + Math.min(log.length, 20) + ' جلسات (من ' + log.length + ')</caption><thead><tr><th>التاريخ</th><th>النشاط</th><th>كملت</th><th>الصعوبة</th><th>المحاولات</th><th>الأخطاء</th></tr></thead><tbody>' + log.slice(-20).reverse().map(function (s) {
        return '<tr><td>' + H.fmtDate(s.d) + '</td><td>' + esc(names && names[s.a] ? names[s.a].name : ACT_NAMES[s.a] || s.a) + '</td><td>' + (s.done ? 'آه' : 'لأ') + '</td><td class="num">' + esc(s.lvl) + '</td><td class="num">' + esc(s.n) + '</td><td class="num">' + esc(s.err) + '</td></tr>';
      }).join('') + '</tbody></table><p class="small muted">أرقام وصفية من لعب على جهاز شخصي. مش اختبار ولا تشخيص.</p>';
    } else if (a) h += '<p class="small muted">لسه مفيش جلسات لعب.</p>';
    return h;
  }

  /* ---------- for the case workbench (mod-cases): links in both directions ---------- */
  function activeLinks() { return A.links.list().then(function (ls) { return ls.filter(function (l) { return l.status === 'active'; }); }); }
  /* Parent: send a narrative to the specialist through the link (it travels inside the child's record). */
  function sendNarrative(acc) {
    return activeLinks().then(function (ls) {
      var mine = ls.filter(function (l) { return l.childId === acc.kidId && l.scopes.indexOf('record') > -1; });
      if (!mine.length) return { none: true };
      return Promise.all(mine.map(function (l) { return A.links.pushChild(l); })).then(function () { return { sent: mine.length }; });
    });
  }
  /* Specialist: bring narratives from linked accounts into the waiting list. */
  function pullNarratives(d, parseAcc) {
    return activeLinks().then(function (ls) {
      return Promise.all(ls.map(function (l) { return A.links.child(l.id).then(function (x) { return { l: l, r: x.record }; }, function () { return { l: l, r: null }; }); }));
    }).then(function (rs) {
      var n = 0, have = {}; (d.accounts || []).forEach(function (a) { if (a.lk) have[a.lk] = 1; });
      rs.forEach(function (x) { ((x.r && x.r.accounts) || []).forEach(function (p) { var key = x.l.id + ':' + A.hash(JSON.stringify(p)); if (have[key]) return; var r = parseAcc(JSON.stringify(p)); if (r.err) return; r.acc.src = 'link'; r.acc.lk = key; d.accounts.unshift(r.acc); have[key] = 1; n++; }); });
      return n;
    });
  }
  /* Specialist: send the parent-friendly report on screen to a linked parent. Only that report, as plain text. */
  function shareReport(node, defaultTitle) {
    activeLinks().then(function (ls) {
      ls = ls.filter(function (l) { return l.scopes.indexOf('progress') > -1; });
      if (!ls.length) { ask('مفيش ولي أمر مربوط', '<p>علشان تبعت التقرير على حساب ولي الأمر، لازم ولي الأمر يربط طفله بحسابك بكود من صفحة «أولادي» عنده، ويسمح بالتقارير.</p>', [['ok', 'تمام', 'primary']]); return; }
      var text = toText(node);
      ask('ابعت التقرير لولي الأمر', '<p>هيوصل التقرير اللي قدامك بس، كنص. مش هيوصل أي فرضيات ولا ملاحظات ولا روايات.</p><label for="sh-to">لمين؟</label><select id="sh-to">' + ls.map(function (l) { return '<option value="' + esc(l.id) + '">' + esc(l.child) + '</option>'; }).join('') + '</select><pre class="macct-pre">' + esc(text.slice(0, 1200)) + (text.length > 1200 ? '…' : '') + '</pre>', [['send', 'ابعت', 'primary'], ['no', 'إلغاء']]).then(function (v) {
        if (v !== 'send') return;
        var id = (ask.last || {})['sh-to'] || ls[0].id;
        A.links.share(id, defaultTitle, text).then(function () { H.toast('اتبعت التقرير لولي الأمر'); }, function (e) { H.toast(errOf(e)); });
      });
    }, function (e) { H.toast(errOf(e)); });
  }
  function toText(node) {
    var out = [];
    $$('h2,h3,h4,p,li', node).forEach(function (el) {
      if (el.closest('li') && el.tagName !== 'LI') return;
      var t = el.textContent.replace(/\s+/g, ' ').trim(); if (!t || el.classList.contains('mcases-pfoot')) return;
      out.push(/^H/.test(el.tagName) ? '# ' + t : el.tagName === 'LI' ? '- ' + t : t);
    });
    return out.join('\n').slice(0, 8000);
  }

  function route() {
    var p = (location.hash || '').slice(1).split('/');
    if (p[0] !== 'account') return;
    var a = p[1], b = p[2];
    if (a === 'signin') return vSignin();
    if (a === 'join') return vJoin(b, false);
    if (a === 'add') return vJoin(b, true);
    if (a === 'welcome' && H.who().signedIn) return done(H.who().verified ? 'حسابك جاهز.' : 'اتعمل حسابك. بعتنالك رسالة تأكيد على إيميلك: افتحها علشان تقدر تربط أطفال بالأخصائي.');
    vAccount();
  }
  var API = { migrate: migrate, family: family, sendNarrative: sendNarrative, pullNarratives: pullNarratives, shareReport: shareReport, reportHtml: reportHtml, CONSENT: CONSENT, COMMON: COMMON, DECLARE: DECLARE, lastDownload: null };
  window.HubAccountUI = API;
  H.register('account', function (m) { main = m; route(); if (sessionStorage.getItem('hub-join') && H.who().signedIn) finishGoogle(); });
})();
