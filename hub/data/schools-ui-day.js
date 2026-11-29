/* «أوسوم للمدارس والجامعات»: the day. Today's board (absences with a type only, every uncovered period with
   ranked substitutes and their reasons, confirm or record "uncovered" honestly, slips, copy text, an optional
   WhatsApp link assembled on tap, meetings, the fairness panel, a display mode for a staff-room screen); the duties
   roster with "fill fairly"; and the live leadership board, layer 1 only: derived from the published timetable,
   duties, absences, cover and meetings, «حسب الجدول والإشراف والغياب المسجّل، وليس تتبعًا». No location tracking:
   "where is X now" (layer 2) stays off in this phase. */
(function () {
  'use strict';
  var X = window.HubSchools, H = X.H, esc = H.esc, $ = H.$, $$ = H.$$, ic = H.ic, t = X.t, tt = X.tt, n = X.n, SB = window.HubSchoolsSubs, IM = window.HubSchoolsImport, CO = window.HubSchoolsCountries;
  var S = {
    'td.h': ['اليوم', 'النهارده', 'Today'], 'td.lead': ['الغياب والاحتياطي والإشراف والاجتماعات · {d}', '', 'Absences, cover, duties and meetings · {d}'],
    'td.prev': ['اليوم السابق', 'اليوم اللي قبله', 'Previous day'], 'td.next': ['اليوم التالي', 'اليوم اللي بعده', 'Next day'], 'td.today': ['اليوم', 'النهارده', 'Today'],
    'td.off': ['ليس يوم دراسة: {w}', 'مش يوم دراسة: {w}', 'Not a school day: {w}'], 'td.weekend': ['عطلة نهاية الأسبوع', 'إجازة آخر الأسبوع', 'weekend'], 'td.holiday': ['إجازة أو إغلاق', 'إجازة أو قفل', 'holiday or closure'],
    'td.notpub': ['لا جدول منشور بعد: الاحتياطي واللوحة الحية تحتاجه.', 'لسه مفيش جدول منشور: الاحتياطي واللوحة الحية محتاجينه.', 'No published timetable yet: cover and the live board need one.'],
    'td.profile': ['جدول الجرس اليوم', '', 'Bell profile today'],
    'abs.h': ['الغياب اليوم', 'الغياب النهارده', 'Absent today'], 'abs.add': ['سجّل غيابًا', 'سجّل غياب', 'Record an absence'], 'abs.who': ['الموظف', '', 'Staff member'], 'abs.allday': ['اليوم كله', '', 'The whole day'],
    'abs.periods': ['حصص بعينها (تأخر أو انصراف مبكر)', 'حصص معيّنة (تأخير أو مشي بدري)', 'Some periods (late arrival or early leave)'], 'abs.type': ['النوع (يراه المدير والوكيل فقط)', 'النوع (بيشوفه المدير والوكيل بس)', 'Type (seen by the principal and deputy only)'],
    'abs.leave': ['إجازة', '', 'Leave'], 'abs.sick': ['مرضي', '', 'Sick'], 'abs.mission': ['مأمورية', '', 'Official mission'], 'abs.training': ['تدريب', '', 'Training'], 'abs.other': ['أخرى', 'حاجة تانية', 'Other'],
    'abs.none': ['لا غياب مسجّل اليوم.', 'مفيش غياب متسجّل النهارده.', 'No absence recorded today.'], 'abs.whole': ['اليوم كله', '', 'whole day'], 'abs.some': ['الحصص {p}', '', 'periods {p}'],
    'abs.nodetail': ['لا يُكتب سبب طبي ولا تفاصيل؛ النوع فقط.', 'مفيش سبب طبي ولا تفاصيل؛ النوع بس.', 'No medical reason or details are written; the type only.'],
    'gp.h': ['حصص تحتاج تغطية', 'حصص محتاجة تغطية', 'Periods to cover'], 'gp.none': ['كل الحصص مغطاة.', 'كل الحصص متغطية.', 'Every period is covered.'], 'gp.open': ['{n} حصة بلا تغطية', '', '{n} uncovered'],
    'gp.line': ['{p} · {c} · {s} · بدل {t}', '', '{p} · {c} · {s} · for {t}'], 'gp.confirm': ['اعتمد', '', 'Confirm'], 'gp.anyone': ['أو اختر أي شخص فاضٍ', 'أو اختار أي حد فاضي', 'Or pick anyone free'],
    'gp.nocand': ['لا يوجد معلّم فاضٍ يناسب هذه الحصة.', 'مفيش مدرس فاضي ينفع للحصة دي.', 'No free teacher fits this period.'],
    'gp.opts': ['خيارات المدرسة: دمج مع فصل موازٍ إن كان مسموحًا، أو موظف غير مدرّس للإشراف، أو قائمة «نظام الحصة»، أو تسجيلها «بلا تغطية» بصدق.', 'خيارات المدرسة: دمج مع فصل موازي لو مسموح، أو موظف مش مدرس للإشراف، أو قايمة «نظام الحصة»، أو تتسجل «من غير تغطية» بصراحة.', 'The school’s options: merge with a parallel class if allowed, a non-teaching staff member to supervise, the hourly-teacher list («نظام الحصة»), or record it honestly as uncovered.'],
    'gp.uncovered': ['سجّلها بلا تغطية', 'سجّلها من غير تغطية', 'Record as uncovered'], 'gp.covered': ['يغطّيها {t}', 'بيغطّيها {t}', 'Covered by {t}'], 'gp.unc': ['بلا تغطية', 'من غير تغطية', 'Uncovered'], 'gp.undo': ['ألغِ', 'الغي', 'Cancel'],
    'chip.same': ['نفس المادة لهذا الصف', 'نفس المادة للصف ده', 'Same subject for this grade'], 'chip.subject': ['نفس المادة', '', 'Same subject'], 'chip.knows': ['يعرف الفصل', '', 'Knows the class'],
    'chip.ledger': ['احتياطي {n} هذا العام · {r} لكل 10 حصص (المتوسط {a})', 'احتياطي {n} السنة دي · {r} لكل ١٠ حصص (المتوسط {a})', '{n} covers this year · {r} per 10 periods (average {a})'],
    'chip.today': ['{n} حصص اليوم', '{n} حصص النهارده', '{n} periods today'], 'chip.free': ['فاضٍ هذه الحصة', 'فاضي الحصة دي', 'Free this period'], 'chip.freeNext': ['فاضٍ هذه الحصة والتالية', 'فاضي الحصة دي واللي بعدها', 'Free this period and the next'], 'chip.run': ['{n} حصص متتالية', '{n} حصص ورا بعض', '{n} periods in a row'],
    'sb.h': ['التغطية المعتمدة', 'التغطية المعتمدة', 'Confirmed cover'], 'sb.slip': ['قسيمة', '', 'Slip'], 'sb.slips': ['اطبع كل القسائم', '', 'Print all slips'], 'sb.copy': ['انسخ النص', '', 'Copy text'], 'sb.wa': ['واتساب', '', 'WhatsApp'],
    'sb.text': ['{t}: احتياطي {p}، الفصل {c}، مادة {s}، بدل {a}. {d}', '{t}: احتياطي {p}، فصل {c}، مادة {s}، بدل {a}. {d}', '{t}: cover {p}, class {c}, {s}, for {a}. {d}'],
    'mt.h': ['الاجتماعات والمناسبات', '', 'Meetings and events'], 'mt.title': ['العنوان', '', 'Title'], 'mt.from': ['من الحصة', '', 'From period'], 'mt.to': ['إلى الحصة', 'لحد الحصة', 'To period'], 'mt.place': ['المكان', '', 'Place'], 'mt.who': ['من يحضر', 'مين حاضر', 'Who attends'], 'mt.add': ['أضف اجتماعًا', 'ضيف اجتماع', 'Add a meeting'], 'mt.none': ['لا اجتماعات اليوم.', 'مفيش اجتماعات النهارده.', 'No meetings today.'],
    'fr.h': ['سجل العدالة في الاحتياطي', '', 'Cover fairness ledger'], 'fr.lead': ['حصص الاحتياطي لكل معلّم هذا العام، لكل 10 حصص من نصابه.', 'حصص الاحتياطي لكل مدرس السنة دي، لكل ١٠ حصص من نصابه.', 'Cover periods per teacher this year, per 10 periods of their load.'],
    'fr.cov': ['احتياطي', '', 'Covers'], 'fr.load': ['النصاب', '', 'Load'], 'fr.rate': ['لكل 10', '', 'Per 10'], 'fr.median': ['الوسيط {m} · الفرق بين الأعلى والأدنى {s}', 'الوسيط {m} · الفرق بين الأعلى والأقل {s}', 'Median {m} · spread {s}'],
    'fr.heavy': ['{t} يحمل أكثر من ضعف الوسيط.', '{t} شايل أكتر من ضعف الوسيط.', '{t} carries more than twice the median.'], 'fr.none': ['لا احتياطي مسجّل بعد.', 'لسه مفيش احتياطي متسجّل.', 'No cover recorded yet.'],
    'td.display': ['وضع الشاشة', '', 'Display mode'], 'td.print': ['اطبع ورقة اليوم', 'اطبع ورقة النهارده', 'Print today’s sheet'], 'td.absentList': ['الغائبون', 'الغايبين', 'Absent'],
    'du.h': ['الإشراف والمناوبات', '', 'Duties'], 'du.lead': ['الإشراف موزّع بعدل: الأقل إشرافًا بالنسبة لحصصه الفارغة أولًا، ولا إشراف أثناء حصة المعلّم.', 'الإشراف متوزّع بالعدل: الأقل إشراف بالنسبة لحصصه الفاضية الأول، ومفيش إشراف وقت حصة المدرس.', 'Duties are shared fairly: fewest duties per free period first, never during the teacher’s own lesson.'],
    'du.kind': ['النوع', '', 'Kind'], 'du.place': ['المكان', '', 'Place'], 'du.when': ['الوقت', '', 'When'], 'du.days': ['الأيام', '', 'Days'], 'du.who': ['المسؤول', '', 'Assigned'],
    'du.gate': ['البوابة', '', 'Gate'], 'du.break': ['الفسحة', '', 'Break'], 'du.assembly': ['الطابور', '', 'Assembly'], 'du.bus': ['الحافلات', 'الأتوبيسات', 'Buses'], 'du.exam': ['المراقبة في الامتحان', '', 'Exam invigilation'], 'du.other': ['أخرى', '', 'Other'],
    'du.before': ['قبل الحصة الأولى', '', 'Before the first period'], 'du.after': ['فسحة بعد الحصة {p}', '', 'Break after period {p}'], 'du.during': ['أثناء الحصة {p}', '', 'During period {p}'],
    'du.add': ['أضف إشرافًا', 'ضيف إشراف', 'Add a duty'], 'du.fill': ['وزّع بعدل', 'وزّع بالعدل', 'Fill fairly'], 'du.fillAll': ['أعد التوزيع كله', 'وزّع الكل من الأول', 'Redo every assignment'], 'du.filled': ['وُزّع {n} إشرافًا', 'اتوزّع {n} إشراف', '{n} duties assigned'],
    'du.none': ['لا إشراف بعد.', 'لسه مفيش إشراف.', 'No duties yet.'], 'du.count': ['إشرافات كل معلّم', 'إشرافات كل مدرس', 'Duties per teacher'], 'du.print': ['اطبع قائمة الإشراف', '', 'Print the duty list'],
    'bd.h': ['اللوحة الحية', '', 'Live board'], 'bd.lead': ['حسب الجدول والإشراف والغياب المسجّل، وليس تتبعًا.', 'حسب الجدول والإشراف والغياب المتسجّل، مش تتبّع.', 'From the timetable, duties and recorded absences; not tracking.'],
    'bd.now': ['الآن', 'دلوقتي', 'Now'], 'bd.nextp': ['الحصة التالية', 'الحصة الجاية', 'Next period'], 'bd.at': ['الحصة {p}', '', 'Period {p}'], 'bd.before': ['قبل بداية اليوم', 'قبل ما اليوم يبدأ', 'Before the day starts'], 'bd.after': ['انتهى اليوم الدراسي', 'اليوم الدراسي خلص', 'The school day is over'], 'bd.break': ['فسحة', '', 'Break'],
    'bd.teaching': ['يدرّس', 'بيدرّس', 'Teaching'], 'bd.sub': ['احتياطي', '', 'Covering'], 'bd.duty': ['إشراف', '', 'On duty'], 'bd.meeting': ['اجتماع', '', 'In a meeting'], 'bd.free': ['فاضٍ', 'فاضي', 'Free'], 'bd.absent': ['غائب', 'غايب', 'Absent'], 'bd.off': ['ليس في جدول اليوم', 'مش في جدول النهارده', 'Not scheduled today'], 'bd.gaps': ['بلا تغطية', 'من غير تغطية', 'Uncovered'],
    'bd.l.teaching': ['{s} {c}{r}، حتى {u}', '{s} {c}{r}، لحد {u}', '{s} {c}{r}, until {u}'], 'bd.l.sub': ['احتياطي {c} بدل {a}', '', 'Covering {c} for {a}'], 'bd.l.duty': ['{k}، {p}', '', '{k}, {p}'], 'bd.l.meeting': ['{t}، {p}', '', '{t}, {p}'],
    'bd.l.free': ['فاضٍ الحصة دي', 'فاضي الحصة دي', 'Free this period'], 'bd.l.freeNext': ['فاضٍ الحصة دي والجاية', 'فاضي الحصة دي والجاية', 'Free this period and the next'], 'bd.l.absent': ['غائب اليوم، يغطّيه: {c}', 'غايب النهارده، بيغطّيه: {c}', 'Absent today, covered by: {c}'], 'bd.l.absentNone': ['غائب اليوم', 'غايب النهارده', 'Absent today'],
    'bd.uncov': ['حصة غير مغطاة', '', 'an uncovered period'], 'bd.strip': ['الحصص غير المغطاة اليوم حسب الحصة', 'الحصص اللي مش متغطية النهارده حسب الحصة', 'Uncovered periods today, by period'],
    'bd.until': ['حتى', 'لحد', 'until'], 'bd.search': ['ابحث عن شخص', 'دوّر على حد', 'Search a person'], 'bd.timeline': ['يوم {t}', '', '{t}’s day'], 'bd.classes': ['أين الفصول الآن', 'الفصول فين دلوقتي', 'Where the classes are now'], 'bd.rooms': ['الأماكن', '', 'Rooms'],
    'bd.propose': ['اقترحه لحصة', 'اقترحه لحصة', 'Propose for a gap'], 'bd.refresh': ['يتحدّث كل دقيقة', 'بيتحدّث كل دقيقة', 'Refreshes every minute'], 'bd.exit': ['اخرج من وضع الشاشة', '', 'Leave display mode'], 'bd.l2': ['«أين فلان الآن» (بموافقة كل شخص) غير مفعّلة في هذه المرحلة.', '«فلان فين دلوقتي» (بموافقة كل شخص) مش متفعّلة في المرحلة دي.', '“Where is X now” (with each person’s consent) is not switched on in this phase.']
  };
  (function () { var T2 = {}; for (var k in S) T2['sc.' + k] = S[k]; H.i18n.add(T2); })();
  var ABS = ['leave', 'sick', 'mission', 'training', 'other'], DUTY = ['gate', 'break', 'assembly', 'bus', 'exam', 'other'];
  function I() { return X.inst(); }
  function short(id) { return X.staffShort ? X.staffShort(id) : X.staffName(id); }

  /* ---------- the context the engines read for a date ---------- */
  function dayRec(date) { return X.clone(X.byId('days', date)) || { id: date, abs: [], subs: [], meetings: [] }; }
  function dayIdx(date) { return X.days().indexOf(X.weekdayOf(date)); }
  function termStart() { return (I().year && I().year.start) || X.today().slice(0, 4) + '-01-01'; }
  function weekStart(date) { var d = date; for (var i = 0; i < 7; i++) { var p = X.addDays(d, -1); if (X.days().indexOf(X.weekdayOf(p)) < 0 && X.days().indexOf(X.weekdayOf(d)) > -1) break; d = p; } return d; }
  function ctxFor(date) {
    var v = X.published(), d = dayIdx(date), rec = X.byId('days', date) || { abs: [], subs: [], meetings: [] };
    var duties = X.list('duties').filter(function (x) { return x.d === d && x.staff; }).map(function (x) { return { staff: x.staff, p: x.p != null ? x.p : undefined, b: x.b, kind: x.kind, place: x.place }; });
    return {
      P: X.periods(), d: d < 0 ? -1 : d,
      teachers: X.list('staff').map(function (s) { return { id: s.id, name: s.name, subjects: s.subjects || [], dayMax: s.dayMax || 0, loadTarget: s.loadTarget || 0, unavail: s.unavail || [], roles: s.roles || [] }; }),
      lessons: X.list('lessons'), placements: v ? v.placements : [],
      classes: X.classes().map(function (c) { return { id: c.id, name: c.name, grade: c.parent }; }),
      absences: rec.abs || [], subs: (rec.subs || []).filter(function (x) { return x.sub; }), uncovered: (rec.subs || []).filter(function (x) { return !x.sub; }),
      duties: duties, meetings: rec.meetings || [],
      ledger: SB.ledger(X.list('days'), termStart(), weekStart(date)), rules: { keepOnlyFree: !!(I().rules && I().rules.keepOnlyFree) }
    };
  }
  X.dayCtx = ctxFor;
  function periodLabel(p) { return t('periodName', { p: n(p + 1) }); }
  function schoolDayState(date) {
    var w = X.weekdayOf(date);
    if (X.days().indexOf(w) < 0) return 'weekend';
    if ((I().closed || []).some(function (c) { return date >= c.from && date <= (c.to || c.from); })) return 'holiday';
    return '';
  }

  /* ---------- today ---------- */
  function todayView(a, b) {
    if (a === 'display') return display();
    var date = /^\d{4}-\d{2}-\d{2}$/.test(a || '') ? a : X.today(), rec = dayRec(date), ctx = ctxFor(date), pub = X.published(), off = schoolDayState(date);
    var staff = X.list('staff').slice().sort(function (x, y) { return String(x.name).localeCompare(String(y.name), 'ar', { numeric: true }); }), P = X.periods();
    var nav = '<div class="msch-daynav"><a class="btn ghost" href="#schools/today/' + X.addDays(date, -1) + '">' + ic('back', 'flip') + tt('td.prev') + '</a><input type="date" id="sc-date" value="' + date + '" aria-label="' + tt('td.h') + '">' + (date !== X.today() ? '<a class="btn ghost" href="#schools/today">' + tt('td.today') + '</a>' : '') + '<a class="btn ghost" href="#schools/today/' + X.addDays(date, 1) + '">' + tt('td.next') + ic('fwd') + '</a></div>';
    var warn = (off ? '<p class="msch-note warn">' + esc(t('td.off', { w: t('td.' + off) })) + '</p>' : '') + (pub ? '' : '<p class="msch-note warn">' + tt('td.notpub') + ' <a href="#schools/tt">' + tt('tab.tt') + '</a></p>');
    /* absences */
    var absCard = '<section class="msch-card"><h2>' + tt('abs.h') + '</h2>' + ((rec.abs || []).length ? '<ul class="msch-list">' + rec.abs.map(function (x, i) { return '<li><span><b dir="auto">' + esc(X.staffName(x.staff)) + '</b> · ' + (x.periods === 'all' ? tt('abs.whole') : esc(t('abs.some', { p: x.periods.map(function (p) { return n(p + 1); }).join('، ') }))) + ' · <span class="msch-tag">' + tt('abs.' + x.type) + '</span></span><button type="button" class="btn icon" data-abdel="' + i + '" aria-label="' + tt('remove') + '">' + ic('trash') + '</button></li>'; }).join('') + '</ul>' : '<p class="muted">' + tt('abs.none') + '</p>') +
      '<form id="sc-abf" class="msch-absform"><h3>' + tt('abs.add') + '</h3>' + X.fld('sc-abw', t('abs.who'), '<select id="sc-abw" required><option value="">—</option>' + staff.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.name) + '</option>'; }).join('') + '</select>') +
      '<fieldset class="msch-radios"><legend class="sr">' + tt('abs.periods') + '</legend><label><input type="radio" name="abw" value="all" checked> ' + tt('abs.allday') + '</label><label><input type="radio" name="abw" value="some"> ' + tt('abs.periods') + '</label></fieldset>' +
      '<fieldset class="msch-days" id="sc-abp" hidden><legend class="sr">' + tt('abs.periods') + '</legend>' + Array.apply(null, { length: P }).map(function (_, p) { return '<label><input type="checkbox" name="abp" value="' + p + '"> ' + n(p + 1) + '</label>'; }).join('') + '</fieldset>' +
      X.fld('sc-abt', t('abs.type'), '<select id="sc-abt">' + ABS.map(function (k) { return '<option value="' + k + '">' + tt('abs.' + k) + '</option>'; }).join('') + '</select>', t('abs.nodetail')) +
      '<p><button class="btn" type="submit">' + ic('plus') + tt('abs.add') + '</button></p></form></section>';
    /* gaps and candidates */
    var gaps = ctx.d > -1 ? SB.gaps(ctx) : [], unc = rec.subs || [], goldUsed = false;
    var openG = gaps.filter(function (g) { return !g.cover && !unc.some(function (u) { return !u.sub && u.p === g.p && u.l === g.l && u.k === g.k; }); });
    var gapCard = '<section class="msch-card msch-gaps"><h2>' + tt('gp.h') + (openG.length ? ' <span class="msch-tag warn">' + esc(t('gp.open', { n: n(openG.length) })) + '</span>' : '') + '</h2>' + (!gaps.length ? '<p class="msch-ok">' + ic('check') + tt('gp.none') + '</p>' : '<ol class="msch-gaplist">' + gaps.map(function (g, gi) {
      var head = '<p class="msch-gaphead"><b>' + X.tb('gp.line', { p: periodLabel(g.p), c: X.unitName(g.cls), s: X.subjName(g.subj), t: X.staffName(g.absent) }) + '</b> <bdi class="muted num" dir="ltr">' + esc(X.periodTime(g.p)) + '</bdi></p>';
      var u = unc.filter(function (x) { return !x.sub && x.p === g.p && x.l === g.l && x.k === g.k; })[0];
      if (g.cover) return '<li class="done">' + head + '<p class="msch-ok">' + ic('check') + X.tb('gp.covered', { t: X.staffName(g.cover) }) + ' <button type="button" class="btn ghost" data-uncover="' + gi + '">' + tt('gp.undo') + '</button></p></li>';
      if (u) return '<li class="unc">' + head + '<p class="msch-unc">' + ic('close') + tt('gp.unc') + ' <button type="button" class="btn ghost" data-uncover="' + gi + '">' + tt('gp.undo') + '</button></p></li>';
      var cands = SB.candidates(ctx, g), top = cands.slice(0, 3), first = !goldUsed && top.length; if (first) goldUsed = true;
      var free = ctx.teachers.filter(function (x) { return x.id !== g.absent && cands.every(function (c) { return c.t !== x.id; }) && SB.statusAt(ctx, x.id, g.p).st === 'free'; });
      return '<li>' + head + (top.length ? '<ul class="msch-cands">' + top.map(function (c, ci) {
        return '<li' + (ci === 0 ? ' class="best"' : '') + '><div class="msch-cand"><b dir="auto">' + esc(c.name) + '</b><span class="msch-chips">' + c.reasons.map(chip).join('') + '</span></div><button type="button" class="btn' + (ci === 0 && first ? ' primary' : '') + '" data-conf="' + gi + '" data-t="' + esc(c.t) + '">' + tt('gp.confirm') + '</button></li>';
      }).join('') + '</ul>' : '<p class="msch-note warn">' + tt('gp.nocand') + '</p><p class="hint">' + tt('gp.opts') + '</p>') +
        '<div class="msch-other">' + (free.length || cands.length > 3 ? '<label class="sr" for="sc-any' + gi + '">' + tt('gp.anyone') + '</label><select id="sc-any' + gi + '" data-any="' + gi + '"><option value="">' + tt('gp.anyone') + '…</option>' + cands.slice(3).concat(free.map(function (x) { return { t: x.id, name: x.name }; })).map(function (c) { return '<option value="' + esc(c.t) + '">' + esc(c.name) + '</option>'; }).join('') + '</select>' : '') +
        '<button type="button" class="btn ghost" data-unc="' + gi + '">' + tt('gp.uncovered') + '</button></div></li>';
    }).join('') + '</ol>') + '</section>';
    /* confirmed cover */
    var conf = (rec.subs || []).filter(function (x) { return x.sub; });
    var subCard = '<section class="msch-card"><h2>' + tt('sb.h') + '</h2>' + (conf.length ? '<ul class="msch-list">' + conf.map(function (x, i) { var l = X.byId('lessons', x.l) || {}; return '<li><span><b dir="auto">' + esc(X.staffName(x.sub)) + '</b> · ' + esc(periodLabel(x.p)) + ' · <bdi>' + esc(X.unitName(l.cls)) + '</bdi> · <bdi>' + esc(X.subjName(l.subj)) + '</bdi></span><span class="row"><button type="button" class="btn ghost" data-slip="' + i + '">' + ic('print') + tt('sb.slip') + '</button><button type="button" class="btn ghost" data-copy="' + i + '">' + tt('sb.copy') + '</button>' + (X.byId('staff', x.sub) && X.byId('staff', x.sub).phone ? '<button type="button" class="btn ghost" data-wa="' + i + '">' + tt('sb.wa') + '</button>' : '') + '</span></li>'; }).join('') + '</ul><p><button type="button" class="btn" id="sc-slips">' + ic('print') + tt('sb.slips') + '</button></p>' : '<p class="muted">—</p>') + '</section>';
    /* meetings */
    var mt = rec.meetings || [];
    var mtCard = '<section class="msch-card"><h2>' + tt('mt.h') + '</h2>' + (mt.length ? '<ul class="msch-list">' + mt.map(function (x, i) { return '<li><span><b dir="auto">' + esc(x.title) + '</b> · ' + esc(periodLabel(x.from)) + (x.to != null && x.to !== x.from ? '–' + n(x.to + 1) : '') + (x.place ? ' · ' + esc(x.place) : '') + ' · ' + esc((x.who || []).map(X.staffName).join('، ')) + '</span><button type="button" class="btn icon" data-mtdel="' + i + '" aria-label="' + tt('remove') + '">' + ic('trash') + '</button></li>'; }).join('') + '</ul>' : '<p class="muted">' + tt('mt.none') + '</p>') +
      '<details class="msch-more"><summary>' + tt('mt.add') + '</summary><form id="sc-mtf"><div class="msch-grid2">' + X.fld('sc-mtt', t('mt.title'), X.inp('sc-mtt', '', 'text', ' maxlength="80" required')) + X.fld('sc-mtp', t('mt.place'), X.inp('sc-mtp', '', 'text', ' maxlength="40"')) +
      X.fld('sc-mtf1', t('mt.from'), '<select id="sc-mtf1">' + Array.apply(null, { length: P }).map(function (_, p) { return '<option value="' + p + '">' + n(p + 1) + '</option>'; }).join('') + '</select>') + X.fld('sc-mtf2', t('mt.to'), '<select id="sc-mtf2">' + Array.apply(null, { length: P }).map(function (_, p) { return '<option value="' + p + '">' + n(p + 1) + '</option>'; }).join('') + '</select>') + '</div>' +
      '<fieldset class="msch-days"><legend>' + tt('mt.who') + '</legend>' + staff.map(function (s) { return '<label><input type="checkbox" name="mtw" value="' + esc(s.id) + '"> ' + esc(s.name) + '</label>'; }).join('') + '</fieldset><p><button class="btn" type="submit">' + ic('plus') + tt('mt.add') + '</button></p></form></details></section>';
    var fair = SB.fairness(ctx), fairCard = '<section class="msch-card"><h2>' + tt('fr.h') + '</h2><p class="hint">' + tt('fr.lead') + '</p>' + (fair.rows.some(function (r) { return r.subs; }) ? fairTable(fair) : '<p class="muted">' + tt('fr.none') + '</p>') + '</section>';
    var profiles = (I().bells && I().bells.profiles) || [], prof = '<div class="fld msch-prof"><label for="sc-prof">' + tt('td.profile') + '</label><select id="sc-prof">' + profiles.map(function (p) { return '<option value="' + esc(p.id) + '"' + ((rec.profile || I().bells.current) === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select></div>';
    var body = nav + warn + '<div class="msch-split">' + gapCard + absCard + '</div><div class="msch-split">' + subCard + mtCard + '</div>' + fairCard;
    var acts = '<a class="btn" href="#schools/today/display">' + tt('td.display') + '</a><button class="btn" type="button" id="sc-tprint">' + ic('print') + tt('td.print') + '</button>';
    var m = X.page('today', t('td.h'), esc(t('td.lead', { d: X.wd(X.weekdayOf(date)) })) + ' ' + X.fmtDate(date), prof + body, acts);
    $('#sc-date', m).addEventListener('change', function () { if (this.value) location.hash = '#schools/today/' + this.value; });
    $$('input[name=abw]', m).forEach(function (r) { r.addEventListener('change', function () { $('#sc-abp', m).hidden = r.value !== 'some' || !r.checked; }); });
    function saveRec(fn, quiet) { var r = dayRec(date); fn(r); return X.put('days', r, quiet !== false).then(X.render); }
    $('#sc-prof', m).addEventListener('change', function () { var v = this.value; saveRec(function (r) { r.profile = v; }); });
    $('#sc-abf', m).addEventListener('submit', function (e) {
      e.preventDefault(); var w = $('#sc-abw', m).value; if (!w) { $('#sc-abw', m).focus(); return; }
      var some = $('input[name=abw]:checked', m).value === 'some', ps = $$('input[name=abp]:checked', m).map(function (x) { return +x.value; });
      saveRec(function (r) { r.abs = (r.abs || []).filter(function (x) { return x.staff !== w; }).concat([{ staff: w, periods: some && ps.length ? ps : 'all', type: $('#sc-abt', m).value }]); });
    });
    $$('[data-abdel]', m).forEach(function (bt) { bt.addEventListener('click', function () { var old = dayRec(date); saveRec(function (r) { var gone = r.abs.splice(+bt.getAttribute('data-abdel'), 1)[0]; r.subs = (r.subs || []).filter(function (s) { return s.absent !== gone.staff; }); }, true).then(function () { X.undoBar(t('deleted'), function () { X.put('days', old, true).then(X.render); }); }); }); });
    $$('[data-conf]', m).forEach(function (bt) { bt.addEventListener('click', function () { var g = gaps[+bt.getAttribute('data-conf')]; cover(g, bt.getAttribute('data-t')); }); });
    $$('[data-any]', m).forEach(function (s) { s.addEventListener('change', function () { if (s.value) cover(gaps[+s.getAttribute('data-any')], s.value); }); });
    $$('[data-unc]', m).forEach(function (bt) { bt.addEventListener('click', function () { var g = gaps[+bt.getAttribute('data-unc')]; saveRec(function (r) { r.subs = (r.subs || []).concat([{ p: g.p, l: g.l, k: g.k, absent: g.absent, sub: '', at: Date.now() }]); }); }); });
    $$('[data-uncover]', m).forEach(function (bt) { bt.addEventListener('click', function () { var g = gaps[+bt.getAttribute('data-uncover')]; saveRec(function (r) { r.subs = (r.subs || []).filter(function (x) { return !(x.p === g.p && x.l === g.l && x.k === g.k); }); }); }); });
    function cover(g, who) { saveRec(function (r) { r.subs = (r.subs || []).filter(function (x) { return !(x.p === g.p && x.l === g.l && x.k === g.k); }).concat([{ p: g.p, l: g.l, k: g.k, absent: g.absent, sub: who, room: g.room || null, at: Date.now() }]); }); }
    $$('[data-mtdel]', m).forEach(function (bt) { bt.addEventListener('click', function () { saveRec(function (r) { r.meetings.splice(+bt.getAttribute('data-mtdel'), 1); }); }); });
    $('#sc-mtf', m).addEventListener('submit', function (e) {
      e.preventDefault(); var ti = IM.clean($('#sc-mtt', m).value); if (!ti) return; var f = +$('#sc-mtf1', m).value, to = +$('#sc-mtf2', m).value;
      saveRec(function (r) { r.meetings = (r.meetings || []).concat([{ id: X.rid(), title: ti.slice(0, 80), place: IM.clean($('#sc-mtp', m).value).slice(0, 40), from: Math.min(f, to), to: Math.max(f, to), who: $$('input[name=mtw]:checked', m).map(function (x) { return x.value; }) }]); });
    });
    function subText(x) { var l = X.byId('lessons', x.l) || {}; return t('sb.text', { t: X.staffName(x.sub), p: periodLabel(x.p) + ' (' + X.periodTime(x.p) + ')', c: X.unitName(l.cls), s: X.subjName(l.subj), a: X.staffName(x.absent), d: X.wd(X.weekdayOf(date)) + ' ' + date }); }
    $$('[data-copy]', m).forEach(function (bt) { bt.addEventListener('click', function () { X.copyText(subText(conf[+bt.getAttribute('data-copy')])); }); });
    /* the number is assembled only on tap, from this device's own record; nothing is sent by the page itself */
    $$('[data-wa]', m).forEach(function (bt) { bt.addEventListener('click', function () { var x = conf[+bt.getAttribute('data-wa')], s = X.byId('staff', x.sub); if (!s || !s.phone) return; window.open('https://wa.me/' + s.phone.replace(/\D/g, '') + '?text=' + encodeURIComponent(subText(x)), '_blank', 'noopener'); }); });
    $$('[data-slip]', m).forEach(function (bt) { bt.addEventListener('click', function () { X.printNow(slips([conf[+bt.getAttribute('data-slip')]], date)); }); });
    var sl = $('#sc-slips', m); if (sl) sl.addEventListener('click', function () { X.printNow(slips(conf, date)); });
    $('#sc-tprint', m).addEventListener('click', function () { X.printNow(todaySheet(date, rec, conf, ctx)); });
    void b;
  }
  function chip(r) {
    var txt = r.k === 'ledger' ? t('chip.ledger', { n: n(r.n), r: n(r.rate), a: n(r.avg) }) : t('chip.' + r.k, { n: n(r.n) });
    return '<span class="msch-chip c-' + r.k + '">' + esc(txt) + '</span>';
  }
  X.chip = chip;
  function fairTable(fair) {
    return '<p class="muted">' + esc(t('fr.median', { m: n(fair.median), s: n(fair.spread) })) + '</p>' + fair.heavy.map(function (h) { return '<p class="msch-note warn">' + esc(t('fr.heavy', { t: h.name })) + '</p>'; }).join('') +
      '<div class="msch-scroll"><table class="msch-tbl"><thead><tr><th>' + tt('abs.who') + '</th><th>' + tt('fr.cov') + '</th><th>' + tt('fr.load') + '</th><th>' + tt('fr.rate') + '</th><th><span class="sr">' + tt('fr.rate') + '</span></th></tr></thead><tbody>' +
      fair.rows.slice().sort(function (a, b) { return b.rate - a.rate; }).map(function (r) { var mx = Math.max.apply(null, fair.rows.map(function (x) { return x.rate; }).concat([1])); return '<tr><th scope="row" dir="auto">' + esc(r.name) + '</th><td class="num">' + n(r.subs) + '</td><td class="num">' + n(r.load) + '</td><td class="num">' + n(r.rate) + '</td><td><span class="msch-bar"><i data-w="' + Math.round(r.rate / mx * 100) + '"' + (r.heavy ? ' class="over"' : '') + '></i></span></td></tr>'; }).join('') + '</tbody></table></div>';
  }
  function slips(list, date) {
    return list.map(function (x) { var l = X.byId('lessons', x.l) || {}; return '<section class="msch-slip">' + X.printHead(t('sb.slip'), X.fmtDate(date)) + '<p class="msch-slip-who">' + esc(X.staffName(x.sub)) + '</p><dl><dt>' + esc(X.word('subPeriod')) + '</dt><dd>' + esc(periodLabel(x.p)) + ' · ' + esc(X.periodTime(x.p)) + '</dd><dt>' + esc(X.word('cls')) + '</dt><dd>' + esc(X.unitName(l.cls)) + '</dd><dt>' + tt('subj.name') + '</dt><dd>' + esc(X.subjName(l.subj)) + '</dd></dl></section>'; }).join('');
  }
  function todaySheet(date, rec, conf, ctx) {
    var duties = ctx.duties;
    return X.printHead(t('td.h'), X.fmtDate(date)) + '<h3>' + tt('td.absentList') + '</h3><p>' + esc((rec.abs || []).map(function (a) { return X.staffName(a.staff) + (a.periods === 'all' ? '' : ' (' + a.periods.map(function (p) { return p + 1; }).join('، ') + ')'); }).join('، ') || '—') + '</p>' +
      '<h3>' + tt('sb.h') + '</h3><table class="msch-tbl"><tbody>' + conf.map(function (x) { var l = X.byId('lessons', x.l) || {}; return '<tr><td>' + esc(periodLabel(x.p)) + '</td><td>' + esc(X.unitName(l.cls)) + '</td><td>' + esc(X.subjName(l.subj)) + '</td><td>' + esc(X.staffName(x.sub)) + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<h3>' + esc(X.word('duty')) + '</h3><table class="msch-tbl"><tbody>' + duties.map(function (d) { return '<tr><td>' + esc(dutyWhen(d)) + '</td><td>' + tt('du.' + d.kind) + '</td><td>' + esc(d.place || '') + '</td><td>' + esc(X.staffName(d.staff)) + '</td></tr>'; }).join('') + '</tbody></table><p class="msch-pnote">' + tt('honest.short') + '</p>';
  }
  function dutyWhen(d) { return d.p != null ? t('du.during', { p: n(d.p + 1) }) : d.b === -1 ? t('du.before') : t('du.after', { p: n(d.b + 1) }); }

  /* display mode: big type, refreshes every minute, for a staff-room screen */
  var tick = null;
  function stopTick() { if (tick) { clearInterval(tick); tick = null; } }
  window.addEventListener('hashchange', function () { if (!/^#schools\/(board|today\/display)/.test(location.hash)) stopTick(); });
  function startTick() { stopTick(); tick = setInterval(function () { if (/^#schools\/(board|today\/display)/.test(location.hash) && !document.querySelector('.msch input:focus,.msch select:focus')) X.render(); else stopTick(); }, 60000); }
  function display() {
    var date = X.today(), ctx = ctxFor(date), bells = X.bells(), bd = SB.board(ctx, bells, X.nowMin()), gaps = bd.gaps.filter(function (g) { return g.open; });
    var rec = dayRec(date), conf = (rec.subs || []).filter(function (x) { return x.sub; });
    var body = '<div class="msch-display"><p class="msch-dnow">' + esc(nowLabel(bd)) + ' · <span class="num">' + esc(n(X.hm(X.nowMin()))) + '</span></p>' +
      '<section><h2>' + tt('sb.h') + '</h2><ul>' + (conf.length ? conf.map(function (x) { var l = X.byId('lessons', x.l) || {}; return '<li><b>' + esc(periodLabel(x.p)) + '</b> ' + esc(X.unitName(l.cls)) + ' · ' + esc(X.staffName(x.sub)) + '</li>'; }).join('') : '<li>—</li>') + '</ul></section>' +
      '<section><h2>' + tt('bd.gaps') + '</h2><ul>' + (gaps.length ? gaps.map(function (g) { return '<li><b>' + esc(periodLabel(g.p)) + '</b> ' + esc(X.unitName(g.cls)) + ' · ' + esc(X.subjName(g.subj)) + '</li>'; }).join('') : '<li>' + tt('gp.none') + '</li>') + '</ul></section>' +
      '<section><h2>' + esc(X.word('duty')) + '</h2><ul>' + (ctx.duties.length ? ctx.duties.map(function (d) { return '<li><b>' + esc(dutyWhen(d)) + '</b> ' + tt('du.' + d.kind) + (d.place ? ' (' + esc(d.place) + ')' : '') + ' · ' + esc(X.staffName(d.staff)) + '</li>'; }).join('') : '<li>—</li>') + '</ul></section>' +
      '<p class="hint">' + tt('bd.refresh') + ' · <a href="#schools/today">' + tt('bd.exit') + '</a></p></div>';
    X.page('today', t('td.display'), esc(X.wd(X.weekdayOf(date))) + ' ' + X.fmtDate(date), body);
    document.body.classList.add('msch-big');
    startTick();
  }
  window.addEventListener('hashchange', function () { if (location.hash !== '#schools/today/display') document.body.classList.remove('msch-big'); });

  /* ---------- duties ---------- */
  function dutiesView() {
    var L = X.list('duties').slice().sort(function (a, b) { return a.d - b.d || (a.p != null ? a.p : a.b + 0.5) - (b.p != null ? b.p : b.b + 0.5) || String(a.place).localeCompare(String(b.place), 'ar', { numeric: true }); });
    var staff = X.list('staff').filter(function (s) { return !(s.roles || []).length || (s.roles || []).indexOf('teacher') > -1; }), D = X.days(), P = X.periods();
    var cnt = {}; L.forEach(function (x) { if (x.staff) cnt[x.staff] = (cnt[x.staff] || 0) + 1; });
    var table = L.length ? '<div class="msch-scroll"><table class="msch-tbl"><thead><tr><th>' + tt('du.days') + '</th><th>' + tt('du.when') + '</th><th>' + tt('du.kind') + '</th><th>' + tt('du.place') + '</th><th>' + tt('du.who') + '</th><th><span class="sr">' + tt('remove') + '</span></th></tr></thead><tbody>' + L.map(function (x) {
      return '<tr><th scope="row">' + esc(X.wd(D[x.d])) + '</th><td>' + esc(dutyWhen(x)) + '</td><td>' + tt('du.' + x.kind) + '</td><td dir="auto">' + esc(x.place || '') + '</td><td><select data-dw="' + esc(x.id) + '" aria-label="' + tt('du.who') + '"><option value="">—</option>' + staff.map(function (s) { return '<option value="' + esc(s.id) + '"' + (x.staff === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select></td><td><button type="button" class="btn icon" data-ddel="' + esc(x.id) + '" aria-label="' + tt('remove') + '">' + ic('trash') + '</button></td></tr>';
    }).join('') + '</tbody></table></div>' : '<p class="muted">' + tt('du.none') + '</p>';
    var when = '<option value="b-1">' + tt('du.before') + '</option>' + X.bells().filter(function (b) { return b.kind === 'break'; }).map(function (b) { return '<option value="b' + b.after + '">' + esc(t('du.after', { p: n(b.after + 1) })) + '</option>'; }).join('') + Array.apply(null, { length: P }).map(function (_, p) { return '<option value="p' + p + '">' + esc(t('du.during', { p: n(p + 1) })) + '</option>'; }).join('');
    var add = '<form id="sc-duf" class="msch-card"><h2>' + tt('du.add') + '</h2><div class="msch-grid3">' + X.fld('sc-duk', t('du.kind'), '<select id="sc-duk">' + DUTY.map(function (k) { return '<option value="' + k + '">' + tt('du.' + k) + '</option>'; }).join('') + '</select>') + X.fld('sc-dup', t('du.place'), X.inp('sc-dup', '', 'text', ' maxlength="40"')) + X.fld('sc-duw', t('du.when'), '<select id="sc-duw">' + when + '</select>') + '</div>' +
      '<fieldset class="msch-days"><legend>' + tt('du.days') + '</legend>' + D.map(function (w, d) { return '<label><input type="checkbox" name="dud" value="' + d + '" checked> ' + esc(X.wd(w)) + '</label>'; }).join('') + '</fieldset><p><button class="btn" type="submit">' + ic('plus') + tt('du.add') + '</button></p></form>';
    var counts = '<section class="msch-card"><h2>' + tt('du.count') + '</h2><ul class="msch-kvl">' + staff.map(function (s) { return '<li><span dir="auto">' + esc(s.name) + '</span><span class="num">' + n(cnt[s.id] || 0) + '</span></li>'; }).join('') + '</ul></section>';
    var m = X.page('duties', X.word('duty'), tt('du.lead'), '<section class="msch-card"><p class="row"><button class="btn primary" type="button" id="sc-fill">' + tt('du.fill') + '</button><button class="btn" type="button" id="sc-fillall">' + tt('du.fillAll') + '</button><button class="btn ghost" type="button" id="sc-dprint">' + ic('print') + tt('du.print') + '</button></p>' + table + '</section><div class="msch-split">' + add + counts + '</div>');
    function fill(all) {
      var v = X.published(), keep = {}; if (!all) L.forEach(function (x) { if (x.staff) keep[x.id] = x.staff; });
      var res = SB.fillDuties(L.map(function (x) { return { id: x.id, d: x.d, p: x.p, b: x.b, kind: x.kind }; }), staff.map(function (s) { return { id: s.id, roles: s.roles, unavail: s.unavail }; }), X.list('lessons'), v ? v.placements : [], P, D.length, keep);
      var ops = []; L.forEach(function (x) { if (res[x.id] && res[x.id] !== x.staff) { var y = X.clone(x); y.staff = res[x.id]; ops.push({ s: 'duties', put: y }); } });
      X.save(ops, true).then(function () { H.toast(t('du.filled', { n: n(ops.length) })); X.render(); });
    }
    $('#sc-fill', m).addEventListener('click', function () { fill(false); });
    $('#sc-fillall', m).addEventListener('click', function () { var old = L.map(X.clone); fill(true); X.undoBar(t('du.fillAll'), function () { X.save(old.map(function (x) { return { s: 'duties', put: x }; }), true).then(X.render); }); });
    $$('[data-dw]', m).forEach(function (s) { s.addEventListener('change', function () { var x = X.clone(X.byId('duties', s.getAttribute('data-dw'))); x.staff = s.value; X.put('duties', x); }); });
    $$('[data-ddel]', m).forEach(function (bt) { bt.addEventListener('click', function () { var old = X.clone(X.byId('duties', bt.getAttribute('data-ddel'))); X.save([{ s: 'duties', del: old.id }], true).then(function () { X.render(); X.undoBar(t('deleted'), function () { X.put('duties', old, true).then(X.render); }); }); }); });
    $('#sc-duf', m).addEventListener('submit', function (e) {
      e.preventDefault(); var w = $('#sc-duw', m).value, kind = $('#sc-duk', m).value, place = IM.clean($('#sc-dup', m).value).slice(0, 40);
      var ops = $$('input[name=dud]:checked', m).map(function (x) { var r = { id: X.rid(), kind: kind, place: place, d: +x.value }; if (w[0] === 'p') r.p = +w.slice(1); else r.b = +w.slice(1); return { s: 'duties', put: r }; });
      X.save(ops).then(X.render);
    });
    $('#sc-dprint', m).addEventListener('click', function () { X.printNow(X.printHead(X.word('duty'), '') + '<table class="msch-tbl"><thead><tr><th>' + tt('du.days') + '</th><th>' + tt('du.when') + '</th><th>' + tt('du.kind') + '</th><th>' + tt('du.place') + '</th><th>' + tt('du.who') + '</th></tr></thead><tbody>' + L.map(function (x) { return '<tr><td>' + esc(X.wd(D[x.d])) + '</td><td>' + esc(dutyWhen(x)) + '</td><td>' + tt('du.' + x.kind) + '</td><td>' + esc(x.place || '') + '</td><td>' + esc(X.staffName(x.staff)) + '</td></tr>'; }).join('') + '</tbody></table>'); });
  }

  /* ---------- the live board (layer 1) ---------- */
  function nowLabel(bd) { var s = bd.slot, l = s.cur > -1 ? t('bd.at', { p: n(s.cur + 1) }) : s.inBreak ? t('bd.break') : s.before ? t('bd.before') : t('bd.after'); return bd.shown != null ? l + ' · ' + t('bd.at', { p: n(bd.shown + 1) }) : l; }
  /* one status line, values isolated so Arabic names and times keep their order in English and vice versa */
  function line(st, next) {
    if (st.st === 'teaching') return X.tb('bd.l.teaching', { s: X.subjName(st.subj), c: X.unitName(st.cls), r: st.room ? '، ' + ((X.byId('rooms', st.room) || {}).name || '') : '', u: X.boardUntil || '' });
    if (st.st === 'sub') return X.tb('bd.l.sub', { c: X.unitName(st.cls), a: X.staffName(st.for) });
    if (st.st === 'duty') return X.tb('bd.l.duty', { k: t('du.' + st.kind), p: st.place || '' });
    if (st.st === 'meeting') return X.tb('bd.l.meeting', { t: st.title, p: st.place || '' });
    if (st.st === 'free') return tt(next && next.st === 'free' ? 'bd.l.freeNext' : 'bd.l.free');
    if (st.st === 'absent') { var c = (st.cover || []).map(function (x) { return x.sub ? X.staffName(x.sub) + ' (' + X.unitName(x.cls) + ')' : t('bd.uncov'); }); return c.length ? X.tb('bd.l.absent', { c: c.join('، ') }) : tt('bd.l.absentNone'); }
    return tt('bd.off');
  }
  function boardView(a, b) {
    var date = X.today(), ctx = ctxFor(date), bells = X.bells(), minute = X.nowMin(), pub = X.published();
    if (X.boardAt != null && X.boardAt.date === date) { var bl = bells.filter(function (x) { return x.kind === 'lesson' && x.n === X.boardAt.p; })[0]; if (bl) minute = X.toMin(bl.start) + 1; }
    if (ctx.d < 0) ctx.d = -1;
    var bd = SB.board(ctx, bells, minute);
    /* outside a lesson (a break, before the day): show the next period; after the day: the first period, as a plan */
    if (bd.p < 0 && X.boardAt == null) { var nx = bd.slot.next > -1 ? bd.slot.next : 0, nb = bells.filter(function (x) { return x.kind === 'lesson' && x.n === nx; })[0]; if (nb) { var keep = bd.slot; bd = SB.board(ctx, bells, X.toMin(nb.start) + 1); bd.slot = keep; bd.shown = nx; } }
    X.boardUntil = bd.until;
    if (a === 'person' && b && X.byId('staff', b)) return personView(b, ctx, bd);
    var order = ['teaching', 'sub', 'duty', 'meeting', 'free', 'absent', 'off'], groups = {};
    bd.people.forEach(function (x) { (groups[x.now.st] = groups[x.now.st] || []).push(x); });
    var counts = '<ul class="msch-bcounts">' + order.filter(function (k) { return k !== 'off'; }).map(function (k) { return '<li class="b-' + k + '"><b class="num">' + n(bd.counts[k] || 0) + '</b><span>' + tt('bd.' + k) + '</span></li>'; }).join('') + '<li class="b-gaps"><b class="num">' + n(bd.counts.gaps || 0) + '</b><span>' + tt('bd.gaps') + '</span></li></ul>';
    var P = X.periods(), mx = Math.max.apply(null, [1].concat(Object.keys(bd.gapsByPeriod).map(function (k) { return bd.gapsByPeriod[k]; })));
    var strip = '<figure class="msch-strip"><figcaption>' + tt('bd.strip') + '</figcaption><ol>' + Array.apply(null, { length: P }).map(function (_, p) { var g = bd.gapsByPeriod[p] || 0; return '<li' + (p === bd.p ? ' class="now"' : '') + '><span class="msch-sbar"><i data-h="' + Math.round(g / mx * 100) + '"' + (g ? ' class="on"' : '') + '></i></span><span class="num">' + n(p + 1) + '</span><span class="sr">' + esc(t('gp.open', { n: n(g) })) + '</span><b class="num">' + (g ? n(g) : '') + '</b></li>'; }).join('') + '</ol></figure>';
    var picker = '<div class="msch-seg msch-pick" role="group" aria-label="' + tt('bd.now') + '"><button type="button" data-at="" aria-pressed="' + (X.boardAt == null) + '">' + tt('bd.now') + '</button>' + Array.apply(null, { length: P }).map(function (_, p) { return '<button type="button" data-at="' + p + '" aria-pressed="' + (X.boardAt != null && X.boardAt.p === p) + '">' + n(p + 1) + '</button>'; }).join('') + '</div>';
    var cards = order.filter(function (k) { return groups[k] && k !== 'off'; }).map(function (k) {
      return '<section class="msch-bgroup b-' + k + '"><h3>' + tt('bd.' + k) + ' <span class="num">' + n(groups[k].length) + '</span></h3><ul>' + groups[k].map(function (x) { return '<li><a href="#schools/board/person/' + esc(x.t) + '" dir="auto">' + esc(x.name) + '</a><span>' + line(x.now, x.next) + '</span></li>'; }).join('') + '</ul></section>';
    }).join('');
    var offN = (groups.off || []).length;
    /* where the classes are: class rows, periods as columns, the current period marked */
    var L = {}; X.list('lessons').forEach(function (l) { L[l.id] = l; });
    var cl = X.classes(), at = {};
    (pub ? pub.placements : []).forEach(function (pl) { if (pl.d !== ctx.d) return; var l = L[pl.l]; if (!l) return; for (var q = 0; q < (l.length || 1); q++) at[l.cls + '|' + (pl.p + q)] = l; });
    var classGrid = '<div class="msch-scroll"><table class="msch-tbl msch-where"><thead><tr><th scope="col">' + esc(X.word('cls')) + '</th>' + Array.apply(null, { length: P }).map(function (_, p) { return '<th scope="col" class="num' + (p === bd.p ? ' now' : '') + '">' + n(p + 1) + '</th>'; }).join('') + '</tr></thead><tbody>' + cl.map(function (c) {
      return '<tr><th scope="row">' + esc(c.name) + '</th>' + Array.apply(null, { length: P }).map(function (_, p) { var l = at[c.id + '|' + p], sub = l && (ctx.subs || []).filter(function (s) { return s.p === p && s.l === l.id; })[0], abs = l && (l.staff || []).some(function (s) { return ctx.absences.some(function (a) { return a.staff === s && (a.periods === 'all' || a.periods.indexOf(p) > -1); }); });
        return '<td class="' + (p === bd.p ? 'now ' : '') + (abs && !sub ? 'gap' : '') + '">' + (l ? '<b>' + esc(X.subjShort(l.subj)) + '</b><small>' + esc(sub ? X.staffShort(sub.sub) : (l.staff || []).map(X.staffShort).join('+')) + '</small>' : '') + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table></div>';
    var search = '<div class="fld"><label for="sc-bsearch">' + tt('bd.search') + '</label><input type="search" id="sc-bsearch" list="sc-bsl" autocomplete="off"><datalist id="sc-bsl">' + X.list('staff').map(function (s) { return '<option value="' + esc(s.name) + '">'; }).join('') + '</datalist></div>';
    var body = (pub ? '' : '<p class="msch-note warn">' + tt('td.notpub') + ' <a href="#schools/tt">' + tt('tab.tt') + '</a></p>') +
      '<section class="msch-card msch-board"><div class="msch-bhead"><p class="msch-bnow"><b>' + esc(nowLabel(bd)) + '</b> · <span class="num">' + esc(n(X.hm(minute))) + '</span>' + (bd.until ? ' · ' + esc(t('bd.until')) + ' <span class="num">' + esc(n(bd.until)) + '</span>' : '') + '</p>' + picker + '</div>' + counts + strip + '</section>' +
      '<div class="msch-bgrid">' + cards + '</div>' + (offN ? '<p class="muted">' + tt('bd.off') + ': ' + n(offN) + '</p>' : '') +
      '<section class="msch-card"><h2>' + tt('bd.classes') + '</h2>' + classGrid + '</section><section class="msch-card">' + search + '<p class="hint">' + tt('bd.l2') + '</p></section>';
    var m = X.page('board', t('bd.h'), tt('bd.lead'), body, '<span class="msch-tag onband">' + tt('bd.refresh') + '</span>');
    $$('[data-at]', m).forEach(function (bt) { bt.addEventListener('click', function () { var v = bt.getAttribute('data-at'); X.boardAt = v === '' ? null : { date: date, p: +v }; X.render(); }); });
    $('#sc-bsearch', m).addEventListener('change', function () { var q = IM.norm(this.value), s = X.list('staff').filter(function (x) { return IM.norm(x.name) === q; })[0] || X.list('staff').filter(function (x) { return q && IM.norm(x.name).indexOf(q) > -1; })[0]; if (s) location.hash = '#schools/board/person/' + s.id; });
    startTick();
  }
  function personView(id, ctx, bd) {
    var tl = SB.timeline(ctx, id), P = X.periods(), times = X.bells().filter(function (b) { return b.kind === 'lesson'; });
    var rows = tl.map(function (st, p) { var tm = times.filter(function (b) { return b.n === p; })[0]; return '<li class="b-' + st.st + (p === bd.p ? ' now' : '') + '"><span class="num">' + n(p + 1) + (tm ? ' · ' + esc(n(tm.start)) : '') + '</span><b>' + tt('bd.' + st.st) + '</b><span>' + esc(line(st, tl[p + 1])) + '</span></li>'; }).join('');
    var m = X.page('board', t('bd.timeline', { t: X.staffName(id) }), tt('bd.lead'), '<p><a href="#schools/board">' + ic('back', 'flip') + tt('bd.h') + '</a></p><section class="msch-card"><ol class="msch-timeline">' + rows + '</ol></section>');
    void P; void m; startTick();
  }

  X.views.today = todayView; X.views.duties = dutiesView; X.views.board = boardView;
})();
