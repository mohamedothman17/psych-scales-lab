/* «أوسوم للمدارس والجامعات»: the lesson plan «توزيع الحصص» and the timetable. The plan is a class x subject grid
   per grade with periods a week and a teacher, live teacher-load bars and the pre-check's sentences. The timetable
   is generated in a Web Worker (data/schools-tt-worker.js) with a speed choice, progress and cancel; viewed per
   class, teacher, room or as a master grid; edited by hand with green/amber/red slots, reasons and up to three
   suggested repairs; locked, repaired around the locks, versioned, compared, published, printed, exported to CSV
   and to .ics per teacher. Valid, not proven optimal: «صالح، وليس بالضرورة الأفضل الممكن». */
(function () {
  'use strict';
  var X = window.HubSchools, H = X.H, esc = H.esc, $ = H.$, $$ = H.$$, ic = H.ic, t = X.t, tt = X.tt, n = X.n, TT = window.HubSchoolsTT, IM = window.HubSchoolsImport;
  var S = {
    'pl.h': ['توزيع الحصص', '', 'Lesson plan'], 'pl.lead': ['لكل صف: كم حصة لكل مادة في الأسبوع، ومن يدرّسها. اكتب الرقم مرة واحدة لكل الفصول أو فصلًا فصلًا.', 'لكل صف: كام حصة لكل مادة في الأسبوع، ومين بيدرّسها. اكتب الرقم مرة واحدة لكل الفصول أو فصل فصل.', 'For each grade: how many periods of each subject a week, and who teaches them. Type the number once for all classes, or class by class.'],
    'pl.grade': ['الصف', '', 'Grade'], 'pl.all': ['كل الفصول', '', 'All classes'], 'pl.per': ['حصص/أسبوع', '', 'Periods/week'], 'pl.teacher': ['المعلّم', '', 'Teacher'],
    'pl.nosubj': ['أضف المواد أولًا.', 'ضيف المواد الأول.', 'Add the subjects first.'], 'pl.noclass': ['أنشئ الفصول أولًا.', 'اعمل الفصول الأول.', 'Create the classes first.'],
    'pl.loads': ['أنصبة المعلّمين', 'أنصبة المدرسين', 'Teachers’ loads'], 'pl.loads.h': ['المخصّص من التوزيع مقابل النصاب.', 'المتوزّع مقابل النصاب.', 'Assigned in the plan against the target.'],
    'pl.class.total': ['مجموع حصص الفصل: {n} من {m}', '', 'Class total: {n} of {m}'],
    'pl.check': ['فحص قبل البناء', '', 'Check before building'], 'pl.check.ok': ['لا مشكلة في العدّ: يمكن بناء الجدول.', 'مفيش مشكلة في العد: ينفع نبني الجدول.', 'No counting problem: the timetable can be built.'],
    'pl.details': ['تفاصيل', '', 'Details'], 'pl.double': ['حصة مزدوجة', '', 'Double period'], 'pl.room': ['المكان', '', 'Room'], 'pl.roomKind': ['نوع المكان', '', 'Room kind'], 'pl.parallel': ['مجموعة متوازية (لغات أو مجموعات منقسمة)', 'مجموعة متوازية (لغات أو مجموعات متقسمة)', 'Parallel group (split languages or groups)'],
    'pl.parallel.h': ['اكتب نفس الاسم لدروس تُدرَّس في الوقت نفسه لمجموعات من الفصل (أسماء محايدة مثل «مجموعة 1»).', 'اكتب نفس الاسم لدروس بتتدرس في نفس الوقت لمجموعات من الفصل (أسامي محايدة زي «مجموعة 1»).', 'Use the same name for lessons taught at the same time to groups of a class (neutral names such as “Group 1”).'],
    'pl.spread': ['مرة واحدة في اليوم على الأكثر', '', 'At most once a day'], 'pl.staff2': ['معلّم ثانٍ (تدريس مشترك)', 'مدرس تاني (تدريس مشترك)', 'Second teacher (co-teaching)'],
    'pl.lesson': ['درس', '', 'Lesson'], 'pl.back': ['التوزيع', '', 'The plan'],
    'pre.teacherOver': ['{name}: مطلوب منه {need} حصة، والمتاح له {have}', '{name}: مطلوب منه {need} حصة، والمتاح له {have}', '{name}: needs {need} periods, only {have} available'],
    'pre.teacherMax': ['{name}: مطلوب منه {need} حصة، وأقصى نصابه {max}', '', '{name}: needs {need} periods, maximum load {max}'],
    'pre.teacherDayMax': ['{name}: مطلوب منه {need} حصة، وأقصى ما يسمح به حدّه اليومي {have}', '', '{name}: needs {need} periods; the daily maximum allows {have}'],
    'pre.classOver': ['{name}: مطلوب {need} حصة، وفي الأسبوع {have} فقط', '{name}: مطلوب {need} حصة، والأسبوع فيه {have} بس', '{name}: needs {need} periods, the week has {have}'],
    'pre.roomNone': ['لا يوجد مكان من نوع «{kind}» ({need} حصة تحتاجه)', 'مفيش مكان من نوع «{kind}» ({need} حصة محتاجاه)', 'No room of kind “{kind}” ({need} periods need one)'],
    'pre.roomKind': ['أماكن «{kind}» تكفي {have} حصة، والمطلوب {need}', '', '“{kind}” rooms fit {have} periods, {need} are needed'], 'pre.roomOver': ['{name}: مطلوب {need} حصة، وفي الأسبوع {have}', '', '{name}: {need} periods needed, the week has {have}'],
    'pre.double': ['{c} {s}: {need} حصص مزدوجة، والمتاح {have}', '', '{c} {s}: {need} double periods, {have} possible'],
    'pre.parallel': ['دروس المجموعة المتوازية «{g}» بأعداد حصص مختلفة', 'دروس المجموعة المتوازية «{g}» بأعداد حصص مختلفة', 'Lessons of parallel group “{g}” have different periods a week'],
    'pre.parallelTeacher': ['{name} في درسين من المجموعة المتوازية «{g}» في الوقت نفسه', '', '{name} is in two lessons of parallel group “{g}” at once'],
    'pre.noTeacher': ['{c} {s}: بلا معلّم', '{c} {s}: من غير مدرس', '{c} {s}: no teacher'], 'pre.unknown': ['درس يشير إلى شيء محذوف', 'درس بيشاور على حاجة اتمسحت', 'A lesson refers to something deleted'],
    'pre.fix': ['صحّح', 'صلّح', 'Fix'], 'pre.hourly': ['ينقص معلّمون؟ يمكن إضافة «نظام الحصة» كموظف بنصاب.', 'ناقص مدرسين؟ ممكن تضيف «نظام الحصة» كموظف بنصاب.', 'Short of teachers? Add an hourly teacher («نظام الحصة») as a staff member with a load.'],
    'tt.h': ['الجدول', '', 'Timetable'], 'tt.lead': ['يُبنى في هذا المتصفح. صالح، وليس بالضرورة الأفضل الممكن.', 'بيتبني في المتصفح ده. صالح، ومش لازم يكون أحسن حاجة ممكنة.', 'Built in this browser. Valid, not necessarily the best possible.'],
    'tt.gen': ['ابنِ جدولًا جديدًا', 'اعمل جدول جديد', 'Build a new timetable'], 'tt.speed': ['السرعة', '', 'Speed'], 'tt.fast': ['سريع (5 ث)', '', 'Fast (5 s)'], 'tt.medium': ['متوسط (20 ث)', '', 'Medium (20 s)'], 'tt.precise': ['دقيق (60 ث)', '', 'Thorough (60 s)'],
    'tt.cancel': ['أوقف واحتفظ بالأفضل حتى الآن', 'وقّف وخلّي الأحسن لحد دلوقتي', 'Stop and keep the best so far'], 'tt.build': ['جارٍ البناء: وُضعت {a} من {b}', 'بنبني: اتحطت {a} من {b}', 'Building: {a} of {b} placed'],
    'tt.improve': ['جارٍ التحسين: {p}% · الجودة {s}', 'بنحسّن: {p}% · الجودة {s}', 'Improving: {p}% · quality {s}'], 'tt.made': ['جاهز: {h} تعارض، تكلفة التفضيلات {s}', '', 'Ready: {h} clashes, preference cost {s}'],
    'tt.none': ['لا جدول بعد. جهّز التوزيع ثم ابنِ الجدول.', 'لسه مفيش جدول. جهّز التوزيع وبعدين ابني الجدول.', 'No timetable yet. Prepare the plan, then build the timetable.'],
    'tt.versions': ['النسخ', '', 'Versions'], 'tt.draft': ['مسودة', '', 'Draft'], 'tt.published': ['منشور', '', 'Published'], 'tt.old': ['سابق', '', 'Earlier'],
    'tt.publish': ['انشر هذه النسخة', '', 'Publish this version'], 'tt.publish.no': ['لا يُنشر جدول فيه تعارض.', 'مينفعش ننشر جدول فيه تعارض.', 'A timetable with clashes cannot be published.'], 'tt.publishedOk': ['نُشرت: اليوم والحضور يستعملانها الآن.', 'اتنشرت: اليوم والحضور بيستخدموها دلوقتي.', 'Published: Today and attendance use it now.'],
    'tt.copy': ['انسخها للتعديل', '', 'Copy to edit'], 'tt.vname': ['نسخة', '', 'Version'], 'tt.del': ['احذف النسخة', 'امسح النسخة', 'Delete version'], 'tt.repair': ['رمّم حول المقفول', '', 'Repair around locked lessons'],
    'tt.view': ['اعرض', 'اعرض', 'View'], 'tt.byClass': ['فصل', '', 'Class'], 'tt.byTeacher': ['معلّم', 'مدرس', 'Teacher'], 'tt.byRoom': ['مكان', '', 'Room'], 'tt.master': ['الجدول العام', '', 'Master grid'],
    'tt.score': ['الفحص المستقل', '', 'Independent check'], 'tt.hard': ['تعارضات', '', 'Clashes'], 'tt.soft': ['تكلفة التفضيلات', '', 'Preference cost'], 'tt.gaps': ['فجوات المعلّمين', 'فجوات المدرسين', 'Teacher gaps'], 'tt.twice': ['مادة مرتين في اليوم', '', 'Subject twice a day'], 'tt.late': ['مواد ثقيلة متأخرة', '', 'Heavy subjects late'],
    'tt.edit': ['اضغط حصة لنقلها: الأخضر متاح، والأصفر متاح بتكلفة، والأحمر فيه تعارض.', 'دوس على حصة علشان تنقلها: الأخضر متاح، والأصفر متاح بتكلفة، والأحمر فيه تعارض.', 'Tap a lesson to move it: green is free, amber is free at a cost, red has a clash.'],
    'tt.sel': ['المحدّد: {x}', 'اللي اخترته: {x}', 'Selected: {x}'], 'tt.lock': ['اقفل هذه الحصة', 'اقفل الحصة دي', 'Lock this lesson'], 'tt.unlock': ['افتح القفل', '', 'Unlock'], 'tt.locked': ['مقفولة', '', 'locked'],
    'tt.lockT': ['اقفل كل حصص المعلّم', 'اقفل كل حصص المدرس', 'Lock all this teacher’s lessons'],
    'tt.ok': ['متاح', '', 'free'], 'tt.cost': ['+{c}', '', '+{c}'], 'tt.clash': ['تعارض', '', 'clash'],
    'tt.suggest': ['اقترح حلًا', 'اقترح حل', 'Suggest a fix'], 'tt.nofix': ['لا يوجد حل بخطوة واحدة هنا. جرّب خانة أخرى أو «رمّم حول المقفول».', 'مفيش حل بخطوة واحدة هنا. جرب خانة تانية أو «رمّم حول المقفول».', 'No one-step fix here. Try another slot or “Repair around locked lessons”.'],
    'tt.fix': ['انقل {moves}، ثم ضع هذه الحصة هنا', 'انقل {moves}، وبعدين حط الحصة دي هنا', 'Move {moves}, then put this lesson here'], 'tt.fix1': ['{what} إلى {to}', '{what} لـ {to}', '{what} to {to}'], 'tt.apply': ['طبّق', '', 'Apply'],
    'tt.moved': ['نُقلت الحصة', 'الحصة اتنقلت', 'Lesson moved'], 'tt.undo': ['تراجع عن آخر نقل', 'ارجع في آخر نقل', 'Undo the last move'], 'tt.redo': ['أعد', 'رجّع تاني', 'Redo'],
    'why.tBusy': ['{t} عنده {c} في هذه الحصة', '{t} عنده {c} في الحصة دي', '{t} has {c} at this time'], 'why.cBusy': ['{c} عنده {s} في هذه الحصة', '{c} عنده {s} في الحصة دي', '{c} has {s} at this time'],
    'why.rBusy': ['المكان المطلوب محجوز', 'المكان المطلوب محجوز', 'The room needed is taken'], 'why.unavail': ['خارج أوقات {t} المتاحة', 'برّه مواعيد {t} المتاحة', 'Outside {t}’s available times'],
    'why.shift': ['خارج فترة الفصل', 'برّه فترة الفصل', 'Outside the class’s shift'], 'why.break': ['الحصة المزدوجة تعبر الفسحة', 'الحصة المزدوجة بتعدّي الفسحة', 'The double period would cross the break'], 'why.len': ['لا مكان لحصة مزدوجة في آخر اليوم', 'مفيش مكان لحصة مزدوجة آخر اليوم', 'No room for a double period at the end of the day'],
    'why.dayMax': ['{t} وصل إلى أقصى حصص اليوم ({max})', '{t} وصل لأقصى حصص اليوم ({max})', '{t} has reached the day’s maximum ({max})'], 'why.locked': ['هذه الحصة مقفولة', 'الحصة دي مقفولة', 'This lesson is locked'],
    'soft.gap': ['+{n} فجوة لـ {t}', '', '+{n} gap for {t}'], 'soft.pref': ['{t} يفضّل غير ذلك', '{t} يفضّل غير كده', '{t} prefers otherwise'], 'soft.twice': ['{s} مرتين في اليوم', '', '{s} twice in the day'], 'soft.late': ['{s} في حصة متأخرة', '', '{s} late in the day'], 'soft.pe': ['{s} في آخر حصة', '', '{s} in the last period'], 'soft.avoid': ['وقت غير مفضّل لهذا الدرس', 'وقت مش مفضّل للدرس ده', 'A time this lesson avoids'],
    'tt.diff': ['قارن بنسخة', '', 'Compare with a version'], 'tt.diff.n': ['{n} حصة تغيّر مكانها', '{n} حصة اتغير مكانها', '{n} lessons moved'], 'tt.diff.none': ['لا فرق.', 'مفيش فرق.', 'No difference.'],
    'tt.print': ['اطبع', '', 'Print'], 'tt.printAll': ['اطبع جداول كل {x}', '', 'Print every {x}'], 'tt.csv': ['CSV للجدول العام', '', 'CSV of the master grid'], 'tt.ics': ['ملف تقويم (.ics) للمعلّم', 'ملف تقويم (.ics) للمدرس', 'Calendar file (.ics) for the teacher'],
    'tt.stale': ['تغيّر التوزيع بعد بناء هذه النسخة. الفحص يُظهر ما يلزم.', 'التوزيع اتغيّر بعد ما اتبنت النسخة دي. الفحص بيوضح اللازم.', 'The plan changed after this version was built. The check shows what is needed.'],
    'tt.unplaced': ['لم تُوضع {n} حصة', 'فيه {n} حصة متحطتش', '{n} lessons could not be placed'],
    'tt.free': ['فراغ', '', 'free']
  };
  (function () { var T2 = {}; for (var k in S) T2['sc.' + k] = S[k]; H.i18n.add(T2); })();
  function I() { return X.inst(); }
  function short(id) { var s = X.byId('staff', id); return s ? (s.short || s.name.split(/\s+/).slice(0, 2).join(' ')) : ''; }
  function subjShort(id) { var s = X.byId('subjects', id); return s ? (s.short && s.short.length > 2 ? s.short : s.name) : ''; }
  function teachers() { return X.list('staff').filter(function (s) { return (s.roles || []).indexOf('teacher') > -1 || !(s.roles || []).length; }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'ar', { numeric: true }); }); }
  function slotName(d, p) { return X.wd(X.days()[d]) + ' ' + t('periodName', { p: n(p + 1) }); }
  X.slotName = slotName; X.staffShort = short; X.subjShort = subjShort;

  /* ---------- the model the engine reads ---------- */
  function breaksOf() { var out = []; X.bells().forEach(function (b) { if (b.kind === 'break' && b.after != null) out.push(b.after); }); return out; }
  function model(v) {
    var D = X.days().length, P = X.periods(), lessons = X.list('lessons').filter(function (l) { return (l.perWeek | 0) > 0; });
    return {
      days: D, periods: P, breaks: breaksOf(),
      teachers: X.list('staff').map(function (s) { var p = s.prefs || {}; return { id: s.id, name: s.short || s.name, unavail: s.unavail || [], dayMax: s.dayMax || 0, loadMax: s.loadMax || 0, avoidFirst: !!p.avoidFirst, avoidLast: !!p.avoidLast, freeDay: p.freeDay != null ? p.freeDay : '' }; }),
      classes: X.classes().map(function (c) { return { id: c.id, name: c.name, size: c.size || 0, shift: c.shift || '' }; }),
      rooms: X.list('rooms').map(function (r) { return { id: r.id, name: r.name, kind: r.kind, cap: r.capacity || 0 }; }),
      subjects: X.list('subjects').map(function (s) { return { id: s.id, name: s.name, heavy: !!s.heavy, noLast: !!s.noLast }; }),
      lessons: lessons.map(function (l) { return { id: l.id, cls: l.cls, subj: l.subj, staff: (l.staff || []).filter(Boolean), perWeek: l.perWeek | 0, length: l.length || 1, room: l.room || '', roomKind: l.room ? '' : (l.roomKind || ''), parallel: l.parallel || '', spread: l.spread || 'free' }; }),
      locked: v ? (v.locked || []).map(function (k) { var pl = (v.placements || []).filter(function (x) { return x.l === k.l && x.k === k.k; })[0]; return pl ? { l: k.l, k: k.k, d: pl.d, p: pl.p } : null; }).filter(Boolean) : [],
      ref: v && v.ref ? v.ref : undefined
    };
  }
  X.ttModel = model;
  function published() { return X.list('tt').filter(function (v) { return v.status === 'published'; })[0] || null; }
  X.published = published;

  /* ---------- the plan ---------- */
  function planView(a, b) {
    if (a === 'lesson' && b && X.byId('lessons', b)) return lessonCard(b);
    var grades = X.grades(), cls = X.classes(), subs = X.list('subjects').slice().sort(function (x, y) { return String(x.name).localeCompare(String(y.name), 'ar', { numeric: true }); });
    var g = X.planGrade && X.byId('units', X.planGrade) ? X.planGrade : (grades[0] ? grades[0].id : ''), gc = cls.filter(function (c) { return c.parent === g; });
    if (!gc.length && cls.length && !grades.some(function (x) { return cls.some(function (c) { return c.parent === x.id; }); })) gc = cls;
    var L = X.list('lessons'), tch = teachers(), P = X.periods() * X.days().length;
    function lessonOf(c, s) { return L.filter(function (l) { return l.cls === c && l.subj === s && !l.parallel; })[0]; }
    var grid;
    if (!subs.length) grid = '<p>' + tt('pl.nosubj') + ' <a href="#schools/setup/subjects">' + tt('set.subjects') + '</a></p>';
    else if (!cls.length) grid = '<p>' + tt('pl.noclass') + ' <a href="#schools/setup/structure">' + tt('set.structure') + '</a></p>';
    else grid = '<div class="msch-tools"><div class="fld"><label for="sc-pg">' + tt('pl.grade') + '</label><select id="sc-pg">' + grades.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === g ? ' selected' : '') + '>' + esc(X.unitName(x.id)) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="msch-scroll"><table class="msch-tbl msch-plan"><thead><tr><th scope="col">' + tt('subj.name') + '</th><th scope="col">' + tt('pl.all') + '</th>' + gc.map(function (c) { return '<th scope="col">' + esc(c.name) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      subs.map(function (s) {
        var cells = gc.map(function (c) {
          var l = lessonOf(c.id, s.id), opts = tch.slice().sort(function (x, y) { var a1 = (x.subjects || []).indexOf(s.id) > -1 ? 0 : 1, b1 = (y.subjects || []).indexOf(s.id) > -1 ? 0 : 1; return a1 - b1; });
          return '<td><div class="msch-pc"><input type="number" min="0" max="20" inputmode="numeric" data-pc="' + esc(c.id) + '" data-ps="' + esc(s.id) + '" value="' + (l ? l.perWeek : '') + '" aria-label="' + esc(s.name + ' ' + c.name + ' ' + t('pl.per')) + '">' +
            '<select data-tc="' + esc(c.id) + '" data-ts="' + esc(s.id) + '" aria-label="' + esc(s.name + ' ' + c.name + ' ' + t('pl.teacher')) + '"><option value="">—</option>' + opts.map(function (x) { return '<option value="' + esc(x.id) + '"' + (l && (l.staff || [])[0] === x.id ? ' selected' : '') + '>' + esc(x.short || x.name) + '</option>'; }).join('') + '</select>' +
            (l ? '<a class="msch-pdet" href="#schools/plan/lesson/' + esc(l.id) + '" aria-label="' + esc(t('pl.details') + ' ' + s.name + ' ' + c.name) + '">' + ic('more') + '</a>' : '') + '</div></td>';
        }).join('');
        return '<tr><th scope="row">' + esc(s.name) + '</th><td><input type="number" min="0" max="20" inputmode="numeric" class="msch-pall" data-all="' + esc(s.id) + '" placeholder="' + tt('pl.all') + '" aria-label="' + esc(s.name + ' ' + t('pl.all')) + '"></td>' + cells + '</tr>';
      }).join('') + '</tbody><tfoot><tr><th scope="row">' + tt('pl.per') + '</th><td></td>' + gc.map(function (c) { var tot = 0; L.forEach(function (l) { if (l.cls === c.id) tot += (l.perWeek | 0) * (l.length || 1); }); return '<td class="num' + (tot > P ? ' msch-over' : '') + '">' + n(tot) + '/' + n(P) + '</td>'; }).join('') + '</tr></tfoot></table></div>' +
      '<p class="msch-end"><button class="btn primary" type="button" id="sc-psave">' + tt('save') + '</button></p>';
    var loads = '<section class="msch-card"><h2>' + tt('pl.loads') + '</h2><p class="hint">' + tt('pl.loads.h') + '</p><ul class="msch-loads">' + tch.map(function (s) {
      var a2 = X.loadOf(s.id), tg = s.loadTarget || 0; if (!a2 && !tg) return '';
      return '<li><a href="#schools/staff/' + esc(s.id) + '" dir="auto">' + esc(s.name) + '</a><span class="msch-load"><span class="msch-bar"><i data-w="' + (tg ? Math.min(100, Math.round(a2 / tg * 100)) : 100) + '"' + (tg && a2 > tg ? ' class="over"' : '') + '></i></span><span>' + n(a2) + (tg ? '/' + n(tg) : '') + '</span></span></li>';
    }).join('') + '</ul></section>';
    var body = '<section class="msch-card">' + grid + '</section><div class="msch-split">' + precheckCard() + loads + '</div>';
    var m = X.page('plan', t('pl.h'), tt('pl.lead'), body);
    var pg = $('#sc-pg', m); if (pg) pg.addEventListener('change', function () { save(m, function () { X.planGrade = pg.value; X.render(); }); });
    $$('[data-all]', m).forEach(function (inp) { inp.addEventListener('input', function () { var s = inp.getAttribute('data-all'); $$('[data-ps="' + s + '"]', m).forEach(function (x) { x.value = inp.value; }); }); });
    var sv = $('#sc-psave', m); if (sv) sv.addEventListener('click', function () { save(m, X.render, true); });
  }
  function save(m, then, loud) {
    var ops = [], L = X.list('lessons');
    $$('[data-pc]', m).forEach(function (inp) {
      var c = inp.getAttribute('data-pc'), s = inp.getAttribute('data-ps'), v = Math.max(0, Math.min(20, +IM.digits(inp.value) || 0)), sel = $('[data-tc="' + c + '"][data-ts="' + s + '"]', m), tch = sel ? sel.value : '';
      var l = L.filter(function (x) { return x.cls === c && x.subj === s && !x.parallel; })[0], subj = X.byId('subjects', s);
      if (!v && l) { ops.push({ s: 'lessons', del: l.id }); return; }
      if (!v) return;
      if (!l) { ops.push({ s: 'lessons', put: { id: X.rid(), cls: c, subj: s, staff: tch ? [tch] : [], perWeek: v, length: 1, roomKind: subj && subj.roomKind || '' } }); return; }
      if (l.perWeek !== v || (l.staff || [])[0] !== tch) { var x = X.clone(l); x.perWeek = v; x.staff = [tch].concat((l.staff || []).slice(1)).filter(Boolean); ops.push({ s: 'lessons', put: x }); }
    });
    if (!ops.length) { then(); return; }
    X.save(ops, !loud).then(then);
  }
  function precheckCard() {
    var pre = TT.precheck(model());
    return '<section class="msch-card"><h2>' + tt('pl.check') + '</h2>' + (pre.length ? '<ul class="msch-pre">' + pre.map(function (x) { return '<li>' + ic('close') + '<span>' + esc(preText(x)) + '</span>' + preLink(x) + '</li>'; }).join('') + '</ul>' + (pre.some(function (x) { return /^teacher/.test(x.k); }) ? '<p class="hint">' + tt('pre.hourly') + '</p>' : '') : '<p class="msch-ok">' + ic('check') + tt('pl.check.ok') + '</p>') + '</section>';
  }
  function preText(x) {
    var v = Object.assign({}, x); ['need', 'have', 'max'].forEach(function (k) { if (v[k] != null) v[k] = n(v[k]); });
    if (x.k === 'roomNone' || x.k === 'roomKind') v.kind = t('room.' + x.kind) !== 'sc.room.' + x.kind ? t('room.' + x.kind) : x.kind;
    if (x.c) v.c = X.unitName(x.c); if (x.s) v.s = X.subjName(x.s); if (x.k === 'double' || x.k === 'noTeacher') { var l = X.byId('lessons', x.l); if (l) { v.c = X.unitName(l.cls); v.s = X.subjName(l.subj); } }
    return t('pre.' + x.k, v);
  }
  function preLink(x) { var h = x.t ? '#schools/staff/' + x.t : x.l ? '#schools/plan/lesson/' + x.l : x.k.indexOf('room') === 0 ? '#schools/setup/rooms' : '#schools/plan'; return ' <a href="' + esc(h) + '">' + tt('pre.fix') + '</a>'; }
  X.preText = preText;
  function lessonCard(id) {
    var l = X.clone(X.byId('lessons', id)), tch = teachers();
    function sel(idv, cur) { return '<select id="' + idv + '"><option value="">—</option>' + tch.map(function (x) { return '<option value="' + esc(x.id) + '"' + (cur === x.id ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select>'; }
    var body = '<p><a href="#schools/plan">' + ic('back', 'flip') + tt('pl.back') + '</a></p><form id="sc-lc" class="msch-card" novalidate><div class="msch-grid2">' +
      X.fld('sc-lt1', t('pl.teacher'), sel('sc-lt1', (l.staff || [])[0])) + X.fld('sc-lt2', t('pl.staff2'), sel('sc-lt2', (l.staff || [])[1])) +
      X.fld('sc-lp', t('pl.per'), X.inp('sc-lp', l.perWeek, 'number', ' min="1" max="20" inputmode="numeric"')) +
      X.fld('sc-lrk', t('pl.roomKind'), '<select id="sc-lrk"><option value="">—</option>' + X.ROOM_KINDS.filter(function (k) { return k !== 'classroom'; }).map(function (k) { return '<option value="' + k + '"' + (l.roomKind === k ? ' selected' : '') + '>' + tt('room.' + k) + '</option>'; }).join('') + '</select>') +
      X.fld('sc-lr', t('pl.room'), '<select id="sc-lr"><option value="">—</option>' + X.list('rooms').map(function (r) { return '<option value="' + esc(r.id) + '"' + (l.room === r.id ? ' selected' : '') + '>' + esc(r.name) + '</option>'; }).join('') + '</select>') +
      X.fld('sc-lpar', t('pl.parallel'), X.inp('sc-lpar', l.parallel || '', 'text', ' maxlength="30"'), t('pl.parallel.h')) + '</div>' +
      '<label class="msch-check"><input type="checkbox" id="sc-ld"' + (l.length === 2 ? ' checked' : '') + '> ' + tt('pl.double') + '</label><label class="msch-check"><input type="checkbox" id="sc-ls"' + (l.spread === 'oneADay' ? ' checked' : '') + '> ' + tt('pl.spread') + '</label>' +
      '<p class="msch-end"><button class="btn primary" type="submit">' + tt('save') + '</button><button class="btn danger" type="button" id="sc-ldel">' + ic('trash') + tt('remove') + '</button></p></form>';
    var m = X.page('plan', X.subjName(l.subj) + ' · ' + X.unitName(l.cls), '', body);
    $('#sc-lc', m).addEventListener('submit', function (e) {
      e.preventDefault(); l.staff = [$('#sc-lt1', m).value, $('#sc-lt2', m).value].filter(Boolean); l.perWeek = Math.max(1, Math.min(20, +$('#sc-lp', m).value || 1));
      l.roomKind = $('#sc-lrk', m).value; l.room = $('#sc-lr', m).value; l.parallel = IM.clean($('#sc-lpar', m).value).slice(0, 30); l.length = $('#sc-ld', m).checked ? 2 : 1; l.spread = $('#sc-ls', m).checked ? 'oneADay' : 'free';
      X.put('lessons', l).then(function () { location.hash = '#schools/plan'; });
    });
    $('#sc-ldel', m).addEventListener('click', function () { var old = X.clone(X.byId('lessons', id)); X.save([{ s: 'lessons', del: id }], true).then(function () { location.hash = '#schools/plan'; X.undoBar(t('deleted'), function () { X.put('lessons', old, true).then(X.render); }); }); });
  }

  /* ---------- generating in the worker ---------- */
  var run = null;
  var SPEED = { fast: { budget: 5000, iters: 20000 }, medium: { budget: 20000, iters: 120000 }, precise: { budget: 60000, iters: 400000 } };
  function tseed() { var m = /[?&]tseed=(\d+)/.exec(location.search); return m ? +m[1] : null; }
  function generate(speed, base) {
    if (run) return;
    var M = model(base), sp = SPEED[speed] || SPEED.fast, seed = tseed(), opts = { seed: seed != null ? seed : (Date.now() % 100000) + 1, iters: sp.iters, budget: seed != null ? 0 : sp.budget };
    if (base) { opts.start = base.placements; M.ref = base.placements; }
    var w = null;
    try { w = new Worker('data/schools-tt-worker.js'); } catch (e) { w = null; }
    run = { w: w, best: null, speed: speed, base: base, seed: opts.seed, prog: null };
    function finish(r, pre) {
      var done = run; run = null; if (done && done.w) done.w.terminate();
      if (pre && pre.length) { X.ttPre = pre; X.render(); return; }
      X.ttPre = null;
      var letters = 'أبجدهوزحطيكلمنسعفصقرشتثخذضظغ', drafts = X.list('tt').length, v;
      if (base) { v = X.clone(base); v.placements = r.placements; v.score = r.score; v.ref = undefined; v.repairedAt = Date.now(); }
      else v = { id: X.rid(), name: t('tt.vname') + ' ' + (X.en() ? String.fromCharCode(65 + drafts % 26) : letters[drafts % letters.length]), status: 'draft', placements: r.placements, locked: [], score: r.score, seed: done ? done.seed : 0, createdAt: Date.now(), unplaced: (r.unplaced || []).length };
      delete v.ref;
      X.put('tt', v, true).then(function () { X.ttCur = v.id; H.toast(t('tt.made', { h: n(r.score.hard), s: n(Math.round(r.score.soft)) })); X.render(); });
    }
    if (w) {
      w.onmessage = function (e) { var d = e.data; if (!run) return; if (d.type === 'progress') { run.prog = d.p; showProg(); } else if (d.type === 'best') run.best = d.placements; else if (d.type === 'done') { if (d.pre) finish(null, d.pre); else finish(d.result); } else if (d.type === 'error') { run.w.terminate(); run = null; H.toast(d.message); X.render(); } };
      w.onerror = function () { if (run) { run.w = null; run = null; H.toast(t('nosave')); X.render(); } };
      w.postMessage({ M: M, opts: opts });
    } else {
      setTimeout(function () { var pre = TT.precheck(M); if (pre.length) return finish(null, pre); if (opts.budget) opts.until = Date.now() + opts.budget; finish(TT.solve(M, opts)); }, 30);
    }
    X.render();
  }
  function cancel() {
    if (!run) return; var r = run; if (r.w) r.w.terminate(); run = null;
    if (!r.best) { X.render(); return; }
    var v = TT.validate(model(r.base), r.best);
    finishCancel({ placements: r.best, score: { hard: v.hard, soft: v.soft, parts: v.parts } }, r);
  }
  function finishCancel(res, r) {
    run = null;
    var drafts = X.list('tt').length, letters = 'أبجدهوزحطيكلمنسعفصقرشتثخذضظغ', v;
    if (r.base) { v = X.clone(r.base); v.placements = res.placements; v.score = res.score; }
    else v = { id: X.rid(), name: t('tt.vname') + ' ' + (X.en() ? String.fromCharCode(65 + drafts % 26) : letters[drafts % letters.length]), status: 'draft', placements: res.placements, locked: [], score: res.score, seed: r.seed, createdAt: Date.now() };
    X.put('tt', v, true).then(function () { X.ttCur = v.id; X.render(); });
  }
  function showProg() {
    var el = document.getElementById('sc-prog'); if (!el || !run || !run.prog) return;
    var p = run.prog;
    el.textContent = p.phase === 'build' ? t('tt.build', { a: n(p.placed), b: n(p.total) }) : p.phase === 'improve' ? t('tt.improve', { p: n(Math.round(p.it / p.iters * 100)), s: n(p.soft) }) : '';
    var bar = document.getElementById('sc-progbar'); if (bar) bar.style.width = (p.phase === 'build' ? Math.round(p.placed / p.total * 30) : 30 + Math.round(p.it / p.iters * 70)) + '%';
  }

  /* ---------- the timetable screen ---------- */
  var sel = null, hist = [], fut = [], slotMap = null, pick = null;
  function cur() { var L = X.list('tt'), v = X.ttCur && X.byId('tt', X.ttCur); return v || published() || L.slice().sort(function (a, b) { return b.createdAt - a.createdAt; })[0] || null; }
  function ttView() {
    var v = cur(), M = model(v), check = v ? TT.validate(M, v.placements) : null, view = X.ttView || 'class', cls = X.classes(), tch = teachers(), rooms = X.list('rooms');
    var who = X.ttWho;
    if (view === 'class' && !X.byId('units', who)) who = cls[0] ? cls[0].id : '';
    if (view === 'teacher' && !X.byId('staff', who)) who = tch[0] ? tch[0].id : '';
    if (view === 'room' && !X.byId('rooms', who)) who = rooms[0] ? rooms[0].id : '';
    X.ttWho = who;
    var gen = '<section class="msch-card msch-gen"><h2>' + tt('tt.gen') + '</h2>' + (run ? '<div class="msch-prog"><span class="msch-bar big"><i id="sc-progbar" data-w="0"></i></span><p id="sc-prog" role="status" aria-live="polite"></p><button class="btn" type="button" id="sc-cancel">' + tt('tt.cancel') + '</button></div>' :
      '<fieldset class="msch-radios"><legend>' + tt('tt.speed') + '</legend>' + ['fast', 'medium', 'precise'].map(function (k) { return '<label><input type="radio" name="spd" value="' + k + '"' + ((X.ttSpeed || 'fast') === k ? ' checked' : '') + '> ' + tt('tt.' + k) + '</label>'; }).join('') + '</fieldset><p class="row"><button class="btn primary" type="button" id="sc-gen">' + tt('tt.gen') + '</button>' + (v && v.status === 'draft' ? '<button class="btn" type="button" id="sc-repair">' + tt('tt.repair') + '</button>' : '') + '</p>') +
      (X.ttPre ? '<ul class="msch-pre">' + X.ttPre.map(function (x) { return '<li>' + ic('close') + '<span>' + esc(preText(x)) + '</span>' + preLink(x) + '</li>'; }).join('') + '</ul>' : '') + '<p class="hint">' + tt('tt.lead') + '</p></section>';
    var vers = X.list('tt').slice().sort(function (a, b) { return b.createdAt - a.createdAt; });
    var verCard = '<section class="msch-card"><h2>' + tt('tt.versions') + '</h2>' + (vers.length ? '<ul class="msch-vers">' + vers.map(function (x) { return '<li' + (v && x.id === v.id ? ' class="on"' : '') + '><button type="button" data-ver="' + esc(x.id) + '" aria-pressed="' + (v && x.id === v.id) + '">' + esc(x.name) + '</button><span class="msch-tag">' + tt('tt.' + x.status) + '</span><span class="num muted">' + X.fmtDate(new Date(x.createdAt).toISOString().slice(0, 10)) + '</span></li>'; }).join('') + '</ul>' : '<p class="muted">' + tt('tt.none') + '</p>') +
      (v ? '<p class="row">' + (v.status === 'draft' ? '<button class="btn primary" type="button" id="sc-pub"' + (check.hard ? ' disabled' : '') + '>' + tt('tt.publish') + '</button>' : '') + '<button class="btn" type="button" id="sc-copy">' + tt('tt.copy') + '</button>' + (v.status !== 'published' ? '<button class="btn danger" type="button" id="sc-vdel">' + ic('trash') + tt('tt.del') + '</button>' : '') + '</p>' + (v.status === 'draft' && check.hard ? '<p class="hint">' + tt('tt.publish.no') + '</p>' : '') : '') + '</section>';
    if (!v) { var m0 = X.page('tt', t('tt.h'), tt('tt.lead'), '<div class="msch-split">' + gen + verCard + '</div>'); bindGen(m0); X.sizes(m0); showProg(); return; }
    var scoreCard = '<section class="msch-card"><h2>' + tt('tt.score') + '</h2><div class="msch-counts3"><div class="' + (check.hard ? 'e' : 'r') + '"><b>' + n(check.hard) + '</b><span>' + tt('tt.hard') + '</span></div><div><b>' + n(Math.round(check.soft)) + '</b><span>' + tt('tt.soft') + '</span></div><div><b>' + n(check.parts.S1) + '</b><span>' + tt('tt.gaps') + '</span></div></div>' +
      (check.hard ? '<ul class="msch-pre">' + summarize(check.issues).map(function (s) { return '<li>' + ic('close') + '<span>' + esc(s) + '</span></li>'; }).join('') + '</ul>' : '<p class="msch-ok">' + ic('check') + tt('pl.check.ok').split(':')[0] + '</p>') +
      '<p class="muted small">' + esc(t('tt.twice')) + ': ' + n(check.parts.S4) + ' · ' + esc(t('tt.late')) + ': ' + n(check.parts.S5) + '</p></section>';
    var whoSel = view === 'master' ? '' : '<div class="fld"><label for="sc-who">' + tt('tt.' + (view === 'class' ? 'byClass' : view === 'teacher' ? 'byTeacher' : 'byRoom')) + '</label><select id="sc-who">' + (view === 'class' ? cls.map(function (c) { return [c.id, c.name]; }) : view === 'teacher' ? tch.map(function (s) { return [s.id, s.name]; }) : rooms.map(function (r) { return [r.id, r.name]; })).map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === who ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></div>';
    var tools = '<div class="msch-tools"><fieldset class="msch-seg"><legend class="sr">' + tt('tt.view') + '</legend>' + ['class', 'teacher', 'room', 'master'].map(function (k) { return '<button type="button" data-view="' + k + '" aria-pressed="' + (view === k) + '">' + tt('tt.' + (k === 'class' ? 'byClass' : k === 'teacher' ? 'byTeacher' : k === 'room' ? 'byRoom' : 'master')) + '</button>'; }).join('') + '</fieldset>' + whoSel +
      '<p class="row msch-tt-out"><button class="btn ghost" type="button" id="sc-print">' + ic('print') + tt('tt.print') + '</button>' + (view === 'class' || view === 'teacher' ? '<button class="btn ghost" type="button" id="sc-printall">' + esc(t('tt.printAll', { x: view === 'class' ? X.word('cls') : X.word('teacher') })) + '</button>' : '') + '<button class="btn ghost" type="button" id="sc-csv">' + tt('tt.csv') + '</button>' + (view === 'teacher' ? '<button class="btn ghost" type="button" id="sc-ics">' + tt('tt.ics') + '</button>' : '') + '</p></div>';
    var editable = v.status === 'draft' && view !== 'master';
    var grid = view === 'master' ? masterGrid(v, M) : gridFor(v, M, view, who, editable);
    var edit = editable ? '<p class="hint">' + tt('tt.edit') + '</p><div id="sc-selbar" class="msch-selbar" role="status"></div>' : '';
    var body = '<div class="msch-split">' + gen + verCard + '</div><section class="msch-card">' + tools + edit + '<div class="msch-scroll" id="sc-gridwrap">' + grid + '</div><div id="sc-why" class="msch-whybox" role="status" aria-live="polite"></div>' + (v.status === 'draft' ? '<p class="row"><button class="btn ghost" type="button" id="sc-undo"' + (hist.length ? '' : ' disabled') + '>' + tt('tt.undo') + '</button><button class="btn ghost" type="button" id="sc-redo"' + (fut.length ? '' : ' disabled') + '>' + tt('tt.redo') + '</button>' + (view === 'teacher' ? '<button class="btn ghost" type="button" id="sc-lockt">' + tt('tt.lockT') + '</button>' : '') + '</p>' : '') + '</section>' +
      '<div class="msch-split">' + scoreCard + diffCard(v, vers) + '</div>';
    var m = X.page('tt', t('tt.h') + ': ' + v.name, '<span class="msch-tag onband">' + tt('tt.' + v.status) + '</span> ' + tt('tt.lead'), body);
    bindGen(m); showProg();
    $$('[data-ver]', m).forEach(function (b) { b.addEventListener('click', function () { X.ttCur = b.getAttribute('data-ver'); sel = null; hist = []; fut = []; X.render(); }); });
    $$('[data-view]', m).forEach(function (b) { b.addEventListener('click', function () { X.ttView = b.getAttribute('data-view'); sel = null; X.render(); }); });
    var ws = $('#sc-who', m); if (ws) ws.addEventListener('change', function () { X.ttWho = ws.value; sel = null; X.render(); });
    var pub = $('#sc-pub', m); if (pub) pub.addEventListener('click', function () {
      var ops = []; X.list('tt').forEach(function (x) { if (x.status === 'published') { var o = X.clone(x); o.status = 'old'; ops.push({ s: 'tt', put: o }); } });
      var nv = X.clone(v); nv.status = 'published'; nv.publishedAt = Date.now(); nv.score = { hard: check.hard, soft: check.soft, parts: check.parts }; ops.push({ s: 'tt', put: nv });
      X.save(ops, true).then(function () { H.toast(t('tt.publishedOk')); X.render(); });
    });
    $('#sc-copy', m).addEventListener('click', function () { var c = X.clone(v); c.id = X.rid(); c.status = 'draft'; c.name = v.name + ' (2)'; c.createdAt = Date.now(); delete c.publishedAt; X.put('tt', c, true).then(function () { X.ttCur = c.id; X.render(); }); });
    var vd = $('#sc-vdel', m); if (vd) vd.addEventListener('click', function () { var old = X.clone(v); X.save([{ s: 'tt', del: v.id }], true).then(function () { X.ttCur = null; X.render(); X.undoBar(t('deleted') + ': ' + old.name, function () { X.put('tt', old, true).then(X.render); }); }); });
    $('#sc-print', m).addEventListener('click', function () { X.printNow(printGrid(v, M, view, who)); });
    var pa = $('#sc-printall', m); if (pa) pa.addEventListener('click', function () { var ids = view === 'class' ? cls.map(function (c) { return c.id; }) : tch.map(function (s) { return s.id; }); X.printNow(ids.map(function (id) { return '<section class="msch-psheet">' + printGrid(v, M, view, id) + '</section>'; }).join('')); });
    $('#sc-csv', m).addEventListener('click', function () { X.download(X.fileName('timetable', 'csv'), 'text/csv;charset=utf-8', IM.toCsv(masterRows(v, M))); });
    var ics = $('#sc-ics', m); if (ics) ics.addEventListener('click', function () { X.download(X.fileName('timetable-' + (short(who) || 'teacher'), 'ics'), 'text/calendar;charset=utf-8', icsFor(v, M, who)); });
    if (v.status === 'draft') bindEdit(m, v, M, view, who);
    var dsel = $('#sc-diff', m); if (dsel) dsel.addEventListener('change', function () { X.ttDiff = dsel.value; X.render(); });
    X.sizes(m);
  }
  function bindGen(m) {
    var g = $('#sc-gen', m); if (g) g.addEventListener('click', function () { var r = $('input[name=spd]:checked', m); X.ttSpeed = r ? r.value : 'fast'; generate(X.ttSpeed, null); });
    var rp = $('#sc-repair', m); if (rp) rp.addEventListener('click', function () { var r = $('input[name=spd]:checked', m); generate(r ? r.value : 'fast', cur()); });
    var c = $('#sc-cancel', m); if (c) c.addEventListener('click', cancel);
  }
  function summarize(issues) {
    var out = [], seen = {};
    issues.forEach(function (x) {
      var s;
      if (x.h === 'H1') s = t('why.tBusy', { t: short(x.t), c: '…' }).replace(' …', '') + ' (' + slotFromKey(x.at) + ')';
      else if (x.h === 'H2') s = X.unitName(x.c) + ': ' + slotFromKey(x.at);
      else if (x.h === 'H7') { var l = X.byId('lessons', x.l); s = (l ? X.subjName(l.subj) + ' ' + X.unitName(l.cls) : '') + ': ' + t('tt.unplaced', { n: n(x.n || 1) }); }
      else if (x.h === 'H6') s = t('why.unavail', { t: short(x.t) });
      else s = x.h;
      if (!seen[s]) { seen[s] = 1; out.push(s); }
    });
    return out.slice(0, 12);
  }
  function slotFromKey(k) { var a = String(k || '').split('-'); return a.length === 2 ? slotName(+a[0], +a[1]) : k; }
  function lessonLabel(l, view) {
    var tchs = (l.staff || []).map(short).join(' + ');
    if (view === 'teacher') return '<b>' + esc(X.unitName(l.cls)) + '</b><small>' + esc(subjShort(l.subj)) + '</small>';
    if (view === 'room') return '<b>' + esc(X.unitName(l.cls)) + '</b><small>' + esc(subjShort(l.subj)) + ' · ' + esc(tchs) + '</small>';
    return '<b>' + esc(subjShort(l.subj)) + '</b><small>' + esc(tchs) + '</small>';
  }
  /* cells for one class, teacher or room: rows = days, columns = periods */
  function gridFor(v, M, view, who, editable) {
    var D = X.days(), P = X.periods(), cell = {}, L = {}, locked = {};
    X.list('lessons').forEach(function (l) { L[l.id] = l; });
    (v.locked || []).forEach(function (k) { locked[k.l + '#' + k.k] = 1; });
    (v.placements || []).forEach(function (pl) {
      var l = L[pl.l]; if (!l) return;
      var mine = view === 'class' ? l.cls === who : view === 'teacher' ? (l.staff || []).indexOf(who) > -1 : pl.r === who;
      if (!mine) return;
      for (var q = 0; q < (l.length || 1); q++) (cell[pl.d + '-' + (pl.p + q)] = cell[pl.d + '-' + (pl.p + q)] || []).push({ pl: pl, l: l, first: q === 0 });
    });
    var times = X.bells().filter(function (b) { return b.kind === 'lesson'; });
    return '<table class="msch-grid" data-gv="' + view + '"><thead><tr><th scope="col"></th>' + Array.apply(null, { length: P }).map(function (_, p) { var tm = times.filter(function (b) { return b.n === p; })[0]; return '<th scope="col"><span class="num">' + n(p + 1) + '</span>' + (tm ? '<small class="num">' + esc(n(tm.start)) + '</small>' : '') + '</th>'; }).join('') + '</tr></thead><tbody>' +
      D.map(function (w, d) {
        return '<tr><th scope="row">' + esc(X.wd(w)) + '</th>' + Array.apply(null, { length: P }).map(function (_, p) {
          var k = d + '-' + p, here = cell[k] || [], clash = here.length > 1;
          if (!here.length) return '<td class="empty" data-slot="' + k + '"><button type="button" class="msch-slot-b" data-slot="' + k + '" aria-label="' + esc(slotName(d, p) + ': ' + t('tt.free')) + '"' + (editable ? '' : ' disabled') + '><span class="sr">' + tt('tt.free') + '</span></button></td>';
          var x = here[0], key = x.pl.l + '#' + x.pl.k;
          return '<td data-slot="' + k + '"' + (clash ? ' class="clash"' : '') + '><button type="button" class="msch-les' + (locked[key] ? ' locked' : '') + '" data-les="' + esc(key) + '" data-slot="' + k + '"' + (editable ? ' aria-pressed="' + (sel === key) + '"' : ' disabled') + ' aria-label="' + esc(slotName(d, p) + ': ' + X.subjName(x.l.subj) + ' ' + X.unitName(x.l.cls) + (locked[key] ? ' (' + t('tt.locked') + ')' : '')) + '">' + lessonLabel(x.l, view) + (locked[key] ? '<span class="msch-lock" aria-hidden="true">' + ic('admin') + '</span>' : '') + (clash ? '<span class="msch-clash">' + ic('close') + tt('tt.clash') + '</span>' : '') + '</button></td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody></table>';
  }
  function masterRows(v, M) {
    var D = X.days(), P = X.periods(), L = {}, rows = [];
    X.list('lessons').forEach(function (l) { L[l.id] = l; });
    var head = [X.word('cls')]; D.forEach(function (w) { for (var p = 0; p < P; p++) head.push(X.wd(w, true) + ' ' + (p + 1)); }); rows.push(head);
    X.classes().forEach(function (c) {
      var r = [c.name], at = {};
      (v.placements || []).forEach(function (pl) { var l = L[pl.l]; if (!l || l.cls !== c.id) return; for (var q = 0; q < (l.length || 1); q++) at[pl.d + '-' + (pl.p + q)] = X.subjName(l.subj) + ' / ' + (l.staff || []).map(short).join('+'); });
      D.forEach(function (w, d) { for (var p = 0; p < P; p++) r.push(at[d + '-' + p] || ''); });
      rows.push(r);
    });
    return rows;
  }
  function masterGrid(v, M) {
    var rows = masterRows(v, M), D = X.days(), P = X.periods();
    return '<table class="msch-grid master"><thead><tr><th scope="col"></th>' + D.map(function (w) { return '<th scope="colgroup" colspan="' + P + '">' + esc(X.wd(w)) + '</th>'; }).join('') + '</tr><tr><th scope="col">' + esc(X.word('cls')) + '</th>' + D.map(function () { return Array.apply(null, { length: P }).map(function (_, p) { return '<th scope="col" class="num">' + n(p + 1) + '</th>'; }).join(''); }).join('') + '</tr></thead><tbody>' +
      rows.slice(1).map(function (r) { return '<tr><th scope="row">' + esc(r[0]) + '</th>' + r.slice(1).map(function (c) { var s = c.split(' / '); return '<td>' + (c ? '<b>' + esc(s[0]) + '</b><small>' + esc(s[1] || '') + '</small>' : '') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
  }
  function printGrid(v, M, view, who) {
    var title = view === 'master' ? t('tt.master') : view === 'class' ? X.word('cls') + ' ' + X.unitName(who) : view === 'teacher' ? X.staffName(who) : (X.byId('rooms', who) || {}).name;
    return X.printHead(t('tt.h'), esc(title)) + (view === 'master' ? masterGrid(v, M) : gridFor(v, M, view, who, false)) + '<p class="msch-pnote">' + tt('honest.short') + '</p>';
  }
  /* weekly recurring events in the institution's time zone, for one teacher */
  function icsFor(v, M, who) {
    var I = X.inst(), D = X.days(), L = {}, times = X.bells().filter(function (b) { return b.kind === 'lesson'; }), out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//OSOM//schools//AR', 'CALSCALE:GREGORIAN'];
    X.list('lessons').forEach(function (l) { L[l.id] = l; });
    var start = (I.year && I.year.start) || X.today(), until = ((I.year && I.year.end) || X.today()).replace(/-/g, '') + 'T235959Z', BY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
    function esc2(s) { return String(s).replace(/[\\;,]/g, function (c) { return '\\' + c; }).replace(/\n/g, '\\n'); }
    (v.placements || []).forEach(function (pl) {
      var l = L[pl.l]; if (!l || (l.staff || []).indexOf(who) < 0) return;
      var a = times.filter(function (b) { return b.n === pl.p; })[0], z = times.filter(function (b) { return b.n === pl.p + (l.length || 1) - 1; })[0]; if (!a || !z) return;
      var w = D[pl.d], day = start; for (var i = 0; i < 7 && X.weekdayOf(day) !== w; i++) day = X.addDays(day, 1);
      var ds = day.replace(/-/g, '');
      out.push('BEGIN:VEVENT', 'UID:' + v.id + '-' + pl.l + '-' + pl.k + '@osom.site', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', 'DTSTART;TZID=' + I.tz + ':' + ds + 'T' + a.start.replace(':', '') + '00', 'DTEND;TZID=' + I.tz + ':' + ds + 'T' + z.end.replace(':', '') + '00', 'RRULE:FREQ=WEEKLY;BYDAY=' + BY[w] + ';UNTIL=' + until, 'SUMMARY:' + esc2(X.subjName(l.subj) + ' ' + X.unitName(l.cls)), 'END:VEVENT');
    });
    out.push('END:VCALENDAR');
    return out.join('\r\n') + '\r\n';
  }
  function diffCard(v, vers) {
    var others = vers.filter(function (x) { return x.id !== v.id; }); if (!others.length) return '<section class="msch-card"><h2>' + tt('tt.diff') + '</h2><p class="muted">' + tt('tt.diff.none') + '</p></section>';
    var o = X.byId('tt', X.ttDiff) || others[0], moved = [];
    var at = {}; (o.placements || []).forEach(function (pl) { at[pl.l + '#' + pl.k] = pl; });
    (v.placements || []).forEach(function (pl) { var x = at[pl.l + '#' + pl.k]; if (x && (x.d !== pl.d || x.p !== pl.p)) moved.push({ pl: pl, from: x }); });
    var byT = {}; moved.forEach(function (mv) { var l = X.byId('lessons', mv.pl.l); if (!l) return; (l.staff || ['']).forEach(function (s) { (byT[s] = byT[s] || []).push(X.subjName(l.subj) + ' ' + X.unitName(l.cls) + ': ' + slotName(mv.from.d, mv.from.p) + ' ← ' + slotName(mv.pl.d, mv.pl.p)); }); });
    return '<section class="msch-card"><h2>' + tt('tt.diff') + '</h2><div class="fld"><label for="sc-diff" class="sr">' + tt('tt.diff') + '</label><select id="sc-diff">' + others.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === o.id ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></div><p>' + esc(t('tt.diff.n', { n: n(moved.length) })) + '</p>' +
      (moved.length ? '<ul class="msch-list small">' + Object.keys(byT).slice(0, 12).map(function (s) { return '<li><span><b>' + esc(X.staffName(s) || '—') + '</b>: ' + esc(byT[s].slice(0, 4).join('؛ ')) + (byT[s].length > 4 ? ' …' : '') + '</span></li>'; }).join('') + '</ul>' : '') + '</section>';
  }

  /* ---------- manual moves ---------- */
  function bindEdit(m, v, M, view, who) {
    var bar = $('#sc-selbar', m), box = $('#sc-why', m);
    function paint() {
      $$('[data-slot]', m).forEach(function (el) { if (el.tagName === 'TD') el.classList.remove('s-ok', 's-soft', 's-hard'); });
      $$('.msch-st', m).forEach(function (el) { el.remove(); });
      if (!sel) { bar.innerHTML = ''; return; }
      var a = sel.split('#'), l = X.byId('lessons', a[0]);
      slotMap = TT.slots(M, v.placements, { l: a[0], k: +a[1] });
      var lockedNow = (v.locked || []).some(function (x) { return x.l === a[0] && x.k === +a[1]; });
      bar.innerHTML = '<span>' + esc(t('tt.sel', { x: X.subjName(l.subj) + ' ' + X.unitName(l.cls) })) + '</span><button class="btn" type="button" id="sc-lock">' + tt(lockedNow ? 'tt.unlock' : 'tt.lock') + '</button>';
      $('#sc-lock', m).addEventListener('click', function () { var nv = X.clone(v); nv.locked = (nv.locked || []).filter(function (x) { return !(x.l === a[0] && x.k === +a[1]); }); if (!lockedNow) nv.locked.push({ l: a[0], k: +a[1] }); X.put('tt', nv, true).then(X.render); });
      $$('td[data-slot]', m).forEach(function (td) {
        var s = slotMap[td.getAttribute('data-slot')]; if (!s || s.st === 'here') return;
        /* in a class view every slot is the class's own; elsewhere only the empty ones are targets */
        var cls = s.st === 'hard' ? 's-hard' : s.st === 'soft' ? 's-soft' : 's-ok';
        td.classList.add(cls);
        var tag = document.createElement('span'); tag.className = 'msch-st'; tag.setAttribute('aria-hidden', 'true');
        tag.textContent = s.st === 'hard' ? t('tt.clash') : s.st === 'soft' ? t('tt.cost', { c: n(s.cost) }) : t('tt.ok');
        var btn = $('button', td); if (btn) { btn.appendChild(tag); btn.disabled = false; btn.setAttribute('aria-label', btn.getAttribute('aria-label').split(' · ')[0] + ' · ' + tag.textContent); }
      });
    }
    function explain(k) {
      var s = slotMap && slotMap[k]; if (!s) { box.innerHTML = ''; return; }
      var d = +k.split('-')[0], p = +k.split('-')[1];
      if (s.st === 'hard') {
        box.innerHTML = '<p class="msch-why-h">' + ic('close') + esc(slotName(d, p)) + '</p><ul>' + s.why.map(function (w) { return '<li>' + esc(whyText(w)) + '</li>'; }).join('') + '</ul><p><button class="btn" type="button" id="sc-sug">' + tt('tt.suggest') + '</button></p><div id="sc-fixes"></div>';
        $('#sc-sug', box).addEventListener('click', function () {
          var a = sel.split('#'), fx = TT.repairs(M, v.placements, { l: a[0], k: +a[1] }, d, p), out = $('#sc-fixes', box);
          if (!fx.length) { out.innerHTML = '<p class="muted">' + tt('tt.nofix') + '</p>'; return; }
          out.innerHTML = '<ol class="msch-fixes">' + fx.map(function (f, i) { return '<li><span>' + esc(t('tt.fix', { moves: f.moves.map(function (mv) { return t('tt.fix1', { what: X.subjName(mv.s) + ' ' + X.unitName(mv.c), to: slotName(mv.to.d, mv.to.p) }); }).join(X.en() ? ', and ' : '، و') })) + (f.cost ? ' (' + esc(t('tt.cost', { c: n(f.cost) })) + ')' : '') + '</span><button class="btn" type="button" data-fx="' + i + '">' + tt('tt.apply') + '</button></li>'; }).join('') + '</ol>';
          $$('[data-fx]', out).forEach(function (b) { b.addEventListener('click', function () { move(d, p, fx[+b.getAttribute('data-fx')]); }); });
        });
      } else box.innerHTML = s.soft && s.soft.length ? '<p class="msch-why-h">' + esc(slotName(d, p)) + '</p><ul>' + s.soft.map(function (w) { return '<li>' + esc(softText(w)) + '</li>'; }).join('') + '</ul>' : '';
    }
    function move(d, p, fix) {
      var a = sel.split('#'), before = v.placements;
      var after = TT.applyMove(M, v.placements, { l: a[0], k: +a[1] }, d, p, fix || null);
      hist.push({ id: v.id, placements: before }); fut = [];
      var nv = X.clone(v); nv.placements = after; sel = null;
      X.put('tt', nv, true).then(function () { H.toast(t('tt.moved')); X.render(); });
    }
    $$('#sc-gridwrap button[data-slot]', m).forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-slot'), les = b.getAttribute('data-les');
        if (sel && slotMap && slotMap[k] && slotMap[k].st !== 'here') {
          if (slotMap[k].st === 'hard') { explain(k); return; }
          move(+k.split('-')[0], +k.split('-')[1]); return;
        }
        if (les) { sel = sel === les ? null : les; box.innerHTML = ''; $$('[data-les]', m).forEach(function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-les') === sel)); }); paint(); }
      });
      b.addEventListener('mouseenter', function () { if (sel && slotMap) { var s = slotMap[b.getAttribute('data-slot')]; if (s && s.st === 'soft') explain(b.getAttribute('data-slot')); } });
    });
    var u = $('#sc-undo', m); if (u) u.addEventListener('click', function () { var h = hist.pop(); if (!h) return; fut.push({ id: v.id, placements: v.placements }); var nv = X.clone(v); nv.placements = h.placements; X.put('tt', nv, true).then(X.render); });
    var r = $('#sc-redo', m); if (r) r.addEventListener('click', function () { var h = fut.pop(); if (!h) return; hist.push({ id: v.id, placements: v.placements }); var nv = X.clone(v); nv.placements = h.placements; X.put('tt', nv, true).then(X.render); });
    var lt = $('#sc-lockt', m); if (lt) lt.addEventListener('click', function () { var nv = X.clone(v), L = {}; X.list('lessons').forEach(function (l) { L[l.id] = l; }); nv.locked = nv.locked || []; v.placements.forEach(function (pl) { var l = L[pl.l]; if (l && (l.staff || []).indexOf(who) > -1 && !nv.locked.some(function (x) { return x.l === pl.l && x.k === pl.k; })) nv.locked.push({ l: pl.l, k: pl.k }); }); X.put('tt', nv, true).then(X.render); });
    if (sel) paint();
  }
  function whyText(w) {
    var v = {};
    if (w.t) v.t = short(w.t); if (w.c) v.c = X.unitName(w.c); if (w.max) v.max = n(w.max);
    if (w.k === 'tBusy') v.c = X.unitName(w.other.c);
    if (w.k === 'cBusy') v.s = X.subjName(w.other.s);
    return t('why.' + w.k, v);
  }
  function softText(w) { return t('soft.' + w.k, { t: w.t ? short(w.t) : '', s: w.s ? X.subjName(w.s) : '', n: n(w.n || '') }); }

  X.views.plan = planView; X.views.tt = ttView;
})();
