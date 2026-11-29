/* Interface language for the hub shell: Modern Standard Arabic (default), Egyptian Arabic, English.
   Hub.t(key, vars) looks a string up in the chosen language and falls back to MSA. Hub.tn(key, n) picks a plural form.
   Egyptian is a user-interface option only; indexable pages are written in MSA and English. */
(function () {
  'use strict';
  var KEY = 'hub-lang', LANGS = { ar: { html: 'ar', dir: 'rtl' }, eg: { html: 'ar-EG', dir: 'rtl' }, en: { html: 'en', dir: 'ltr' } };

  /* Each entry: [MSA, Egyptian, English]. An empty Egyptian or English slot falls back to MSA.
     Plural entries are arrays per language: Arabic [one, two, 3-10, 11+], English [one, other]; {n} is the number. */
  var S = {
    /* brand and page */
    'brand.home': ['أوسوم: الرئيسية', '', 'OSOM: home'],
    'doc.title': ['أوسوم OSOM: منصة عربية للبحث النفسي والقياس وتنمية الأطفال', '', 'OSOM — psychology research and child development'],
    'skip': ['انتقل إلى المحتوى', 'انتقل للمحتوى', 'Skip to content'],
    'nav.label': ['الأقسام', '', 'Sections'],
    'nav.more': ['المزيد', '', 'More'],
    'intro.skip': ['تخطَّ المقدمة', 'تخطّي', 'Skip intro'],
    'arabic.only': ['', '', 'This section is in Arabic for now. The English version is on its way.'],

    /* sections: title, short tab label, one-line description */
    'n.home': ['الرئيسية', '', 'Home'],
    'n.projects': ['مشاريعي البحثية', '', 'My research projects'], 'n.projects.s': ['مشاريعي', '', 'Projects'],
    'n.profile': ['ملفي', '', 'My profile'], 'n.profile.s': ['ملفي', '', 'Profile'],
    'n.family': ['أطفالي', 'أولادي', 'My children'], 'n.family.s': ['أطفالي', 'أولادي', 'Children'],
    'n.labs': ['المعامل', '', 'Labs'],
    'n.theories': ['مكتبة النظريات', '', 'Theory library'], 'n.theories.s': ['النظريات', '', 'Theories'], 'n.theories.d': ['كل نظرية بأدلتها ونقدها وأنشطتها', '', 'Each theory with its evidence, critique and activities'],
    'n.kids': ['ألعاب الأطفال وأنشطتهم', 'ألعاب وأنشطة الأطفال', 'Children’s games and activities'], 'n.kids.s': ['الألعاب', '', 'Games'], 'n.kids.d': ['الذاكرة وضبط الاستجابة والمرونة والأنماط والتخطيط', 'ذاكرة، مسك النفس، مرونة، أنماط، تخطيط', 'Memory, response control, flexibility, patterns, planning'],
    'n.decide': ['بحوث العمليات والقرار', '', 'Operations research and decisions'], 'n.decide.s': ['القرار', '', 'Decide'], 'n.decide.d': ['توزيع العينة، والميزانية مقابل القوة، والمفاضلة بين البدائل', 'توزيع العينة، الميزانية مقابل القوة، مقارنة البدائل', 'Sample allocation, budget against power, comparing options'],
    'n.explore': ['مستكشف الأدبيات والفرص', '', 'Literature and opportunities'], 'n.explore.s': ['الأدبيات', '', 'Literature'], 'n.explore.d': ['أبحاث بروابطها، وفرص موثّقة بتواريخها', 'أبحاث بروابطها، وفرص متراجعة بتاريخها', 'Papers with links, and checked opportunities with their dates'],
    'n.integrity': ['فحص قبل التسليم', '', 'Pre-submission check'], 'n.integrity.s': ['الفحص', '', 'Check'], 'n.integrity.d': ['راجع ملفك ومراجعك وأرقامك قبل أن تسلّم', 'راجع ملفك ومراجعك وأرقامك قبل ما تسلّم', 'Check your file, references and numbers before you submit'],
    'n.cases': ['محاكي الأخصائي', '', 'Specialist case workbench'], 'n.cases.s': ['الحالات', '', 'Cases'], 'n.cases.d': ['اكتب الحالة، وخذ فروضًا وخطة تتحقق بها', 'احكي الحالة، وخد فروض وخطة تتأكد بيها', 'Describe a case, then test hypotheses with a plan'],
    'n.assistant': ['المساعد الذكي', '', 'Assistant'], 'n.assistant.s': ['المساعد', '', 'Assistant'], 'n.assistant.d': ['اسأله عن بحثك، أو دعه يعمل معك خطوة بخطوة', 'اسأله عن بحثك، أو خلّيه يشتغل معاك خطوة خطوة', 'Ask about your research, or work through it step by step'],
    'n.exams': ['صانع الامتحانات', '', 'Exam studio'], 'n.exams.s': ['الامتحانات', '', 'Exams'], 'n.exams.d': ['جدول مواصفات، وصعوبة مضبوطة، ونسخ متكافئة، وتحليل للفقرات', 'جدول مواصفات، وصعوبة مظبوطة، ونسخ متكافئة، وتحليل للفقرات', 'Blueprints, controlled difficulty, parallel versions and item analysis'],
    'n.schools': ['المدارس والجامعات', '', 'Schools and universities'], 'n.schools.s': ['المدارس', '', 'Schools'], 'n.schools.d': ['الجدول والاحتياطي والإشراف والحضور، على جهاز المدرسة', 'الجدول والاحتياطي والإشراف والحضور، على جهاز المدرسة', 'Timetable, cover, duties and attendance, on the school’s own device'],
    'n.account': ['حسابي', '', 'My account'], 'n.admin': ['لوحة الإدارة', '', 'Administration'], 'n.admin.s': ['الإدارة', '', 'Admin'],
    'n.careers': ['التوجيه المهني وملف الإنجاز', 'التوجيه المهني والبورتفوليو', 'Career guidance and portfolio'], 'n.careers.d': ['ميولك ومساراتك وملف إنجازاتك', 'ميولك، مساراتك، وملف إنجازاتك', 'Your interests, paths and record of work'],

    /* roles */
    'role.researcher': ['باحث', '', 'Researcher'], 'role.specialist': ['أخصائي', '', 'Specialist'], 'role.parent': ['ولي أمر', '', 'Parent'], 'role.student': ['طالب', '', 'Student'], 'role.teacher': ['معلّم أو محاضر', 'مدرّس أو محاضر', 'Teacher or lecturer'],
    'role.owner': ['صاحب المنصة', '', 'Owner'], 'role.supervisor': ['مشرف', '', 'Supervisor'], 'role.support': ['دعم فني', '', 'Support'], 'role.content': ['محرر محتوى', '', 'Content editor'],
    'role.researcher.say': ['ماجستير أو دكتوراه أو باحث مستقل، تريد أن تمضي بمشروعك من السؤال إلى التحليل.', 'ماجستير أو دكتوراه أو باحث مستقل. عاوز تمشي بمشروعك من السؤال للتحليل.', 'Master’s, PhD or independent researcher taking a project from question to analysis.'],
    'role.student.say': ['تدرس علم النفس وتريد أن تتعلم القياس والإحصاء وتجرّب مشروعًا صغيرًا.', 'بتدرس علم نفس وعاوز تتعلم القياس والإحصاء وتجرّب مشروع صغير.', 'Studying psychology and learning measurement and statistics with a small project.'],
    'role.specialist.say': ['تتابع حالات أو أطفالًا، وتريد أنشطة وخطط متابعة قائمة على أساس علمي.', 'بتتابع حالات أو أطفال، وعاوز أنشطة وخطط متابعة مبنية على أساس علمي.', 'Following cases or children, with activities and follow-up plans grounded in evidence.'],
    'role.parent.say': ['تريد ألعاب تفكير قصيرة تلعبها مع طفلك (من الصف الأول إلى السادس الابتدائي)، وترى ماذا لعب.', 'عاوز ألعاب تفكير قصيرة تلعبها مع ابنك أو بنتك (من أولى لسادسة ابتدائي)، وتشوف لعب إيه.', 'Short thinking games to play with your child (grades 1 to 6), and a view of what they played.'],
    'role.teacher.say': ['تُعدّ امتحانات مدرسية أو جامعية، وتريد جدول مواصفات وصعوبة مضبوطة ونسخًا متكافئة وتحليلًا للنتائج.', 'بتعمل امتحانات في مدرسة أو جامعة، وعاوز جدول مواصفات وصعوبة مظبوطة ونسخ متكافئة وتحليل للنتايج.', 'Setting school or university exams, with a blueprint, controlled difficulty, parallel versions and analysis of results.'],
    'role.school': ['إدارة مدرسة أو كلية', '', 'School or faculty office'],
    'role.school.say': ['مدير أو وكيل أو مسؤول جدول: الجدول والاحتياطي والإشراف والحضور، وكلها على جهاز المدرسة فقط.', 'مدير أو وكيل أو مسؤول جدول: الجدول والاحتياطي والإشراف والحضور، وكله على جهاز المدرسة بس.', 'Principal, deputy or timetable officer: timetable, cover, duties and attendance, all kept on the school’s own device.'],
    'role.current': ['اختيارك الحالي', '', 'Your current choice'],

    /* rail chips */
    'chip.me': ['دوري: {r}', 'أنا: {r}', 'Role: {r}'],
    'chip.choose': ['اختر دورك', 'اختار دورك', 'Choose your role'],
    'chip.signin': ['دخول', 'ادخل', 'Sign in'],
    'chip.signin.long': ['سجّل الدخول أو أنشئ حسابًا', 'ادخل أو اعمل حساب', 'Sign in or create an account'],
    'chip.finish': ['أكمل تسجيلك', 'كمّل تسجيلك', 'Finish signing up'],
    'chip.account': ['حسابي', '', 'My account'],
    'theme.dark': ['الوضع الداكن', '', 'Dark mode'], 'theme.light': ['الوضع الفاتح', '', 'Light mode'], 'theme.to': ['بدّل إلى {m}', '', 'Switch to {m}'],
    'lang.label': ['لغة الواجهة', '', 'Interface language'],
    'lang.ar': ['فصحى', '', 'Arabic (MSA)'], 'lang.eg': ['مصري', '', 'Egyptian Arabic'], 'lang.en': ['English', '', 'English'],
    'lang.ar.s': ['فصحى', '', 'فصحى'], 'lang.eg.s': ['مصري', '', 'مصري'], 'lang.en.s': ['EN', '', 'EN'],
    'sync.idle': ['متزامن', '', 'Synced'], 'sync.ok': ['متزامن مع حسابك', '', 'Synced with your account'], 'sync.pending': ['توجد تغييرات بانتظار الرفع', 'فيه تغييرات هتترفع', 'Changes waiting to upload'],
    'sync.saving': ['جارٍ الرفع الآن', 'بيترفع دلوقتي', 'Uploading now'], 'sync.offline': ['دون اتصال: محفوظ على الجهاز', 'من غير نت: محفوظ على الجهاز', 'Offline: saved on this device'],
    'sync.error': ['تعذّر الرفع: محفوظ على الجهاز', 'مقدرناش نرفع: محفوظ على الجهاز', 'Upload failed: saved on this device'], 'sync.paused': ['بانتظار اختيارك', 'مستني اختيارك', 'Waiting for your choice'],
    'sync.exams': ['بيانات الطلاب في صانع الامتحانات على هذا الجهاز فقط حتى تؤكد الإذن', 'بيانات الطلاب في صانع الامتحانات على الجهاز ده بس لحد ما تأكد الإذن', 'Students’ data in the exam studio stays on this device until you confirm permission'],

    /* footer */
    'foot.local': ['بياناتك هنا محفوظة على هذا الجهاز فقط حتى تُفعَّل الحسابات. الأنشطة والنتائج ليست تشخيصًا ولا اختبار ذكاء.', 'بياناتك هنا محفوظة على جهازك ده بس لحد ما نفعّل الحسابات. الأنشطة والنتايج مش تشخيص ولا اختبار ذكاء.', 'Your data stays on this device until accounts are switched on. Activities and results are not a diagnosis or an IQ test.'],
    'foot.guest': ['دون حساب، يُحفظ ما تعمله في المكتبة والأدوات على هذا الجهاز فقط. الأنشطة والنتائج ليست تشخيصًا ولا اختبار ذكاء.', 'من غير حساب، اللي بتعمله في المكتبة والأدوات بيتحفظ على الجهاز ده بس. الأنشطة والنتايج مش تشخيص ولا اختبار ذكاء.', 'Without an account, what you do in the library and tools is saved on this device only. Activities and results are not a diagnosis or an IQ test.'],
    'foot.signed': ['بياناتك محفوظة في حسابك وعلى هذا الجهاز، ويمكن لإدارة المنصة الاطلاع عليها للإشراف والدعم. الأنشطة والنتائج ليست تشخيصًا ولا اختبار ذكاء.', 'بياناتك محفوظة في حسابك وعلى الجهاز ده. إدارة المنصة تقدر تطّلع عليها للإشراف والدعم. الأنشطة والنتايج مش تشخيص ولا اختبار ذكاء.', 'Your data is saved in your account and on this device; the platform team can see it for supervision and support. Activities and results are not a diagnosis or an IQ test.'],
    'foot.scales': ['مختبر المقاييس النفسية', 'معمل القياس النفسي', 'Psychometrics lab'],
    'foot.stats': ['مختبر الإحصاء النفسي', 'معمل الإحصاء النفسي', 'Statistics lab'],
    'wa.link': ['تواصل معنا عبر واتساب', 'تواصل معنا على واتساب', 'Contact us on WhatsApp'],
    'wa.fab': ['راسلنا عبر واتساب', 'كلّمنا على واتساب', 'Message us on WhatsApp'],
    'wa.text': ['السلام عليكم، أتواصل معكم من منصة أوسوم OSOM', 'السلام عليكم، جاي من منصة OSOM', 'Hello, I am writing from the OSOM platform'],
    'assist.fab': ['المساعد', '', 'Assistant'], 'assist.open': ['افتح المساعد', '', 'Open the assistant'],

    /* toasts */
    't.saved': ['حُفظ', 'اتحفظ', 'Saved'], 't.registered': ['سُجّل', 'اتسجّل', 'Registered'], 't.deleted': ['حُذف', 'اتمسح', 'Deleted'],
    't.copied': ['نُسخ', 'اتنسخ', 'Copied'], 't.downloaded': ['نُزّل الملف', 'الملف نزل', 'File downloaded'], 't.welcome': ['أهلًا بك', 'أهلًا بيك', 'Welcome'],
    't.signedout': ['خرجت من حسابك', 'خرجت', 'Signed out'],
    't.nosave': ['تعذّر الحفظ على الجهاز. قد تكون المساحة ممتلئة.', 'مقدرناش نحفظ على الجهاز. المساحة ممكن تكون مليانة.', 'Could not save on this device. Storage may be full.'],
    't.step': ['اكتمل جزء «{s}»', 'جزء «{s}» اكتمل', 'Part “{s}” complete'], 't.allsteps': ['اكتملت الأجزاء العشرة', 'كمّلت الأجزاء العشرة', 'All ten parts complete'],

    /* section loading */
    'mod.loading': ['جارٍ التحميل…', '', 'Loading…'],
    'mod.fail': ['هذا القسم قيد التجهيز، أو انقطع الاتصال. حاول مرة أخرى بعد قليل.', 'القسم ده لسه بنجهّزه، أو النت قطع. جرّب تاني بعد شوية.', 'This section is still being prepared, or the connection dropped. Try again shortly.'],
    'back.home': ['العودة إلى الرئيسية', 'رجوع للرئيسية', 'Back to home'],

    /* welcome (first visit) */
    'in.h1a': ['من القدرة', '', 'From ability'], 'in.h1b': ['إلى الإنجاز', 'للإنجاز', 'to achievement'],
    'in.lead': ['منصة عربية للبحث النفسي والقياس، من أول سؤال حتى تفسير النتيجة: للباحث والأخصائي والطالب، وللأهل والأطفال أيضًا.', 'منصة مصرية للبحث النفسي والقياس: من أول سؤال لحد تفسير النتيجة، للباحث والأخصائي والطالب، وللأهل والأطفال كمان.', 'An Arabic platform for psychological research and measurement, from the first question to the meaning of the result: for researchers, specialists and students, and for parents and children too.'],
    'in.cta': ['ابدأ: اختر دورك', 'ابدأ: اختار دورك', 'Start: choose your role'],
    'in.more': ['ماذا في المنصة؟', 'إيه اللي في المنصة؟', 'What is inside?'],
    'in.q.label': ['خمسة أسئلة يمر بها كل بحث', 'خمس أسئلة بيعدّي بيها أي بحث', 'Five questions every study goes through'],
    'in.q1': ['ماذا تريد أن تعرف؟', 'عايز تعرف إيه؟', 'What do you want to know?'], 'in.q1s': ['السؤال البحثي', '', 'Research question'],
    'in.q2': ['بماذا ستقيسه؟', 'هتقيسه بإيه؟', 'How will you measure it?'], 'in.q2s': ['الأداة والمقياس', '', 'Instrument'],
    'in.q3': ['من سيشارك؟', 'مين هيشارك؟', 'Who will take part?'], 'in.q3s': ['العينة', '', 'Sample'],
    'in.q4': ['كيف ستحلل؟', 'هتحلل إزاي؟', 'How will you analyse?'], 'in.q4s': ['الاختبار الإحصائي', '', 'Statistical test'],
    'in.q5': ['ماذا تعني النتيجة؟', 'النتيجة معناها إيه؟', 'What does the result mean?'], 'in.q5s': ['التفسير', '', 'Interpretation'],
    'in.s2': ['معملان، وأقسام تعمل معك', 'معملين، وأقسام بتشتغل معاك', 'Two labs, and sections that work with you'],
    'in.s2.lead': ['كل قسم يقرأ ما كتبته في الأقسام الأخرى: متغيرات مشروعك تقترح الاختبار، وجلسات الطفل تظهر في متابعة الأخصائي.', 'كل قسم بيقرا اللي كتبته في التاني: متغيرات مشروعك بتقترح الاختبار، وجلسات الطفل بتظهر في متابعة الأخصائي.', 'Each section reads what you wrote in the others: your project’s variables suggest the test, and a child’s sessions appear in the specialist’s follow-up.'],
    'in.s3': ['من أنت؟', 'إنت مين؟', 'Who are you?'],
    'in.s3.local': ['اختيارك يحدد الأقسام التي تظهر لك، ويمكنك تغييره في أي وقت.', 'اختيارك بيحدد الأقسام اللي تظهر لك. تقدر تغيّره في أي وقت.', 'Your choice decides which sections you see. You can change it at any time.'],
    'in.s3.acct': ['لكل دور تسجيل خاص به. اختر دورك وابدأ حسابك.', 'لكل دور تسجيل خاص بيه. اختار دورك وابدأ حسابك.', 'Each role has its own sign-up. Choose yours and start your account.'],
    'in.scroll': ['مرّر للمزيد', 'انزل', 'Scroll for more'],

    /* role page */
    'role.h': ['من أنت؟', 'إنت مين؟', 'Who are you?'],
    'role.lead.local': ['اختيارك يحدد الأقسام التي تظهر لك، ويمكنك تغييره في أي وقت.', 'اختيارك بيحدد الأقسام اللي تظهر لك. تقدر تغيّره في أي وقت.', 'Your choice decides which sections you see. You can change it at any time.'],
    'role.lead.acct': ['لكل دور تسجيل خاص به، وكل حساب يرى أقسامه فقط.', 'لكل دور تسجيل خاص بيه، وكل حساب بيشوف الأقسام بتاعته بس.', 'Each role has its own sign-up, and each account sees only its own sections.'],
    'role.switch.h': ['بدّل دورك', '', 'Switch role'],
    'role.switch.lead': ['الأدوار الموجودة في حسابك فقط. كل دور يفتح أقسامه.', 'الأدوار اللي في حسابك بس. كل دور بيفتح الأقسام بتاعته.', 'Only the roles in your account. Each role opens its own sections.'],
    'role.add': ['أضف دور {r}', 'ضيف دور {r}', 'Add the {r} role'],

    /* home */
    'h.guest.t': ['من القدرة <em>إلى الإنجاز</em>', 'من القدرة <em>للإنجاز</em>', 'From ability <em>to achievement</em>'],
    'h.guest.lead': ['لم تختر دورك بعد. اختره لنرتّب لك الأقسام التي تهمك.', 'لسه ما اخترتش دورك. اختاره علشان نرتّب لك الأقسام اللي تهمك.', 'You have not chosen a role yet. Choose one and we will arrange the sections that matter to you.'],
    'h.replay': ['شاهد المقدمة', 'شوف المقدمة', 'Watch the intro'],
    'h.parent.t1': ['متابعة <em>{c}</em>', '', 'Following <em>{c}</em>'], 'h.parent.kids': ['أطفالك', 'أولادك', 'your children'],
    'h.parent.t0': ['سجّل طفلك <em>لتبدأ</em>', 'سجّل طفلك <em>علشان تبدأ</em>', 'Register your child <em>to begin</em>'],
    'h.parent.lead1': ['مسجّل لديك {k}. افتح الأنشطة وابدأ جلسة قصيرة.', 'مسجّل عندك {k}. افتح الأنشطة وابدأ جلسة قصيرة.', 'You have {k} registered. Open the activities and start a short session.'],
    'h.parent.lead0': ['يستغرق التسجيل دقيقة، وبموافقة ولي الأمر.', 'التسجيل بياخد دقيقة، وبموافقة ولي الأمر.', 'Registering takes a minute, with a parent’s consent.'],
    'h.left': ['تبقّى <em class="num">{k}</em> لتكتمل خطة بحثك', 'فاضل لك <em class="num">{k}</em> وتكمّل خطة بحثك', '<em class="num">{k}</em> left to finish your research plan'],
    'h.done': ['اكتملت <em>خطة بحثك</em>', 'خطة بحثك <em>اكتملت</em>', 'Your research plan <em>is complete</em>'],
    'h.have': ['لديك {k} {w}', 'عندك {k} {w}', 'You have {k} {w}'], 'h.have.acct': ['في حسابك.', '', 'in your account.'], 'h.have.local': ['على هذا الجهاز.', 'على الجهاز ده.', 'on this device.'],
    'h.first.t': ['ابدأ مشروعك <em>البحثي الأول</em>', '', 'Start your <em>first research project</em>'],
    'h.teacher.t': ['امتحانك <em>على مقاس ما درّسته</em>', 'امتحانك <em>على مقاس اللي درّسته</em>', 'An exam <em>shaped by what you taught</em>'],
    'h.teacher.lead': ['ابدأ بجدول المواصفات، أو الصق امتحانات سابقة لتبني امتحانًا تدريبيًا على النمط نفسه.', 'ابدأ بجدول المواصفات، أو الصق امتحانات قديمة وابني امتحان تدريبي على نفس النمط.', 'Start from a table of specifications, or paste past papers to build a practice exam on the same pattern.'],
    'h.school.t': ['ديوان المدرسة <em>على جهاز واحد</em>', 'ديوان المدرسة <em>على جهاز واحد</em>', 'The school office <em>on one device</em>'],
    'h.school.lead': ['اكتب اسم مدرستك، وأضف المعلمين والطلبة، وابنِ الجدول، ونظّم الاحتياطي والحضور. كل ذلك محفوظ في هذا المتصفح فقط.', 'اكتب اسم مدرستك، وضيف المدرسين والطلبة، واعمل الجدول، ونظّم الاحتياطي والحضور. كله محفوظ في المتصفح ده بس.', 'Write your school’s name, add staff and students, build the timetable, and organise cover and attendance. Everything stays in this browser.'],
    'h.school.tile': ['الجدول، والاحتياطي، والحضور', '', 'Timetable, cover and attendance'], 'h.school.go': ['افتح ديوان المدرسة', '', 'Open the school office'],
    'h.teacher.none': ['لا امتحانات بعد', 'لسه مفيش امتحانات', 'No exams yet'], 'h.teacher.has': ['امتحاناتك: {n}', '', 'Your exams: {n}'], 'h.teacher.bank': ['في بنكك {n} سؤالًا بإحصاءات حقيقية', 'في بنكك {n} سؤال بإحصاءات حقيقية', '{n} questions with real statistics in your bank'], 'h.teacher.go': ['افتح صانع الامتحانات', '', 'Open the exam studio'],
    'h.first.lead': ['سنمضي معك خطوة بخطوة، من السؤال إلى خطة التحليل.', 'هنمشي معاك خطوة خطوة، من السؤال لخطة التحليل.', 'We will go step by step with you, from the question to the analysis plan.'],
    'h.signup.t': ['أكمل <em>تسجيلك</em>', 'كمّل <em>تسجيلك</em>', 'Finish <em>signing up</em>'],
    'h.signup.lead': ['اختر دورك وأكمل بياناتك، وبعدها ستجد أقسامك هنا.', 'اختار دورك وكمّل بياناتك، وبعدها هتلاقي أقسامك هنا.', 'Choose your role and complete your details; your sections will then appear here.'],
    'h.visitor.lead': ['المكتبة وأدوات القرار والأدبيات مفتوحة دون حساب. أما مشروعك وأطفالك وحالاتك وامتحاناتك فتحتاج حسابًا على مقاس دورك.', 'المكتبة وأدوات القرار والأدبيات مفتوحة من غير حساب. مشروعك وأولادك وحالاتك وامتحاناتك محتاجين حساب على مقاس دورك.', 'The library, decision tools and literature are open without an account. Your projects, children, cases and exams need an account for your role.'],
    'h.finish': ['أكمل التسجيل', 'كمّل التسجيل', 'Finish signing up'], 'h.join': ['أنشئ حسابك', 'اعمل حسابك', 'Create your account'], 'h.have.acc': ['لدي حساب', 'عندي حساب', 'I have an account'],
    'h.roles': ['لكل دور تسجيل وأقسام', 'كل دور ليه تسجيل وأقسام', 'Each role has its own sign-up and sections'],
    'p.latest': ['آخر مشروع عملت عليه', 'آخر مشروع اشتغلت عليه', 'Your latest project'],
    'p.untitled': ['مشروع بلا عنوان', 'مشروع من غير عنوان', 'Untitled project'],
    'p.count': ['{n} من {t} أجزاء مكتملة', '', '{n} of {t} parts complete'], 'p.countof': ['من {t} أجزاء مكتملة', '', 'of {t} parts complete'],
    'p.next': ['الخطوة التالية', 'الخطوة الجاية', 'Next step'], 'p.complete': ['اكتملت', '', 'Complete'],
    'p.complete.hint': ['الأجزاء العشرة مكتوبة كلها. راجعها مع مشرفك واطبع نسخة.', 'كل الأجزاء العشرة مكتوبة. راجعها مع مشرفك واطبع نسخة.', 'All ten parts are written. Review them with your supervisor and print a copy.'],
    'p.open': ['افتح المشروع', '', 'Open project'], 'p.after': ['وبعدها', '', 'Then'], 'p.continue': ['أكمل: {s}', 'كمّل: {s}', 'Continue: {s}'],
    'p.none.t': ['مشروعك البحثي يبدأ من سؤال', 'مشروعك البحثي بيبدأ من سؤال', 'Your research project starts with a question'],
    'p.none.lead': ['عشر محطات من السؤال حتى ملاحظات المشرف. كل جزء تكمله يمتلئ مربعه، والمرشد يخبرك بما ينقص.', 'عشر محطات من السؤال لحد ملاحظات المشرف. كل جزء تكمّله بيتملى مربعه، والمرشد بيقولك إيه الناقص.', 'Ten stages from the question to the supervisor’s notes. Each finished part fills its square, and the guide tells you what is missing.'],
    'p.none.hint': ['لا توجد مشاريع على هذا الجهاز بعد.', 'لسه مفيش مشاريع على الجهاز ده.', 'No projects on this device yet.'],
    'p.start': ['ابدأ أول مشروع', '', 'Start your first project'],
    'p.here': ['أنت هنا', 'إنت هنا', 'You are here'],
    'p.started': ['بدأ في', 'بدأ', 'Started'], 'p.updated': ['آخر تعديل', '', 'Last edited'],
    'p.timeline': ['المسار الزمني', '', 'Timeline'],
    'p.left.list': ['المتبقي', 'الباقي', 'Still to do'],
    'p.when.unknown': ['اكتمل قبل تسجيل التواريخ', 'اكتمل قبل ما نسجّل التواريخ', 'Completed before dates were recorded'],
    'g.title': ['مرشد الاختبار الإحصائي', '', 'Statistical test guide'],
    'g.empty': ['يقرأ متغيرات مشروعك ويقترح الاختبار المناسب ويشرح السبب.', 'بيقرا متغيرات مشروعك ويقترح الاختبار المناسب ويقولك ليه.', 'Reads your project’s variables, suggests a suitable test and explains why.'],
    'g.r1': ['دور كل متغير: مستقل أم تابع', 'دور كل متغير: مستقل ولا تابع', 'Each variable’s role: independent or dependent'],
    'g.r2': ['مستوى القياس: اسمي، ترتيبي، كمّي', '', 'Level of measurement: nominal, ordinal, scale'],
    'g.r3': ['عدد المجموعات، ومستقلة أم مرتبطة', 'عدد المجموعات، ومستقلة ولا مرتبطة', 'Number of groups, independent or related'],
    'g.novars': ['ينقص متغير مستقل ومتغير تابع', 'ناقص متغير مستقل ومتغير تابع', 'An independent and a dependent variable are missing'],
    'g.novars.lead': ['اكتبهما في جزء المتغيرات، وسنقترح الاختبار المناسب.', 'اكتبهم في جزء المتغيرات، وهنقترح الاختبار المناسب.', 'Add them in the variables part and we will suggest a test.'],
    'g.write': ['اكتب المتغيرات', '', 'Add variables'], 'g.fill': ['أكمل الناقص', 'كمّل الناقص', 'Fill in what is missing'],
    'g.norec': ['لا يوجد اقتراح جاهز لهذه التركيبة من المتغيرات.', 'مفيش اقتراح جاهز للتركيبة دي من المتغيرات.', 'No ready suggestion for this combination of variables.'],
    'g.norec.lead': ['راجع مستوى القياس في جزء المتغيرات.', '', 'Check the level of measurement in the variables part.'],
    'g.openvars': ['افتح المتغيرات', '', 'Open variables'], 'g.check': ['افحص قبل أن تحلل', 'افحص قبل ما تحلل', 'Check before you analyse'], 'g.open': ['افتح المرشد', '', 'Open the guide'],
    'sk.title': ['مهاراتك كما قدّرتها', 'مهاراتك زي ما قدّرتها', 'Your skills, as you rated them'],
    'sk.note.any': ['من كلامك أنت في ملفك، لا قياس من عندنا.', 'من كلامك إنت في ملفك. مفيش قياس من عندنا.', 'From what you wrote in your profile. We do not measure this.'],
    'sk.note.none': ['حدّد مستواك في ملفك، وتمتلئ الحلقات بحسبه.', 'حدد مستواك في ملفك، والحلقات تتملى على أساسه.', 'Set your level in your profile and the rings fill to match.'],
    'sk.stats': ['الإحصاء', '', 'Statistics'], 'sk.psy': ['القياس النفسي', '', 'Psychometrics'], 'sk.unset': ['لم تحدده بعد', 'لسه ما حددتش', 'Not set yet'],
    'sk.edit': ['عدّل ملفك', '', 'Edit your profile'], 'sk.fill': ['أكمل ملفك', 'كمّل ملفك', 'Complete your profile'], 'sk.done': ['{n} من {t} حقلًا مكتملًا', '{n} من {t} حقل مكتمل', '{n} of {t} fields complete'],
    'k.title.p': ['أطفالي', 'أولادي', 'My children'], 'k.title.s': ['الأطفال الذين تتابعهم', 'الأطفال اللي بتابعهم', 'Children you follow'],
    'k.open': ['افتح الأنشطة', '', 'Open activities'], 'k.reg': ['سجّل طفلك', '', 'Register your child'],
    'k.reg.lead': ['من الصف الأول إلى السادس الابتدائي، بموافقة ولي الأمر.', 'من أولى لسادسة ابتدائي، بموافقة ولي الأمر.', 'Grades 1 to 6, with a parent’s consent.'],
    'k.reg.go': ['ابدأ التسجيل', '', 'Start registering'], 'k.more': ['و{k}', '', 'and {k}'],
    'k.sessions': ['جلسات لعب مسجّلة', 'جلسات لعب متسجّلة', 'recorded play sessions'],
    'lab.scales': ['مختبر المقاييس النفسية', 'معمل القياس النفسي', 'Psychometrics lab'], 'lab.scales.s': ['الثبات والصدق وتحليل البنود', 'ثبات، صدق، وتحليل بنود', 'Reliability, validity, item analysis'],
    'lab.stats': ['مختبر الإحصاء النفسي', 'معمل الإحصاء النفسي', 'Statistics lab'], 'lab.stats.s': ['الاختبارات وحجم الأثر والقوة', 'اختبارات، حجم أثر، وقوة', 'Tests, effect size, power'],
    'lab.scales.l': ['بناء المقاييس، والثبات والصدق، وتحليل البنود، وبنك المقاييس، ووضع الامتحان.', 'بناء المقاييس، الثبات والصدق، تحليل البنود، بنك المقاييس، ووضع الامتحان.', 'Scale building, reliability and validity, item analysis, a scale bank and exam mode.'],
    'lab.stats.l': ['الاختبارات الإحصائية، وحجم العينة والقوة، وقراءة مخرجات SPSS، وكتابة النتائج.', 'الاختبارات الإحصائية، حجم العينة والقوة، قراءة مخرجات SPSS، وكتابة النتايج.', 'Statistical tests, sample size and power, reading SPSS output, and writing up results.'],
    'lab.open': ['افتح المختبر', 'افتح المعمل', 'Open the lab'],
    'labs.lead': ['الموقعان الأصليان يعملان كما هما. افتح المختبر الذي تحتاجه.', 'الموقعين الأصليين شغالين زي ما هم. افتح المعمل اللي محتاجه.', 'The two original sites work as before. Open the one you need.'],
    'mods.h': ['أقسام المنصة', '', 'Platform sections'], 'soon.h': ['قريبًا', 'قريباً', 'Coming soon'],

    /* blocked */
    'bl.h': ['هذه الصفحة ليست ضمن حسابك', 'الصفحة دي مش ضمن حسابك', 'This page is not part of your account'],
    'bl.guest': ['هذه الصفحة شخصية، وتحتاج حسابًا لتبقى بياناتها لك وحدك.', 'الصفحة دي شخصية، ومحتاجة حساب علشان بياناتها تبقى ليك إنت بس.', 'This page is personal and needs an account so its data stays yours alone.'],
    'bl.signin': ['دخول', 'ادخل', 'Sign in'], 'bl.join': ['أنشئ حسابًا', 'اعمل حساب', 'Create an account'],
    'bl.incomplete': ['أكمل تسجيلك أولًا، وبعدها تُفتح الصفحة إن كانت تخص دورك.', 'كمّل تسجيلك الأول، وبعدها الصفحة هتفتح لو تخص دورك.', 'Finish signing up first; the page will then open if it belongs to your role.'],
    'bl.admin': ['هذه الصفحة لإدارة المنصة فقط.', 'الصفحة دي لإدارة المنصة بس.', 'This page is for the platform team only.'],
    'bl.parent': ['حسابك حساب ولي أمر، ومخصص لمتابعة أطفالك: أطفالي وأنشطتهم والتواصل مع الأخصائي. إن كنت تعمل أيضًا باحثًا أو أخصائيًا أو طالبًا، فأنشئ حسابًا آخر ببريد مختلف.', 'حسابك حساب ولي أمر، ومخصص لمتابعة أولادك: أولادي، أنشطتهم، والكلام مع الأخصائي. لو بتشتغل كمان كباحث أو أخصائي أو طالب، اعمل حساب تاني بإيميل مختلف.', 'Yours is a parent account, for following your children: their activities and contact with the specialist. If you also work as a researcher, specialist or student, create another account with a different email.'],
    'bl.have': ['هذه الصفحة لدور {r}، وهو موجود في حسابك. بدّل إليه وأكمل.', 'الصفحة دي لدور {r}، وده موجود في حسابك. بدّل له وكمّل.', 'This page is for the {r} role, which your account has. Switch to it to continue.'],
    'bl.switch': ['بدّل إلى دور {r}', 'بدّل لدور {r}', 'Switch to {r}'],
    'bl.need': ['هذه الصفحة لدور {r}. يمكنك إضافة هذا الدور إلى حسابك بتسجيل قصير.', 'الصفحة دي لدور {r}. تقدر تضيف الدور ده لحسابك بتسجيل قصير.', 'This page is for the {r} role. You can add it to your account with a short sign-up.'],
    'bl.or': [' أو ', '', ' or '],
    'bl.parentonly': ['هذه الصفحة لولي الأمر. حساب ولي الأمر منفصل وببريد خاص به.', 'الصفحة دي لولي الأمر. حساب ولي الأمر منفصل وبإيميل خاص بيه.', 'This page is for parents. A parent account is separate, with its own email.'],

    /* profile */
    'pf.h': ['ملفي باحثًا', 'ملفي كباحث', 'My researcher profile'],
    'pf.lead': ['كل ما هنا من كلامك أنت، ويمكنك تعديله أو حذفه في أي وقت. لا نستنتج عنك شيئًا من عندنا.', 'كل اللي هنا من كلامك إنت، وتقدر تعدّله أو تمسحه في أي وقت. إحنا مش بنستنتج عنك حاجة من نفسنا.', 'Everything here is in your own words, and you can edit or delete it at any time. We infer nothing about you.'],
    'pf.save': ['احفظ', '', 'Save'], 'pf.clear': ['احذف الملف', 'امسح الملف', 'Delete profile'], 'pf.confirm': ['هل تحذف ملفك كله؟', 'تمسح ملفك كله؟', 'Delete your whole profile?'],
    'pf.level': ['المرحلة الدراسية', '', 'Study level'], 'pf.field': ['التخصص', '', 'Field'], 'pf.field.h': ['مثال: علم نفس تربوي، إكلينيكي، قياس وتقويم', '', 'For example: educational, clinical, measurement'],
    'pf.stage': ['أين أنت في بحثك؟', 'إنت فين في بحثك؟', 'Where are you in your research?'], 'pf.interests': ['اهتماماتك البحثية', '', 'Research interests'], 'pf.interests.h': ['افصل بينها بفاصلة', 'افصل بينهم بفاصلة', 'Separate them with commas'],
    'pf.stats': ['مستواك في الإحصاء', '', 'Your level in statistics'], 'pf.psy': ['مستواك في القياس النفسي', '', 'Your level in psychometrics'],
    'pf.software': ['برامج تستخدمها', 'برامج بتستخدمها', 'Software you use'], 'pf.hours': ['ساعات متاحة في الأسبوع', '', 'Hours available per week'], 'pf.months': ['المدة المتاحة للبحث (بالشهور)', '', 'Time available for the research (months)'],
    'pf.sample': ['ما العينة التي يمكنك الوصول إليها؟', 'تقدر توصل لأنهي عينة؟', 'Which sample can you reach?'], 'pf.sample.h': ['مثال: طلبة جامعة، تلاميذ ابتدائي، مرضى عيادة', '', 'For example: university students, primary pupils, clinic patients'],
    'pf.supervisor': ['هل لديك مشرف؟', 'عندك مشرف؟', 'Do you have a supervisor?'], 'pf.goal': ['هدفك القادم', 'هدفك الجاي', 'Your next goal'], 'pf.goal.h': ['مثال: أنهي الخطة قبل شهر 3', 'مثال: أخلّص الخطة قبل شهر 3', 'For example: finish the plan before March'],
    'pick': ['اختر…', 'اختار…', 'Choose…'],
    'o.ليسانس/بكالوريوس': ['ليسانس/بكالوريوس', '', 'Bachelor’s'], 'o.دبلوم': ['دبلوم', '', 'Diploma'], 'o.ماجستير': ['ماجستير', '', 'Master’s'], 'o.دكتوراه': ['دكتوراه', '', 'PhD'], 'o.بعد الدكتوراه': ['بعد الدكتوراه', '', 'Postdoctoral'],
    'o.ممارس من غير دراسة حالية': ['ممارس دون دراسة حالية', 'ممارس من غير دراسة حالية', 'Practitioner, not currently studying'],
    'o.لسه بدوّر على موضوع': ['ما زلت أبحث عن موضوع', 'لسه بدوّر على موضوع', 'Still looking for a topic'], 'o.عندي موضوع وبكتب الخطة': ['لدي موضوع وأكتب الخطة', 'عندي موضوع وبكتب الخطة', 'Have a topic, writing the plan'],
    'o.بجمع بيانات': ['أجمع البيانات', 'بجمع بيانات', 'Collecting data'], 'o.بحلّل': ['أحلّل', 'بحلّل', 'Analysing'], 'o.بكتب': ['أكتب', 'بكتب', 'Writing up'], 'o.خلّصت وبنشر': ['انتهيت وأنشر', 'خلّصت وبنشر', 'Finished, publishing'],
    'o.مبتدئ': ['مبتدئ', '', 'Beginner'], 'o.متوسط': ['متوسط', '', 'Intermediate'], 'o.متقدم': ['متقدم', '', 'Advanced'],
    'o.آه': ['نعم', 'آه', 'Yes'], 'o.لأ': ['لا', 'لأ', 'No'], 'o.لسه': ['ليس بعد', 'لسه', 'Not yet'],

    /* projects */
    'pj.h': ['مشاريعي البحثية', '', 'My research projects'], 'pj.new': ['مشروع جديد', '', 'New project'],
    'pj.none': ['لا توجد مشاريع بعد.', 'لسه مفيش مشاريع.', 'No projects yet.'],
    'pj.none.lead': ['يجمع المشروع سؤالك ومتغيراتك وتصميمك وخطة تحليلك، ويخبرك بما ينقص.', 'المشروع بيجمع سؤالك ومتغيراتك وتصميمك وخطة تحليلك، وبيقولك إيه الناقص.', 'A project holds your question, variables, design and analysis plan, and tells you what is missing.'],
    'pj.next': ['التالي: {s}', 'الجاي: {s}', 'Next: {s}'], 'pj.all': ['كل الأجزاء مكتملة', '', 'All parts complete'], 'pj.edited': ['آخر تعديل {d}', '', 'edited {d}'],
    'pj.missing': ['هذا المشروع غير موجود على هذا الجهاز.', 'المشروع ده مش موجود على الجهاز ده.', 'This project is not on this device.'], 'pj.back': ['العودة إلى المشاريع', 'رجوع للمشاريع', 'Back to projects'],
    'pj.all.link': ['كل المشاريع', '', 'All projects'], 'pj.title': ['عنوان المشروع', '', 'Project title'], 'pj.title.ph': ['اكتب عنوانًا مبدئيًا', 'اكتب عنوان مبدئي', 'Write a working title'],
    'pj.parts': ['أجزاء المشروع', '', 'Project parts'], 'pj.overview': ['نظرة عامة', '', 'Overview'], 'pj.done': ['مكتمل', '', 'complete'], 'pj.todo': ['ناقص', '', 'to do'],
    'pj.what': ['ما الذي ينقص مشروعك؟', 'إيه الناقص في مشروعك؟', 'What is missing in your project?'],
    'pj.tools': ['أدوات', '', 'Tools'], 'pj.print': ['اطبع / PDF', '', 'Print / PDF'], 'pj.export': ['نزّل نسخة (JSON)', '', 'Download a copy (JSON)'], 'pj.delete': ['احذف المشروع', 'امسح المشروع', 'Delete project'],
    'pj.delete.q': ['هل تحذف هذا المشروع نهائيًا؟', 'تمسح المشروع ده نهائي؟', 'Delete this project permanently?'],
    'pj.autosave': ['يُحفظ تلقائيًا أثناء الكتابة.', 'بيتحفظ لوحده وإنت بتكتب.', 'Saves automatically as you type.'],
    'pj.nextstep': ['التالي: {s}', '', 'Next: {s}'], 'pj.back.print': ['رجوع', '', 'Back'],
    's.question': ['السؤال', '', 'Question'], 's.background': ['الخلفية', '', 'Background'], 's.variables': ['المتغيرات', '', 'Variables'], 's.hypotheses': ['الفروض', '', 'Hypotheses'], 's.design': ['التصميم', '', 'Design'],
    's.instruments': ['الأدوات', '', 'Instruments'], 's.sample': ['العينة', '', 'Sample'], 's.analysis': ['التحليل', '', 'Analysis'], 's.ethics': ['الأخلاقيات', '', 'Ethics'], 's.notes': ['ملاحظات المشرف', '', 'Supervisor notes'],
    'f.problem': ['مشكلة البحث', '', 'Research problem'], 'f.problem.h': ['ما المشكلة التي تلاحظها، ولماذا هي مهمة؟', 'إيه المشكلة اللي شايفها، وليه مهمة؟', 'What problem do you see, and why does it matter?'],
    'f.q': ['أسئلة البحث', '', 'Research questions'], 'f.q.h': ['سؤال في كل سطر', '', 'One question per line'],
    'f.theory': ['الإطار النظري', '', 'Theoretical framework'], 'f.theory.h': ['النظرية أو النموذج الذي تبني عليه', 'النظرية أو النموذج اللي بتبني عليه', 'The theory or model you build on'],
    'f.lit': ['أهم الدراسات السابقة', '', 'Key previous studies'], 'f.lit.h': ['اكتب المرجع والرابط أو DOI لكل دراسة، ولا تكتب مرجعًا لم تقرأه.', 'اكتب المرجع والرابط أو DOI لكل دراسة. متكتبش مرجع مش قريته.', 'Give the reference and a link or DOI for each study. Do not list a source you have not read.'],
    'f.gap': ['الفجوة التي تسدّها', 'الفجوة اللي بتسدّها', 'The gap you address'], 'f.gap.h': ['هذه «فجوة محتملة» إلى أن تراجع الأدبيات مراجعة منهجية.', 'دي «فجوة محتملة» لحد ما تراجع الأدبيات مراجعة منظمة.', 'Call it a “possible gap” until you have reviewed the literature systematically.'],
    'f.h': ['الفروض', '', 'Hypotheses'], 'f.h.h': ['فرض في كل سطر، مع اتجاهه إن كان موجَّهًا', 'فرض في كل سطر، واكتب اتجاهه لو له اتجاه', 'One hypothesis per line, with its direction if it has one'],
    'f.tools': ['المقاييس والأدوات', '', 'Scales and instruments'], 'f.tools.h': ['لكل أداة: اسمها، ومعدّها، ونسختها العربية، وثباتها في دراسات سابقة', 'لكل أداة: اسمها، صاحبها، نسختها العربية، وثباتها في دراسات سابقة', 'For each: name, author, Arabic version, and reliability in earlier studies'],
    'f.perm': ['إذن الاستخدام', '', 'Permission to use'], 'f.perm.h': ['هل حصلت على إذن من صاحب المقياس، أم أنه متاح للاستخدام؟', 'خدت إذن من صاحب المقياس؟ ولا المقياس متاح للاستخدام؟', 'Do you have the author’s permission, or is the scale free to use?'],
    'f.pop': ['المجتمع والعينة', '', 'Population and sample'], 'f.pop.h': ['من هم، ومن أين، وبأي طريقة اختيار', 'مين، ومنين، وبأنهي طريقة اختيار', 'Who, from where, and how they are selected'],
    'f.n': ['الحجم المستهدف', '', 'Target size'], 'f.n.h': ['احسبه في مختبر الإحصاء (حجم العينة والقوة) واكتب أساس الحساب', 'احسبه من معمل الإحصاء (حجم العينة والقوة) واكتب الأساس', 'Work it out in the statistics lab (sample size and power) and note the basis'],
    'f.plan': ['خطة التحليل', '', 'Analysis plan'], 'f.plan.h': ['لكل فرض: الاختبار، والافتراضات التي ستفحصها', 'لكل فرض: الاختبار، وإيه الافتراضات اللي هتفحصها', 'For each hypothesis: the test and the assumptions you will check'],
    'f.irb': ['موافقة لجنة الأخلاقيات', '', 'Ethics committee approval'], 'f.irb.h': ['اسم اللجنة، وحالة الطلب', '', 'Committee name and the status of the application'],
    'f.consent': ['الموافقة المستنيرة وسرية البيانات', '', 'Informed consent and confidentiality'], 'f.consent.h': ['كيف ستحصل على الموافقة، وأين ستحفظ البيانات', 'هتاخد الموافقة إزاي، وهتحفظ البيانات فين', 'How you will obtain consent, and where the data will be kept'],
    'f.sup': ['ملاحظات المشرف', '', 'Supervisor notes'], 'f.sup.h': ['اكتب الملاحظة وتاريخها', '', 'Write each note with its date'],
    'f.next': ['الخطوة التالية', 'الخطوة الجاية', 'Next step'], 'f.next.h': ['مهمة واحدة محددة وموعدها', 'حاجة واحدة محددة وموعدها', 'One specific task and its deadline'],

    /* family */
    'fam.reg': ['تسجيل طفل', '', 'Register a child'],
    'fam.notice': ['الأنشطة هنا للتنمية والمتابعة، وليست اختبار ذكاء ولا تشخيصًا، ولا يصح أن يُبنى على نتائجها قرار مصيري بشأن الطفل.', 'الأنشطة هنا للتنمية والمتابعة. مش اختبار ذكاء ولا تشخيص، ونتايجها مينفعش يتبني عليها قرار مصيري عن الطفل.', 'These activities are for development and follow-up. They are not an IQ test or a diagnosis, and no important decision about a child should rest on them.'],
    'fam.guardian': ['اسم ولي الأمر', '', 'Parent’s name'], 'fam.child': ['اسم الطفل أو الطفلة', 'اسم الابن أو البنت', 'Child’s name'], 'fam.age': ['العمر', 'السن', 'Age'], 'fam.age.h': ['من 5 إلى 13 سنة', 'من 5 لـ13 سنة', 'From 5 to 13 years'], 'fam.grade': ['الصف الدراسي', '', 'School grade'],
    'fam.ok': ['أنا ولي أمر الطفل، وأوافق على استخدامه أنشطة المنصة وعلى تسجيل نتائج الأنشطة لمتابعة تقدّمه.', 'أنا ولي أمر الطفل، وموافق إنه يستخدم أنشطة المنصة وإن نتايج الأنشطة تتسجل لمتابعة تقدّمه.', 'I am the child’s parent, and I agree to them using the platform’s activities and to their results being recorded to follow their progress.'],
    'fam.submit': ['سجّل', '', 'Register'],
    'fam.e.guardian': ['اكتب اسم ولي الأمر.', '', 'Write the parent’s name.'], 'fam.e.child': ['اكتب اسم الطفل أو الطفلة.', 'اكتب اسم الابن أو البنت.', 'Write the child’s name.'],
    'fam.e.age': ['يجب أن يكون العمر من 5 إلى 13 سنة.', 'السن لازم يكون من 5 لـ13 سنة.', 'Age must be between 5 and 13.'], 'fam.e.grade': ['اختر الصف الدراسي.', 'اختار الصف الدراسي.', 'Choose the school grade.'],
    'fam.e.ok': ['يلزم موافقة ولي الأمر لتسجيل الطفل.', 'لازم موافقة ولي الأمر علشان نسجّل الطفل.', 'A parent’s consent is needed to register the child.'],
    'fam.years': ['سنوات', 'سنين', 'years'], 'fam.consent': ['موافقة ولي الأمر: {g} — {d}', 'موافقة ولي الأمر: {g} · {d}', 'Parent’s consent: {g} — {d}'],
    'fam.tell': ['حدّث الأخصائي عن {c}', 'احكي للأخصائي عن {c}', 'Tell the specialist about {c}'],
    'fam.growth': ['حلقات النمو', '', 'Growth rings'],
    'gr.أولى ابتدائي': ['الصف الأول الابتدائي', 'أولى ابتدائي', 'Grade 1'], 'gr.تانية ابتدائي': ['الصف الثاني الابتدائي', 'تانية ابتدائي', 'Grade 2'], 'gr.تالتة ابتدائي': ['الصف الثالث الابتدائي', 'تالتة ابتدائي', 'Grade 3'],
    'gr.رابعة ابتدائي': ['الصف الرابع الابتدائي', 'رابعة ابتدائي', 'Grade 4'], 'gr.خامسة ابتدائي': ['الصف الخامس الابتدائي', 'خامسة ابتدائي', 'Grade 5'], 'gr.سادسة ابتدائي': ['الصف السادس الابتدائي', 'سادسة ابتدائي', 'Grade 6'],

    /* charts shared by sections */
    'c.table': ['اعرضها جدولًا', 'اعرضها كجدول', 'Show as a table'],
    'c.week': ['الأسبوع {n}', '', 'Week {n}'], 'c.sessions': ['الجلسات', '', 'Sessions'], 'c.date': ['التاريخ', '', 'Date'],
    'c.none': ['لا توجد بيانات مسجّلة بعد.', 'لسه مفيش بيانات متسجّلة.', 'No recorded data yet.'],

    /* plurals */
    'pl.project': [['مشروع واحد', 'مشروعان', 'مشاريع', 'مشروعًا'], ['مشروع واحد', 'مشروعين', 'مشاريع', 'مشروع'], ['one project', '{n} projects']],
    'pl.part': [['جزء واحد', 'جزآن', 'أجزاء', 'جزءًا'], ['جزء واحد', 'جزئين', 'أجزاء', 'جزء'], ['one part', '{n} parts']],
    'pl.child': [['طفل واحد', 'طفلان', 'أطفال', 'طفلًا'], ['طفل واحد', 'طفلين', 'أطفال', 'طفل'], ['one child', '{n} children']],
    'pl.childmore': [['طفل آخر', 'طفلان آخران', 'أطفال آخرين', 'طفلًا آخر'], ['طفل كمان', 'طفلين كمان', 'أطفال كمان', 'طفل كمان'], ['one more child', '{n} more children']],
    'pl.session': [['جلسة واحدة', 'جلستان', 'جلسات', 'جلسة'], ['جلسة واحدة', 'جلستين', 'جلسات', 'جلسة'], ['one session', '{n} sessions']],
    'pl.week': [['أسبوع واحد', 'أسبوعان', 'أسابيع', 'أسبوعًا'], ['أسبوع واحد', 'أسبوعين', 'أسابيع', 'أسبوع'], ['one week', '{n} weeks']]
  };
  /* Short messages that section files pass to Hub.toast in Egyptian Arabic: shown in the chosen language. */
  var TOASTS = { 'اتحفظ': 't.saved', 'اتحفظت': 't.saved', 'اتسجّل': 't.registered', 'اتمسح': 't.deleted', 'اتمسحت': 't.deleted', 'اتنسخ': 't.copied', 'الملف نزل': 't.downloaded', 'أهلًا بيك': 't.welcome', 'خرجت': 't.signedout' };
  var IDX = { ar: 0, eg: 1, en: 2 };

  function stored() { try { var l = localStorage.getItem(KEY); return LANGS[l] ? l : ''; } catch (e) { return ''; } }
  var lang = stored() || 'ar';
  function fill(s, v) { return v ? String(s).replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; }) : s; }
  function t(key, v) {
    var e = S[key]; if (!e) return key;
    var s = e[IDX[lang]]; if (s == null || s === '') s = e[0];
    return fill(s, v);
  }
  function has(key) { return !!S[key]; }
  function tn(key, n) {
    var e = S[key]; if (!e) return String(n);
    var f = e[IDX[lang]]; if (!f || !f.length) f = e[0];
    if (lang === 'en') return fill(n === 1 ? f[0] : f[1], { n: n });
    return n === 1 ? f[0] : n === 2 ? f[1] : n >= 3 && n <= 10 ? n + ' ' + f[2] : n + ' ' + f[3];
  }
  function apply() {
    var L = LANGS[lang], r = document.documentElement;
    r.setAttribute('lang', L.html); r.setAttribute('dir', L.dir); r.setAttribute('data-lang', lang);
  }
  function set(l) {
    if (!LANGS[l] || l === lang) return false;
    lang = l; try { localStorage.setItem(KEY, l); } catch (e) {}
    apply(); window.dispatchEvent(new Event('hub:lang'));
    return true;
  }
  apply();
  window.HubI18n = {
    t: t, tn: tn, has: has, set: set, apply: apply, langs: ['ar', 'eg', 'en'],
    lang: function () { return lang; }, dir: function () { return LANGS[lang].dir; },
    toast: function (msg) { return TOASTS[msg] ? t(TOASTS[msg]) : msg; },
    rtl: function () { return LANGS[lang].dir === 'rtl'; },
    add: function (table) { for (var k in table) if (!S[k]) S[k] = table[k]; }
  };
})();
