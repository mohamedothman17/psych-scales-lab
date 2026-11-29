/* «أوسوم للمدارس والجامعات»: staff and students. One by one (Enter saves and opens the next, the class or subject
   stays, a duplicate warning under the name as you type, an undo bar after each save) or all at once (paste from
   Excel or Google Sheets, CSV, our template, XLSX) through one flow: read, match columns, check each row, preview
   with fixes, import in one transaction, summary, undo the last import, export back. Data minimisation: no national
   ID, address, salary, religion, health, photos or date of birth, and the availability grid has no reason box. */
(function () {
  'use strict';
  var X = window.HubSchools, H = X.H, esc = H.esc, $ = H.$, $$ = H.$$, ic = H.ic, t = X.t, tt = X.tt, n = X.n, IM = window.HubSchoolsImport, CO = window.HubSchoolsCountries;
  var S = {
    'st.h': ['الموظفون', '', 'Staff'], 'st.lead': ['من يدرّس ماذا وكم، ومتى لا يستطيع. بالحد الأدنى من البيانات.', 'مين بيدرّس إيه وقد إيه، وإمتى مش هيقدر. بأقل بيانات ممكنة.', 'Who teaches what and how much, and when they cannot. With the least data needed.'],
    'st.min': ['لا نطلب: الرقم القومي، العنوان، الراتب، الديانة، الحالة الصحية، الصور، تاريخ الميلاد.', 'مش بنطلب: الرقم القومي، العنوان، المرتب، الديانة، الحالة الصحية، الصور، تاريخ الميلاد.', 'Not asked: national ID, address, salary, religion, health, photos, date of birth.'],
    'st.none': ['لا موظفين بعد. أضف أول اسم، أو الصق القائمة من Excel.', 'لسه مفيش موظفين. ضيف أول اسم، أو الصق القايمة من Excel.', 'No staff yet. Add the first name, or paste the list from Excel.'],
    'st.add': ['أضف واحدًا واحدًا', 'ضيف واحد واحد', 'Add one by one'], 'st.addall': ['أضف الكل مرة واحدة', 'ضيف الكل مرة واحدة', 'Add everyone at once'],
    'st.name': ['الاسم', '', 'Name'], 'st.short': ['الاسم المختصر', '', 'Short name'], 'st.short.h': ['للجدول، مثل «أ. منى»', 'للجدول، زي «أ. منى»', 'For the grid, e.g. “Ms Mona”'],
    'st.subjects': ['المواد', '', 'Subjects'], 'st.subject': ['المادة', '', 'Subject'], 'st.roles': ['الأدوار في المؤسسة', '', 'Roles in the institution'],
    'st.rank': ['الدرجة الوظيفية', '', 'Rank'], 'st.load': ['النصاب الأسبوعي', '', 'Weekly load'], 'st.load.h': ['يُقترح من الدرجة (حسب ما نُشر عن القانون 155 لسنة 2007).', 'بيتقترح من الدرجة (حسب اللي اتنشر عن القانون ١٥٥ لسنة ٢٠٠٧).', 'Suggested from the rank (as reported of Law 155/2007).'],
    'st.loadMax': ['أقصى نصاب', '', 'Maximum load'], 'st.dayMax': ['أقصى حصص في اليوم', '', 'Most periods a day'],
    'st.phone': ['رقم الموبايل (اختياري)', '', 'Mobile (optional)'], 'st.phone.h': ['للاحتياطي أو رسالة واتساب يرسلها المسؤول من هاتفه.', 'للاحتياطي أو رسالة واتساب يبعتها المسؤول من موبايله.', 'For cover calls or a WhatsApp message sent by the person in charge from their phone.'],
    'st.phone.bad': ['رقم لا يناسب أرقام موبايل {c}.', 'الرقم ده مش شبه أرقام موبايل {c}.', 'This does not look like a mobile number in {c}.'],
    'st.avail': ['أوقات لا يستطيع فيها', 'مواعيد مش هيقدر فيها', 'Times they cannot teach'], 'st.avail.h': ['اضغط على الخانة. لا نسأل عن السبب.', 'دوس على الخانة. مش بنسأل عن السبب.', 'Tap a cell. We do not ask why.'],
    'st.prefs': ['تفضيلات (تُراعى قدر الإمكان)', 'تفضيلات (بنراعيها على قد ما نقدر)', 'Preferences (followed where possible)'], 'st.avoidFirst': ['يفضّل ألا تكون أول حصة', 'يفضّل ميبقاش أول حصة', 'Prefers not the first period'], 'st.avoidLast': ['يفضّل ألا تكون آخر حصة', 'يفضّل ميبقاش آخر حصة', 'Prefers not the last period'], 'st.freeDay': ['يوم يفضّله بلا حصص', 'يوم يحب يبقى من غير حصص', 'Preferred free day'],
    'st.head': ['رئيس وحدة (للوحة المتابعة)', 'رئيس وحدة (للوحة المتابعة)', 'Head of a unit (for the live board)'],
    'st.assigned': ['المخصّص له {a} من {t}', 'متوزّع عليه {a} من {t}', '{a} assigned of {t}'], 'st.assigned0': ['{a} حصة في التوزيع', '', '{a} periods in the plan'],
    'st.del': ['احذف هذا الموظف', 'امسح الموظف ده', 'Delete this person'], 'st.back': ['كل الموظفين', '', 'All staff'],
    'st.dupe': ['يوجد اسم مشابه: {x}', 'فيه اسم شبهه: {x}', 'A similar name exists: {x}'], 'st.added': ['أُضيف {x}', 'اتضاف {x}', 'Added {x}'],
    'st.count': ['{n} موظفًا', '{n} موظف', '{n} staff'],
    'role.teacher': ['معلّم', 'مدرّس', 'Teacher'], 'role.principal': ['المدير', '', 'Principal'], 'role.ttc': ['مسؤول الجدول', '', 'Timetable officer'], 'role.other': ['إداري', '', 'Administrative'],
    'stu.h': ['الطلبة', '', 'Students'], 'stu.lead': ['كود المدرسة هو المفتاح؛ لا رقم قومي. ولي الأمر ورقمه اختياريان.', 'كود المدرسة هو المفتاح؛ مفيش رقم قومي. ولي الأمر ورقمه اختياري.', 'The school’s own code is the key; no national ID. Guardian and phone are optional.'],
    'stu.none': ['لا طلبة بعد في هذا الفصل.', 'لسه مفيش طلبة في الفصل ده.', 'No students in this class yet.'], 'stu.code': ['الكود', '', 'Code'], 'stu.cls': ['الفصل', '', 'Class'],
    'stu.gName': ['اسم ولي الأمر', '', 'Guardian name'], 'stu.gPhone': ['موبايل ولي الأمر', '', 'Guardian phone'], 'stu.status': ['الحالة', '', 'Status'],
    'stu.active': ['مقيد', 'مقيّد', 'Enrolled'], 'stu.left': ['انتقل أو ترك', 'اتنقل أو ساب', 'Moved or left'], 'stu.since': ['مقيد منذ (للمنقولين إلينا)', 'مقيد من (للي جايين لنا)', 'Enrolled since (transfers in)'], 'stu.until': ['حتى (للمنقولين من عندنا)', 'لحد (للي نقلوا من عندنا)', 'Until (transfers out)'],
    'stu.count': ['{n} طالبًا', '{n} طالب', '{n} students'], 'stu.all': ['كل الطلبة: {n}', '', 'All students: {n}'], 'stu.back': ['كل الطلبة', '', 'All students'], 'stu.del': ['احذف هذا الطالب', 'امسح الطالب ده', 'Delete this student'],
    'stu.noclass': ['أنشئ الفصول أولًا من «الإعداد».', 'اعمل الفصول الأول من «الإعداد».', 'Create the classes first in “Setup”.'], 'stu.dupe': ['يوجد في هذا الفصل اسم مشابه: {x}', 'فيه في الفصل ده اسم شبهه: {x}', 'A similar name is in this class: {x}'],
    'stu.codeUsed': ['هذا الكود مستعمل لـ {x}', 'الكود ده بتاع {x}', 'This code belongs to {x}'],
    'ex.csv': ['صدّر CSV', '', 'Export CSV'], 'ex.xlsx': ['صدّر Excel', '', 'Export Excel'],
    /* import */
    'imp.h.staff': ['أضف الموظفين مرة واحدة', 'ضيف الموظفين مرة واحدة', 'Add all staff at once'], 'imp.h.students': ['أضف الطلبة مرة واحدة', 'ضيف الطلبة مرة واحدة', 'Add all students at once'],
    'imp.lead': ['أربع طرق ومسار واحد: معاينة قبل الحفظ، وكل سطر فيه مشكلة يظهر بسببها، والتراجع عن آخر رفع.', 'أربع طرق ومسار واحد: معاينة قبل الحفظ، وكل سطر فيه مشكلة بيظهر بسببها، وتقدر ترجع في آخر رفع.', 'Four ways in, one flow: a preview before saving, every problem row shown with its reason, and undo for the last import.'],
    'imp.paste': ['الصق من Excel أو Google Sheets', '', 'Paste from Excel or Google Sheets'], 'imp.paste.h': ['حدّد الخلايا مع سطر العناوين، انسخ، ثم الصق هنا.', 'حدد الخلايا مع سطر العناوين، انسخ، والصق هنا.', 'Select the cells with the header row, copy, then paste here.'],
    'imp.csv': ['ارفع ملف CSV', '', 'Upload a CSV file'], 'imp.csv.h': ['يقبل UTF-8 والترميز العربي القديم (Windows-1256)، بالفاصلة أو الفاصلة المنقوطة أو Tab.', 'بيقبل UTF-8 والترميز العربي القديم (Windows-1256)، بالفاصلة أو الفاصلة المنقوطة أو Tab.', 'Accepts UTF-8 and the older Arabic encoding (Windows-1256), with commas, semicolons or tabs.'],
    'imp.tpl': ['نموذجنا الجاهز', '', 'Our ready template'], 'imp.tpl.h': ['نزّله، املأه في Excel أو Sheets، ثم ارفعه.', 'نزّله، املاه في Excel أو Sheets، وارفعه.', 'Download it, fill it in Excel or Sheets, then upload it.'],
    'imp.xlsx': ['ارفع ملف Excel', '', 'Upload an Excel file'], 'imp.xlsx.h': ['الورقة الأولى فقط، والقيم المحفوظة فيها.', 'الورقة الأولى بس، والقيم المحفوظة فيها.', 'The first sheet only, with its saved values.'],
    'imp.xlsx.no': ['متصفحك لا يقرأ ملفات Excel هنا. من Excel اختر «حفظ باسم» ثم «CSV UTF-8»، وارفع الملف الناتج.', 'المتصفح بتاعك مش بيقرا ملفات Excel هنا. من Excel اختار «حفظ باسم» وبعدين «CSV UTF-8»، وارفع الملف.', 'Your browser cannot read Excel files here. In Excel choose “Save as”, then “CSV UTF-8”, and upload that file.'],
    'imp.choose': ['اختر ملفًا', 'اختار ملف', 'Choose a file'], 'imp.tpl.csv': ['النموذج CSV', '', 'Template (CSV)'], 'imp.tpl.xlsx': ['النموذج Excel', '', 'Template (Excel)'],
    'imp.read': ['اقرأ ما لصقته', 'اقرا اللي لصقته', 'Read what you pasted'],
    'imp.nocache': ['هذا الملف فيه معادلات بلا قيم محفوظة: افتحه في Excel واحفظه مرة واحدة، ثم ارفعه.', 'الملف ده فيه معادلات من غير قيم محفوظة: افتحه في Excel واحفظه مرة، وبعدين ارفعه.', 'This file has formulas without saved values: open it in Excel and save it once, then upload it.'],
    'imp.notxlsx': ['هذا ليس ملف Excel يمكن قراءته.', 'ده مش ملف Excel ينفع يتقري.', 'This is not an Excel file that can be read.'], 'imp.empty': ['لم نجد سطورًا.', 'ملقيناش سطور.', 'No rows found.'],
    'imp.enc': ['قرأنا الملف بالترميز العربي القديم (Windows-1256). هل الأسماء ظاهرة صح؟', 'قرينا الملف بالترميز العربي القديم (Windows-1256). الأسامي ظاهرة صح؟', 'We read the file with the older Arabic encoding (Windows-1256). Do the names look right?'],
    'imp.enc.yes': ['نعم، تابع', 'أيوه، كمّل', 'Yes, continue'], 'imp.enc.no': ['لا، ارجع', 'لأ، ارجع', 'No, go back'],
    'imp.map': ['مطابقة الأعمدة', '', 'Matching the columns'], 'imp.map.h': ['تعرّفنا على الأعمدة من عناوينها بالعربية أو الإنجليزية. غيّر أي اختيار.', 'عرفنا الأعمدة من عناوينها بالعربي أو الإنجليزي. غيّر أي اختيار.', 'We recognised the columns from their headers in Arabic or English. Change any choice.'],
    'imp.noheader': ['لم نجد سطر عناوين، فقرأنا الأعمدة بترتيب النموذج.', 'ملقيناش سطر عناوين، فقرينا الأعمدة بترتيب النموذج.', 'No header row found, so the columns were read in the template’s order.'],
    'imp.ignore': ['تجاهل هذا العمود', 'سيب العمود ده', 'Ignore this column'], 'imp.sure': ['متأكد', '', 'sure'], 'imp.guess': ['تخمين', '', 'a guess'],
    'imp.banned': ['لن نحفظ عمود «{h}»: هذه بيانات لا يحتاجها النظام ({w}).', 'مش هنحفظ عمود «{h}»: دي بيانات النظام مش محتاجها ({w}).', 'Column “{h}” will not be kept: the system does not need this data ({w}).'],
    'ban.nid': ['رقم هوية', '', 'an ID number'], 'ban.religion': ['الديانة', '', 'religion'], 'ban.health': ['الصحة', '', 'health'], 'ban.address': ['العنوان', '', 'address'], 'ban.salary': ['الراتب', 'المرتب', 'salary'], 'ban.photo': ['صورة', '', 'a photo'],
    'imp.unknown': ['أعمدة لم نعرفها وسنتجاهلها: {h}', 'أعمدة معرفناهاش وهنسيبها: {h}', 'Columns we did not recognise and will ignore: {h}'],
    'imp.ready': ['جاهز', '', 'Ready'], 'imp.warns': ['تنبيه', '', 'Warning'], 'imp.errs': ['مشكلة', '', 'Problem'],
    'imp.onlybad': ['أظهر السطور التي فيها مشاكل فقط', 'وريّني السطور اللي فيها مشاكل بس', 'Show only rows with problems'],
    'imp.skip': ['تجاوز السطور التي فيها مشاكل', 'سيب السطور اللي فيها مشاكل', 'Skip rows with problems'],
    'imp.match': ['سطور تطابق سجلًا موجودًا', 'سطور بتطابق سجل موجود', 'Rows that match an existing record'], 'imp.upd': ['حدّث السجل الموجود', 'حدّث السجل الموجود', 'Update the existing record'], 'imp.addnew': ['أضفها كسجلات جديدة', 'ضيفها كسجلات جديدة', 'Add them as new records'],
    'imp.go': ['استورد {n} سطرًا', 'استورد {n} سطر', 'Import {n} rows'], 'imp.blocked': ['صحّح المشاكل أو اختر تجاوزها.', 'صلّح المشاكل أو اختار تسيبها.', 'Fix the problems or choose to skip them.'],
    'imp.bulk': ['إصلاح جماعي', '', 'Fix many at once'], 'imp.bulk.cls': ['{k} سطرًا بالفصل «{v}»', '{k} سطر بالفصل «{v}»', '{k} rows with class “{v}”'], 'imp.bulk.subj': ['المادة «{v}» ليست في القائمة', 'المادة «{v}» مش في القايمة', 'Subject “{v}” is not in the list'],
    'imp.to': ['انقلها إلى', 'حطها في', 'Move them to'], 'imp.rows': ['سطور', '', 'Rows'], 'imp.createall': ['أنشئ كل الفصول الناقصة ({n})', 'اعمل كل الفصول الناقصة ({n})', 'Create all missing classes ({n})'], 'imp.more': ['و{n} قيم أخرى: استعمل «أنشئ كل الفصول الناقصة» أو صحّحها في الملف.', 'و{n} قيم تانية: استخدم «اعمل كل الفصول الناقصة» أو صلّحها في الملف.', 'And {n} more values: use “Create all missing classes” or fix them in the file.'], 'imp.create': ['أنشئ «{v}»', 'اعمل «{v}»', 'Create “{v}”'], 'imp.row': ['سطر', '', 'Row'], 'imp.st': ['الحالة', '', 'Status'],
    'err.req': ['ناقص', '', 'missing'], 'err.long': ['أطول من {max} حرفًا', 'أطول من {max} حرف', 'longer than {max}'], 'err.phone': ['رقم لا يناسب الدولة', 'الرقم مش مناسب للدولة', 'not a valid number for the country'], 'err.cls': ['الفصل غير موجود', 'الفصل مش موجود', 'class not found'],
    'err.subj': ['المادة غير موجودة', 'المادة مش موجودة', 'subject not in the list'], 'err.dup': ['الكود مكرر (سطر {row})', 'الكود متكرر (سطر {row})', 'code repeated (row {row})'], 'err.num': ['ليس عددًا مقبولًا', 'مش رقم مقبول', 'not an accepted number'],
    'warn.same': ['نفس الاسم في سطر {row}', '', 'same name as row {row}'], 'warn.exists': ['نفس الاسم موجود من قبل', 'نفس الاسم موجود قبل كده', 'same name already on this device'], 'warn.nophone': ['بلا رقم', 'من غير رقم', 'no phone'],
    'warn.subjlike': ['«{got}» اعتُبرت «{as}»', '«{got}» اتحسبت «{as}»', '“{got}” read as “{as}”'], 'warn.role': ['دور غير معروف: {got}', 'دور مش معروف: {got}', 'unknown role: {got}'],
    'imp.done': ['انتهى الاستيراد', 'الاستيراد خلص', 'Import finished'], 'imp.added': ['أُضيف', 'اتضاف', 'Added'], 'imp.updated': ['حُدّث', 'اتحدّث', 'Updated'], 'imp.skipped': ['تُجووز', 'اتساب', 'Skipped'],
    'imp.skipcsv': ['نزّل السطور المتجاوزة وأسبابها (CSV)', 'نزّل السطور اللي اتسابت وأسبابها (CSV)', 'Download the skipped rows and reasons (CSV)'],
    'imp.undo': ['ارجع في آخر رفع', '', 'Undo the last import'], 'imp.undone': ['رجعنا في آخر رفع: البيانات كما كانت قبله.', 'رجعنا في آخر رفع: البيانات زي ما كانت قبله.', 'The last import was undone: the data is as it was before it.'],
    'imp.last': ['آخر رفع: {a} مضاف و{u} محدّث، {d}', '', 'Last import: {a} added, {u} updated, {d}'], 'imp.again': ['رفع آخر', 'ارفع تاني', 'Another import'],
    'imp.newcls': ['فصول جديدة: {n}', '', 'New classes: {n}'], 'imp.newsubj': ['مواد جديدة: {n}', '', 'New subjects: {n}'], 'imp.reason': ['السبب', '', 'Reason'],
    'tpl.sheet': ['التعليمات', '', 'Instructions'],
    'tpl.i1': ['سطر واحد لكل شخص. امسح سطر المثال.', 'سطر واحد لكل شخص. امسح سطر المثال.', 'One row per person. Delete the example row.'],
    'tpl.i2': ['الأعمدة المطلوبة: {f}. الباقي اختياري.', '', 'Required columns: {f}. The rest are optional.'],
    'tpl.i3': ['أرقام الموبايل بصيغة {c}، مثل {e}.', 'أرقام الموبايل بصيغة {c}، زي {e}.', 'Mobile numbers in the {c} format, e.g. {e}.'],
    'tpl.i4': ['لا تُضف الرقم القومي ولا الديانة ولا الحالة الصحية ولا العنوان.', 'متضيفش الرقم القومي ولا الديانة ولا الحالة الصحية ولا العنوان.', 'Do not add national ID, religion, health or address.'],
    'tpl.i5': ['الفصول تُكتب كما في النظام، مثل «1/2».', 'الفصول تتكتب زي ما هي في النظام، زي «1/2».', 'Write classes as they are in the system, e.g. “1/2”.']
  };
  (function () { var T2 = {}; for (var k in S) T2['sc.' + k] = S[k]; H.i18n.add(T2); })();
  var ROLES = ['teacher', 'principal', 'deputy', 'stageSup', 'sa', 'psy', 'sw', 'ttc', 'other'];
  function roleName(k) { return ['deputy', 'stageSup', 'sa', 'psy', 'sw'].indexOf(k) > -1 ? X.word(k) : t('role.' + k); }
  X.roleName = roleName;
  function I() { return X.inst(); }
  function subjectsList() { return X.list('subjects').slice().sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'ar', { numeric: true }); }); }
  function load(id) { var s = 0; X.list('lessons').forEach(function (l) { if ((l.staff || []).indexOf(id) > -1) s += (l.perWeek | 0) * (l.length || 1); }); return s; }
  X.loadOf = load;
  function countryName() { return X.countryName(I().country || 'EG'); }

  /* ---------- staff ---------- */
  function staffView(a) {
    if (a === 'import') return importView('staff');
    imp = null;
    if (a && X.byId('staff', a)) return staffCard(a);
    var L = X.list('staff').slice().sort(function (x, y) { return String(x.name).localeCompare(String(y.name), 'ar', { numeric: true }); });
    var subs = subjectsList(), last = lastBatch('staff');
    var quick = '<section class="msch-card"><h2>' + tt('st.add') + '</h2><form id="sc-qs" class="msch-quick" autocomplete="off">' + X.fld('sc-qn', t('st.name'), X.inp('sc-qn', '', 'text', ' maxlength="80" enterkeyhint="next" required')) +
      X.fld('sc-qsub', t('st.subject'), '<select id="sc-qsub"><option value="">—</option>' + subs.map(function (s) { return '<option value="' + esc(s.id) + '"' + (X.lastQuickSubj === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select>') +
      '<button class="btn" type="submit">' + ic('plus') + tt('add') + '</button></form><p class="msch-dupe" id="sc-qdup" role="status"></p><p class="hint">' + tt('st.min') + '</p></section>';
    var bulk = '<section class="msch-card"><h2>' + tt('st.addall') + '</h2><p class="muted">' + tt('imp.lead') + '</p><p class="row"><a class="btn" href="#schools/staff/import">' + ic('download') + tt('st.addall') + '</a><button class="btn ghost" type="button" data-ex="csv">' + tt('ex.csv') + '</button><button class="btn ghost" type="button" data-ex="xlsx">' + tt('ex.xlsx') + '</button></p>' + undoLine(last) + '</section>';
    var rows = L.length ? '<ul class="msch-people">' + L.map(function (s) {
      var a2 = load(s.id), tg = s.loadTarget || 0, w = tg ? Math.round(a2 / tg * 100) : 0;
      return '<li><a class="nm" href="#schools/staff/' + esc(s.id) + '" dir="auto">' + esc(s.name) + '</a><span class="sub">' + esc((s.subjects || []).map(X.subjName).filter(Boolean).join('، ') || (s.roles || []).map(roleName).join('، ')) + '</span>' +
        ((s.roles || []).indexOf('teacher') > -1 ? '<span class="msch-load"><span class="msch-bar"><i data-w="' + Math.min(100, w) + '"' + (tg && a2 > tg ? ' class="over"' : '') + '></i></span><span>' + n(a2) + (tg ? '/' + n(tg) : '') + '</span></span>' : '<span class="msch-roles">' + (s.roles || []).map(function (r) { return '<span class="msch-tag">' + esc(roleName(r)) + '</span>'; }).join('') + '</span>') + '</li>';
    }).join('') + '</ul>' : '<p class="muted">' + tt('st.none') + '</p>';
    var m = X.page('staff', t('st.h'), tt('st.lead'), '<div class="msch-split">' + quick + bulk + '</div><section class="msch-card"><h2>' + esc(t('st.count', { n: n(L.length) })) + '</h2>' + rows + '</section>');
    bindQuickStaff(m); bindExport(m, 'staff'); bindUndo(m, last);
    var f = $('#sc-qn', m); if (X.focusQuick) { f.focus(); X.focusQuick = false; }
  }
  function bindQuickStaff(m) {
    var f = $('#sc-qn', m), dup = $('#sc-qdup', m);
    f.addEventListener('input', function () {
      var q = IM.norm(f.value), hit = q.length > 2 ? X.list('staff').filter(function (s) { return IM.norm(s.name) === q || (q.length > 4 && IM.norm(s.name).indexOf(q) > -1); })[0] : null;
      dup.textContent = hit ? t('st.dupe', { x: hit.name }) : '';
    });
    $('#sc-qs', m).addEventListener('submit', function (e) {
      e.preventDefault(); var name = IM.clean(f.value); if (!name) { f.focus(); return; }
      var sub = $('#sc-qsub', m).value; X.lastQuickSubj = sub;
      var rec = { id: X.rid(), name: name.slice(0, 80), short: '', roles: ['teacher'], subjects: sub ? [sub] : [], unavail: [] };
      if (I().ranks && I().ranks.length) rec.loadTarget = I().ranks[1] ? I().ranks[1].load : I().ranks[0].load;
      X.put('staff', rec, true).then(function () { X.focusQuick = true; X.render(); X.undoBar(t('st.added', { x: name }), function () { X.save([{ s: 'staff', del: rec.id }], true).then(X.render); }); });
    });
  }
  function staffCard(id) {
    var s = X.clone(X.byId('staff', id)), subs = subjectsList(), P = X.periods(), D = X.days(), ranks = I().ranks || [];
    var grid = '<table class="msch-avail"><thead><tr><th></th>' + Array.apply(null, { length: P }).map(function (_, p) { return '<th scope="col">' + n(p + 1) + '</th>'; }).join('') + '</tr></thead><tbody>' + D.map(function (w, d) {
      return '<tr><th scope="row">' + esc(X.wd(w, true)) + '</th>' + Array.apply(null, { length: P }).map(function (_, p) { var k = d + '-' + p, on = (s.unavail || []).indexOf(k) > -1; return '<td><button type="button" data-av="' + k + '" aria-pressed="' + on + '" aria-label="' + esc(X.wd(w) + ' ' + t('periodName', { p: p + 1 })) + '">' + n(p + 1) + '</button></td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table>';
    var a2 = load(id);
    var body = '<p><a href="#schools/staff">' + ic('back', 'flip') + tt('st.back') + '</a></p><form id="sc-sc" class="msch-split" novalidate><section class="msch-card"><h2>' + tt('st.h') + '</h2>' +
      X.fld('sc-n', t('st.name'), X.inp('sc-n', s.name, 'text', ' maxlength="80" required dir="auto"')) + X.fld('sc-sh', t('st.short'), X.inp('sc-sh', s.short, 'text', ' maxlength="12"'), t('st.short.h')) +
      '<fieldset class="msch-days"><legend>' + tt('st.roles') + '</legend>' + ROLES.map(function (r) { return '<label><input type="checkbox" name="rl" value="' + r + '"' + ((s.roles || []).indexOf(r) > -1 ? ' checked' : '') + '> ' + esc(roleName(r)) + '</label>'; }).join('') + '</fieldset>' +
      '<fieldset class="msch-days"><legend>' + tt('st.subjects') + '</legend>' + (subs.length ? subs.map(function (x) { return '<label><input type="checkbox" name="sj" value="' + esc(x.id) + '"' + ((s.subjects || []).indexOf(x.id) > -1 ? ' checked' : '') + '> ' + esc(x.name) + '</label>'; }).join('') : '<a href="#schools/setup/subjects">' + tt('set.subjects') + '</a>') + '</fieldset>' +
      X.fld('sc-ph', t('st.phone'), '<input type="tel" id="sc-ph" value="' + esc(s.phone ? (CO.phone(s.phone, I().country).national || s.phone) : '') + '" inputmode="tel" dir="ltr" autocomplete="off">', t('st.phone.h')) + '<p class="msch-err" id="sc-pherr" role="alert"></p>' +
      '<p class="hint">' + tt('st.min') + '</p></section>' +
      '<section class="msch-card"><h2>' + tt('st.load') + '</h2><p class="muted">' + esc(s.loadTarget ? t('st.assigned', { a: n(a2), t: n(s.loadTarget) }) : t('st.assigned0', { a: n(a2) })) + '</p><div class="msch-grid2">' +
      X.fld('sc-rk', t('st.rank'), '<input type="text" id="sc-rk" list="sc-rkl" value="' + esc(s.rank || '') + '" maxlength="40"><datalist id="sc-rkl">' + ranks.map(function (r) { return '<option value="' + esc(X.en() ? r.en : r.ar) + '">'; }).join('') + '</datalist>') +
      X.fld('sc-lt', t('st.load'), X.inp('sc-lt', s.loadTarget || '', 'number', ' min="0" max="40" inputmode="numeric"'), ranks.length ? t('st.load.h') : '') +
      X.fld('sc-lm', t('st.loadMax'), X.inp('sc-lm', s.loadMax || '', 'number', ' min="0" max="40" inputmode="numeric"')) + X.fld('sc-dm', t('st.dayMax'), X.inp('sc-dm', s.dayMax || '', 'number', ' min="0" max="12" inputmode="numeric"')) + '</div>' +
      '<h3>' + tt('st.avail') + '</h3><p class="hint">' + tt('st.avail.h') + '</p><div class="msch-scroll">' + grid + '</div>' +
      '<h3>' + tt('st.prefs') + '</h3><label class="msch-check"><input type="checkbox" id="sc-af"' + (s.prefs && s.prefs.avoidFirst ? ' checked' : '') + '> ' + tt('st.avoidFirst') + '</label><label class="msch-check"><input type="checkbox" id="sc-al"' + (s.prefs && s.prefs.avoidLast ? ' checked' : '') + '> ' + tt('st.avoidLast') + '</label>' +
      X.fld('sc-fd', t('st.freeDay'), '<select id="sc-fd"><option value="">—</option>' + D.map(function (w, d) { return '<option value="' + d + '"' + (s.prefs && String(s.prefs.freeDay) === String(d) ? ' selected' : '') + '>' + esc(X.wd(w)) + '</option>'; }).join('') + '</select>') +
      X.fld('sc-hd', t('st.head'), '<select id="sc-hd"><option value="">—</option>' + X.list('units').filter(function (u) { return u.kind !== 'class'; }).map(function (u) { return '<option value="' + esc(u.id) + '"' + (s.headOf === u.id ? ' selected' : '') + '>' + esc(X.unitName(u.id)) + '</option>'; }).join('') + '</select>') +
      '<p class="msch-end"><button class="btn primary" type="submit">' + tt('save') + '</button><button class="btn danger" type="button" id="sc-del">' + ic('trash') + tt('st.del') + '</button></p></section></form>';
    var m = X.page('staff', s.name, tt('st.min'), body);
    $$('[data-av]', m).forEach(function (b) { b.addEventListener('click', function () { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); }); });
    $('#sc-rk', m).addEventListener('change', function () { var v = IM.norm(this.value), r = ranks.filter(function (x) { return IM.norm(x.ar) === v || IM.norm(x.en) === v; })[0]; if (r && !$('#sc-lt', m).value) $('#sc-lt', m).value = r.load; });
    $('#sc-sc', m).addEventListener('submit', function (e) {
      e.preventDefault();
      var nm = IM.clean($('#sc-n', m).value); if (!nm) { $('#sc-n', m).focus(); return; }
      var ph = $('#sc-ph', m).value.trim(), pr = CO.phone(ph, I().country);
      if (ph && !pr.ok) { $('#sc-pherr', m).textContent = t('st.phone.bad', { c: countryName() }); $('#sc-ph', m).focus(); return; }
      s.name = nm; s.short = IM.clean($('#sc-sh', m).value).slice(0, 12); s.roles = $$('input[name=rl]:checked', m).map(function (x) { return x.value; }); if (!s.roles.length) s.roles = ['teacher'];
      s.subjects = $$('input[name=sj]:checked', m).map(function (x) { return x.value; }); s.phone = ph ? pr.e164 : '';
      s.rank = IM.clean($('#sc-rk', m).value).slice(0, 40); s.loadTarget = +$('#sc-lt', m).value || undefined; s.loadMax = +$('#sc-lm', m).value || undefined; s.dayMax = +$('#sc-dm', m).value || undefined;
      s.unavail = $$('[data-av][aria-pressed=true]', m).map(function (b) { return b.getAttribute('data-av'); });
      var fd = $('#sc-fd', m).value; s.prefs = { avoidFirst: $('#sc-af', m).checked, avoidLast: $('#sc-al', m).checked, freeDay: fd === '' ? undefined : +fd };
      s.headOf = $('#sc-hd', m).value || undefined;
      X.put('staff', s).then(function () { location.hash = '#schools/staff'; });
    });
    $('#sc-del', m).addEventListener('click', function () {
      var old = X.clone(X.byId('staff', id)), les = X.list('lessons').filter(function (l) { return (l.staff || []).indexOf(id) > -1; }).map(X.clone);
      X.save([{ s: 'staff', del: id }].concat(les.map(function (l) { var x = X.clone(l); x.staff = x.staff.filter(function (y) { return y !== id; }); return { s: 'lessons', put: x }; })), true).then(function () {
        location.hash = '#schools/staff'; X.undoBar(t('deleted') + ': ' + old.name, function () { X.save([{ s: 'staff', put: old }].concat(les.map(function (l) { return { s: 'lessons', put: l }; })), true).then(X.render); });
      });
    });
  }

  /* ---------- students ---------- */
  function studentsView(a) {
    if (a === 'import') return importView('students');
    imp = null;
    if (a && X.byId('students', a)) return studentCard(a);
    var cls = X.classes(), cur = X.stuClass && X.byId('units', X.stuClass) ? X.stuClass : (cls[0] ? cls[0].id : ''), last = lastBatch('students');
    var q = X.stuQuery || '', all = X.list('students'), L;
    if (q) { var nq = IM.norm(q); L = all.filter(function (s) { return IM.norm(s.name).indexOf(nq) > -1 || IM.norm(s.code || '') === nq; }).slice(0, 200); }
    else L = all.filter(function (s) { return s.cls === cur; });
    L.sort(function (x, y) { return String(x.code || '').localeCompare(String(y.code || ''), 'en', { numeric: true }) || String(x.name).localeCompare(String(y.name), 'ar', { numeric: true }); });
    var quick = cls.length ? '<section class="msch-card"><h2>' + tt('st.add') + '</h2><form id="sc-qa" class="msch-quick" autocomplete="off">' + X.fld('sc-qn', t('st.name'), X.inp('sc-qn', '', 'text', ' maxlength="80" enterkeyhint="next" required')) +
      X.fld('sc-qc', t('stu.cls'), '<select id="sc-qc">' + cls.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === (X.lastQuickCls || cur) ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select>') +
      '<button class="btn" type="submit">' + ic('plus') + tt('add') + '</button>' + X.fld('sc-qk', t('stu.code') + ' (' + t('optional') + ')', X.inp('sc-qk', '', 'text', ' maxlength="20" inputmode="numeric" dir="ltr"')) + '</form><p class="msch-dupe" id="sc-qdup" role="status"></p></section>' : '<section class="msch-card"><p>' + tt('stu.noclass') + ' <a href="#schools/setup/structure">' + tt('set.structure') + '</a></p></section>';
    var bulk = '<section class="msch-card"><h2>' + tt('st.addall') + '</h2><p class="muted">' + tt('imp.lead') + '</p><p class="row"><a class="btn" href="#schools/students/import">' + ic('download') + tt('st.addall') + '</a><button class="btn ghost" type="button" data-ex="csv">' + tt('ex.csv') + '</button><button class="btn ghost" type="button" data-ex="xlsx">' + tt('ex.xlsx') + '</button></p>' + undoLine(last) + '</section>';
    var tools = '<div class="msch-tools"><div class="fld"><label for="sc-cls">' + tt('stu.cls') + '</label><select id="sc-cls">' + cls.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === cur ? ' selected' : '') + '>' + esc(c.name) + ' (' + n(all.filter(function (s) { return s.cls === c.id && s.status !== 'left'; }).length) + ')</option>'; }).join('') + '</select></div>' +
      '<div class="fld"><label for="sc-sq">' + tt('search') + '</label><input type="search" id="sc-sq" value="' + esc(q) + '" autocomplete="off"></div></div>';
    var rows = L.length ? '<div class="msch-scroll"><table class="msch-tbl"><thead><tr><th>' + tt('stu.code') + '</th><th>' + tt('st.name') + '</th><th>' + tt('stu.cls') + '</th><th>' + tt('stu.status') + '</th></tr></thead><tbody>' + L.map(function (s) {
      return '<tr><td class="num"><bdi dir="ltr">' + esc(n(s.code || '')) + '</bdi></td><th scope="row"><a href="#schools/students/' + esc(s.id) + '" dir="auto">' + esc(s.name) + '</a></th><td>' + esc(X.unitName(s.cls)) + '</td><td>' + (s.status === 'left' ? tt('stu.left') : tt('stu.active')) + '</td></tr>';
    }).join('') + '</tbody></table></div>' : '<p class="muted">' + tt('stu.none') + '</p>';
    var m = X.page('students', t('stu.h'), tt('stu.lead'), '<div class="msch-split">' + quick + bulk + '</div><section class="msch-card"><h2>' + esc(t('stu.all', { n: n(all.filter(function (s) { return s.status !== 'left'; }).length) })) + '</h2>' + tools + rows + '</section>');
    $('#sc-cls', m) && $('#sc-cls', m).addEventListener('change', function () { X.stuClass = this.value; X.stuQuery = ''; X.render(); });
    var sq = $('#sc-sq', m); var deb; sq.addEventListener('input', function () { clearTimeout(deb); deb = setTimeout(function () { X.stuQuery = sq.value.trim(); X.render(); var s2 = $('#sc-sq', X.main); if (s2) { s2.focus(); s2.setSelectionRange(s2.value.length, s2.value.length); } }, 250); });
    bindExport(m, 'students'); bindUndo(m, last);
    var f = $('#sc-qn', m); if (!f) return;
    var dup = $('#sc-qdup', m);
    function check() { var c = $('#sc-qc', m).value, q2 = IM.norm(f.value), k = IM.digits($('#sc-qk', m).value).trim(), hit = q2.length > 2 ? all.filter(function (s) { return s.cls === c && IM.norm(s.name) === q2; })[0] : null, kh = k ? all.filter(function (s) { return (s.code || '') === k; })[0] : null; dup.textContent = kh ? t('stu.codeUsed', { x: kh.name }) : hit ? t('stu.dupe', { x: hit.name }) : ''; return !kh; }
    f.addEventListener('input', check); $('#sc-qk', m).addEventListener('input', check);
    $('#sc-qa', m).addEventListener('submit', function (e) {
      e.preventDefault(); var name = IM.clean(f.value); if (!name) { f.focus(); return; } if (!check()) { $('#sc-qk', m).focus(); return; }
      var c = $('#sc-qc', m).value; X.lastQuickCls = c; X.stuClass = c;
      var rec = { id: X.rid(), code: IM.digits($('#sc-qk', m).value).replace(/\s+/g, '').slice(0, 20), name: name.slice(0, 80), cls: c, status: 'active' };
      X.put('students', rec, true).then(function () { X.render(); var f2 = $('#sc-qn', X.main); if (f2) f2.focus(); X.undoBar(t('st.added', { x: name }), function () { X.save([{ s: 'students', del: rec.id }], true).then(X.render); }); });
    });
    if (X.focusQuick) { f.focus(); X.focusQuick = false; }
  }
  function studentCard(id) {
    var s = X.clone(X.byId('students', id)), cls = X.classes();
    var body = '<p><a href="#schools/students">' + ic('back', 'flip') + tt('stu.back') + '</a></p><form id="sc-stc" class="msch-card" novalidate><div class="msch-grid2">' +
      X.fld('sc-k', t('stu.code'), X.inp('sc-k', s.code, 'text', ' maxlength="20" inputmode="numeric" dir="ltr"')) + X.fld('sc-n', t('st.name'), X.inp('sc-n', s.name, 'text', ' maxlength="80" required dir="auto"')) +
      X.fld('sc-c', t('stu.cls'), '<select id="sc-c">' + cls.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === s.cls ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select>') +
      X.fld('sc-st', t('stu.status'), '<select id="sc-st"><option value="active"' + (s.status !== 'left' ? ' selected' : '') + '>' + tt('stu.active') + '</option><option value="left"' + (s.status === 'left' ? ' selected' : '') + '>' + tt('stu.left') + '</option></select>') +
      X.fld('sc-gn', t('stu.gName') + ' (' + t('optional') + ')', X.inp('sc-gn', s.gName, 'text', ' maxlength="80" dir="auto"')) + X.fld('sc-gp', t('stu.gPhone') + ' (' + t('optional') + ')', '<input type="tel" id="sc-gp" value="' + esc(s.gPhone ? (CO.phone(s.gPhone, I().country).national || s.gPhone) : '') + '" inputmode="tel" dir="ltr">') +
      X.fld('sc-si', t('stu.since'), X.inp('sc-si', s.since, 'date')) + X.fld('sc-un', t('stu.until'), X.inp('sc-un', s.until, 'date')) + '</div><p class="msch-err" id="sc-err" role="alert"></p>' +
      '<div id="sc-history"></div><p class="msch-end"><button class="btn primary" type="submit">' + tt('save') + '</button><button class="btn danger" type="button" id="sc-del">' + ic('trash') + tt('stu.del') + '</button></p></form>';
    var m = X.page('students', s.name, esc(X.unitName(s.cls)), body);
    if (X.studentHistory) $('#sc-history', m).innerHTML = X.studentHistory(s);
    X.sizes(m);
    $('#sc-stc', m).addEventListener('submit', function (e) {
      e.preventDefault(); var nm = IM.clean($('#sc-n', m).value); if (!nm) return;
      var k = IM.digits($('#sc-k', m).value).replace(/\s+/g, ''), used = k && X.list('students').filter(function (x) { return x.code === k && x.id !== id; })[0];
      if (used) { $('#sc-err', m).textContent = t('stu.codeUsed', { x: used.name }); return; }
      var gp = $('#sc-gp', m).value.trim(), pr = CO.phone(gp, I().country); if (gp && !pr.ok) { $('#sc-err', m).textContent = t('st.phone.bad', { c: countryName() }); return; }
      s.code = k; s.name = nm; s.cls = $('#sc-c', m).value; s.status = $('#sc-st', m).value; s.gName = IM.clean($('#sc-gn', m).value) || undefined; s.gPhone = gp ? pr.e164 : undefined;
      s.since = $('#sc-si', m).value || undefined; s.until = $('#sc-un', m).value || undefined;
      X.put('students', s).then(function () { location.hash = '#schools/students'; });
    });
    $('#sc-del', m).addEventListener('click', function () { var old = X.clone(X.byId('students', id)); X.save([{ s: 'students', del: id }], true).then(function () { location.hash = '#schools/students'; X.undoBar(t('deleted') + ': ' + old.name, function () { X.put('students', old, true).then(X.render); }); }); });
  }

  /* ---------- export, templates ---------- */
  function ctxFor() { return { country: I().country, classes: X.classes().map(function (c) { return { id: c.id, name: c.name }; }), subjects: X.list('subjects'), ranks: I().ranks }; }
  function exportRows(kind) { var recs = kind === 'staff' ? X.list('staff') : X.list('students'); return IM.exportRows(kind, recs, ctxFor(), X.en() ? 'en' : 'ar'); }
  function bindExport(m, kind) {
    $$('[data-ex]', m).forEach(function (b) { b.addEventListener('click', function () {
      var rows = exportRows(kind), what = kind === 'staff' ? 'staff' : 'students';
      if (b.getAttribute('data-ex') === 'csv') X.download(X.fileName(what, 'csv'), 'text/csv;charset=utf-8', IM.toCsv(rows));
      else window.HubSchoolsXlsx.write([{ name: t(kind === 'staff' ? 'st.h' : 'stu.h'), rows: rows, rtl: !X.en() }]).then(function (u8) { X.download(X.fileName(what, 'xlsx'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', u8); }, function () { H.toast(t('imp.xlsx.no')); });
    }); });
  }
  function templateSheets(kind) {
    var lang = X.en() ? 'en' : 'ar', rows = IM.template(kind, lang), req = IM.REQUIRED[kind].map(function (f) { return IM.header(kind, lang)[IM.FIELDS[kind].indexOf(f)]; }).join('، ');
    var ex = I().country === 'EG' ? '01012345678' : '+' + (I().phoneCc || '') + ' …';
    var ins = [[t('tpl.sheet')], [t('tpl.i1')], [t('tpl.i2', { f: req })], [t('tpl.i3', { c: countryName(), e: ex })], [t('tpl.i4')]].concat(kind === 'students' ? [[t('tpl.i5')]] : []);
    return { rows: rows, ins: ins };
  }

  /* ---------- the import flow ---------- */
  var imp = null;
  function lastBatch(kind) { var b = X.list('imports').filter(function (x) { return x.kind === kind; }).sort(function (a, b2) { return b2.at - a.at; })[0]; return b && Date.now() - b.at < 7 * 86400000 ? b : null; }
  function undoLine(b) { return b ? '<p class="msch-note">' + ic('clock') + '<span>' + esc(t('imp.last', { a: n(b.counts.add), u: n(b.counts.upd), d: '' })) + X.fmtDate(new Date(b.at).toISOString().slice(0, 10)) + '</span> <button class="btn" type="button" id="sc-undoimp">' + tt('imp.undo') + '</button></p>' : ''; }
  function bindUndo(m, b) { var u = $('#sc-undoimp', m); if (u) u.addEventListener('click', function () { undoImport(b); }); }
  function undoImport(b) {
    var ops = [];
    Object.keys(b.created || {}).forEach(function (s) { b.created[s].forEach(function (id) { ops.push({ s: s, del: id }); }); });
    Object.keys(b.prev || {}).forEach(function (s) { b.prev[s].forEach(function (r) { ops.push({ s: s, put: r }); }); });
    ops.push({ s: 'imports', del: b.id });
    /* the restored records keep their old stamps: write them back without re-stamping */
    X.ST.tx(ops).then(function () { return X.ST.loadAll(); }).then(function (d) { X.D = d; H.toast(t('imp.undone')); imp = null; X.render(); });
  }
  function importView(kind) {
    if (imp && imp.step === 'done' && X.newRoute) imp = null;
    if (!imp || imp.kind !== kind) imp = { kind: kind, step: 'pick', opts: { skipErrors: true, update: true }, create: {} };
    if (imp.step === 'pick') return pickStep();
    if (imp.step === 'enc') return encStep();
    if (imp.step === 'map') return mapStep();
    if (imp.step === 'preview') return previewStep();
    return doneStep();
  }
  X.resetImport = function () { imp = null; };
  function head() { return '<p><a href="#schools/' + imp.kind + '">' + ic('back', 'flip') + tt(imp.kind === 'staff' ? 'st.back' : 'stu.back') + '</a></p>'; }
  function pickStep() {
    var xs = window.HubSchoolsXlsx.supported();
    var body = head() + '<section class="msch-card"><div class="msch-imp-ways">' +
      '<div><h3>1. ' + tt('imp.paste') + '</h3><p>' + tt('imp.paste.h') + '</p><label for="sc-paste" class="sr">' + tt('imp.paste') + '</label><textarea id="sc-paste" dir="auto" spellcheck="false"></textarea><p><button class="btn" type="button" id="sc-readp">' + tt('imp.read') + '</button></p></div>' +
      '<div><h3>2. ' + tt('imp.csv') + '</h3><p>' + tt('imp.csv.h') + '</p><label class="btn msch-file">' + tt('imp.choose') + '<input type="file" id="sc-fcsv" accept=".csv,.tsv,.txt,text/csv"></label></div>' +
      '<div><h3>3. ' + tt('imp.tpl') + '</h3><p>' + tt('imp.tpl.h') + '</p><p class="row"><button class="btn" type="button" data-tpl="xlsx">' + tt('imp.tpl.xlsx') + '</button><button class="btn ghost" type="button" data-tpl="csv">' + tt('imp.tpl.csv') + '</button></p></div>' +
      '<div><h3>4. ' + tt('imp.xlsx') + '</h3><p>' + tt(xs ? 'imp.xlsx.h' : 'imp.xlsx.no') + '</p>' + (xs ? '<label class="btn msch-file">' + tt('imp.choose') + '<input type="file" id="sc-fx" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label>' : '') + '</div>' +
      '</div><p class="msch-err" id="sc-ierr" role="alert"></p><p class="hint">' + tt('st.min') + '</p></section>';
    var m = X.page(imp.kind, t('imp.h.' + imp.kind), tt('imp.lead'), body), err = $('#sc-ierr', m);
    $('#sc-readp', m).addEventListener('click', function () { var v = $('#sc-paste', m).value; if (!v.trim()) { $('#sc-paste', m).focus(); return; } start(IM.parse(v), 'paste', 'utf-8'); });
    $('#sc-paste', m).addEventListener('paste', function () { var ta = this; setTimeout(function () { if (ta.value.trim()) start(IM.parse(ta.value), 'paste', 'utf-8'); }, 0); });
    $('#sc-fcsv', m).addEventListener('change', function () { var f = this.files[0]; if (!f) return; f.arrayBuffer().then(function (b) { var d = IM.decode(new Uint8Array(b)); if (/\.xlsx$/i.test(f.name)) { readX(new Uint8Array(b), f.name); return; } start(IM.parse(d.text), f.name, d.enc); }); });
    var fx = $('#sc-fx', m); if (fx) fx.addEventListener('change', function () { var f = this.files[0]; if (!f) return; f.arrayBuffer().then(function (b) { readX(new Uint8Array(b), f.name); }); });
    function readX(u8, name) { window.HubSchoolsXlsx.read(u8).then(function (r) { if (r.noCache) { err.textContent = t('imp.nocache'); return; } start({ rows: r.rows, delim: 'xlsx' }, name, 'xlsx'); }, function (e) { err.textContent = t(e && e.code === 'nostream' ? 'imp.xlsx.no' : 'imp.notxlsx'); }); }
    $$('[data-tpl]', m).forEach(function (b) { b.addEventListener('click', function () {
      var tp = templateSheets(imp.kind), nm = imp.kind === 'staff' ? 'staff-template' : 'students-template';
      if (b.getAttribute('data-tpl') === 'csv') X.download(X.fileName(nm, 'csv'), 'text/csv;charset=utf-8', IM.toCsv(tp.rows));
      else window.HubSchoolsXlsx.write([{ name: t(imp.kind === 'staff' ? 'st.h' : 'stu.h'), rows: tp.rows, rtl: !X.en() }, { name: t('tpl.sheet'), rows: tp.ins, rtl: !X.en(), head: false }]).then(function (u8) { X.download(X.fileName(nm, 'xlsx'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', u8); });
    }); });
    function start(parsed, name, enc) {
      var rows = (parsed.rows || []).filter(function (r) { return r.some(function (c) { return IM.clean(c); }); });
      if (!rows.length) { err.textContent = t('imp.empty'); return; }
      /* drop our template's example row if it was left in */
      rows = rows.filter(function (r) { return !r.some(function (c) { return /^(مثال: امسح السطر ده|Example: delete this row)$/.test(IM.clean(c)); }); });
      imp.rows = rows; imp.name = name; imp.enc = enc;
      var remembered = X.meta('map-' + imp.kind);
      imp.plan = IM.mapHeaders(rows[0], imp.kind, remembered);
      imp.step = enc === 'windows-1256' ? 'enc' : 'map'; X.render();
    }
  }
  function encStep() {
    var nameCol = imp.plan.cols.filter(function (c) { return c.f === 'name'; })[0], sample = imp.rows.slice(imp.plan.header ? 1 : 0, 4).map(function (r) { return nameCol ? r[nameCol.i] : r.join(' · '); });
    var body = head() + '<section class="msch-card"><h2>' + tt('imp.enc') + '</h2><ul class="msch-list">' + sample.map(function (s) { return '<li dir="auto">' + esc(s) + '</li>'; }).join('') + '</ul><p class="row"><button class="btn primary" type="button" id="sc-ey">' + tt('imp.enc.yes') + '</button><button class="btn" type="button" id="sc-en">' + tt('imp.enc.no') + '</button></p></section>';
    var m = X.page(imp.kind, t('imp.h.' + imp.kind), '', body);
    $('#sc-ey', m).addEventListener('click', function () { imp.step = 'map'; X.render(); });
    $('#sc-en', m).addEventListener('click', function () { imp.step = 'pick'; X.render(); });
  }
  function fieldLabel(kind, f) { var h = IM.header(kind, X.en() ? 'en' : 'ar'); return h[IM.FIELDS[kind].indexOf(f)] || f; }
  function mapStep() {
    var kind = imp.kind, cols = imp.plan.cols, fields = IM.FIELDS[kind];
    var banned = cols.filter(function (c) { return c.banned; }), unknown = cols.filter(function (c) { return !c.f && !c.banned && c.h; });
    var body = head() + '<section class="msch-card"><h2>' + tt('imp.map') + '</h2><p class="hint">' + tt('imp.map.h') + '</p>' + (imp.plan.header ? '' : '<p class="msch-note warn">' + tt('imp.noheader') + '</p>') +
      banned.map(function (c) { return '<p class="msch-note warn">' + ic('admin') + '<span>' + esc(t('imp.banned', { h: c.h, w: t('ban.' + c.banned) })) + '</span></p>'; }).join('') +
      '<div class="msch-map">' + cols.filter(function (c) { return !c.banned; }).map(function (c) {
        return '<div><label for="sc-m' + c.i + '">' + esc(c.h || (t('imp.row') + ' ' + (c.i + 1))) + ' <span class="conf">' + (c.f ? (c.conf >= 1 ? tt('imp.sure') : tt('imp.guess')) : '') + '</span></label><select id="sc-m' + c.i + '" data-mc="' + c.i + '"><option value="">' + tt('imp.ignore') + '</option>' + fields.map(function (f) { return '<option value="' + f + '"' + (c.f === f ? ' selected' : '') + '>' + esc(fieldLabel(kind, f)) + '</option>'; }).join('') + '</select></div>';
      }).join('') + '</div>' + (unknown.length ? '<p class="hint">' + esc(t('imp.unknown', { h: unknown.map(function (c) { return c.h; }).join('، ') })) + '</p>' : '') +
      '<p class="msch-err" id="sc-merr" role="alert"></p><p class="msch-end"><button class="btn primary" type="button" id="sc-mgo">' + tt('next') + ic('fwd') + '</button><button class="btn" type="button" id="sc-mback">' + tt('back') + '</button></p></section>';
    var m = X.page(kind, t('imp.h.' + kind), '', body);
    $('#sc-mback', m).addEventListener('click', function () { imp.step = 'pick'; X.render(); });
    $('#sc-mgo', m).addEventListener('click', function () {
      var used = {}, dup = false;
      $$('[data-mc]', m).forEach(function (s) { var c = cols[+s.getAttribute('data-mc')]; c.f = s.value || null; if (c.f) { if (used[c.f]) dup = true; used[c.f] = 1; } });
      var miss = IM.REQUIRED[kind].filter(function (f) { return !used[f]; });
      if (dup || miss.length) { $('#sc-merr', m).textContent = miss.length ? t('err.req') + ': ' + miss.map(function (f) { return fieldLabel(kind, f); }).join('، ') : t('imp.map'); return; }
      var rem = {}; cols.forEach(function (c) { if (c.f && c.h) rem[IM.normHeader(c.h)] = c.f; }); X.setMeta('map-' + kind, rem);
      runCheck(); imp.step = 'preview'; X.render();
    });
  }
  function runCheck() {
    var c = ctxFor(); c.existing = imp.kind === 'staff' ? X.list('staff') : X.list('students'); c.createClasses = imp.create.cls || {}; c.createSubjects = imp.create.subj || {};
    imp.res = IM.check(imp.rows, imp.plan, imp.kind, c);
    /* bulk moves chosen by the user: rows whose class key was sent to an existing class */
    if (imp.moveCls) imp.res.rows.forEach(function (r) { var k = IM.classKey(r.raw.cls || ''); if (imp.moveCls[k]) { r.v.cls = imp.moveCls[k]; r.err = r.err.filter(function (e) { return e.k !== 'cls'; }); } });
    IM.recount(imp.res);
  }
  function why(e) { return t((e.k === 'same' || e.k === 'exists' || e.k === 'nophone' || e.k === 'subjlike' || e.k === 'role' ? 'warn.' : 'err.') + e.k, e); }
  function previewStep() {
    var kind = imp.kind, r = imp.res, c = r.counts, fields = IM.FIELDS[kind].filter(function (f) { return r.mapped[f] != null; });
    var badCls = {}, badSubj = {};
    r.rows.forEach(function (x) { x.err.forEach(function (e) { if (e.k === 'cls') { var k = e.key; badCls[k] = badCls[k] || { v: x.raw.cls, n: 0 }; badCls[k].n++; } if (e.k === 'subj') { var s = IM.norm(e.got); badSubj[s] = badSubj[s] || { v: e.got, n: 0 }; badSubj[s].n++; } }); });
    var bulk = '';
    if (Object.keys(badCls).length || Object.keys(badSubj).length) {
      var cls = X.classes();
      var ck = Object.keys(badCls), more = ck.length > 12 ? ck.length - 12 : 0;
      bulk = '<h3>' + tt('imp.bulk') + '</h3>' + (ck.length > 1 ? '<p><button type="button" class="btn" id="sc-bcall">' + esc(t('imp.createall', { n: n(ck.length) })) + '</button></p>' : '') +
        (ck.length ? '<div class="msch-scroll"><table class="msch-tbl msch-bulk"><thead><tr><th>' + tt('stu.cls') + '</th><th>' + tt('imp.rows') + '</th><th>' + tt('imp.to') + '</th><th><span class="sr">' + tt('add') + '</span></th></tr></thead><tbody>' + ck.slice(0, 12).map(function (k) {
          return '<tr><th scope="row" dir="auto">' + esc(badCls[k].v) + '</th><td class="num">' + n(badCls[k].n) + '</td><td><select data-bk="' + esc(k) + '" aria-label="' + esc(t('imp.to') + ' ' + badCls[k].v) + '"><option value="">—</option>' + cls.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.name) + '</option>'; }).join('') + '</select></td><td><button type="button" class="btn ghost" data-bc="' + esc(k) + '">' + esc(t('imp.create', { v: badCls[k].v })) + '</button></td></tr>';
        }).join('') + '</tbody></table></div>' + (more ? '<p class="hint">' + esc(t('imp.more', { n: n(more) })) + '</p>' : '') : '') +
        (Object.keys(badSubj).length ? '<ul class="msch-list">' + Object.keys(badSubj).map(function (k) { return '<li><span>' + esc(t('imp.bulk.subj', { v: badSubj[k].v })) + ' (' + n(badSubj[k].n) + ')</span><button type="button" class="btn ghost" data-bs="' + esc(k) + '">' + esc(t('imp.create', { v: badSubj[k].v })) + '</button></li>'; }).join('') + '</ul>' : '');
    }
    var go = IM.plan(r, imp.opts), canGo = !go.blocked && (go.add.length + go.upd.length) > 0, matched = r.rows.filter(function (x) { return x.match; }).length;
    var body = head() + '<section class="msch-card"><div class="msch-counts3"><div class="r"><b>' + n(c.ready) + '</b><span>' + tt('imp.ready') + '</span></div><div class="w"><b>' + n(c.warn) + '</b><span>' + tt('imp.warns') + '</span></div><div class="e"><b>' + n(c.err) + '</b><span>' + tt('imp.errs') + '</span></div></div>' +
      '<label class="msch-check"><input type="checkbox" id="sc-only"' + (imp.onlyBad ? ' checked' : '') + '> ' + tt('imp.onlybad') + '</label>' +
      '<div class="msch-vlist" id="sc-vl" tabindex="0" aria-label="' + tt('imp.map') + '"><div class="msch-vrow head" id="sc-vh"><span class="cell">' + tt('imp.row') + '</span>' + fields.map(function (f) { return '<span class="cell">' + esc(fieldLabel(kind, f)) + '</span>'; }).join('') + '<span class="cell">' + tt('imp.st') + '</span></div><div class="spacer" id="sc-vs"></div></div>' + bulk +
      '<fieldset class="msch-days"><legend>' + tt('imp.errs') + '</legend><label><input type="checkbox" id="sc-skip"' + (imp.opts.skipErrors ? ' checked' : '') + '> ' + tt('imp.skip') + '</label></fieldset>' +
      (matched ? '<fieldset class="msch-radios"><legend>' + tt('imp.match') + ' (' + n(matched) + ')</legend><label><input type="radio" name="upd" value="1"' + (imp.opts.update ? ' checked' : '') + '> ' + tt('imp.upd') + '</label><label><input type="radio" name="upd" value="0"' + (!imp.opts.update ? ' checked' : '') + '> ' + tt('imp.addnew') + '</label></fieldset>' : '') +
      '<p class="msch-err" role="status">' + (go.blocked ? tt('imp.blocked') : '') + '</p><p class="msch-end"><button class="btn primary" type="button" id="sc-igo"' + (canGo ? '' : ' disabled') + '>' + esc(t('imp.go', { n: n(go.add.length + go.upd.length) })) + '</button><button class="btn" type="button" id="sc-iback">' + tt('back') + '</button></p></section>';
    var m = X.page(kind, t('imp.h.' + kind), '', body);
    virtualRows(m, fields);
    $('#sc-only', m).addEventListener('change', function () { imp.onlyBad = this.checked; X.render(); });
    $('#sc-skip', m).addEventListener('change', function () { imp.opts.skipErrors = this.checked; X.render(); });
    $$('input[name=upd]', m).forEach(function (x) { x.addEventListener('change', function () { imp.opts.update = x.value === '1'; X.render(); }); });
    $('#sc-iback', m).addEventListener('click', function () { imp.step = 'map'; X.render(); });
    $$('[data-bk]', m).forEach(function (s) { s.addEventListener('change', function () { if (!s.value) return; imp.moveCls = imp.moveCls || {}; imp.moveCls[s.getAttribute('data-bk')] = s.value; runCheck(); X.render(); }); });
    var ca = $('#sc-bcall', m); if (ca) ca.addEventListener('click', function () { imp.create.cls = imp.create.cls || {}; Object.keys(badCls).forEach(function (k) { imp.create.cls[k] = badCls[k].v; }); runCheck(); X.render(); });
    $$('[data-bc]', m).forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-bc'); imp.create.cls = imp.create.cls || {}; imp.create.cls[k] = badCls[k].v; runCheck(); X.render(); }); });
    $$('[data-bs]', m).forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-bs'); imp.create.subj = imp.create.subj || {}; imp.create.subj[k] = badSubj[k].v; runCheck(); X.render(); }); });
    $('#sc-igo', m).addEventListener('click', function () { this.disabled = true; doImport(); });
  }
  /* the preview renders only the rows in view, so 2,000 rows scroll smoothly; fixes are typed into the cells */
  function virtualRows(m, fields) {
    var vl = $('#sc-vl', m), sp = $('#sc-vs', m), rows = imp.res.rows.filter(function (r) { return !imp.onlyBad || r.err.length || r.warn.length; }), RH = 44, cols = '64px ' + fields.map(function (f) { return f === 'name' || f === 'gName' ? 'minmax(160px,1.4fr)' : f === 'subjects' || f === 'roles' ? 'minmax(150px,1.2fr)' : 'minmax(110px,1fr)'; }).join(' ') + ' minmax(200px,1.6fr)';
    vl.style.setProperty('--cols', cols); $('#sc-vh', m).style.gridTemplateColumns = cols;
    sp.style.height = (rows.length * RH) + 'px';
    var drawn = '';
    function draw() {
      var top = vl.scrollTop - RH, from = Math.max(0, Math.floor(top / RH) - 4), to = Math.min(rows.length, from + Math.ceil(vl.clientHeight / RH) + 10), key = from + ':' + to + ':' + rows.length;
      if (key === drawn) return; drawn = key;
      var h = '';
      for (var i = from; i < to; i++) {
        var r = rows[i], ef = {}, wf = {}; r.err.forEach(function (e) { ef[e.f] = 1; }); r.warn.forEach(function (w) { wf[w.f] = 1; });
        var st = r.err.length ? '<span class="st e">' + ic('close') + esc(r.err.map(why).join('؛ ')) + '</span>' : r.warn.length ? '<span class="st w">' + ic('clock') + esc(r.warn.map(why).join('؛ ')) + '</span>' : '<span class="st r">' + ic('check') + tt('imp.ready') + '</span>';
        h += '<div class="msch-vrow" data-top="' + ((i + 1) * RH) + '"><span class="cell num">' + n(r.line) + '</span>' + fields.map(function (f) {
          var v = r.raw[f] || '';
          return ef[f] ? '<span class="cell err"><input type="text" value="' + esc(v) + '" data-fix="' + imp.res.rows.indexOf(r) + '" data-ff="' + f + '" aria-label="' + esc(fieldLabel(imp.kind, f) + ' ' + t('imp.row') + ' ' + r.line) + '" dir="auto"></span>' : '<span class="cell' + (wf[f] ? ' warn' : '') + '" dir="auto">' + esc(v) + '</span>';
        }).join('') + '<span class="cell msch-why">' + st + '</span></div>';
      }
      sp.innerHTML = h;
      $$('.msch-vrow', sp).forEach(function (el) { el.style.top = (+el.getAttribute('data-top') - RH) + 'px'; el.style.gridTemplateColumns = cols; });
      $$('[data-fix]', sp).forEach(function (inp) { inp.addEventListener('change', function () {
        var r2 = imp.res.rows[+inp.getAttribute('data-fix')], f = inp.getAttribute('data-ff'), ci = imp.res.mapped[f];
        r2.rawRow[ci] = inp.value; imp.rows[r2.line - 1][ci] = inp.value; runCheck(); X.render();
      }); });
    }
    vl.addEventListener('scroll', function () { window.requestAnimationFrame(draw); });
    draw();
  }
  /* write everything in one transaction: created classes and subjects, added and updated records, and the batch */
  function doImport() {
    var kind = imp.kind, go = IM.plan(imp.res, imp.opts), ops = [], batch = { id: 'imp-' + X.rid(), kind: kind, at: Date.now(), created: {}, prev: {}, counts: { add: go.add.length, upd: go.upd.length, skip: go.skip.length } };
    var newCls = {}, newSubj = {};
    function created(s, id) { (batch.created[s] = batch.created[s] || []).push(id); }
    Object.keys(imp.create.cls || {}).forEach(function (k) {
      var name = imp.create.cls[k], gk = k.split('/')[0], sib = X.classes().filter(function (c) { return IM.classKey(c.name).split('/')[0] === gk; })[0], g = sib ? X.byId('units', sib.parent) : X.grades()[0], u = { id: X.rid(), kind: 'class', parent: g ? g.id : '', name: IM.clean(name).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }), order: 9999 };
      newCls['new:' + k] = u.id; ops.push({ s: 'units', put: X.ST.stamp(u) }); created('units', u.id);
    });
    Object.keys(imp.create.subj || {}).forEach(function (k) { var s = { id: X.rid(), name: imp.create.subj[k], short: imp.create.subj[k].slice(0, 3), colour: 0 }; newSubj['new:' + k] = s.id; ops.push({ s: 'subjects', put: X.ST.stamp(s) }); created('subjects', s.id); });
    function fixRefs(v) { var x = X.clone(v); if (x.cls && newCls[x.cls]) x.cls = newCls[x.cls]; if (x.subjects) x.subjects = x.subjects.map(function (s) { return newSubj[s] || s; }); return x; }
    go.add.forEach(function (a) { var r = IM.toRecord(kind, fixRefs(a.v), null, X.rid); if (kind === 'staff' && r.loadTarget == null && X.inst().ranks && X.inst().ranks[1]) r.loadTarget = X.inst().ranks[1].load; ops.push({ s: kind, put: X.ST.stamp(r) }); created(kind, r.id); });
    go.upd.forEach(function (u) { var prev = X.byId(kind, u.id); if (!prev) return; (batch.prev[kind] = batch.prev[kind] || []).push(X.clone(prev)); ops.push({ s: kind, put: X.ST.stamp(IM.toRecord(kind, fixRefs(u.v), prev)) }); });
    /* only the last import can be undone: older batches are dropped */
    X.list('imports').forEach(function (b) { ops.push({ s: 'imports', del: b.id }); });
    ops.push({ s: 'imports', put: batch });
    var t0 = performance.now();
    X.ST.tx(ops).then(function () { return X.ST.loadAll(); }).then(function (d) {
      X.D = d; imp.done = { counts: batch.counts, ms: Math.round(performance.now() - t0), batch: batch, newCls: Object.keys(newCls).length, newSubj: Object.keys(newSubj).length }; imp.step = 'done'; X.render();
    }, function () { H.toast(t('nosave')); X.render(); });
  }
  function doneStep() {
    var d = imp.done, c = d.counts;
    var body = head() + '<section class="msch-card"><h2>' + tt('imp.done') + '</h2><div class="msch-counts3"><div class="r"><b>' + n(c.add) + '</b><span>' + tt('imp.added') + '</span></div><div class="w"><b>' + n(c.upd) + '</b><span>' + tt('imp.updated') + '</span></div><div class="e"><b>' + n(c.skip) + '</b><span>' + tt('imp.skipped') + '</span></div></div>' +
      (d.newCls ? '<p>' + esc(t('imp.newcls', { n: n(d.newCls) })) + '</p>' : '') + (d.newSubj ? '<p>' + esc(t('imp.newsubj', { n: n(d.newSubj) })) + '</p>' : '') +
      '<p class="row">' + (c.skip ? '<button class="btn" type="button" id="sc-skipcsv">' + ic('download') + tt('imp.skipcsv') + '</button>' : '') + '<button class="btn" type="button" id="sc-undo2">' + tt('imp.undo') + '</button><a class="btn primary" href="#schools/' + imp.kind + '">' + tt(imp.kind === 'staff' ? 'st.back' : 'stu.back') + '</a><button class="btn ghost" type="button" id="sc-again">' + tt('imp.again') + '</button></p></section>';
    var m = X.page(imp.kind, t('imp.done'), '', body);
    var sk = $('#sc-skipcsv', m); if (sk) sk.addEventListener('click', function () { X.download(X.fileName(imp.kind + '-skipped', 'csv'), 'text/csv;charset=utf-8', IM.skippedCsv(imp.res, imp.plan.header ? imp.rows[0] : IM.header(imp.kind, X.en() ? 'en' : 'ar'), function (e) { return e === '_head' ? t('imp.reason') : why(e); })); });
    $('#sc-undo2', m).addEventListener('click', function () { undoImport(d.batch); });
    $('#sc-again', m).addEventListener('click', function () { imp = null; X.render(); });
  }

  X.views.staff = staffView; X.views.students = studentsView;
})();
