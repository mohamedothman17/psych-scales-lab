/* «أوسوم للمدارس والجامعات»: student attendance and the principal's weekly report. By period (the school's
   default) or by day; everyone present by default, tap a name to cycle absent, late, excused, left early; "same as
   last period"; an accepted excuse is a type only (no documents). Rules come from the country preset (Egypt only has
   reported thresholds; elsewhere the school writes its own): for each student, the count against each rule and the
   date at the current pace, never a risk score and no colour for "bad students". Patterns: weekday x period counts,
   by subject, first-period lateness, and for one student the pattern explorer engine with its own cautions. */
(function () {
  'use strict';
  var X = window.HubSchools, H = X.H, esc = H.esc, $ = H.$, $$ = H.$$, ic = H.ic, t = X.t, tt = X.tt, n = X.n, AT = window.HubSchoolsAtt, SB = window.HubSchoolsSubs, IM = window.HubSchoolsImport;
  var S = {
    'at.h': ['الحضور', '', 'Attendance'], 'at.lead': ['الكل حاضر تلقائيًا؛ المس اسم الغائب فقط.', 'الكل حاضر لوحده؛ دوس على اسم الغايب بس.', 'Everyone is present by default; tap only those who are not.'],
    'at.mark': ['التسجيل', '', 'Marking'], 'at.rules': ['قواعد الغياب', '', 'Absence rules'], 'at.patterns': ['الأنماط', '', 'Patterns'],
    'at.cls': ['الفصل', '', 'Class'], 'at.date': ['التاريخ', '', 'Date'], 'at.period': ['الحصة', '', 'Period'], 'at.day': ['اليوم كله', '', 'Whole day'],
    'at.mode.period': ['بالحصة', '', 'By period'], 'at.mode.day': ['باليوم', '', 'By day'],
    'at.c.': ['حاضر', '', 'Present'], 'at.c.A': ['غائب', 'غايب', 'Absent'], 'at.c.L': ['متأخر', 'متأخّر', 'Late'], 'at.c.E': ['غياب بعذر', '', 'Excused'], 'at.c.O': ['انصرف مبكرًا', 'مشي بدري', 'Left early'],
    'at.same': ['مثل الحصة السابقة', 'زي الحصة اللي فاتت', 'Same as last period'], 'at.allp': ['الكل حاضر', '', 'All present'], 'at.count': ['{a} غائب · {l} متأخر · {e} بعذر من {n}', '{a} غايب · {l} متأخر · {e} بعذر من {n}', '{a} absent · {l} late · {e} excused of {n}'],
    'at.closed': ['أُغلقت هذه الحصة بعد نهايتها بعشرين دقيقة.', 'الحصة دي اتقفلت بعد نهايتها بعشرين دقيقة.', 'This period closed twenty minutes after it ended.'], 'at.reopen': ['افتحها للتعديل', 'افتحها للتعديل', 'Open it to edit'],
    'at.excuse': ['عذر مقبول', '', 'Accepted excuse'], 'at.ex.medical': ['طبي', '', 'Medical'], 'at.ex.family': ['عائلي', '', 'Family'], 'at.ex.official': ['رسمي', '', 'Official'], 'at.ex.other': ['آخر', 'تاني', 'Other'],
    'at.nostu': ['لا طلبة في هذا الفصل بعد.', 'لسه مفيش طلبة في الفصل ده.', 'No students in this class yet.'], 'at.noclass': ['أنشئ الفصول وأضف الطلبة أولًا.', 'اعمل الفصول وضيف الطلبة الأول.', 'Create classes and add students first.'],
    'at.notday': ['ليس يوم دراسة.', 'مش يوم دراسة.', 'Not a school day.'],
    'ru.h': ['قرب قواعد الغياب', 'قريبين من قواعد الغياب', 'Near an absence rule'], 'ru.lead': ['عدد الأيام مقابل كل قاعدة، والتاريخ الذي تُبلغ فيه بالمعدل الحالي. حقائق لا «درجة خطورة».', 'عدد الأيام قصاد كل قاعدة، والتاريخ اللي هتوصل فيه بالمعدل الحالي. حقائق مش «درجة خطورة».', 'Days counted against each rule, and the date it would be met at the current pace. Facts, not a “risk score”.'],
    'ru.off': ['قواعد الغياب غير مفعّلة. فعّلها واكتب أرقامها من «الإعداد».', 'قواعد الغياب مش متفعّلة. فعّلها واكتب أرقامها من «الإعداد».', 'Absence rules are off. Switch them on and set their numbers in “Setup”.'],
    'ru.src': ['حسب ما نُشر عن قرارات الوزارة؛ راجع تعليمات مديريتكم الحالية.', 'حسب اللي اتنشر عن قرارات الوزارة؛ راجع تعليمات مديريتكم الحالية.', 'As reported of the ministry’s rules; check your directorate’s current instructions.'],
    'ru.consec': ['{n} يومًا متصلًا من {m}', '{n} يوم ورا بعض من {m}', '{n} consecutive days of {m}'], 'ru.separate': ['{n} يومًا منفصلًا من {m}', '{n} يوم متفرق من {m}', '{n} separate days of {m}'], 'ru.pct': ['{n} يوم غياب من {a} يسمح بها حدّ الحضور {m}% هذا العام', '{n} يوم غياب من {a} يسمح بيهم حد الحضور {m}% السنة دي', '{n} days absent of the {a} that a {m}% attendance limit allows this year'],
    'ru.left': ['باقٍ {n}', 'فاضل {n}', '{n} left'], 'ru.met': ['بلغ القاعدة في {d}', 'وصل للقاعدة في {d}', 'Rule met on {d}'], 'ru.date': ['بالمعدل الحالي: {d}', '', 'At this pace: {d}'],
    'ru.none': ['لا أحد قريب من قاعدة (5 أيام أو أقل).', 'مفيش حد قريب من قاعدة (٥ أيام أو أقل).', 'Nobody is near a rule (5 days or fewer).'], 'ru.within': ['يظهر من بقي له 5 أيام أو أقل.', 'بيظهر اللي فاضله ٥ أيام أو أقل.', 'Shows those with 5 days or fewer left.'],
    'pt.h': ['أنماط الغياب والتأخر', '', 'Absence and lateness patterns'], 'pt.lead': ['أعداد، وليست نسبًا، لأن الأعداد صغيرة. الأيام صفوف والحصص أعمدة.', 'أعداد، مش نسب، لأن الأعداد صغيرة. الأيام صفوف والحصص أعمدة.', 'Counts, not percentages, because the numbers are small. Days are rows, periods columns.'],
    'pt.scope': ['النطاق', '', 'Scope'], 'pt.school': ['المدرسة كلها', '', 'The whole school'], 'pt.absent': ['غياب', '', 'Absences'], 'pt.late': ['تأخر', 'تأخير', 'Late arrivals'],
    'pt.subj': ['حسب المادة (بالحصة)', '', 'By subject (period mode)'], 'pt.first': ['التأخر في الحصة الأولى: {n}', 'التأخير في أول حصة: {n}', 'Late in the first period: {n}'], 'pt.none': ['لا بيانات حضور بعد.', 'لسه مفيش بيانات حضور.', 'No attendance data yet.'],
    'hs.h': ['الحضور هذا العام', 'الحضور السنة دي', 'Attendance this year'], 'hs.counts': ['{a} يوم غياب ({u} بلا عذر) · {l} مرة تأخر · من {d} يوم دراسة', '{a} يوم غياب ({u} من غير عذر) · {l} مرة تأخير · من {d} يوم دراسة', '{a} days absent ({u} unexcused) · {l} late · of {d} school days'],
    'hs.pat': ['أنماط هذا الطالب (مستكشف الأنماط)', 'أنماط الطالب ده (مستكشف الأنماط)', 'This student’s patterns (pattern explorer)'], 'hs.flag': ['يستحق النظر: {d} = {v} ({n} مرات)', 'يستاهل نبص عليه: {d} = {v} ({n} مرات)', 'Worth a look: {d} = {v} ({n} times)'],
    'hs.noflag': ['لا قيمة تتكرر بما يكفي لتستحق النظر.', 'مفيش قيمة بتتكرر كفاية علشان نبص عليها.', 'No value repeats enough to be worth a look.'],
    'hs.c.small': ['عدد قليل من المرات: قد يكون صدفة.', 'عدد مرات قليل: ممكن يكون صدفة.', 'Few occurrences: it may be chance.'], 'hs.c.exposure': ['يوم أو حصة تتكرر في الجدول أكثر من غيرها قد تظهر أكثر لهذا السبب وحده.', 'يوم أو حصة بتتكرر في الجدول أكتر ممكن تظهر أكتر للسبب ده بس.', 'A day or period that occurs more often on the timetable may show up more for that reason alone.'],
    'hs.c.missing': ['بعض السجلات أيام غياب كاملة، بلا حصة ولا مادة.', 'بعض السجلات أيام غياب كاملة، من غير حصة ولا مادة.', 'Some records are whole days away, with no period or subject.'], 'hs.c.confound': ['قيمتان تظهران معًا غالبًا: لا يمكن الفصل بينهما من هذه السجلات.', 'قيمتين بيظهروا مع بعض غالبًا: منقدرش نفصل بينهم من السجلات دي.', 'Two values mostly occur together: these records cannot tell them apart.'],
    'dim.wd': ['اليوم', '', 'Day'], 'dim.tb': ['وقت اليوم', '', 'Time of day'], 'dim.act': ['المادة', '', 'Subject'], 'dim.p': ['الحصة', '', 'Period'],
    'rp.h': ['تقرير المدير الأسبوعي', '', 'The principal’s weekly report'], 'rp.week': ['أسبوع {a} – {b}', '', 'Week {a} – {b}'], 'rp.prev': ['الأسبوع السابق', 'الأسبوع اللي فات', 'Previous week'], 'rp.next': ['الأسبوع التالي', 'الأسبوع الجاي', 'Next week'],
    'rp.rate': ['نسبة الحضور حسب الصف', '', 'Attendance rate by grade'], 'rp.rate.h': ['الحضور = الحصص الحاضرة ÷ الحصص المسجّلة؛ المتأخر حاضر، والغياب بعذر يُعدّ وحده. تُخفى الصفوف التي فيها أقل من 5 طلبة.', 'الحضور = الحصص الحاضرة ÷ الحصص المتسجّلة؛ المتأخر حاضر، والغياب بعذر بيتعد لوحده. الصفوف اللي فيها أقل من ٥ طلبة مستخبية.', 'Rate = present periods ÷ recorded periods; late counts as present, excused is counted apart. Grades with fewer than 5 students are hidden.'],
    'rp.grade': ['الصف', '', 'Grade'], 'rp.pct': ['الحضور %', '', 'Attendance %'], 'rp.rec': ['مسجّل', 'متسجّل', 'Recorded'], 'rp.exc': ['بعذر', '', 'Excused'], 'rp.small': ['أقل من 5: لا تُعرض الأرقام', '', 'Fewer than 5: not shown'],
    'rp.staff': ['غياب الموظفين والتغطية', '', 'Staff absence and cover'], 'rp.abs': ['أيام غياب موظفين', '', 'Staff absence days'], 'rp.gaps': ['حصص احتاجت تغطية', 'حصص كانت محتاجة تغطية', 'Periods needing cover'], 'rp.cov': ['غُطّيت', 'اتغطّت', 'Covered'], 'rp.unc': ['بلا تغطية', 'من غير تغطية', 'Uncovered'],
    'rp.near': ['طلبة قرب قاعدة غياب: {n} (الأسماء عند شؤون الطلبة)', 'طلبة قريبين من قاعدة غياب: {n} (الأسامي عند شؤون الطلبة)', 'Students near an absence rule: {n} (names with student affairs)'], 'rp.print': ['اطبع التقرير', '', 'Print the report'], 'rp.csv': ['CSV', '', 'CSV']
  };
  (function () { var T2 = {}; for (var k in S) T2['sc.' + k] = S[k]; H.i18n.add(T2); })();
  var CODES = ['', 'A', 'L', 'E', 'O'], EX = ['medical', 'family', 'official', 'other'];
  function I() { return X.inst(); }
  function mode() { return (I().att && I().att.mode) || 'period'; }
  function cal() { var y = I().year || {}; return { start: y.start || '2000-01-01', end: y.end || '2100-01-01', days: X.days(), closed: I().closed || [] }; }
  function roster(cls) { return X.list('students').filter(function (s) { return s.cls === cls && s.status !== 'left'; }).sort(function (a, b) { return String(a.code || '').localeCompare(String(b.code || ''), 'en', { numeric: true }) || String(a.name).localeCompare(String(b.name), 'ar', { numeric: true }); }); }
  function recOf(cls, date) { return X.clone(X.byId('att', cls + '_' + date)) || { id: cls + '_' + date, cls: cls, date: date, mode: mode(), m: {}, x: {}, closed: [] }; }
  function curPeriod() { var bl = X.bells(), ns = SB.nowSlot(bl, X.nowMin()); return ns.cur > -1 ? ns.cur : ns.next > -1 ? ns.next : 0; }
  function codeAt(rec, sid, p) { var v = String((rec.m || {})[sid] || ''); if (rec.mode === 'day') return v === '.' ? '' : v; var c = v[p] || '.'; return c === '.' ? '' : c; }
  function setCode(rec, sid, p, c) {
    var P = X.periods();
    if (rec.mode === 'day') { if (c) rec.m[sid] = c; else delete rec.m[sid]; return; }
    var v = String(rec.m[sid] || ''); while (v.length < P) v += '.';
    v = v.slice(0, p) + (c || '.') + v.slice(p + 1);
    if (/^\.+$/.test(v)) delete rec.m[sid]; else rec.m[sid] = v;
  }
  function closedAt(date, p) {
    if (date < X.today()) return true; if (date > X.today()) return false;
    var b = X.bells().filter(function (x) { return x.kind === 'lesson' && x.n === p; })[0]; return !!b && X.nowMin() > X.toMin(b.end) + 20;
  }

  function attView(a, b, c) {
    if (a === 'rules') return rulesView();
    if (a === 'patterns') return patternsView();
    var cls = X.classes(), cid = X.attClass && X.byId('units', X.attClass) ? X.attClass : (cls[0] ? cls[0].id : ''), date = /^\d{4}-\d{2}-\d{2}$/.test(X.attDate || '') ? X.attDate : X.today();
    var sub = subnav('mark');
    if (!cid) { X.page('att', t('at.h'), tt('at.lead'), sub + '<section class="msch-card"><p>' + tt('at.noclass') + '</p></section>'); return; }
    var rec = recOf(cid, date), md = rec.mode || mode(), P = X.periods(), p = X.attP != null ? X.attP : curPeriod(), R = roster(cid), off = !AT.isSchoolDay(cal(), date);
    rec.mode = md;
    var closed = md === 'period' ? closedAt(date, p) && (rec.open || []).indexOf(p) < 0 : date < X.today() && !(rec.open || []).length;
    var cnt = { A: 0, L: 0, E: 0 }; R.forEach(function (s) { var cc = rec.x && rec.x[s.id] ? 'E' : codeAt(rec, s.id, p); if (cnt[cc] != null) cnt[cc]++; });
    var tools = '<div class="msch-tools"><div class="fld"><label for="sc-acls">' + tt('at.cls') + '</label><select id="sc-acls">' + cls.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === cid ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="fld"><label for="sc-adate">' + tt('at.date') + '</label><input type="date" id="sc-adate" value="' + date + '"></div>' +
      '<div class="fld"><label for="sc-amd">' + tt('f.att.mode') + '</label><select id="sc-amd"><option value="period"' + (md === 'period' ? ' selected' : '') + '>' + tt('at.mode.period') + '</option><option value="day"' + (md === 'day' ? ' selected' : '') + '>' + tt('at.mode.day') + '</option></select></div></div>' +
      (md === 'period' ? '<div class="msch-seg msch-pick" role="group" aria-label="' + tt('at.period') + '">' + Array.apply(null, { length: P }).map(function (_, q) { return '<button type="button" data-ap="' + q + '" aria-pressed="' + (q === p) + '">' + n(q + 1) + '</button>'; }).join('') + '</div>' : '');
    var list = R.length ? '<ul class="msch-roll" aria-label="' + tt('at.mark') + '">' + R.map(function (s) {
      var cc = codeAt(rec, s.id, p), ex = rec.x && rec.x[s.id];
      return '<li class="c-' + (ex ? 'E' : cc || 'P') + '"><button type="button" data-st="' + esc(s.id) + '"' + (closed ? ' disabled' : '') + ' aria-label="' + esc(s.name + ': ' + t('at.c.' + (ex ? 'E' : cc))) + '"><span class="num">' + esc(n(s.code || '')) + '</span><b dir="auto">' + esc(s.name) + '</b><span class="msch-mk">' + markIcon(ex ? 'E' : cc) + tt('at.c.' + (ex ? 'E' : cc)) + '</span></button>' +
        ((cc === 'A' || ex) ? '<select data-ex="' + esc(s.id) + '" aria-label="' + esc(t('at.excuse') + ' ' + s.name) + '"' + (closed ? ' disabled' : '') + '><option value="">' + tt('at.excuse') + ': —</option>' + EX.map(function (k) { return '<option value="' + k + '"' + (ex === k ? ' selected' : '') + '>' + tt('at.ex.' + k) + '</option>'; }).join('') + '</select>' : '') + '</li>';
    }).join('') + '</ul>' : '<p class="muted">' + tt('at.nostu') + '</p>';
    var body = sub + '<section class="msch-card">' + tools + (off ? '<p class="msch-note warn">' + tt('at.notday') + '</p>' : '') + (closed ? '<p class="msch-note">' + ic('clock') + '<span>' + tt('at.closed') + '</span> <button type="button" class="btn" id="sc-reopen">' + tt('at.reopen') + '</button></p>' : '') +
      '<p class="msch-attcount" role="status">' + esc(t('at.count', { a: n(cnt.A), l: n(cnt.L), e: n(cnt.E), n: n(R.length) })) + '</p><p class="row">' + (md === 'period' && p > 0 ? '<button type="button" class="btn" id="sc-same"' + (closed ? ' disabled' : '') + '>' + tt('at.same') + '</button>' : '') + '<button type="button" class="btn ghost" id="sc-allp"' + (closed ? ' disabled' : '') + '>' + tt('at.allp') + '</button></p>' + list + '</section>';
    var m = X.page('att', t('at.h') + ': ' + X.unitName(cid), esc(t('at.lead')) + ' · ' + (md === 'period' ? esc(t('periodName', { p: n(p + 1) })) + ' · ' : '') + X.fmtDate(date), body);
    $('#sc-acls', m).addEventListener('change', function () { X.attClass = this.value; X.render(); });
    $('#sc-adate', m).addEventListener('change', function () { if (this.value) { X.attDate = this.value; X.render(); } });
    $('#sc-amd', m).addEventListener('change', function () { var r = recOf(cid, date); if (Object.keys(r.m || {}).length) { r.m = {}; } r.mode = this.value; X.put('att', r, true).then(X.render); });
    $$('[data-ap]', m).forEach(function (bt) { bt.addEventListener('click', function () { X.attP = +bt.getAttribute('data-ap'); X.render(); }); });
    function write(fn) { var r = recOf(cid, date); r.mode = md; fn(r); r.by = 'device'; return X.put('att', r, true).then(function () { var y = window.scrollY; X.render(); window.scrollTo(0, y); }); }
    $$('[data-st]', m).forEach(function (bt) { bt.addEventListener('click', function () { var sid = bt.getAttribute('data-st'); write(function (r) { var cur = r.x && r.x[sid] ? 'E' : codeAt(r, sid, p), nx = CODES[(CODES.indexOf(cur) + 1) % CODES.length]; if (r.x) delete r.x[sid]; setCode(r, sid, p, nx); }).then(function () { var f = $('[data-st="' + sid + '"]', X.main); if (f) f.focus(); }); }); });
    $$('[data-ex]', m).forEach(function (s) { s.addEventListener('change', function () { var sid = s.getAttribute('data-ex'), v = s.value; write(function (r) { r.x = r.x || {}; if (v) r.x[sid] = v; else delete r.x[sid]; }); }); });
    var same = $('#sc-same', m); if (same) same.addEventListener('click', function () { write(function (r) { R.forEach(function (s) { setCode(r, s.id, p, codeAt(r, s.id, p - 1)); }); }); });
    var allp = $('#sc-allp', m); if (allp) allp.addEventListener('click', function () { var old = recOf(cid, date); write(function (r) { R.forEach(function (s) { setCode(r, s.id, p, ''); }); }).then(function () { X.undoBar(t('at.allp'), function () { X.put('att', old, true).then(X.render); }); }); });
    var ro = $('#sc-reopen', m); if (ro) ro.addEventListener('click', function () { write(function (r) { r.open = (r.open || []).concat([md === 'period' ? p : 0]); }); });
    void b; void c;
  }
  function markIcon(c) { return c === 'A' ? ic('close') : c === 'L' || c === 'O' ? ic('clock') : c === 'E' ? ic('admin') : ic('check'); }
  function subnav(cur) { return '<nav class="msch-subnav" aria-label="' + tt('at.h') + '"><ul>' + [['mark', '#schools/att'], ['rules', '#schools/att/rules'], ['patterns', '#schools/att/patterns']].map(function (x) { return '<li><a href="' + x[1] + '"' + (x[0] === cur ? ' aria-current="page"' : '') + '>' + tt('at.' + x[0]) + '</a></li>'; }).join('') + '</ul></nav>'; }

  /* ---------- rules ---------- */
  function rulesFor(s) {
    var A = I().att || {}, cls = X.byId('units', s.cls) || {}, pct = A.pct ? A.pct[cls.stage] : 0;
    return { consec: A.consec || 0, separate: A.separate || 0, pct: pct || 0, pctCountsExcused: A.countsExcused !== false };
  }
  function upToFor(cls, upTo) { return X.byId('att', cls + '_' + upTo) ? upTo : X.addDays(upTo, -1); }
  function checkAll(upTo) {
    var ix = AT.index(X.list('att')), C = cal();
    return X.list('students').filter(function (s) { return s.status !== 'left' || s.until; }).map(function (s) { var r = AT.check(C, s, ix, upToFor(s.cls, upTo), rulesFor(s)); r.s = s; return r; });
  }
  X.attNearCount = function (upTo) { if (!(I().att && I().att.on)) return 0; return AT.near(checkAll(upTo || X.today())).length; };
  function ruleText(r) {
    if (r.k === 'consec') return t('ru.consec', { n: n(r.met ? r.max : r.n), m: n(r.limit) });
    if (r.k === 'separate') return t('ru.separate', { n: n(r.n), m: n(r.limit) });
    return t('ru.pct', { n: n(r.n), a: n(r.allowed), m: n(r.limit) });
  }
  function rulesView() {
    var A = I().att || {}, sub = subnav('rules');
    if (!A.on) { X.page('att', t('ru.h'), tt('ru.lead'), sub + '<section class="msch-card"><p>' + tt('ru.off') + ' <a href="#schools/setup/country">' + tt('set.country') + '</a></p></section>'); return; }
    var res = AT.near(checkAll(X.today()));
    var rows = res.map(function (r) {
      var near = r.rules.filter(function (x) { return x.met || (x.left != null && x.left <= 5 && (x.n > 0 || x.k === 'pct')); });
      return '<tr><th scope="row"><a href="#schools/students/' + esc(r.s.id) + '" dir="auto">' + esc(r.s.name) + '</a></th><td>' + esc(X.unitName(r.s.cls)) + '</td><td>' + near.map(function (x) {
        var w = x.k === 'pct' ? Math.min(100, Math.round(x.n / Math.max(1, x.allowed) * 100)) : Math.min(100, Math.round((x.k === 'consec' ? x.n : x.n) / Math.max(1, x.limit) * 100));
        return '<div class="msch-rule"><span>' + esc(ruleText(x)) + '</span><span class="msch-bar"><i data-w="' + w + '"></i></span><span class="muted">' + (x.met ? esc(t('ru.met', { d: '' })) + X.fmtDate(x.metOn || X.today()) : esc(t('ru.left', { n: n(x.left) })) + (x.date ? ' · ' + esc(t('ru.date', { d: '' })) + X.fmtDate(x.date) : '')) + '</span></div>';
      }).join('') + '</td></tr>';
    }).join('');
    var body = sub + '<section class="msch-card"><p class="hint">' + tt(I().country === 'EG' ? 'ru.src' : 'ru.within') + '</p>' + (res.length ? '<div class="msch-scroll"><table class="msch-tbl"><thead><tr><th>' + tt('st.name') + '</th><th>' + tt('at.cls') + '</th><th>' + tt('at.rules') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div><p class="row"><button class="btn ghost" type="button" id="sc-rprint">' + ic('print') + tt('print') + '</button><button class="btn ghost" type="button" id="sc-rcsv">CSV</button></p>' : '<p class="msch-ok">' + ic('check') + tt('ru.none') + '</p>') + '</section>';
    var m = X.page('att', t('ru.h'), tt('ru.lead'), body);
    var pr = $('#sc-rprint', m); if (pr) pr.addEventListener('click', function () { X.printNow(X.printHead(t('ru.h'), '') + $('.msch-tbl', m).outerHTML + '<p class="msch-pnote">' + tt('ru.lead') + '</p>'); });
    var cs = $('#sc-rcsv', m); if (cs) cs.addEventListener('click', function () { X.download(X.fileName('near-rules', 'csv'), 'text/csv;charset=utf-8', IM.toCsv([[t('stu.code'), t('st.name'), t('at.cls'), t('at.rules')]].concat(res.map(function (r) { return [r.s.code || '', r.s.name, X.unitName(r.s.cls), r.rules.map(ruleText).join(' | ')]; })))); });
  }

  /* ---------- patterns ---------- */
  function subjAt(cls, wd, p) { var v = X.published(); if (!v) return ''; var d = X.days().indexOf(wd), hit = ''; v.placements.forEach(function (pl) { if (pl.d !== d) return; var l = X.byId('lessons', pl.l); if (l && l.cls === cls && p >= pl.p && p < pl.p + (l.length || 1)) hit = l.subj; }); return hit; }
  function patternsView() {
    var cls = X.classes(), scope = X.patScope && (X.patScope === 'all' || X.byId('units', X.patScope)) ? X.patScope : 'all', P = X.periods(), D = X.days();
    var atts = X.list('att').filter(function (r) { return scope === 'all' || r.cls === scope; });
    var hm = AT.heat(atts, P), mx = 0; Object.keys(hm).forEach(function (k) { mx = Math.max(mx, hm[k].A + hm[k].L); });
    function lv(v) { return !v ? 0 : Math.min(4, 1 + Math.floor(v / Math.max(1, mx) * 3.99)); }
    var heat = function (c) { return '<div class="msch-scroll"><table class="msch-heat"><caption>' + tt('pt.' + (c === 'A' ? 'absent' : 'late')) + '</caption><thead><tr><th></th>' + Array.apply(null, { length: P }).map(function (_, p) { return '<th scope="col" class="num">' + n(p + 1) + '</th>'; }).join('') + '</tr></thead><tbody>' + D.map(function (w) { return '<tr><th scope="row">' + esc(X.wd(w)) + '</th>' + Array.apply(null, { length: P }).map(function (_, p) { var e = hm[w + '|' + p], v = e ? e[c] : 0; return '<td class="lv' + lv(v) + '">' + (v ? n(v) : '') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; };
    var bs = AT.bySubject(atts, subjAt), sk = Object.keys(bs).sort(function (a, b) { return (bs[b].A + bs[b].L) - (bs[a].A + bs[a].L); });
    var first = 0; Object.keys(hm).forEach(function (k) { if (/\|0$/.test(k)) first += hm[k].L; });
    var body = subnav('patterns') + '<section class="msch-card"><div class="msch-tools"><div class="fld"><label for="sc-psc">' + tt('pt.scope') + '</label><select id="sc-psc"><option value="all">' + tt('pt.school') + '</option>' + cls.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === scope ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></div></div>' +
      (atts.length ? '<div class="msch-split even">' + heat('A') + heat('L') + '</div><p>' + esc(t('pt.first', { n: n(first) })) + '</p>' + (sk.length ? '<h3>' + tt('pt.subj') + '</h3>' + window.HubCharts.bars({ bars: sk.slice(0, 10).map(function (s) { return { label: X.subjName(s), tick: (X.subjShort ? X.subjShort(s) : X.subjName(s)).slice(0, 8), n: bs[s].A + bs[s].L }; }), label: t('pt.subj'), whatWord: t('subj.name'), valueWord: t('pt.absent') + ' + ' + t('pt.late') }) : '') : '<p class="muted">' + tt('pt.none') + '</p>') + '</section>';
    var m = X.page('att', t('pt.h'), tt('pt.lead'), body);
    $('#sc-psc', m).addEventListener('change', function () { X.patScope = this.value; X.render(); });
  }

  /* ---------- one student's history (on the student card) ---------- */
  X.studentHistory = function (s) {
    var C = cal(), ix = AT.index(X.list('att').filter(function (r) { return r.cls === s.cls || (r.m && r.m[s.id]); })), r = AT.check(C, s, ix, upToFor(s.cls, X.today()), rulesFor(s)), late = 0;
    Object.keys(ix[s.id] || {}).forEach(function (d) { var st = AT.dayState(ix[s.id][d]); if (st === 'L') late++; });
    var h = '<section class="msch-hist"><h3>' + tt('hs.h') + '</h3><p>' + esc(t('hs.counts', { a: n(r.absent), u: n(r.unexcused), l: n(late), d: n(r.days) })) + '</p>' +
      ((I().att && I().att.on) ? '<ul class="msch-list">' + r.rules.map(function (x) { return '<li><span>' + esc(ruleText(x)) + '</span><span class="muted">' + (x.met ? esc(t('ru.met', { d: '' })) + X.fmtDate(x.metOn || X.today()) : esc(t('ru.left', { n: n(x.left) }))) + '</span></li>'; }).join('') + '</ul>' : '');
    var E = window.HubCasesEngine;
    if (E && E.patterns) {
      var v = X.published(), times = X.bells().filter(function (b) { return b.kind === 'lesson'; });
      /* a whole day away is one incident (no period); periods missed within a day are one each, with the subject and
         the period as the "place"; school periods are all in the morning, so the time-of-day band is left out */
      var mine = X.list('att').filter(function (x) { return x.cls === s.cls && x.m && x.m[s.id]; }).map(function (x) { var y = X.clone(x), v = String(y.m[s.id]); if (v.length > 1 && /^[AE.]+$/.test(v) && v.replace(/\./g, '').length === v.length) y.m[s.id] = v.indexOf('A') > -1 ? 'A' : 'E'; return y; });
      var inc = AT.incidents(mine, s.id, { start: function () { return ''; }, subject: function (c, d, p) { return X.subjName(subjAt(c, X.weekdayOf(d), p)); }, room: function (c, d, p) { return t('periodName', { p: p + 1 }); } });
      if (inc.length) {
        var nsub = {}; X.list('lessons').forEach(function (l) { if (l.cls === s.cls) nsub[l.subj] = 1; });
        var pat = E.patterns(inc, { k: { act: Math.max(2, Object.keys(nsub).length) } });
        h += '<h3>' + tt('hs.pat') + '</h3>' + (pat.flagged.length ? '<ul class="msch-list">' + pat.flagged.map(function (f) { return '<li>' + esc(t('hs.flag', { d: t('dim.' + f.dim), v: f.dim === 'wd' ? X.wd(+f.v) : f.v, n: n(f.n) })) + '</li>'; }).join('') + '</ul>' : '<p class="muted">' + tt('hs.noflag') + '</p>') +
          '<ul class="msch-cautions">' + pat.cautions.filter(function (c) { return c !== 'missing' || inc.some(function (e) { return !e.act; }); }).map(function (c) { return '<li>' + tt('hs.c.' + c) + '</li>'; }).join('') + '</ul>';
      }
      void v;
    }
    return h + '</section>';
  };

  /* ---------- the principal's weekly report ---------- */
  function weekOf(date) { var d = date, first = X.days()[0]; for (var i = 0; i < 7 && X.weekdayOf(d) !== first; i++) d = X.addDays(d, -1); return d; }
  function reportsView() {
    var from = /^\d{4}-\d{2}-\d{2}$/.test(X.repWeek || '') ? X.repWeek : weekOf(X.today()), to = X.addDays(from, 6), P = X.periods();
    var atts = X.list('att').filter(function (r) { return r.date >= from && r.date <= to; });
    var grades = X.grades(), rows = [];
    grades.forEach(function (g) {
      var cl = X.classes().filter(function (c) { return c.parent === g.id; }), ids = {}, cnt = 0;
      cl.forEach(function (c) { roster(c.id).forEach(function (s) { ids[s.id] = 1; cnt++; }); });
      if (!cl.length) return;
      var rr = AT.rate(atts.filter(function (r) { return cl.some(function (c) { return c.id === r.cls; }); }), function (cid) { return roster(cid).map(function (s) { return s.id; }); }, P);
      rows.push({ g: g, n: cnt, r: rr });
    });
    var shown = rows.filter(function (x) { return x.n >= 5 && x.r.total; });
    var chart = shown.length ? window.HubCharts.bars({ bars: shown.map(function (x) { return { label: X.unitName(x.g.id), tick: X.unitName(x.g.id).replace(/^الصف /, '').slice(0, 14), n: Math.round(x.r.rate * 100) }; }), label: t('rp.rate'), whatWord: t('rp.grade'), valueWord: t('rp.pct') }) : '';
    var table = '<div class="msch-scroll"><table class="msch-tbl"><thead><tr><th>' + tt('rp.grade') + '</th><th>' + tt('rp.pct') + '</th><th>' + tt('rp.rec') + '</th><th>' + tt('rp.exc') + '</th></tr></thead><tbody>' + rows.map(function (x) { return '<tr><th scope="row">' + esc(X.unitName(x.g.id)) + '</th>' + (x.n < 5 ? '<td colspan="3" class="muted">' + tt('rp.small') + '</td>' : '<td class="num">' + (x.r.total ? n(Math.round(x.r.rate * 1000) / 10) : '—') + '</td><td class="num">' + n(x.r.total) + '</td><td class="num">' + n(x.r.excused) + '</td>') + '</tr>'; }).join('') + '</tbody></table></div>';
    /* staff absence and cover across the week's days */
    var absDays = 0, need = 0, cov = 0, unc = 0;
    X.list('days').filter(function (d) { return d.id >= from && d.id <= to; }).forEach(function (d) {
      absDays += (d.abs || []).length;
      var ctx = X.dayCtx(d.id); if (ctx.d < 0) return;
      SB.gaps(ctx).forEach(function (g) { need++; if (g.cover) cov++; else unc++; });
    });
    var near = X.attNearCount(to < X.today() ? to : X.today());
    var body = '<div class="msch-daynav"><a class="btn ghost" href="#schools/reports" id="sc-rpp">' + ic('back', 'flip') + tt('rp.prev') + '</a><span class="msch-wk">' + esc(t('rp.week', { a: '', b: '' }).replace(/\s*–\s*$/, '')) + X.fmtDate(from) + ' – ' + X.fmtDate(to) + '</span><a class="btn ghost" href="#schools/reports" id="sc-rpn">' + tt('rp.next') + ic('fwd') + '</a></div>' +
      '<div class="msch-split"><section class="msch-card"><h2>' + tt('rp.rate') + '</h2><p class="hint">' + tt('rp.rate.h') + '</p>' + chart + table + '</section>' +
      '<section class="msch-card"><h2>' + tt('rp.staff') + '</h2><ul class="msch-kvl one"><li><span>' + tt('rp.abs') + '</span><b class="num">' + n(absDays) + '</b></li><li><span>' + tt('rp.gaps') + '</span><b class="num">' + n(need) + '</b></li><li><span>' + tt('rp.cov') + '</span><b class="num">' + n(cov) + '</b></li><li><span>' + tt('rp.unc') + '</span><b class="num">' + n(unc) + '</b></li></ul>' +
      ((I().att && I().att.on) ? '<p class="msch-note">' + esc(t('rp.near', { n: n(near) })) + '</p>' : '') + '<p class="row"><button class="btn" type="button" id="sc-rpprint">' + ic('print') + tt('rp.print') + '</button><button class="btn ghost" type="button" id="sc-rpcsv">' + tt('rp.csv') + '</button></p></section></div>';
    var m = X.page('reports', t('rp.h'), '', body);
    $('#sc-rpp', m).addEventListener('click', function (e) { e.preventDefault(); X.repWeek = X.addDays(from, -7); X.render(); });
    $('#sc-rpn', m).addEventListener('click', function (e) { e.preventDefault(); X.repWeek = X.addDays(from, 7); X.render(); });
    $('#sc-rpprint', m).addEventListener('click', function () { X.printNow(X.printHead(t('rp.h'), X.fmtDate(from) + ' – ' + X.fmtDate(to)) + '<h3>' + tt('rp.rate') + '</h3>' + table + '<h3>' + tt('rp.staff') + '</h3>' + $('.msch-kvl', m).outerHTML + '<p class="msch-pnote">' + tt('rp.rate.h') + ' ' + tt('honest.short') + '</p>'); });
    $('#sc-rpcsv', m).addEventListener('click', function () { X.download(X.fileName('weekly-report', 'csv'), 'text/csv;charset=utf-8', IM.toCsv([[t('rp.grade'), t('rp.pct'), t('rp.rec'), t('rp.exc')]].concat(rows.map(function (x) { return x.n < 5 ? [X.unitName(x.g.id), t('rp.small'), '', ''] : [X.unitName(x.g.id), x.r.total ? String(Math.round(x.r.rate * 1000) / 10) : '', String(x.r.total), String(x.r.excused)]; })).concat([[], [t('rp.abs'), String(absDays)], [t('rp.gaps'), String(need)], [t('rp.cov'), String(cov)], [t('rp.unc'), String(unc)]]))); });
  }

  X.views.att = attView; X.views.reports = reportsView;
})();
