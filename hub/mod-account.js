/* Accounts UI: a registration per role, sign-in, the account page, the device-to-account choice,
   and the parent-specialist link panels on «أولادي». The account logic itself lives in accounts.js. */
(function () {
  'use strict';
  var H = window.Hub, A = window.HubAccounts, esc = H.esc, $ = H.$, $$ = H.$$, ic = H.ic;
  var main;
  var R = H.roles;
  /* Interface language: the Egyptian original, MSA and English side by side; stored option values stay as they are. */
  function L(eg, ar, en) { var l = H.lang ? H.lang() : 'ar'; return l === 'en' ? en : l === 'eg' ? eg : ar; }
  var OPTL = {"ليسانس/بكالوريوس": ["ليسانس/بكالوريوس", "Bachelor’s"], "دبلوم": ["دبلوم", "Diploma"], "ماجستير": ["ماجستير", "Master’s"], "دكتوراه": ["دكتوراه", "PhD"], "بعد الدكتوراه": ["بعد الدكتوراه", "Postdoctoral"], "ممارس من غير دراسة حالية": ["ممارس دون دراسة حالية", "Practitioner, not currently studying"], "أخصائي نفسي": ["أخصائي نفسي", "Psychologist"], "أخصائي تخاطب": ["أخصائي تخاطب", "Speech and language therapist"], "أخصائي تنمية مهارات": ["أخصائي تنمية مهارات", "Skills development specialist"], "أخصائي تربية خاصة": ["أخصائي تربية خاصة", "Special education specialist"], "أخصائي اجتماعي": ["أخصائي اجتماعي", "Social worker"], "معلم تربية خاصة": ["معلم تربية خاصة", "Special education teacher"], "تخصص تاني": ["تخصص آخر", "Other"], "أولى": ["الأولى", "First year"], "تانية": ["الثانية", "Second year"], "تالتة": ["الثالثة", "Third year"], "رابعة": ["الرابعة", "Fourth year"], "دراسات عليا": ["دراسات عليا", "Postgraduate"], "أم": ["أم", "Mother"], "أب": ["أب", "Father"], "وصي قانوني": ["وصي قانوني", "Legal guardian"], "قريب مسؤول عن الطفل": ["قريب مسؤول عن الطفل", "Relative responsible for the child"]};
  function OPT(list) { return list.map(function (v) { var t = OPTL[v]; return [v, t ? L(v, t[0], t[1]) : v]; }); }

  /* ---------- consent: plain Egyptian Arabic, versioned (A.CONSENT_VERSION) ---------- */
  var LEVELS = ['ليسانس/بكالوريوس', 'دبلوم', 'ماجستير', 'دكتوراه', 'بعد الدكتوراه', 'ممارس من غير دراسة حالية'];
  var PROFS = ['أخصائي نفسي', 'أخصائي تخاطب', 'أخصائي تنمية مهارات', 'أخصائي تربية خاصة', 'أخصائي اجتماعي', 'معلم تربية خاصة', 'تخصص تاني'];
  var YEARS = ['أولى', 'تانية', 'تالتة', 'رابعة', 'دراسات عليا'];
  var RELS = ['أم', 'أب', 'وصي قانوني', 'قريب مسؤول عن الطفل'];
  var COMMON, CONSENT, DECLARE, JOIN;
  /* Copy that follows the interface language is rebuilt on every visit. */
  function copy() {
  COMMON = [
    L('إدارة المنصة تقدر تشوف البيانات اللي متخزنة في حسابك، علشان الإشراف والدعم الفني بس، وكل مرة حد من الإدارة بيفتح بيانات حساب بتتسجل.', 'يمكن لإدارة المنصة الاطلاع على البيانات المخزنة في حسابك لأغراض الإشراف والدعم الفني فقط، ويُسجَّل كل اطلاع من الإدارة على بيانات أي حساب.', 'The platform team can see the data stored in your account, for supervision and technical support only, and every time someone from the team opens an account’s data it is logged.'),
    L('أنشطة الأطفال على المنصة مش اختبارات ولا تشخيص، ونتايجها وصف للعب مش حكم على الطفل.', 'أنشطة الأطفال على المنصة ليست اختبارات ولا تشخيصًا، ونتائجها وصف للعب لا حكم على الطفل.', 'Children’s activities on the platform are not tests or a diagnosis; their results describe play and are not a judgement of the child.'),
    L('تقدر تمسح بياناتك في أي وقت من صفحة «حسابي» بزرار «امسح بياناتي»، أو تطلب المسح من إدارة المنصة وهنمسحها.', 'يمكنك حذف بياناتك في أي وقت من صفحة «حسابي» بزر «احذف بياناتي»، أو طلب الحذف من إدارة المنصة وسنحذفها.', 'You can delete your data at any time from “My account” with “Delete my data”, or ask the platform team and we will delete it.')
  ];
  CONSENT = {
    researcher: [L('مشروعاتك وملفك بيتحفظوا في حسابك علشان تكمّل من أي جهاز.', 'تُحفظ مشروعاتك وملفك في حسابك لتكمل العمل من أي جهاز.', 'Your projects and profile are saved in your account so you can continue on any device.'), L('ما تكتبش أسماء المشاركين في بحثك ولا أي بيانات تعرّف بيهم.', 'لا تكتب أسماء المشاركين في بحثك ولا أي بيانات تدل عليهم.', 'Do not write your participants’ names or anything that identifies them.')].concat(COMMON),
    student: [L('مشروعاتك وتدريباتك بتتحفظ في حسابك علشان تكمّل من أي جهاز.', 'تُحفظ مشروعاتك وتدريباتك في حسابك لتكمل العمل من أي جهاز.', 'Your projects and practice are saved in your account so you can continue on any device.'), L('اللي هنا للتعلّم، ومش بديل عن إشراف أستاذك.', 'ما هنا للتعلّم، وليس بديلًا عن إشراف أستاذك.', 'This is for learning and does not replace your teacher’s supervision.')].concat(COMMON),
    specialist: [L('الحالات بتتحفظ في حسابك. استخدم كود للطفل بدل اسمه الكامل.', 'تُحفظ الحالات في حسابك. استخدم رمزًا للطفل بدل اسمه الكامل.', 'Cases are saved in your account. Use a code for the child instead of their full name.'), L('لو ولي أمر ربط طفله بحسابك، هتشوف سجل الطفل وأنشطته طول ما الربط شغّال بس، وولي الأمر يقدر يلغيه في أي وقت.', 'إذا ربط ولي أمر طفله بحسابك، سترى سجل الطفل وأنشطته ما دام الربط قائمًا فقط، ويمكن لولي الأمر إلغاؤه في أي وقت.', 'If a parent links their child to your account, you will see the child’s record and activities only while the link is active, and the parent can cancel it at any time.')].concat(COMMON),
    parent: [L('الحساب ده لمتابعة أولادك بس، ومينفعش يتضاف له دور تاني. لو بتشتغل كباحث أو أخصائي اعمل حساب تاني بإيميل مختلف.', 'هذا الحساب لمتابعة أطفالك فقط، ولا يمكن أن يُضاف إليه دور آخر. إن كنت تعمل باحثًا أو أخصائيًا فأنشئ حسابًا آخر ببريد مختلف.', 'This account is only for following your children and cannot take another role. If you work as a researcher or specialist, create another account with a different email.'), L('بيانات أولادك مش بتظهر لأي أخصائي إلا لو إنت اديته كود ربط، وتقدر تلغي الربط في أي وقت.', 'لا تظهر بيانات أطفالك لأي أخصائي إلا إذا أعطيته رمز ربط، ويمكنك إلغاء الربط في أي وقت.', 'Your children’s data is not visible to any specialist unless you give them a link code, and you can cancel the link at any time.')].concat(COMMON)
  };
  DECLARE = L('أقر إني مؤهل للشغل مع الأطفال بحكم دراستي أو تدريبي أو شغلي، وإني هتعامل مع بياناتهم بسرية.', 'أقرّ بأنني مؤهل للعمل مع الأطفال بحكم دراستي أو تدريبي أو عملي، وبأنني سأتعامل مع بياناتهم بسرية.', 'I confirm that I am qualified to work with children through my studies, training or work, and that I will keep their data confidential.');
  JOIN = {
    researcher: { tone: 'night', name: L('باحث', 'باحث', 'Researcher'), who: L('ماجستير أو دكتوراه أو باحث مستقل.', 'ماجستير أو دكتوراه أو باحث مستقل.', 'Master’s, PhD or independent researcher.'), gets: [L('مشروعك من السؤال لخطة التحليل', 'مشروعك من السؤال إلى خطة التحليل', 'Your project from question to analysis plan'), L('مرشد الاختبار الإحصائي', 'مرشد الاختبار الإحصائي', 'Statistical test guide'), L('الأدبيات والفرص وأدوات القرار', 'الأدبيات والفرص وأدوات القرار', 'Literature, opportunities and decision tools')], btn: L('سجّل كباحث', 'سجّل باحثًا', 'Sign up as a researcher') },
    student: { tone: 'violet', name: L('طالب', 'طالب', 'Student'), who: L('بتدرس علم نفس وعاوز تتعلم بالتجربة.', 'تدرس علم النفس وتريد أن تتعلم بالتجربة.', 'Studying psychology and learning by doing.'), gets: [L('مشروع صغير خطوة بخطوة', 'مشروع صغير خطوة بخطوة', 'A small project, step by step'), L('مكتبة النظريات بمواقفها', 'مكتبة النظريات بمواقفها', 'The theory library with its scenarios'), L('المعامل والمساعد', 'المعامل والمساعد', 'The labs and the assistant')], btn: L('سجّل كطالب', 'سجّل طالبًا', 'Sign up as a student') },
    specialist: { tone: 'sun', name: L('أخصائي', 'أخصائي', 'Specialist'), who: L('بتتابع أطفال أو حالات.', 'تتابع أطفالًا أو حالات.', 'You follow children or cases.'), gets: [L('محاكي الحالات والخطط', 'محاكي الحالات والخطط', 'Case workbench and plans'), L('متابعة الأطفال وأنشطتهم', 'متابعة الأطفال وأنشطتهم', 'Following children and their activities'), L('ربط بحسابات أولياء الأمور بإذنهم', 'ربط بحسابات أولياء الأمور بإذنهم', 'Links to parents’ accounts, with their permission')], btn: L('سجّل كأخصائي', 'سجّل أخصائيًا', 'Sign up as a specialist') },
    parent: { tone: 'mint', name: L('ولي أمر', 'ولي أمر', 'Parent'), who: L('لابنك أو بنتك من أولى لسادسة ابتدائي.', 'لطفلك من الصف الأول إلى السادس الابتدائي.', 'For your child in grades 1 to 6.'), gets: [L('أنشطة قصيرة تنمّي القدرات', 'أنشطة قصيرة تنمّي القدرات', 'Short activities that build abilities'), L('متابعة بسيطة من غير درجات', 'متابعة بسيطة دون درجات', 'Simple follow-up without scores'), L('تحكي للأخصائي وتستلم تقريره', 'تحدّث الأخصائي وتستلم تقريره', 'Talk to the specialist and receive their report')], btn: L('سجّل كولي أمر', 'سجّل ولي أمر', 'Sign up as a parent') }
  };
  }
  copy();
  function glyph(role) {
    if (role === 'researcher') return '<svg class="macct-glyph" viewBox="-60 -60 120 120" aria-hidden="true" focusable="false"><path class="g-l" d="M-40-18 0 8 34-30M0 8-16 42"/><use href="#star4" x="-52" y="-30" width="24" height="24"/><use href="#star4" x="-16" y="-8" width="32" height="32"/><use href="#star4" x="24" y="-40" width="20" height="20"/><use href="#star4" x="-26" y="32" width="18" height="18"/></svg>';
    if (role === 'student') return '<svg class="macct-glyph" viewBox="-60 -60 120 120" aria-hidden="true" focusable="false"><polygon class="g-f" points="0,-50 14.7,-20.2 47.6,-15.5 23.8,7.7 29.4,40.5 0,25 -29.4,40.5 -23.8,7.7 -47.6,-15.5 -14.7,-20.2"/><circle class="g-c" r="12"/></svg>';
    if (role === 'specialist') return '<svg class="macct-glyph" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><circle class="g-r" cx="60" cy="60" r="50"/><circle class="g-r" cx="56" cy="64" r="33"/><circle class="g-c" cx="52" cy="68" r="15"/></svg>';
    return '<svg class="macct-glyph" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><rect class="g-c" x="14" y="56" width="50" height="50" rx="12"/><path class="g-f" d="M66 104a26 26 0 0 1 52 0z"/><path class="g-l2" d="M40 50 62 12l22 38z"/></svg>';
  }

  function first(n) { return String(n || '').trim().split(/\s+/)[0]; }
  function nextHash() { var n = ''; try { n = sessionStorage.getItem('hub-next') || ''; sessionStorage.removeItem('hub-next'); } catch (e) {} return n && H.can(n) ? n : '#home'; }
  function paint(h) { main.innerHTML = h; }
  function errOf(e) { return e && e.code === 'parent-exclusive' ? L('حساب ولي الأمر منفصل ومينفعش يتجمع مع دور تاني.', 'حساب ولي الأمر منفصل ولا يمكن جمعه مع دور آخر.', 'A parent account is separate and cannot be combined with another role.') : e && e.code === 'not-active' ? L('الحسابات لسه متفعّلتش.', 'لم تُفعَّل الحسابات بعد.', 'Accounts are not switched on yet.') : A.msg(e); }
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
    return L('<section class="macct-off card"><h2>الحسابات لسه متفعّلتش</h2><p>المنصة شغّالة دلوقتي على الجهاز ده بس، وكل اللي بتعمله بيتحفظ عليه. أول ما الحسابات تتفعّل هتقدر تسجّل حسابك وتنقل بيانات الجهاز ليه.</p><p class="small muted">لصاحب المنصة: خطوات التفعيل في ملف <bdi dir="ltr">hub/SETUP-ACCOUNTS.md</bdi> في GitHub.</p>', '<section class="macct-off card"><h2>لم تُفعَّل الحسابات بعد</h2><p>تعمل المنصة الآن على هذا الجهاز فقط، ويُحفظ عليه كل ما تعمله. بمجرد تفعيل الحسابات ستتمكن من تسجيل حسابك ونقل بيانات الجهاز إليه.</p><p class="small muted">لصاحب المنصة: خطوات التفعيل في ملف <bdi dir="ltr">hub/SETUP-ACCOUNTS.md</bdi> على GitHub.</p>', '<section class="macct-off card"><h2>Accounts are not switched on yet</h2><p>For now the platform runs on this device only, and everything you do is saved here. Once accounts are switched on you can sign up and move this device’s data to your account.</p><p class="small muted">For the platform owner: the steps are in <bdi dir="ltr">hub/SETUP-ACCOUNTS.md</bdi> on GitHub.</p>') + (A.mode() === 'local' ? L('<p><button class="btn" type="button" id="macct-retry">جرّب تاني</button></p>', '<p><button class="btn" type="button" id="macct-retry">حاول مرة أخرى</button></p>', '<p><button class="btn" type="button" id="macct-retry">Try again</button></p>') : '') + '</section>';
  }
  function bindOff() { var b = $('#macct-retry'); if (b) b.addEventListener('click', function () { busy(b, true); A.start().then(function () { H.go('#account'); route(); }, function () { busy(b, false); H.toast(L('لسه متفعّلتش', 'لم تُفعَّل بعد', 'Not switched on yet')); }); }); }

  /* ---------- the four ways in ---------- */
  function joinChooser(title, lead) {
    return '<header class="head"><h1 class="mega" data-reveal="words">' + title + '</h1><p class="lead">' + lead + '</p></header><div class="macct-join">' + ['researcher', 'student', 'specialist', 'parent'].map(function (r, i) {
      var j = JOIN[r];
      return '<a class="macct-way t-' + j.tone + '" href="#account/join/' + r + '" data-d="' + (i * 70) + '">' + glyph(r) + '<span class="macct-way-n">' + j.name + '</span><span class="macct-way-w">' + j.who + '</span><ul>' + j.gets.map(function (g) { return '<li>' + g + '</li>'; }).join('') + '</ul><span class="macct-way-go">' + j.btn + ic('fwd') + '</span></a>';
    }).join('') + L('</div><p class="macct-note small">حساب ولي الأمر منفصل: بيشوف صفحات أولاده بس. الباحث والأخصائي والطالب ممكن يبقوا في حساب واحد وتبدّل بينهم.</p>', '</div><p class="macct-note small">حساب ولي الأمر منفصل ويرى صفحات أطفاله فقط. أما الباحث والأخصائي والطالب فيمكن أن يجتمعوا في حساب واحد مع التبديل بينهم.</p>', '</div><p class="macct-note small">A parent account is separate and sees only its children’s pages. Researcher, specialist and student can share one account and switch between them.</p>');
  }

  function roleFields(role, w) {
    var p = (w && w.profile && w.profile[role]) || {};
    if (role === 'researcher') return '<div class="two"><div class="fld">' + H.sel('j-level', L('المرحلة الدراسية', 'المرحلة الدراسية', 'Study level'), OPT(LEVELS), p.level || '') + '</div><div class="fld">' + H.field('j-field', L('التخصص', 'التخصص', 'Field'), p.field || '', L('مثال: علم نفس تربوي، قياس وتقويم', 'مثال: علم نفس تربوي، قياس وتقويم', 'For example: educational psychology, measurement')) + '</div></div><div class="fld">' + H.field('j-inst', L('الجامعة أو المؤسسة', 'الجامعة أو المؤسسة', 'University or institution'), p.institution || '', L('اختياري', 'اختياري', 'Optional')) + '</div>';
    if (role === 'specialist') return '<div class="two"><div class="fld">' + H.sel('j-prof', L('التخصص المهني', 'التخصص المهني', 'Profession'), OPT(PROFS), p.profession || '') + '</div><div class="fld">' + H.field('j-work', L('مكان الشغل', 'مكان العمل', 'Workplace'), p.workplace || '', L('اختياري: مركز، مدرسة، عيادة', 'اختياري: مركز، مدرسة، عيادة', 'Optional: centre, school, clinic')) + '</div></div><label class="check macct-declare" for="j-qual"><input type="checkbox" id="j-qual"><span>' + DECLARE + '</span></label>';
    if (role === 'student') return '<div class="two"><div class="fld">' + H.field('j-uni', L('الجامعة', 'الجامعة', 'University'), p.university || '', L('اختياري', 'اختياري', 'Optional')) + '</div><div class="fld">' + H.sel('j-year', L('السنة', 'السنة', 'Year'), OPT(YEARS), p.year || '', L('اختياري', 'اختياري', 'Optional')) + '</div></div>';
    return '<div class="fld">' + H.sel('j-rel', L('صلتك بالطفل', 'صلتك بالطفل', 'Your relation to the child'), OPT(RELS), p.relation || '') + '</div>';
  }
  function readFields(role) {
    var v = function (id) { var el = $('#' + id); return el ? el.value.trim() : ''; };
    if (role === 'researcher') return { f: { level: v('j-level'), field: v('j-field'), institution: v('j-inst') }, err: !v('j-level') ? L('اختار مرحلتك الدراسية.', 'اختر مرحلتك الدراسية.', 'Choose your study level.') : !v('j-field') ? L('اكتب تخصصك.', 'اكتب تخصصك.', 'Write your field.') : '' };
    if (role === 'specialist') return { f: { profession: v('j-prof'), workplace: v('j-work') }, err: !v('j-prof') ? L('اختار تخصصك المهني.', 'اختر تخصصك المهني.', 'Choose your profession.') : !$('#j-qual').checked ? L('لازم الإقرار علشان تتعامل مع بيانات أطفال.', 'يلزم الإقرار للتعامل مع بيانات الأطفال.', 'The declaration is needed to work with children’s data.') : '' };
    if (role === 'student') return { f: { university: v('j-uni'), year: v('j-year') }, err: '' };
    return { f: { relation: v('j-rel') }, err: !v('j-rel') ? L('اختار صلتك بالطفل.', 'اختر صلتك بالطفل.', 'Choose your relation to the child.') : '' };
  }
  function consentBox(role) {
    return L('<section class="macct-consent" aria-labelledby="cs-t"><h2 id="cs-t">قبل ما تسجّل، اقرا ده</h2><ol>', '<section class="macct-consent" aria-labelledby="cs-t"><h2 id="cs-t">قبل أن تسجّل، اقرأ هذا</h2><ol>', '<section class="macct-consent" aria-labelledby="cs-t"><h2 id="cs-t">Before you sign up, please read this</h2><ol>') + CONSENT[role].map(function (s) { return '<li>' + s + '</li>'; }).join('') + L('</ol><p class="small muted">نسخة الموافقة <bdi dir="ltr" class="num">', '</ol><p class="small muted">نسخة الموافقة <bdi dir="ltr" class="num">', '</ol><p class="small muted">Consent version <bdi dir="ltr" class="num">') + A.CONSENT_VERSION + L('</bdi></p><label class="check" for="j-ok"><input type="checkbox" id="j-ok"><span>قريت الكلام ده وموافق عليه.</span></label></section>', '</bdi></p><label class="check" for="j-ok"><input type="checkbox" id="j-ok"><span>قرأت ما سبق وأوافق عليه.</span></label></section>', '</bdi></p><label class="check" for="j-ok"><input type="checkbox" id="j-ok"><span>I have read the above and agree.</span></label></section>');
  }

  /* Registration for one role. Signed-in accounts without a role finish here too (no email/password then). */
  function vJoin(role, adding) {
    var w = H.who(), j = JOIN[role];
    if (!j) return paint(joinChooser(L('اعمل حسابك', 'أنشئ حسابك', 'Create your account'), L('لكل دور تسجيل خاص بيه وأقسام خاصة بيه. اختار اللي يناسبك.', 'لكل دور تسجيل خاص به وأقسام خاصة به. اختر ما يناسبك.', 'Each role has its own sign-up and its own sections. Choose yours.')));
    if (w.signedIn && !w.incomplete && !adding) { H.go(w.roles.indexOf(role) > -1 ? '#account' : '#account/add/' + role); return; }
    if (adding && (w.roles.indexOf('parent') > -1 || role === 'parent')) { paint(L('<header class="head"><h1>مينفعش تضيف الدور ده</h1><p class="lead">حساب ولي الأمر منفصل: مينفعش يتضاف له دور تاني، ومينفعش حساب مهني ياخد دور ولي أمر. اعمل حساب تاني بإيميل مختلف.</p><p class="row"><a class="btn" href="#account">رجوع لحسابي</a></p></header>', '<header class="head"><h1>لا يمكن إضافة هذا الدور</h1><p class="lead">حساب ولي الأمر منفصل: لا يمكن أن يُضاف إليه دور آخر، ولا أن يأخذ حساب مهني دور ولي أمر. أنشئ حسابًا آخر ببريد مختلف.</p><p class="row"><a class="btn" href="#account">العودة إلى حسابي</a></p></header>', '<header class="head"><h1>This role cannot be added</h1><p class="lead">A parent account is separate: it cannot take another role, and a professional account cannot take the parent role. Create another account with a different email.</p><p class="row"><a class="btn" href="#account">Back to my account</a></p></header>')); return; }
    if (adding && w.roles.indexOf(role) > -1) { H.go('#account'); return; }
    var fresh = !w.signedIn;
    var h = '<div class="macct-reg"><aside class="macct-side t-' + j.tone + '">' + glyph(role) + '<p class="macct-side-k">' + (adding ? L('إضافة دور', 'إضافة دور', 'Adding a role') : L('تسجيل', 'تسجيل', 'Sign up')) + '</p><h1 class="macct-side-t">' + j.name + '</h1><p>' + j.who + '</p><ul>' + j.gets.map(function (g) { return '<li>' + g + '</li>'; }).join('') + '</ul>' + (role === 'parent' ? L('<p class="macct-side-n">حساب ولي الأمر بيشوف صفحات أولاده بس.</p>', '<p class="macct-side-n">يرى حساب ولي الأمر صفحات أطفاله فقط.</p>', '<p class="macct-side-n">A parent account sees only its children’s pages.</p>') : '') + '</aside>' +
      '<form class="card form macct-form" id="macct-join" novalidate>' + (A.mode() === 'on' ? '' : offCard()) +
      '<div class="fld">' + H.field('j-name', role === 'parent' ? L('اسمك (ولي الأمر)', 'اسمك (ولي الأمر)', 'Your name (parent)') : L('اسمك', 'اسمك', 'Your name'), w.name || '', L('زي ما تحب يظهر في المنصة', 'كما تحب أن يظهر في المنصة', 'As you would like it to appear on the platform')) + '</div>' + roleFields(role, w) +
      (fresh ? L('<div class="two"><div class="fld"><label for="j-email">الإيميل</label><input type="email" id="j-email" dir="ltr" autocomplete="email" inputmode="email"></div><div class="fld"><label for="j-pw">كلمة السر<span class="hint">8 حروف وأرقام على الأقل</span></label><input type="password" id="j-pw" dir="ltr" autocomplete="new-password"></div></div>', '<div class="two"><div class="fld"><label for="j-email">البريد الإلكتروني</label><input type="email" id="j-email" dir="ltr" autocomplete="email" inputmode="email"></div><div class="fld"><label for="j-pw">كلمة المرور<span class="hint">8 أحرف وأرقام على الأقل</span></label><input type="password" id="j-pw" dir="ltr" autocomplete="new-password"></div></div>', '<div class="two"><div class="fld"><label for="j-email">Email</label><input type="email" id="j-email" dir="ltr" autocomplete="email" inputmode="email"></div><div class="fld"><label for="j-pw">Password<span class="hint">At least 8 characters, letters and numbers</span></label><input type="password" id="j-pw" dir="ltr" autocomplete="new-password"></div></div>') : '') +
      consentBox(role) + '<p class="err" role="alert" id="j-err"></p><p class="form-end row"><button class="btn primary big" type="submit">' + (adding ? L('ضيف الدور', 'أضف الدور', 'Add the role') : fresh ? L('اعمل الحساب', 'أنشئ الحساب', 'Create the account') : L('كمّل التسجيل', 'أكمل التسجيل', 'Finish signing up')) + '</button>' +
      (fresh ? '<button class="btn" type="button" id="j-google">' + gMark() + L('سجّل بحساب Google</button>', 'سجّل بحساب Google</button>', 'Sign up with Google</button>') : '') + '</p>' + (fresh ? L('<p class="small">عندك حساب؟ <a href="#account/signin">ادخل</a></p>', '<p class="small">لديك حساب؟ <a href="#account/signin">سجّل الدخول</a></p>', '<p class="small">Have an account? <a href="#account/signin">Sign in</a></p>') : '') + '</form></div>';
    paint(h); bindOff();
    var err = $('#j-err');
    function check(needPw) {
      var name = $('#j-name').value.trim(), rf = readFields(role), m = !name ? L('اكتب اسمك.', 'اكتب اسمك.', 'Write your name.') : rf.err;
      if (!m && needPw) { var em = $('#j-email').value.trim(), pw = $('#j-pw').value; m = !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em) ? L('اكتب إيميل صحيح.', 'اكتب بريدًا إلكترونيًا صحيحًا.', 'Write a valid email.') : !(pw.length >= 8 && /\d/.test(pw) && /[^\d\s]/.test(pw)) ? L('كلمة السر لازم تبقى 8 حروف على الأقل وفيها أرقام وحروف.', 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل وتحتوي أرقامًا وحروفًا.', 'The password needs at least 8 characters, with letters and numbers.') : ''; }
      if (!m && !$('#j-ok').checked) m = L('لازم توافق على الكلام اللي فوق علشان نعمل الحساب.', 'يلزم أن توافق على ما سبق لننشئ الحساب.', 'You need to agree to the above for us to create the account.');
      err.textContent = m; return m ? null : { name: name, f: rf.f };
    }
    function after(x) {
      seedProfile(role, x.f);
      if (fresh) H.go('#account/welcome');
      else { H.toast(adding ? L('اتضاف الدور', 'أُضيف الدور', 'Role added') : L('اتسجّلت', 'سُجّلت', 'Signed up')); H.go(adding ? '#home' : nextHash()); }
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
      if (!w.incomplete) { H.toast(L('أهلًا بيك', 'أهلًا بك', 'Welcome')); H.go(nextHash()); return; }
      return A.register(x.role, x.name, x.f).then(function () { seedProfile(x.role, x.f); H.toast(L('اتعمل حسابك', 'أُنشئ حسابك', 'Your account is ready')); H.go(nextHash()); }, function (e) { H.toast(errOf(e)); H.go('#account'); });
    });
  }
  function waitUser() { return new Promise(function (res) { var n = 0; (function t() { var w = H.who(); if ((w.signedIn && A.ready()) || ++n > 60) return res(w); setTimeout(t, 150); })(); }); }
  function seedProfile(role, f) {
    var S = H.state(); if (!S.profile || typeof S.profile !== 'object') S.profile = {};
    if (role === 'researcher' || role === 'student') { if (!S.profile.level && f.level) S.profile.level = f.level; if (!S.profile.field && f.field) S.profile.field = f.field; H.save(); }
  }
  function done(text) {
    var w = H.who();
    paint(L('<section class="macct-done"><svg class="macct-done-art" viewBox="-60 -60 120 120" aria-hidden="true" focusable="false"><circle class="d-r" r="54"/><circle class="d-r d2" r="38"/><use href="#star4" x="-18" y="-18" width="36" height="36"/></svg><h1 class="mega">أهلًا <em>', '<section class="macct-done"><svg class="macct-done-art" viewBox="-60 -60 120 120" aria-hidden="true" focusable="false"><circle class="d-r" r="54"/><circle class="d-r d2" r="38"/><use href="#star4" x="-18" y="-18" width="36" height="36"/></svg><h1 class="mega">أهلًا <em>', '<section class="macct-done"><svg class="macct-done-art" viewBox="-60 -60 120 120" aria-hidden="true" focusable="false"><circle class="d-r" r="54"/><circle class="d-r d2" r="38"/><use href="#star4" x="-18" y="-18" width="36" height="36"/></svg><h1 class="mega">Welcome <em>') + esc(first(w.name) || L('بيك', 'بك', 'aboard')) + '</em></h1><p class="lead">' + text + '</p><p class="small"><bdi dir="ltr">' + esc(w.email || '') + '</bdi></p><p class="row"><a class="btn primary big" href="' + esc(nextHash()) + L('">يلا نبدأ</a><a class="btn" href="#account">حسابي</a></p></section>', '">لنبدأ</a><a class="btn" href="#account">حسابي</a></p></section>', '">Let’s start</a><a class="btn" href="#account">My account</a></p></section>'));
  }

  /* ---------- sign in ---------- */
  function vSignin() {
    var w = H.who(); if (w.signedIn) { H.go(w.incomplete ? '#account' : nextHash()); return; }
    paint(L('<div class="macct-in"><header class="head"><h1 class="mega" data-reveal="words">ادخل <em>حسابك</em></h1><p class="lead">نفس الحساب بتاع المعامل لو عندك واحد. لو أول مرة، اعمل حساب على مقاس دورك.</p></header>', '<div class="macct-in"><header class="head"><h1 class="mega" data-reveal="words">ادخل <em>حسابك</em></h1><p class="lead">هو الحساب نفسه في المعامل إن كان لديك واحد. وإن كانت هذه أول مرة، فأنشئ حسابًا على مقاس دورك.</p></header>', '<div class="macct-in"><header class="head"><h1 class="mega" data-reveal="words">Sign in to <em>your account</em></h1><p class="lead">The same account as the labs, if you have one. First time here? Create an account for your role.</p></header>') + (A.mode() === 'on' ? '' : offCard()) +
      L('<form class="card form macct-form" id="macct-in" novalidate><div class="fld"><label for="s-email">الإيميل</label><input type="email" id="s-email" dir="ltr" autocomplete="email" inputmode="email"></div><div class="fld"><label for="s-pw">كلمة السر</label><input type="password" id="s-pw" dir="ltr" autocomplete="current-password"></div><p class="err" role="alert" id="s-err"></p>', '<form class="card form macct-form" id="macct-in" novalidate><div class="fld"><label for="s-email">البريد الإلكتروني</label><input type="email" id="s-email" dir="ltr" autocomplete="email" inputmode="email"></div><div class="fld"><label for="s-pw">كلمة المرور</label><input type="password" id="s-pw" dir="ltr" autocomplete="current-password"></div><p class="err" role="alert" id="s-err"></p>', '<form class="card form macct-form" id="macct-in" novalidate><div class="fld"><label for="s-email">Email</label><input type="email" id="s-email" dir="ltr" autocomplete="email" inputmode="email"></div><div class="fld"><label for="s-pw">Password</label><input type="password" id="s-pw" dir="ltr" autocomplete="current-password"></div><p class="err" role="alert" id="s-err"></p>') +
      L('<p class="form-end row"><button class="btn primary big" type="submit">ادخل</button><button class="btn" type="button" id="s-google">', '<p class="form-end row"><button class="btn primary big" type="submit">دخول</button><button class="btn" type="button" id="s-google">', '<p class="form-end row"><button class="btn primary big" type="submit">Sign in</button><button class="btn" type="button" id="s-google">') + gMark() + L('ادخل بحساب Google</button></p><p class="row small"><button class="linkbtn" type="button" id="s-reset">نسيت كلمة السر</button><span class="muted">·</span><a href="#account/join">اعمل حساب جديد</a></p></form></div>', 'ادخل بحساب Google</button></p><p class="row small"><button class="linkbtn" type="button" id="s-reset">نسيت كلمة المرور</button><span class="muted">—</span><a href="#account/join">أنشئ حسابًا جديدًا</a></p></form></div>', 'Sign in with Google</button></p><p class="row small"><button class="linkbtn" type="button" id="s-reset">Forgot password</button><span class="muted">—</span><a href="#account/join">Create a new account</a></p></form></div>'));
    bindOff();
    var err = $('#s-err');
    $('#macct-in').addEventListener('submit', function (e) {
      e.preventDefault(); var em = $('#s-email').value.trim(), pw = $('#s-pw').value;
      if (!em || !pw) { err.textContent = L('اكتب الإيميل وكلمة السر.', 'اكتب البريد الإلكتروني وكلمة المرور.', 'Write your email and password.'); return; }
      var b = $('#macct-in [type=submit]'); busy(b, true);
      A.signIn(em, pw).then(function () { return waitUser(); }).then(function (w2) { H.toast(L('أهلًا بيك', 'أهلًا بك', 'Welcome')); H.go(w2.incomplete ? '#account' : nextHash()); }, function (e2) { busy(b, false); err.textContent = errOf(e2); });
    });
    $('#s-google').addEventListener('click', function () { var b = this; busy(b, true); A.google().then(function (r) { if (r && r.redirect) return; return waitUser().then(function (w2) { H.go(w2.incomplete ? '#account' : nextHash()); }); }, function (e2) { busy(b, false); err.textContent = errOf(e2); }); });
    $('#s-reset').addEventListener('click', function () {
      var em = $('#s-email').value.trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { err.textContent = L('اكتب إيميلك فوق الأول، وبعدين دوس «نسيت كلمة السر».', 'اكتب بريدك الإلكتروني أولًا، ثم اضغط «نسيت كلمة المرور».', 'Write your email above first, then press “Forgot password”.'); $('#s-email').focus(); return; }
      A.reset(em).then(function () { err.textContent = ''; H.toast(L('لو الإيميل ده عليه حساب، هتوصلك رسالة فيها لينك لكلمة سر جديدة.', 'إن كان على هذا البريد حساب، فستصلك رسالة فيها رابط لكلمة مرور جديدة.', 'If this email has an account, you will receive a message with a link to set a new password.')); }, function (e2) { err.textContent = errOf(e2); });
    });
  }

  /* ---------- the account page ---------- */
  var SYNC_LONG = { ok: L('كل بياناتك مترفوعة في حسابك.', 'كل بياناتك مرفوعة إلى حسابك.', 'All your data is uploaded to your account.'), idle: L('كل بياناتك مترفوعة في حسابك.', 'كل بياناتك مرفوعة إلى حسابك.', 'All your data is uploaded to your account.'), pending: L('فيه تغييرات هتترفع بعد ثواني.', 'توجد تغييرات سترفع خلال ثوانٍ.', 'Some changes will upload in a few seconds.'), saving: L('بنرفع آخر تغييراتك دلوقتي.', 'نرفع آخر تغييراتك الآن.', 'Uploading your latest changes now.'), offline: L('مفيش نت دلوقتي. كل حاجة محفوظة على الجهاز، وهترتفع أول ما النت يرجع.', 'لا يوجد اتصال الآن. كل شيء محفوظ على الجهاز، وسيُرفع حين يعود الاتصال.', 'You are offline. Everything is saved on this device and will upload when the connection returns.'), error: L('مقدرناش نرفع آخر تغييراتك. هي محفوظة على الجهاز ومش هتضيع.', 'تعذّر رفع آخر تغييراتك. هي محفوظة على الجهاز ولن تضيع.', 'Your latest changes could not upload. They are saved on this device and will not be lost.'), paused: L('مستنيين اختيارك عن بيانات الجهاز.', 'بانتظار اختيارك بشأن بيانات الجهاز.', 'Waiting for your choice about this device’s data.') };
  function vAccount() {
    var w = H.who();
    if (A.mode() !== 'on') { paint(L('<header class="head"><h1 class="mega">حسابي</h1></header>', '<header class="head"><h1 class="mega">حسابي</h1></header>', '<header class="head"><h1 class="mega">My account</h1></header>') + offCard()); bindOff(); return; }
    if (!w.signedIn) {
      if (!A.ready()) { paint(L('<header class="head"><h1>حسابي</h1><p class="lead" role="status">لحظة…</p></header>', '<header class="head"><h1>حسابي</h1><p class="lead" role="status">لحظة…</p></header>', '<header class="head"><h1>My account</h1><p class="lead" role="status">One moment…</p></header>')); A.start().then(function () { setTimeout(route, 400); }, function () { route(); }); return; }
      paint(joinChooser(L('حسابك <em>على مقاسك</em>', 'حسابك <em>على مقاسك</em>', 'An account <em>for your role</em>'), L('لكل دور تسجيل خاص بيه، وكل حساب بيشوف الأقسام بتاعته بس.', 'لكل دور تسجيل خاص به، وكل حساب يرى أقسامه فقط.', 'Each role has its own sign-up, and each account sees only its own sections.')) + L('<p class="row macct-have"><span>عندك حساب؟</span><a class="btn primary" href="#account/signin">ادخل</a></p>', '<p class="row macct-have"><span>لديك حساب؟</span><a class="btn primary" href="#account/signin">دخول</a></p>', '<p class="row macct-have"><span>Have an account?</span><a class="btn primary" href="#account/signin">Sign in</a></p>')); return;
    }
    if (w.incomplete) { paint(joinChooser(L('اختار <em>دورك</em>', 'اختر <em>دورك</em>', 'Choose <em>your role</em>'), L('دخلت بحساب ', 'دخلت بحساب ', 'Signed in as ') + esc(w.email) + L('. فاضل تختار دورك وتكمّل بياناتك.', '. بقي أن تختار دورك وتكمل بياناتك.', '. Now choose your role and complete your details.'))); return; }
    var sy = A.sync(), parent = w.roles.indexOf('parent') > -1, add = parent ? [] : A.PRO.filter(function (r) { return w.roles.indexOf(r) < 0; }), stash = A.stashed();
    var h = L('<header class="head macct-head"><p class="macct-kicker">حسابي</p><h1 class="mega">', '<header class="head macct-head"><p class="macct-kicker">حسابي</p><h1 class="mega">', '<header class="head macct-head"><p class="macct-kicker">My account</p><h1 class="mega">') + esc(w.name || L('حسابي', 'حسابي', 'My account')) + '</h1><p class="lead"><bdi dir="ltr">' + esc(w.email) + '</bdi> · ' + (w.verified ? '<span class="macct-ok">' + ic('check') + L('الإيميل متأكد</span>', 'البريد مؤكَّد</span>', 'Email confirmed</span>') : L('<span class="macct-warn">الإيميل لسه متأكدش</span>', '<span class="macct-warn">البريد لم يُؤكَّد بعد</span>', '<span class="macct-warn">Email not confirmed yet</span>')) + '</p></header>';
    if (!w.verified) h += L('<section class="notice macct-verify"><p>افتح رسالة التأكيد اللي على إيميلك. التأكيد مطلوب لربط الأطفال بالأخصائي ولصلاحيات الإدارة.</p><p class="row"><button class="btn" type="button" id="a-resend">ابعت الرسالة تاني</button><button class="btn" type="button" id="a-recheck">أكدت خلاص</button></p></section>', '<section class="notice macct-verify"><p>افتح رسالة التأكيد في بريدك. التأكيد مطلوب لربط الأطفال بالأخصائي ولصلاحيات الإدارة.</p><p class="row"><button class="btn" type="button" id="a-resend">أعد إرسال الرسالة</button><button class="btn" type="button" id="a-recheck">أكّدت بالفعل</button></p></section>', '<section class="notice macct-verify"><p>Open the confirmation message in your email. Confirmation is needed to link children with a specialist and for admin permissions.</p><p class="row"><button class="btn" type="button" id="a-resend">Send it again</button><button class="btn" type="button" id="a-recheck">I have confirmed</button></p></section>');
    if (w.invite) h += L('<section class="block tile sun macct-invite"><h2 class="block-label">دعوة للإدارة</h2><p>صاحب المنصة دعاك لدور «', '<section class="block tile sun macct-invite"><h2 class="block-label">دعوة إلى الإدارة</h2><p>دعاك صاحب المنصة إلى دور «', '<section class="block tile sun macct-invite"><h2 class="block-label">Invitation to the team</h2><p>The platform owner invited you to the role “') + esc(H.adminRoles[w.invite.hubRole] || '') + L('».</p><p class="row"><button class="btn inked" type="button" id="a-accept">اقبل الدعوة</button></p></section>', '».</p><p class="row"><button class="btn inked" type="button" id="a-accept">اقبل الدعوة</button></p></section>', '”.</p><p class="row"><button class="btn inked" type="button" id="a-accept">Accept the invitation</button></p></section>');
    h += '<div class="macct-grid"><div class="macct-col">';
    h += '<section class="macct-roles block tile violet"><h2 class="block-label">' + (parent ? L('نوع الحساب', 'نوع الحساب', 'Account type') : L('أدوارك', 'أدوارك', 'Your roles')) + '</h2><ul>' + w.roles.map(function (r) { return '<li' + (r === w.role ? ' class="on"' : '') + '><span>' + R[r] + '</span>' + (r === w.role ? '<b>' + ic('check') + L('الدور الحالي</b>', 'الدور الحالي</b>', 'Current role</b>') : '<button class="btn onblock" type="button" data-sw="' + r + L('">بدّل له</button>', '">بدّل إليه</button>', '">Switch to it</button>')) + '</li>'; }).join('') + '</ul>' +
      (parent ? L('<p class="small">حساب ولي الأمر مخصص لأولادك بس، ومينفعش يتضاف له دور تاني.</p>', '<p class="small">حساب ولي الأمر مخصص لأطفالك فقط، ولا يمكن أن يُضاف إليه دور آخر.</p>', '<p class="small">A parent account is for your children only and cannot take another role.</p>') : add.length ? '<p class="row">' + add.map(function (r) { return '<a class="btn onblock" href="#account/add/' + r + '">' + ic('plus') + L('ضيف دور ', 'أضف دور ', 'Add the role ') + R[r] + '</a>'; }).join('') + '</p>' : '') +
      (w.admin ? '<p class="row"><a class="btn inked" href="#admin">' + ic('ops') + L('لوحة الإدارة (', 'لوحة الإدارة (', 'Administration (') + esc(H.adminRoles[w.admin]) + ')</a></p>' : '') + '</section>';
    h += L('<section class="macct-out card"><h2>الخروج</h2><p class="small">هنتأكد إن كل حاجة اترفعت، وبعدين نشيل بياناتك من الجهاز ده. الخروج بيخرجك كمان من المعامل على المتصفح ده.</p><p class="row"><button class="btn" type="button" id="a-out">اخرج</button></p></section>', '<section class="macct-out card"><h2>الخروج</h2><p class="small">سنتأكد من رفع كل شيء، ثم نزيل بياناتك من هذا الجهاز. والخروج يخرجك أيضًا من المعامل على هذا المتصفح.</p><p class="row"><button class="btn" type="button" id="a-out">اخرج</button></p></section>', '<section class="macct-out card"><h2>Sign out</h2><p class="small">We will make sure everything is uploaded, then remove your data from this device. Signing out also signs you out of the labs in this browser.</p><p class="row"><button class="btn" type="button" id="a-out">Sign out</button></p></section>');
    h += '</div><div class="macct-col">';
    h += L('<section class="macct-sync card" aria-live="polite"><h2>المزامنة</h2><p class="macct-sync-s"><i class="sync-dot s-', '<section class="macct-sync card" aria-live="polite"><h2>المزامنة</h2><p class="macct-sync-s"><i class="sync-dot s-', '<section class="macct-sync card" aria-live="polite"><h2>Sync</h2><p class="macct-sync-s"><i class="sync-dot s-') + (sy.online ? sy.state : 'offline') + '" aria-hidden="true"></i>' + (SYNC_LONG[sy.online ? sy.state : 'offline'] || '') + '</p>' + (sy.why === 'quota' ? L('<p class="small">الحد اليومي المجاني للتخزين خلص. هنحاول تاني بعد شوية.</p>', '<p class="small">نفد الحد اليومي المجاني للتخزين. سنحاول مرة أخرى بعد قليل.</p>', '<p class="small">The free daily storage limit is used up. We will try again shortly.</p>') : sy.why === 'big' ? L('<p class="small">جزء من بياناتك كبير قوي على الرفع. هو محفوظ على الجهاز.</p>', '<p class="small">جزء من بياناتك أكبر من أن يُرفع، وهو محفوظ على الجهاز.</p>', '<p class="small">Part of your data is too large to upload. It is saved on this device.</p>') : '') + L('<p class="row"><button class="btn" type="button" id="a-sync">زامن دلوقتي</button></p>', '<p class="row"><button class="btn" type="button" id="a-sync">زامن الآن</button></p>', '<p class="row"><button class="btn" type="button" id="a-sync">Sync now</button></p>') +
      (stash ? L('<p class="small">فيه بيانات من الجهاز ده اتحفظت جنب لما دخلت (<span class="num">', '<p class="small">توجد بيانات من هذا الجهاز حُفظت جانبًا حين دخلت (<span class="num">', '<p class="small">Some data from this device was set aside when you signed in (<span class="num">') + A.weight(stash.S) + L('</span> عنصر).</p><p class="row"><button class="btn" type="button" id="a-stash">انقلها لحسابي</button></p>', '</span> عنصر).</p><p class="row"><button class="btn" type="button" id="a-stash">انقلها إلى حسابي</button></p>', '</span> items).</p><p class="row"><button class="btn" type="button" id="a-stash">Move it to my account</button></p>') : '') + '</section>';
    h += L('<section class="macct-data card"><h2>بياناتك</h2><p class="small">إدارة المنصة تقدر تشوف البيانات اللي في حسابك للإشراف والدعم، وكل فتح بيتسجل. تقدر تنزّل نسخة أو تمسحها في أي وقت.</p><p class="row"><button class="btn" type="button" id="a-export">', '<section class="macct-data card"><h2>بياناتك</h2><p class="small">يمكن لإدارة المنصة الاطلاع على بيانات حسابك للإشراف والدعم، ويُسجَّل كل اطلاع. يمكنك تنزيل نسخة أو حذفها في أي وقت.</p><p class="row"><button class="btn" type="button" id="a-export">', '<section class="macct-data card"><h2>Your data</h2><p class="small">The platform team can see your account’s data for supervision and support, and every view is logged. You can download a copy or delete it at any time.</p><p class="row"><button class="btn" type="button" id="a-export">') + ic('download') + L('نزّل نسخة من بياناتي</button><button class="btn danger" type="button" id="a-del">', 'نزّل نسخة من بياناتي</button><button class="btn danger" type="button" id="a-del">', 'Download a copy of my data</button><button class="btn danger" type="button" id="a-del">') + ic('trash') + L('امسح بياناتي</button></p>', 'احذف بياناتي</button></p>', 'Delete my data</button></p>') +
      L('<details class="macct-cons"><summary>الموافقات اللي وافقت عليها</summary>', '<details class="macct-cons"><summary>الموافقات التي وافقت عليها</summary>', '<details class="macct-cons"><summary>The consents you agreed to</summary>') + w.roles.map(function (r) { return '<h3>' + R[r] + ' <span class="small muted num" dir="ltr">' + esc(w.consents[r] || '') + '</span></h3><ol>' + CONSENT[r].map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol>'; }).join('') + '</details></section>';
    h += '</div></div>';
    paint(h);
    $$('[data-sw]', main).forEach(function (b) { b.addEventListener('click', function () { A.switchRole(b.getAttribute('data-sw')); H.toast(L('بقيت ', 'أصبحت ', 'You are now ') + R[b.getAttribute('data-sw')]); H.go('#home'); }); });
    var x;
    if ((x = $('#a-resend'))) x.addEventListener('click', function () { A.resend().then(function () { H.toast(L('اتبعتت. شوف البريد أو الـ Spam.', 'أُرسلت. راجع البريد أو مجلد الرسائل غير المرغوب فيها.', 'Sent. Check your inbox or spam folder.')); }, function (e) { H.toast(errOf(e)); }); });
    if ((x = $('#a-recheck'))) x.addEventListener('click', function () { A.refreshUser().then(function () { route(); if (!H.who().verified) H.toast(L('لسه متأكدش. افتح اللينك اللي في الرسالة الأول.', 'لم يُؤكَّد بعد. افتح الرابط الموجود في الرسالة أولًا.', 'Not confirmed yet. Open the link in the message first.')); }); });
    if ((x = $('#a-accept'))) x.addEventListener('click', function () { A.acceptInvite().then(function (r) { H.toast(L('بقيت ', 'أصبحت ', 'You are now ') + H.adminRoles[r]); route(); }, function (e) { H.toast(errOf(e)); }); });
    $('#a-sync').addEventListener('click', function () { var b = this; busy(b, true); A.flush(10000).then(function (ok) { busy(b, false); H.toast(ok ? L('كل حاجة مترفوعة', 'كل شيء مرفوع', 'Everything is uploaded') : L('لسه فيه حاجات مترفعتش. هنكمّل لوحدنا.', 'ما زالت هناك أشياء لم تُرفع. سنكمل تلقائيًا.', 'Some items are not uploaded yet. We will continue on our own.')); route(); }); });
    if ((x = $('#a-stash'))) x.addEventListener('click', function () { var s = A.stashed(); if (!s) return; var S = H.state(), dp = A.partsOf(s.S, parent); Object.keys(dp).forEach(function (k) { var cur = A.partsOf(S, parent)[k]; if (k === 'core') S.profile = A.mergeVals(S.profile || {}, (dp.core || {}).profile || {}); else if (k === 'projects') S.projects = A.mergeVals(cur || [], dp[k]); else if (k === 'kids') S.kids = A.mergeVals(cur || [], dp[k]); else { var m = k.slice(5); S.mods[m] = cur ? A.mergeVals(cur, dp[k]) : dp[k]; } }); A.dropStash(); H.save(); H.toast(L('اتنقلت لحسابك', 'نُقلت إلى حسابك', 'Moved to your account')); route(); });
    $('#a-export').addEventListener('click', function () { var d = A.exportMine(); download('osom-' + H.today() + '.json', JSON.stringify(d, null, 2)); });
    $('#a-out').addEventListener('click', signOutFlow);
    bindDelete();
  }
  /* Deleting needs the email typed back: the dialog keeps its input until a button is pressed. */
  function bindDelete() {
    var b = $('#a-del'); if (!b) return;
    var c = b.cloneNode(true); b.parentNode.replaceChild(c, b);
    c.addEventListener('click', function () {
      var d = document.createElement('dialog'); d.className = 'macct-dlg';
      d.innerHTML = L('<h2>تمسح بياناتك؟</h2><p>هنمسح حسابك وكل بياناته من السحابة ومن الجهاز ده، ونلغي أي ربط بأخصائي أو ولي أمر. الخطوة دي مينفعش ترجع فيها. لو عاوز نسخة، نزّلها الأول.</p><label for="del-c">اكتب إيميلك للتأكيد</label><input id="del-c" type="email" dir="ltr" autocomplete="off"><p class="err" role="alert" id="del-e"></p><p class="row macct-dlg-end"><button type="button" class="btn danger" id="del-go">امسح نهائي</button><button type="button" class="btn" id="del-no">إلغاء</button></p>', '<h2>هل تحذف بياناتك؟</h2><p>سنحذف حسابك وكل بياناته من السحابة ومن هذا الجهاز، ونلغي أي ربط بأخصائي أو ولي أمر. لا يمكن التراجع عن هذه الخطوة. إن أردت نسخة فنزّلها أولًا.</p><label for="del-c">اكتب بريدك الإلكتروني للتأكيد</label><input id="del-c" type="email" dir="ltr" autocomplete="off"><p class="err" role="alert" id="del-e"></p><p class="row macct-dlg-end"><button type="button" class="btn danger" id="del-go">احذف نهائيًا</button><button type="button" class="btn" id="del-no">إلغاء</button></p>', '<h2>Delete your data?</h2><p>We will delete your account and all its data from the cloud and from this device, and cancel any link with a specialist or parent. This cannot be undone. If you want a copy, download it first.</p><label for="del-c">Type your email to confirm</label><input id="del-c" type="email" dir="ltr" autocomplete="off"><p class="err" role="alert" id="del-e"></p><p class="row macct-dlg-end"><button type="button" class="btn danger" id="del-go">Delete permanently</button><button type="button" class="btn" id="del-no">Cancel</button></p>');
      document.body.appendChild(d);
      var close = function () { if (d.open && d.close) d.close(); d.remove(); };
      $('#del-no', d).addEventListener('click', close); d.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
      $('#del-go', d).addEventListener('click', function () {
        if ($('#del-c', d).value.trim().toLowerCase() !== H.who().email) { $('#del-e', d).textContent = L('الإيميل مش مطابق.', 'البريد غير مطابق.', 'The email does not match.'); return; }
        var g = this; busy(g, true);
        A.deleteMine().then(function (r) { close(); H.toast(r.account ? L('اتمسح حسابك وبياناته', 'حُذف حسابك وبياناته', 'Your account and its data were deleted') : L('اتمسحت بياناتك. الحساب نفسه محتاج دخول جديد علشان يتمسح.', 'حُذفت بياناتك. يحتاج حذف الحساب نفسه إلى دخول جديد.', 'Your data was deleted. Deleting the account itself needs a fresh sign-in.')); H.go('#home'); }, function (e) { busy(g, false); $('#del-e', d).textContent = errOf(e); });
      });
      if (d.showModal) d.showModal(); else d.setAttribute('open', '');
      $('#del-c', d).focus();
    });
  }
  function signOutFlow() {
    var b = $('#a-out'); busy(b, true);
    A.signOut(false).then(function (r) {
      if (r.ok) { H.toast(L('خرجت. بياناتك في حسابك.', 'خرجت. بياناتك في حسابك.', 'Signed out. Your data is in your account.')); H.go('#home'); return; }
      return ask(L('فيه تغييرات لسه مترفعتش', 'توجد تغييرات لم تُرفع بعد', 'Some changes are not uploaded yet'), L('<p>غالبًا النت مقطوع. لو خرجت دلوقتي هنسيب نسخة مقفولة على الجهاز ده، وأول ما تدخل تاني هنا هترتفع. محدش هيشوفها من غير ما يدخل بحسابك.</p>', '<p>على الأرجح انقطع الاتصال. إن خرجت الآن فسنترك نسخة مقفلة على هذا الجهاز تُرفع حين تدخل هنا مرة أخرى، ولن يراها أحد دون الدخول بحسابك.</p>', '<p>The connection is probably down. If you sign out now we will leave a locked copy on this device that uploads when you sign in here again. Nobody can see it without signing in to your account.</p>'), [['wait', L('استنى وجرّب تاني', 'انتظر وحاول مرة أخرى', 'Wait and try again'), 'primary'], ['force', L('اخرج وسيب النسخة المقفولة', 'اخرج واترك النسخة المقفلة', 'Sign out and leave the locked copy')]]).then(function (v) {
        if (v !== 'force') { busy(b, false); return; }
        return A.signOut(true).then(function () { H.toast(L('خرجت', 'خرجت', 'Signed out')); H.go('#home'); });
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
    var bits = []; if (info.projects) bits.push(H.plural(info.projects, L('مشروع واحد', 'مشروع واحد', 'one project'), L('مشروعين', 'مشروعان', '2 projects'), L('مشاريع', 'مشاريع', 'projects'), L('مشروع', 'مشروعًا', 'projects'))); if (info.kids) bits.push(H.plural(info.kids, L('طفل واحد', 'طفل واحد', 'one child'), L('طفلين', 'طفلان', '2 children'), L('أطفال', 'أطفال', 'children'), L('طفل', 'طفلًا', 'children')));
    var body = L('<p>على الجهاز ده فيه بيانات اتعملت من غير حساب', '<p>على هذا الجهاز بيانات أُنشئت دون حساب', '<p>This device has data created without an account') + (bits.length ? ': ' + bits.join(L(' و', ' و', ' and ')) : '') + (info.parts ? L('، وحاجات محفوظة في أقسام المنصة', '، وأشياء محفوظة في أقسام المنصة', ', and items saved in the platform’s sections') : '') + '.</p>' +
      L('<ul class="macct-mig"><li><strong>انقلها لحسابي:</strong> ', '<ul class="macct-mig"><li><strong>انقلها إلى حسابي:</strong> ', '<ul class="macct-mig"><li><strong>Move it to my account:</strong> ') + (info.cloud ? L('هتنضاف لبيانات حسابك. مفيش حاجة في حسابك هتتمسح.', 'ستُضاف إلى بيانات حسابك، ولن يُحذف شيء من حسابك.', 'It will be added to your account’s data. Nothing in your account will be deleted.') : L('هتبقى في حسابك وتتزامن مع أجهزتك.', 'ستصبح في حسابك وتتزامن مع أجهزتك.', 'It will be in your account and sync with your devices.')) + (info.parent ? L(' حساب ولي الأمر بياخد بيانات الأطفال بس؛ أي مشاريع بحثية هتفضل على الجهاز.', ' يأخذ حساب ولي الأمر بيانات الأطفال فقط، وستبقى أي مشاريع بحثية على الجهاز.', ' A parent account takes children’s data only; any research projects stay on this device.') : '') + '</li>' +
      L('<li><strong>افتح حسابي بس:</strong> بيانات الجهاز هتتحفظ جنب على الجهاز ده ومش هتدخل حسابك. تقدر تنقلها بعدين من «حسابي».</li></ul>', '<li><strong>افتح حسابي فقط:</strong> ستُحفظ بيانات الجهاز جانبًا على هذا الجهاز ولن تدخل حسابك، ويمكنك نقلها لاحقًا من «حسابي».</li></ul>', '<li><strong>Just open my account:</strong> this device’s data is set aside on this device and does not enter your account. You can move it later from “My account”.</li></ul>');
    ask(L('بيانات الجهاز ده', 'بيانات هذا الجهاز', 'This device’s data'), body, [['merge', L('انقلها لحسابي', 'انقلها إلى حسابي', 'Move it to my account'), 'primary'], ['cloud', L('افتح حسابي بس', 'افتح حسابي فقط', 'Just open my account')]]).then(cb);
  }

  /* ---------- «أولادي»: link a child to a specialist (parent), or open linked children (specialist) ---------- */
  var SCOPE_SAY = { record: L('بيانات الطفل الأساسية والروايات اللي هتبعتها', 'بيانات الطفل الأساسية والروايات التي سترسلها', 'The child’s basic details and the accounts you send'), activity: L('سجل الأنشطة واللعب', 'سجل الأنشطة واللعب', 'The activity and play record'), progress: L('يبعتلك تقارير التقدّم', 'يرسل إليك تقارير التقدّم', 'Sends you progress reports') };
  function family(m) {
    var w = H.who(); main = m;
    var box = document.createElement('section'); box.className = 'macct-links'; box.id = 'macct-links';
    var old = $('#macct-links', m); if (old) old.remove();
    var kidsEl = $('.kids', m); if (kidsEl) kidsEl.parentNode.insertBefore(box, kidsEl.nextSibling); else m.appendChild(box);
    box.innerHTML = L('<p class="small muted" role="status">بنجيب الربط…</p>', '<p class="small muted" role="status">نجلب الربط…</p>', '<p class="small muted" role="status">Loading links…</p>');
    if (w.role === 'parent') parentLinks(box, w); else specLinks(box, w);
  }
  function fmt(ms) { if (!ms) return '—'; var d = new Date(ms); return H.fmtDate(d.toISOString().slice(0, 10)); }
  function parentLinks(box, w) {
    var kids = H.state().kids || [];
    if (!kids.length) { box.innerHTML = ''; return; }
    Promise.all([A.links.list().catch(function () { return []; }), A.links.codes().catch(function () { return []; })]).then(function (r) {
      var links = r[0], codes = r[1].filter(function (c) { return c.expires > Date.now(); });
      A.links.pushAll().catch(function () {});
      var h = L('<div class="sec"><h2>الربط بالأخصائي</h2></div><p class="small">الكود بيخلّي أخصائي واحد يشوف اللي تختاره عن طفل واحد. الكود بيشتغل مرة واحدة وخلال يومين. تقدر تلغي الربط في أي وقت.</p>', '<div class="sec"><h2>الربط بالأخصائي</h2></div><p class="small">يتيح الرمز لأخصائي واحد أن يرى ما تختاره عن طفل واحد. يعمل الرمز مرة واحدة وخلال يومين، ويمكنك إلغاء الربط في أي وقت.</p>', '<div class="sec"><h2>Link with a specialist</h2></div><p class="small">A code lets one specialist see what you choose about one child. It works once, within two days. You can cancel the link at any time.</p>');
      h += kids.map(function (k) {
        var ls = links.filter(function (l) { return l.childId === k.id; }), cs = codes.filter(function (c) { return c.childId === k.id; });
        return '<article class="macct-kidlink card" data-kid="' + esc(k.id) + '"><h3>' + esc(k.child) + '</h3>' +
          (ls.length ? '<ul class="macct-ll">' + ls.map(function (l) { return '<li><span>' + (l.status === 'active' ? '<b class="macct-ok">' + ic('check') + L('مربوط بأخصائي</b>', 'مرتبط بأخصائي</b>', 'Linked to a specialist</b>') : L('<b class="muted">الربط اتلغى</b>', '<b class="muted">أُلغي الربط</b>', '<b class="muted">Link cancelled</b>')) + L(' · من ', ' — منذ ', ' — since ') + fmt(l.createdAt && l.createdAt.toMillis ? l.createdAt.toMillis() : 0) + '</span>' + (l.status === 'active' ? '<button class="btn danger" type="button" data-revoke="' + esc(l.id) + L('">الغي الربط</button>', '">ألغِ الربط</button>', '">Cancel the link</button>') : '') + '<div class="macct-reps" data-reps="' + esc(l.id) + '"></div></li>'; }).join('') + '</ul>' : '') +
          (cs.length ? cs.map(function (c) { return L('<p class="macct-code"><span>كود مستني الأخصائي:</span> <bdi dir="ltr" class="num">', '<p class="macct-code"><span>رمز ينتظر الأخصائي:</span> <bdi dir="ltr" class="num">', '<p class="macct-code"><span>Code waiting for the specialist:</span> <bdi dir="ltr" class="num">') + esc(c.id) + L('</bdi> <span class="small muted">لحد ', '</bdi> <span class="small muted">حتى ', '</bdi> <span class="small muted">until ') + fmt(c.expires) + '</span> <button class="btn" type="button" data-drop="' + esc(c.id) + L('">الغيه</button></p>', '">ألغِه</button></p>', '">Cancel it</button></p>'); }).join('') : '') +
          (w.verified ? L('<details class="macct-mk"><summary>اعمل كود ربط لـ ', '<details class="macct-mk"><summary>أنشئ رمز ربط لـ ', '<details class="macct-mk"><summary>Create a link code for ') + esc(first(k.child)) + L('</summary><fieldset><legend>الأخصائي هيشوف إيه؟</legend>', '</summary><fieldset><legend>ماذا سيرى الأخصائي؟</legend>', '</summary><fieldset><legend>What will the specialist see?</legend>') + ['record', 'activity', 'progress'].map(function (s) { return '<label class="check"><input type="checkbox" name="sc-' + esc(k.id) + '" value="' + s + '" checked><span>' + SCOPE_SAY[s] + '</span></label>'; }).join('') + '</fieldset><p class="row"><button class="btn primary" type="button" data-mk="' + esc(k.id) + L('">اعمل الكود</button></p><div class="macct-newcode" aria-live="polite"></div></details>', '">أنشئ الرمز</button></p><div class="macct-newcode" aria-live="polite"></div></details>', '">Create the code</button></p><div class="macct-newcode" aria-live="polite"></div></details>') : L('<p class="small">علشان تعمل كود ربط، أكّد إيميلك الأول من <a href="#account">حسابي</a>.</p>', '<p class="small">لإنشاء رمز ربط، أكّد بريدك الإلكتروني أولًا من <a href="#account">حسابي</a>.</p>', '<p class="small">To create a link code, confirm your email first in <a href="#account">My account</a>.</p>')) + '</article>';
      }).join('');
      box.innerHTML = h;
      links.forEach(function (l) { var el = $('[data-reps="' + l.id + '"]', box); if (!el) return; A.links.reports(l.id).then(function (rs) { if (!rs.length) return; el.innerHTML = L('<h4>تقارير من الأخصائي</h4>', '<h4>تقارير من الأخصائي</h4>', '<h4>Reports from the specialist</h4>') + rs.map(function (x) { return '<article class="macct-rep"><p class="small muted">' + fmt(x.at) + '</p>' + reportHtml(x.title, x.text) + '</article>'; }).join(''); }, function () {}); });
      $$('[data-mk]', box).forEach(function (b) { b.addEventListener('click', function () {
        var kid = kids.filter(function (k) { return k.id === b.getAttribute('data-mk'); })[0], sc = $$('input[name="sc-' + kid.id + '"]:checked', box).map(function (i) { return i.value; });
        if (!sc.length) { H.toast(L('اختار حاجة واحدة على الأقل', 'اختر شيئًا واحدًا على الأقل', 'Choose at least one item')); return; }
        busy(b, true);
        A.links.makeCode(kid, sc).then(function (r) { var out = b.closest('details').querySelector('.macct-newcode'); out.innerHTML = L('<p>ابعت الكود ده للأخصائي:</p><p class="macct-big num" dir="ltr">', '<p>أرسل هذا الرمز إلى الأخصائي:</p><p class="macct-big num" dir="ltr">', '<p>Send this code to the specialist:</p><p class="macct-big num" dir="ltr">') + esc(r.code.slice(0, 5) + ' ' + r.code.slice(5)) + L('</p><p class="small muted">بيشتغل مرة واحدة لحد ', '</p><p class="small muted">يعمل مرة واحدة حتى ', '</p><p class="small muted">Works once, until ') + fmt(r.expires) + '.</p><p class="row"><button class="btn" type="button" data-copy="' + esc(r.code) + L('">انسخ الكود</button></p>', '">انسخ الرمز</button></p>', '">Copy the code</button></p>'); busy(b, false); bindCopy(out); }, function (e) { busy(b, false); H.toast(errOf(e)); });
      }); });
      $$('[data-revoke]', box).forEach(function (b) { b.addEventListener('click', function () { ask(L('تلغي الربط؟', 'هل تلغي الربط؟', 'Cancel the link?'), L('<p>الأخصائي مش هيقدر يشوف بيانات الطفل ولا أنشطته تاني، ومش هيقدر يبعت تقارير جديدة. التقارير اللي وصلتك هتفضل عندك.</p>', '<p>لن يستطيع الأخصائي رؤية بيانات الطفل ولا أنشطته بعد ذلك، ولن يستطيع إرسال تقارير جديدة. وتبقى التقارير التي وصلتك لديك.</p>', '<p>The specialist will no longer see the child’s data or activities, and cannot send new reports. Reports you already received stay with you.</p>'), [['yes', L('الغي الربط', 'ألغِ الربط', 'Cancel the link'), 'danger'], ['no', L('رجوع', 'رجوع', 'Back')]]).then(function (v) { if (v !== 'yes') return; A.links.revoke(b.getAttribute('data-revoke')).then(function () { H.toast(L('اتلغى الربط', 'أُلغي الربط', 'Link cancelled')); family(main); }, function (e) { H.toast(errOf(e)); }); }); }); });
      $$('[data-drop]', box).forEach(function (b) { b.addEventListener('click', function () { A.links.dropCode(b.getAttribute('data-drop')).then(function () { family(main); }, function (e) { H.toast(errOf(e)); }); }); });
    });
  }
  function bindCopy(root) { $$('[data-copy]', root).forEach(function (b) { b.addEventListener('click', function () { var t = b.getAttribute('data-copy'); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { H.toast(L('اتنسخ', 'نُسخ', 'Copied')); }, function () { H.toast(t); }); else H.toast(t); }); }); }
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
      var h = L('<div class="sec"><h2>أطفال مربوطين بحسابات أولياء أمورهم</h2></div>', '<div class="sec"><h2>أطفال مرتبطون بحسابات أولياء أمورهم</h2></div>', '<div class="sec"><h2>Children linked to their parents’ accounts</h2></div>') +
        (w.verified ? L('<form class="card form macct-redeem" id="macct-redeem" novalidate><label for="lk-code">عندك كود ربط من ولي أمر؟</label><div class="row"><input id="lk-code" dir="ltr" autocomplete="off" spellcheck="false" placeholder="ABCDE 23456" maxlength="14"><button class="btn primary" type="submit">اربط</button></div><p class="err" role="alert" id="lk-err"></p></form>', '<form class="card form macct-redeem" id="macct-redeem" novalidate><label for="lk-code">لديك رمز ربط من ولي أمر؟</label><div class="row"><input id="lk-code" dir="ltr" autocomplete="off" spellcheck="false" placeholder="ABCDE 23456" maxlength="14"><button class="btn primary" type="submit">اربط</button></div><p class="err" role="alert" id="lk-err"></p></form>', '<form class="card form macct-redeem" id="macct-redeem" novalidate><label for="lk-code">Have a link code from a parent?</label><div class="row"><input id="lk-code" dir="ltr" autocomplete="off" spellcheck="false" placeholder="ABCDE 23456" maxlength="14"><button class="btn primary" type="submit">Link</button></div><p class="err" role="alert" id="lk-err"></p></form>') : L('<p class="small">علشان تستخدم كود ربط، أكّد إيميلك الأول من <a href="#account">حسابي</a>.</p>', '<p class="small">لاستخدام رمز ربط، أكّد بريدك الإلكتروني أولًا من <a href="#account">حسابي</a>.</p>', '<p class="small">To use a link code, confirm your email first in <a href="#account">My account</a>.</p>'));
      h += act.length ? '<ul class="macct-kids">' + act.map(function (l) { return '<li class="card" data-link="' + esc(l.id) + '"><div class="macct-kid-h"><h3>' + esc(l.child) + L('</h3><span class="small muted">مربوط من ', '</h3><span class="small muted">مرتبط منذ ', '</h3><span class="small muted">Linked since ') + fmt(l.createdAt && l.createdAt.toMillis ? l.createdAt.toMillis() : 0) + L(' · يشمل: ', ' — يشمل: ', ' — includes: ') + l.scopes.map(function (s) { return { record: L('البيانات', 'البيانات', 'details'), activity: L('الأنشطة', 'الأنشطة', 'activities'), progress: L('التقارير', 'التقارير', 'reports') }[s]; }).join(L('، ', '، ', ', ')) + '</span></div><p class="row"><button class="btn" type="button" data-open="' + esc(l.id) + L('" aria-expanded="false">اعرض السجل والأنشطة</button><button class="btn danger" type="button" data-revoke="', '" aria-expanded="false">اعرض السجل والأنشطة</button><button class="btn danger" type="button" data-revoke="', '" aria-expanded="false">Show record and activities</button><button class="btn danger" type="button" data-revoke="') + esc(l.id) + L('">الغي الربط</button></p><div class="macct-child" hidden></div></li>', '">ألغِ الربط</button></p><div class="macct-child" hidden></div></li>', '">Cancel the link</button></p><div class="macct-child" hidden></div></li>'); }).join('') + '</ul>' : L('<p class="small muted">لسه مفيش أطفال مربوطين.</p>', '<p class="small muted">لا يوجد أطفال مرتبطون بعد.</p>', '<p class="small muted">No linked children yet.</p>');
      if (old.length) h += L('<p class="small muted">روابط اتلغت: <span class="num">', '<p class="small muted">روابط أُلغيت: <span class="num">', '<p class="small muted">Cancelled links: <span class="num">') + old.length + '</span></p>';
      box.innerHTML = h;
      var f = $('#macct-redeem', box);
      if (f) f.addEventListener('submit', function (e) {
        e.preventDefault(); var b = $('[type=submit]', f); busy(b, true);
        A.links.redeem($('#lk-code', f).value).then(function (r) { H.toast(L('اتربطت بـ ', 'ارتبطت بـ ', 'Linked with ') + r.child); family(main); }, function (e2) { busy(b, false); $('#lk-err', f).textContent = e2 && e2.code === 'bad-code' ? L('الكود غلط أو اتستخدم قبل كده.', 'الرمز خاطئ أو استُخدم من قبل.', 'The code is wrong or already used.') : e2 && e2.code === 'expired-code' ? L('الكود انتهى. اطلب من ولي الأمر كود جديد.', 'انتهت صلاحية الرمز. اطلب من ولي الأمر رمزًا جديدًا.', 'The code has expired. Ask the parent for a new one.') : errOf(e2); });
      });
      $$('[data-open]', box).forEach(function (b) { b.addEventListener('click', function () {
        var li = b.closest('li'), pane = $('.macct-child', li), open = pane.hidden;
        pane.hidden = !open; b.setAttribute('aria-expanded', String(open)); if (!open) return;
        pane.innerHTML = L('<p class="small muted" role="status">بنجيب البيانات…</p>', '<p class="small muted" role="status">نجلب البيانات…</p>', '<p class="small muted" role="status">Loading data…</p>');
        A.links.child(b.getAttribute('data-open')).then(function (d) { pane.innerHTML = childView(d); }, function (e) { pane.innerHTML = '<p class="err">' + esc(errOf(e)) + '</p>'; });
      }); });
      $$('[data-revoke]', box).forEach(function (b) { b.addEventListener('click', function () { ask(L('تلغي الربط؟', 'هل تلغي الربط؟', 'Cancel the link?'), L('<p>مش هتقدر تشوف بيانات الطفل ولا أنشطته تاني، ومش هتقدر تبعت تقارير جديدة لولي الأمر.</p>', '<p>لن تستطيع رؤية بيانات الطفل ولا أنشطته بعد ذلك، ولن تستطيع إرسال تقارير جديدة لولي الأمر.</p>', '<p>You will no longer see the child’s data or activities, and cannot send new reports to the parent.</p>'), [['yes', L('الغي الربط', 'ألغِ الربط', 'Cancel the link'), 'danger'], ['no', L('رجوع', 'رجوع', 'Back')]]).then(function (v) { if (v !== 'yes') return; A.links.revoke(b.getAttribute('data-revoke')).then(function () { H.toast(L('اتلغى الربط', 'أُلغي الربط', 'Link cancelled')); family(main); }, function (e) { H.toast(errOf(e)); }); }); }); });
    }, function (e) { box.innerHTML = '<p class="err">' + esc(errOf(e)) + '</p>'; });
  }
  var ACT_NAMES = { stars: L('النجوم المختفية', 'النجوم المختفية', 'Hidden stars'), gng: L('استنى وانطلق', 'انتظر وانطلق', 'Wait and go'), pattern: L('كمّل النمط', 'أكمل النمط', 'Finish the pattern'), flip: L('القاعدة اتقلبت', 'انقلبت القاعدة', 'The rule flipped'), tower: L('البرج', 'البرج', 'The tower') };
  function childView(d) {
    var r = d.record, a = d.activity, h = '';
    if (r && r.child) h += L('<dl class="macct-dl"><dt>الاسم الأول</dt><dd>', '<dl class="macct-dl"><dt>الاسم الأول</dt><dd>', '<dl class="macct-dl"><dt>First name</dt><dd>') + esc(r.child.name) + L('</dd><dt>السن</dt><dd class="num">', '</dd><dt>العمر</dt><dd class="num">', '</dd><dt>Age</dt><dd class="num">') + esc(r.child.age) + L('</dd><dt>الصف</dt><dd>', '</dd><dt>الصف</dt><dd>', '</dd><dt>Grade</dt><dd>') + esc(r.child.grade) + L('</dd><dt>موافقة ولي الأمر</dt><dd>', '</dd><dt>موافقة ولي الأمر</dt><dd>', '</dd><dt>Parent’s consent</dt><dd>') + H.fmtDate(r.child.consent) + L('</dd><dt>روايات ولي الأمر</dt><dd class="num">', '</dd><dt>روايات ولي الأمر</dt><dd class="num">', '</dd><dt>Parent’s accounts</dt><dd class="num">') + ((r.accounts || []).length) + '</dd></dl>' + ((r.accounts || []).length ? L('<p class="small"><a href="#cases">افتح محاكي الحالات</a> واستورد الروايات من «من الحسابات المربوطة».</p>', '<p class="small"><a href="#cases">افتح محاكي الحالات</a> واستورد الروايات من «من الحسابات المرتبطة».</p>', '<p class="small"><a href="#cases">Open the case workbench</a> and import the accounts from “From linked accounts”.</p>') : '');
    else h += L('<p class="small muted">بيانات الطفل لسه موصلتش. بتوصل لوحدها أول ما ولي الأمر يفتح المنصة.</p>', '<p class="small muted">لم تصل بيانات الطفل بعد، وتصل تلقائيًا حين يفتح ولي الأمر المنصة.</p>', '<p class="small muted">The child’s data has not arrived yet. It arrives on its own when the parent opens the platform.</p>');
    var log = a && Array.isArray(a.log) ? a.log : null;
    if (log && log.length) {
      var names = window.HubKids && window.HubKids.ACTS ? window.HubKids.ACTS : null;
      h += L('<table class="macct-act"><caption>آخر ', '<table class="macct-act"><caption>آخر ', '<table class="macct-act"><caption>Last ') + Math.min(log.length, 20) + L(' جلسات (من ', ' جلسات (من ', ' sessions (of ') + log.length + L(')</caption><thead><tr><th>التاريخ</th><th>النشاط</th><th>كملت</th><th>الصعوبة</th><th>المحاولات</th><th>الأخطاء</th></tr></thead><tbody>', ')</caption><thead><tr><th>التاريخ</th><th>النشاط</th><th>اكتملت</th><th>الصعوبة</th><th>المحاولات</th><th>الأخطاء</th></tr></thead><tbody>', ')</caption><thead><tr><th>Date</th><th>Activity</th><th>Finished</th><th>Difficulty</th><th>Trials</th><th>Errors</th></tr></thead><tbody>') + log.slice(-20).reverse().map(function (s) {
        return '<tr><td>' + H.fmtDate(s.d) + '</td><td>' + esc(names && names[s.a] ? names[s.a].name : ACT_NAMES[s.a] || s.a) + '</td><td>' + (s.done ? L('آه', 'نعم', 'Yes') : L('لأ', 'لا', 'No')) + '</td><td class="num">' + esc(s.lvl) + '</td><td class="num">' + esc(s.n) + '</td><td class="num">' + esc(s.err) + '</td></tr>';
      }).join('') + L('</tbody></table><p class="small muted">أرقام وصفية من لعب على جهاز شخصي. مش اختبار ولا تشخيص.</p>', '</tbody></table><p class="small muted">أرقام وصفية من لعب على جهاز شخصي، وليست اختبارًا ولا تشخيصًا.</p>', '</tbody></table><p class="small muted">Descriptive numbers from play on a personal device. Not a test or a diagnosis.</p>');
    } else if (a) h += L('<p class="small muted">لسه مفيش جلسات لعب.</p>', '<p class="small muted">لا توجد جلسات لعب بعد.</p>', '<p class="small muted">No play sessions yet.</p>');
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
      if (!ls.length) { ask(L('مفيش ولي أمر مربوط', 'لا يوجد ولي أمر مرتبط', 'No parent linked'), L('<p>علشان تبعت التقرير على حساب ولي الأمر، لازم ولي الأمر يربط طفله بحسابك بكود من صفحة «أولادي» عنده، ويسمح بالتقارير.</p>', '<p>لإرسال التقرير إلى حساب ولي الأمر، يلزم أن يربط ولي الأمر طفله بحسابك برمز من صفحة «أطفالي» لديه، وأن يسمح بالتقارير.</p>', '<p>To send the report to the parent’s account, the parent must link their child to your account with a code from their “My children” page, and allow reports.</p>'), [['ok', L('تمام', 'حسنًا', 'OK'), 'primary']]); return; }
      var text = toText(node);
      ask(L('ابعت التقرير لولي الأمر', 'أرسل التقرير إلى ولي الأمر', 'Send the report to the parent'), L('<p>هيوصل التقرير اللي قدامك بس، كنص. مش هيوصل أي فرضيات ولا ملاحظات ولا روايات.</p><label for="sh-to">لمين؟</label><select id="sh-to">', '<p>سيصل التقرير الذي أمامك فقط، نصًّا. ولن تصل أي فروض ولا ملاحظات ولا روايات.</p><label for="sh-to">إلى من؟</label><select id="sh-to">', '<p>Only the report in front of you will be sent, as text. No hypotheses, notes or accounts are sent.</p><label for="sh-to">To whom?</label><select id="sh-to">') + ls.map(function (l) { return '<option value="' + esc(l.id) + '">' + esc(l.child) + '</option>'; }).join('') + '</select><pre class="macct-pre">' + esc(text.slice(0, 1200)) + (text.length > 1200 ? '…' : '') + '</pre>', [['send', L('ابعت', 'أرسل', 'Send'), 'primary'], ['no', L('إلغاء', 'إلغاء', 'Cancel')]]).then(function (v) {
        if (v !== 'send') return;
        var id = (ask.last || {})['sh-to'] || ls[0].id;
        A.links.share(id, defaultTitle, text).then(function () { H.toast(L('اتبعت التقرير لولي الأمر', 'أُرسل التقرير إلى ولي الأمر', 'Report sent to the parent')); }, function (e) { H.toast(errOf(e)); });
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
    if (a === 'welcome' && H.who().signedIn) return done(H.who().verified ? L('حسابك جاهز.', 'حسابك جاهز.', 'Your account is ready.') : L('اتعمل حسابك. بعتنالك رسالة تأكيد على إيميلك: افتحها علشان تقدر تربط أطفال بالأخصائي.', 'أُنشئ حسابك. أرسلنا إليك رسالة تأكيد على بريدك الإلكتروني: افتحها لتتمكن من ربط أطفال بالأخصائي.', 'Your account is ready. We sent a confirmation message to your email: open it so you can link children with a specialist.'));
    vAccount();
  }
  var API = { migrate: migrate, family: family, sendNarrative: sendNarrative, pullNarratives: pullNarratives, shareReport: shareReport, reportHtml: reportHtml, CONSENT: CONSENT, COMMON: COMMON, DECLARE: DECLARE, lastDownload: null };
  window.HubAccountUI = API;
  H.register('account', function (m) { main = m; copy(); route(); if (sessionStorage.getItem('hub-join') && H.who().signedIn) finishGoogle(); });
})();
