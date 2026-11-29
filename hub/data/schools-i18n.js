/* «أوسوم للمدارس والجامعات» interface text: [Modern Standard Arabic, Egyptian Arabic ('' = MSA), English].
   Shell, first visit, setup and the honest note live here; each screen file adds its own keys the same way. The
   institution's own words (its naming dictionary) are data, not interface text. */
(function () {
  'use strict';
  var H = window.Hub; if (!H) return;
  var S = {
    'title': ['أوسوم للمدارس والجامعات', '', 'OSOM for schools and universities'],
    'room': ['الديوان المدرسي', '', 'The school office'],
    'partner': ['بالشراكة مع أوسوم', '', 'With OSOM'],
    'practice.tag': ['ملف تدريبي: مدرسة خيالية للتجربة', 'ملف تدريبي: مدرسة خيالية للتجربة', 'Practice file: a fictional school to try things'],
    /* the honest note: a slim bar on every school screen, in full on the first visit */
    'honest': ['هذه البيانات محفوظة على هذا الجهاز وهذا المتصفح فقط، ولا تُرسل إلى أي مكان. من يستخدم هذا الجهاز يستطيع رؤيتها. احفظ نسخة احتياطية بانتظام، فمسح بيانات المتصفح أو ضياع الجهاز يعني ضياعها.',
      'البيانات دي محفوظة على الجهاز ده والمتصفح ده بس، ومش بتتبعت لأي مكان. أي حد بيستخدم الجهاز يقدر يشوفها. اعمل نسخة احتياطية كل أسبوع، لأن لو بيانات المتصفح اتمسحت أو الجهاز ضاع، هتضيع.',
      'This data is stored on this device and in this browser only, and is not sent anywhere. Anyone who uses this device can see it. Make a backup regularly: clearing the browser’s data or losing the device loses it.'],
    'honest.short': ['محفوظة على هذا الجهاز فقط، ولا تُرسل إلى أي مكان.', 'محفوظة على الجهاز ده بس، ومش بتتبعت لأي مكان.', 'Stored on this device only, and not sent anywhere.'],
    'honest.backup': ['آخر نسخة احتياطية: {d}', 'آخر نسخة احتياطية: {d}', 'Last backup: {d}'],
    'honest.nobackup': ['لا توجد نسخة احتياطية بعد', 'لسه مفيش نسخة احتياطية', 'No backup yet'],
    'honest.old': ['مرّ أكثر من 7 أيام على آخر نسخة احتياطية', 'عدّى أكتر من ٧ أيام على آخر نسخة احتياطية', 'More than 7 days since the last backup'],
    'honest.acct': ['حتى مع حسابك في أوسوم، بيانات المدرسة في هذه المرحلة تبقى على هذا الجهاز فقط ولا تُحفظ في الحساب.', 'حتى لو معاك حساب في أوسوم، بيانات المدرسة في المرحلة دي فاضلة على الجهاز ده بس ومش بتتحفظ في الحساب.', 'Even with your OSOM account, school data in this phase stays on this device only and is not saved in the account.'],
    'memory': ['هذا المتصفح لا يسمح بالحفظ الدائم (ربما نافذة خاصة): ما تكتبه سيضيع عند إغلاقها. احفظ نسخة احتياطية قبل الإغلاق.', 'المتصفح ده مش بيسمح بالحفظ الدائم (يمكن نافذة خاصة): اللي هتكتبه هيضيع لما تقفلها. اعمل نسخة احتياطية قبل ما تقفل.', 'This browser does not allow lasting storage (perhaps a private window): what you enter will be lost when it closes. Make a backup before closing.'],
    'about.link': ['عن هذا الجهاز', '', 'About this device'],
    'loading': ['جارٍ فتح بيانات المدرسة…', 'بنفتح بيانات المدرسة…', 'Opening the school’s data…'],
    'fail': ['تعذّر فتح بيانات المدرسة على هذا الجهاز.', 'مقدرناش نفتح بيانات المدرسة على الجهاز ده.', 'Could not open the school’s data on this device.'],
    'nosave': ['تعذّر الحفظ على هذا الجهاز.', 'مقدرناش نحفظ على الجهاز ده.', 'Could not save on this device.'],
    'saved': ['حُفظ على هذا الجهاز', 'اتحفظ على الجهاز', 'Saved on this device'],
    'undo': ['تراجع', 'ارجع', 'Undo'], 'undone': ['تم التراجع', 'رجعنا', 'Undone'],
    'deleted': ['حُذف', 'اتمسح', 'Deleted'],
    'cancel': ['إلغاء', '', 'Cancel'], 'save': ['احفظ', '', 'Save'], 'next': ['التالي', '', 'Next'], 'back': ['السابق', '', 'Back'], 'done': ['تم', '', 'Done'],
    'close': ['إغلاق', 'اقفل', 'Close'], 'edit': ['تعديل', '', 'Edit'], 'remove': ['حذف', 'امسح', 'Delete'], 'add': ['أضف', 'ضيف', 'Add'],
    'print': ['اطبع', '', 'Print'], 'csv': ['CSV', '', 'CSV'], 'xlsx': ['Excel', '', 'Excel'], 'copy': ['انسخ النص', '', 'Copy text'], 'copied': ['نُسخ', 'اتنسخ', 'Copied'],
    'search': ['ابحث', 'دوّر', 'Search'], 'all': ['الكل', '', 'All'], 'none': ['لا شيء', 'ولا حاجة', 'None'], 'yes': ['نعم', 'أيوه', 'Yes'], 'no': ['لا', 'لأ', 'No'],
    'optional': ['اختياري', '', 'optional'], 'required': ['مطلوب', '', 'required'], 'more': ['تفاصيل أكثر', 'تفاصيل أكتر', 'More details'],
    'downloaded': ['نُزّل الملف على هذا الجهاز', 'الملف نزل على الجهاز', 'File downloaded to this device'],

    /* tabs */
    'tab.home': ['الديوان', '', 'Office'], 'tab.today': ['اليوم', 'النهارده', 'Today'], 'tab.board': ['اللوحة الحية', '', 'Live board'], 'tab.tt': ['الجدول', '', 'Timetable'],
    'tab.plan': ['توزيع الحصص', '', 'Lesson plan'], 'tab.staff': ['الموظفون', '', 'Staff'], 'tab.students': ['الطلبة', '', 'Students'], 'tab.att': ['الحضور', '', 'Attendance'],
    'tab.duties': ['الإشراف', '', 'Duties'], 'tab.reports': ['التقارير', '', 'Reports'], 'tab.setup': ['الإعداد', '', 'Setup'], 'tab.backup': ['النسخ الاحتياطي', '', 'Backup'], 'tab.about': ['عن هذا الجهاز', '', 'About this device'],
    'tabs.label': ['أقسام الديوان', '', 'Office sections'],

    /* first visit */
    'first.h': ['ديوان مدرستك، على جهاز واحد', 'ديوان مدرستك، على جهاز واحد', 'Your school office, on one device'],
    'first.lead': ['اكتب اسم مدرستك أو كليتك، وأضف المعلمين والطلبة واحدًا واحدًا أو مرة واحدة من Excel، ثم ابنِ الجدول ونظّم الاحتياطي والإشراف والحضور، واطبع كل شيء.', 'اكتب اسم مدرستك أو كليتك، وضيف المدرسين والطلبة واحد واحد أو مرة واحدة من Excel، وبعدين اعمل الجدول ونظّم الاحتياطي والإشراف والحضور، واطبع كل حاجة.', 'Write your school’s or faculty’s name, add staff and students one by one or all at once from Excel, then build the timetable, organise cover, duties and attendance, and print everything.'],
    'first.start': ['ابدأ مدرسة أو كلية', 'ابدأ مدرسة أو كلية', 'Start a school or faculty'],
    'first.import': ['استعد نسخة احتياطية', 'رجّع نسخة احتياطية', 'Restore a backup'],
    'first.practice': ['جرّب مدرسة تدريبية خيالية', 'جرّب مدرسة تدريبية خيالية', 'Try a fictional practice school'],
    'first.practice.say': ['أسماء مثل «معلّم 1» و«طالب 1»، تُمسح بلمسة.', 'أسامي زي «معلّم 1» و«طالب 1»، وتتمسح بلمسة.', 'Names like “Teacher 1” and “Student 1”; deleted with one tap.'],
    'first.what': ['ماذا ستجد هنا', 'هتلاقي إيه هنا', 'What you will find here'],
    'first.w1': ['ملف المعلمين بالحد الأدنى من البيانات: بلا رقم قومي ولا عنوان ولا راتب.', 'ملف المدرسين بأقل بيانات: من غير رقم قومي ولا عنوان ولا مرتب.', 'Staff records with the least data needed: no national ID, address or salary.'],
    'first.w2': ['جدول يُبنى في المتصفح ويشرح كل تعارض ويقترح حلًا.', 'جدول بيتعمل في المتصفح ويشرح كل تعارض ويقترح حل.', 'A timetable built in the browser that explains every clash and suggests a fix.'],
    'first.w3': ['اقتراحات احتياطي عادلة بأسبابها، وإشراف موزّع بعدل.', 'اقتراحات احتياطي عادلة بأسبابها، وإشراف متوزّع بالعدل.', 'Fair cover proposals with their reasons, and duties shared out fairly.'],
    'first.w4': ['حضور الطلبة وقواعد الغياب بالأرقام، دون أي «درجة خطورة».', 'حضور الطلبة وقواعد الغياب بالأرقام، من غير أي «درجة خطورة».', 'Student attendance and absence rules as plain counts, never a “risk score”.'],
    'practice.made': ['أُنشئت المدرسة التدريبية', 'المدرسة التدريبية اتعملت', 'Practice school created'],
    'practice.del': ['احذف المدرسة التدريبية', 'امسح المدرسة التدريبية', 'Delete the practice school'],

    /* the office overview */
    'home.next': ['الخطوة التالية', 'الخطوة الجاية', 'Next step'],
    'home.steps': ['خطوات التجهيز', 'خطوات التجهيز', 'Getting ready'],
    'home.s1': ['بيانات المؤسسة والدولة', '', 'The institution and its country'],
    'home.s2': ['الموظفون', '', 'Staff'], 'home.s3': ['المواد والأماكن', '', 'Subjects and rooms'], 'home.s4': ['توزيع الحصص', '', 'Lesson plan'],
    'home.s5': ['الجدول المنشور', '', 'Published timetable'], 'home.s6': ['الطلبة', '', 'Students'], 'home.s7': ['نسخة احتياطية', '', 'A backup'],
    'home.counts': ['{c} فصول · {s} موظفين · {t} طالب', '{c} فصول · {s} موظفين · {t} طالب', '{c} classes · {s} staff · {t} students'],
    'go': ['افتح', '', 'Open'],
    'stage': ['المرحلة', '', 'Stage'],

    /* institution kinds and words */
    'type.school': ['مدرسة', '', 'School'], 'type.university': ['كلية أو جامعة (نسخة مبسطة)', 'كلية أو جامعة (نسخة مبسّطة)', 'Faculty or university (light)'],
    'wd.0': ['الأحد', 'الحد', 'Sunday'], 'wd.1': ['الإثنين', 'الاتنين', 'Monday'], 'wd.2': ['الثلاثاء', 'التلات', 'Tuesday'], 'wd.3': ['الأربعاء', 'الأربع', 'Wednesday'], 'wd.4': ['الخميس', '', 'Thursday'], 'wd.5': ['الجمعة', '', 'Friday'], 'wd.6': ['السبت', '', 'Saturday'],
    'wd.s.0': ['أحد', 'حد', 'Sun'], 'wd.s.1': ['إثنين', 'اتنين', 'Mon'], 'wd.s.2': ['ثلاثاء', 'تلات', 'Tue'], 'wd.s.3': ['أربعاء', 'أربع', 'Wed'], 'wd.s.4': ['خميس', '', 'Thu'], 'wd.s.5': ['جمعة', '', 'Fri'], 'wd.s.6': ['سبت', '', 'Sat'],
    'period.n': ['{p}', '', '{p}'],
    'periodName': ['الحصة {p}', '', 'Period {p}'],
    'break': ['فسحة', '', 'Break']
  };
  var T = {}; for (var k in S) T['sc.' + k] = S[k];
  H.i18n.add(T);
})();
