/* Copy for the static pages of osom.site (Modern Standard Arabic and English) and the words on each share image.
   Only features that ship today. No users, ratings, testimonials, logos, studies or deadlines. Read by hub/tools-seo.mjs
   and by the share-image renderer. */

export const ORIGIN = 'https://osom.site';

/* Shared interface words. */
export const UI = {
  ar: {
    lang: 'ar', dir: 'rtl', locale: 'ar_EG', other: 'en', otherName: 'English', otherLabel: 'Read this page in English',
    brand: 'أوسوم', brandFull: 'أوسوم OSOM', home: 'الصفحة التعريفية', skip: 'انتقل إلى المحتوى',
    nav: { about: 'عن المنصة', sections: 'الأقسام', library: 'مكتبة النظريات', glossary: 'المصطلحات' },
    open: 'افتح المنصة', navLabel: 'التنقل في الموقع', crumbs: 'مسار الصفحة',
    footSections: 'أقسام المنصة', footLearn: 'اقرأ', footLabs: 'المختبران',
    labScales: 'مختبر المقاييس النفسية', labStats: 'مختبر الإحصاء النفسي',
    footNote: 'الأنشطة والنتائج ليست تشخيصًا ولا اختبار ذكاء.',
    cookies: 'إعدادات ملفات الارتباط', partOf: 'قسم من منصة أوسوم',
    who: 'لمن هذا القسم؟', note: 'تنبيه', more: 'المزيد في المنصة', backSections: 'كل الأقسام'
  },
  en: {
    lang: 'en', dir: 'ltr', locale: 'en_US', other: 'ar', otherName: 'العربية', otherLabel: 'اقرأ هذه الصفحة بالعربية',
    brand: 'OSOM', brandFull: 'OSOM أوسوم', home: 'About OSOM', skip: 'Skip to content',
    nav: { about: 'About', sections: 'Sections', library: 'Theory library', glossary: 'Glossary' },
    open: 'Open OSOM', navLabel: 'Site navigation', crumbs: 'Breadcrumb',
    footSections: 'Platform sections', footLearn: 'Read', footLabs: 'The two labs',
    labScales: 'Psychometrics lab', labStats: 'Statistics lab',
    footNote: 'Activities and results are not a diagnosis or an IQ test.',
    cookies: 'Cookie settings', partOf: 'A section of OSOM',
    who: 'Who is it for?', note: 'Please note', more: 'More inside OSOM', backSections: 'All sections'
  }
};

/* The app home (index.html) and its share card. */
export const HOME = {
  ar: {
    title: 'أوسوم OSOM: منصة عربية للبحث النفسي والقياس وتنمية الأطفال',
    desc: 'خطة بحثك في عشر مراحل، ومختبرا القياس والإحصاء، ومكتبة نظريات بأدلتها، وفحص قبل التسليم، ومحاكي للأخصائي، وصانع امتحانات للمعلم والمحاضر، وألعاب تفكير قصيرة للأطفال. بالعربية، ومجانية.',
    img: { file: 'og.jpg', l1: 'البحث النفسي', l2: 'من السؤال إلى النتيجة', sub: 'للباحث والطالب والأخصائي وولي الأمر', words: ['خطة بحثك خطوة بخطوة', 'مختبرا القياس والإحصاء', 'مكتبة النظريات', 'ألعاب تفكير للأطفال'], url: 'osom.site' },
    alt: 'بطاقة أوسوم: البحث النفسي من السؤال إلى النتيجة، للباحث والطالب والأخصائي وولي الأمر، مع أربعة من أقسام المنصة.'
  },
  en: {
    title: 'OSOM: an Arabic platform for psychology research, measurement and child development',
    desc: 'Plan your study in ten stages, use the psychometrics and statistics labs, read theories with their evidence, check your file before you submit, build exams with controlled difficulty, and play short thinking games with children. Free.',
    img: { file: 'og-en.jpg', l1: 'Psychology research,', l2: 'from question to result', sub: 'For researchers, students, specialists and parents', words: ['Research projects', 'Two research labs', 'Theory library', 'Children’s activities'], url: 'osom.site' },
    alt: 'OSOM card: psychology research from question to result, for researchers, students, specialists and parents, with four of the platform’s sections.'
  }
};

/* The two labs (their own sites; Arabic only). */
export const LABS = {
  scales: {
    url: 'https://scales.osom.site/',
    title: 'مختبر المقاييس النفسية | من منصة أوسوم OSOM',
    desc: 'ابنِ مقياسك النفسي خطوة بخطوة، واحسب الثبات والصدق وحلّل البنود، واجمع البيانات، وتدرّب على بنك أسئلة لمادة بناء المقاييس. جزء من منصة أوسوم للبحث النفسي.',
    img: { file: 'share.jpg', l1: 'مختبر المقاييس النفسية', l2: 'ابنِ مقياسك واحسب ثباته', sub: 'جزء من منصة أوسوم OSOM', words: ['بناء المقياس خطوة بخطوة', 'الثبات والصدق', 'تحليل البنود', 'بنك أسئلة للتدريب'], url: 'scales.osom.site' },
    alt: 'بطاقة مختبر المقاييس النفسية من منصة أوسوم: بناء المقياس خطوة بخطوة، والثبات والصدق، وتحليل البنود، وبنك أسئلة للتدريب.'
  },
  stats: {
    url: 'https://stats.osom.site/',
    title: 'مختبر الإحصاء النفسي | من منصة أوسوم OSOM',
    desc: 'افهم الإحصاء بالتجربة: دروس ومعامل حسابية، وقراءة مخرجات SPSS و AMOS، وحجم العينة والقوة، وامتحان محلول، وبنك أسئلة. جزء من منصة أوسوم للبحث النفسي.',
    img: { file: 'share.jpg', l1: 'مختبر الإحصاء النفسي', l2: 'افهم الإحصاء بالتجربة', sub: 'جزء من منصة أوسوم OSOM', words: ['دروس ومعامل حسابية', 'SPSS و AMOS', 'حجم العينة والقوة', 'بنك أسئلة'], url: 'stats.osom.site' },
    alt: 'بطاقة مختبر الإحصاء النفسي من منصة أوسوم: دروس ومعامل حسابية، وبرنامجا SPSS و AMOS، وحجم العينة والقوة، وبنك أسئلة.'
  }
};

/* Section share pages. `route` is the app address the button opens. `hubspot: false` keeps marketing tracking off
   pages about children's or case data even after consent. */
export const SECTIONS = [
  {
    id: 'projects', route: '#projects', hubspot: true,
    ar: {
      name: 'مشاريعي البحثية',
      title: 'خطة البحث النفسي خطوة بخطوة | أوسوم OSOM',
      ogTitle: 'مشروعك البحثي من السؤال إلى التحليل | أوسوم',
      desc: 'اكتب خطة بحثك في عشر مراحل، من مشكلة البحث إلى خطة التحليل والأخلاقيات. متغيراتك تقترح الاختبار الإحصائي، وزر «اشرح لي» يوضح المطلوب في كل خانة.',
      h1: 'مشروعك البحثي، من السؤال إلى التحليل',
      lead: 'مساحة واحدة تكتب فيها خطة بحثك مرحلة بعد مرحلة، وترى ما اكتمل وما بقي، وتأخذ اقتراحًا للاختبار الإحصائي من متغيراتك أنت.',
      points: [
        ['عشر مراحل مرتبة', 'السؤال، والخلفية النظرية، والمتغيرات، والفروض، والتصميم، والأدوات، والعينة، والتحليل، والأخلاقيات، وملاحظات المشرف. تظهر المراحل المكتملة في عشر خانات، وتدلك نقطة ذهبية على المرحلة التالية.'],
        ['مرشد الاختبار الإحصائي', 'تكتب كل متغير مرة واحدة: دوره (مستقل، أو تابع، أو وسيط، أو معدِّل، أو ضابط)، ومستوى قياسه، وعدد مجموعاته. ومع التصميم يقترح المرشد اختبارًا مناسبًا، مثل اختبار t للعينات المستقلة أو المرتبطة.'],
        ['«اشرح لي» و«اقترح لي»', 'بجانب الخانات شرح لما يُطلب فيها مع خطأ شائع، واقتراح يكتب مسودة من متغيراتك، مثل صياغة الفروض. لا تدخل المسودة خانتك إلا إذا اخترت ذلك.'],
        ['عملك محفوظ', 'يُحفظ المشروع في حسابك المجاني وعلى جهازك فتجده على أي جهاز، ويمكنك تنزيل نسخة منه أو حذفه في أي وقت.']
      ],
      who: 'لباحثي الماجستير والدكتوراه والباحثين المستقلين، ولطلبة علم النفس الذين يجربون مشروعًا صغيرًا.',
      note: 'الاقتراحات مسودات تراجعها مع مشرفك، ولا تغني عن رأيه.',
      cta: 'افتح مشاريعي البحثية',
      img: { l1: 'مشروعك البحثي', l2: 'من السؤال إلى التحليل', words: ['عشر مراحل', 'مرشد الاختبار الإحصائي', '«اشرح لي» و«اقترح لي»', 'محفوظ على جهازك'] },
      alt: 'بطاقة أوسوم: مشروعك البحثي من السؤال إلى التحليل، في عشر مراحل مع مرشد للاختبار الإحصائي.'
    },
    en: {
      name: 'My research projects',
      title: 'Plan a psychology study step by step | OSOM',
      ogTitle: 'Your research project, from question to analysis | OSOM',
      desc: 'Write your research plan in ten stages, from the problem statement to the analysis plan and ethics. Your variables suggest the statistical test, and “Explain” shows what each field needs.',
      h1: 'Your research project, from question to analysis',
      lead: 'One place to write your research plan stage by stage, see what is done and what is left, and get a statistical test suggested from your own variables.',
      points: [
        ['Ten ordered stages', 'Question, theoretical background, variables, hypotheses, design, instruments, sample, analysis, ethics and supervisor notes. Finished stages fill ten cells, and a gold point marks the next one.'],
        ['Statistical test guide', 'Enter each variable once: its role (independent, dependent, mediator, moderator or covariate), level of measurement and number of groups. With the design, the guide suggests a suitable test, such as an independent or paired t-test.'],
        ['“Explain” and “Suggest”', 'Next to the fields: what each one asks for, with a common mistake, and a suggestion that drafts text from your variables, such as your hypotheses. A draft only goes into your field if you choose it.'],
        ['Your work is kept', 'The project is saved in your free account and on your device, so you find it on any device, and you can download a copy or delete it at any time.']
      ],
      who: 'Master’s and PhD researchers, independent researchers, and psychology students trying a small project.',
      note: 'Suggestions are drafts to review with your supervisor, not a replacement for their judgement.',
      cta: 'Open my research projects',
      img: { l1: 'Your research project,', l2: 'question to analysis', words: ['Ten stages', 'Statistical test guide', '“Explain” and “Suggest”', 'Saved on your device'] },
      alt: 'OSOM card: your research project from question to analysis, in ten stages with a statistical test guide.'
    }
  },
  {
    id: 'theories', route: '#theories', hubspot: true, library: true,
    ar: {
      name: 'مكتبة النظريات',
      title: 'مكتبة نظريات علم النفس بأدلتها ونقدها | أوسوم OSOM',
      ogTitle: 'نظريات علم النفس بأدلتها ونقدها | أوسوم',
      desc: '16 نظرية في النمو والمعرفة والتعلّم والدافعية والذكاء. لكل نظرية مفاهيمها، ومستوى أدلتها، ونقدها، ومراجع موثّقة، وأنشطة تطبيقية.',
      h1: 'نظريات علم النفس، بأدلتها ونقدها',
      lead: 'مكتبة تشرح كل نظرية بلغة واضحة، ثم تسأل: ما الدليل عليها؟ وما الذي انتُقد فيها؟ وكيف أطبّقها مع طفل أو في بحث؟',
      points: [
        ['16 نظرية في خمس عائلات', 'النمو، والمعرفة، والتعلّم، والدافعية والشخصية، والذكاء والموهبة: من بياجيه وفيجوتسكي إلى نظرية الحمل المعرفي ونظرية تقرير المصير.'],
        ['مستوى الأدلة لكل نظرية', 'تصنيف من أربع درجات (قوي، ومدعوم مع ملاحظات، ومختلَف عليه، وضعيف) مع سبب التصنيف، وأهم أوجه النقد.'],
        ['مراجع موثّقة ودراسات حديثة', 'رُوجعت المراجع الكلاسيكية والدراسات الحديثة على مصادرها، ويظهر تاريخ المراجعة.'],
        ['من النظرية إلى النشاط', 'أنشطة تطبيقية لكل نظرية، وخريطة تربط المهارات بالنظريات، وتمرين «أي نظرية تفسّر هذا الموقف؟» على مواقف تدريبية، ونماذج تطبيقية تملؤها بنفسك.']
      ],
      who: 'لطلبة علم النفس والتربية، وللباحثين الذين يكتبون الإطار النظري، وللأخصائيين والمعلمين.',
      note: 'النصوص مكتوبة بصياغة محافظة من المعرفة المتداولة في الكتب الجامعية، ولا تغني عن قراءة المصادر الأصلية.',
      cta: 'افتح مكتبة النظريات',
      img: { l1: 'نظريات علم النفس', l2: 'بأدلتها ونقدها', words: ['16 نظرية', 'مستوى الأدلة', 'مراجع موثّقة', 'أنشطة تطبيقية'] },
      alt: 'بطاقة أوسوم: مكتبة نظريات علم النفس بأدلتها ونقدها، 16 نظرية مع مستوى الأدلة والمراجع والأنشطة.'
    },
    en: {
      name: 'Theory library',
      title: 'Psychology theories with their evidence and critique | OSOM',
      ogTitle: 'Psychology theories, with their evidence and critique | OSOM',
      desc: '16 theories of development, cognition, learning, motivation and intelligence, each with key concepts, an evidence rating, criticisms, checked references and practical activities.',
      h1: 'Psychology theories, with their evidence and critique',
      lead: 'A library that explains each theory in plain language, then asks: what is the evidence? What has been criticised? How do I use it with a child or in a study?',
      points: [
        ['16 theories in five families', 'Development, cognition, learning, motivation and personality, intelligence and giftedness: from Piaget and Vygotsky to cognitive load theory and self-determination theory.'],
        ['An evidence rating for each theory', 'A four-level rating (strong, supported with caveats, contested, weak) with the reason for it and the main criticisms.'],
        ['Checked references and recent studies', 'Classic references and recent studies were checked against their sources, and the date of the check is shown.'],
        ['From theory to activity', 'Practical activities for each theory, a map linking skills to theories, a “which theory explains this?” exercise on practice scenarios, and applied models you fill in yourself.']
      ],
      who: 'Psychology and education students, researchers writing a theoretical framework, specialists and teachers.',
      note: 'The text is written conservatively from standard textbook knowledge and does not replace reading the original sources.',
      cta: 'Open the theory library',
      img: { l1: 'Psychology theories,', l2: 'evidence and critique', words: ['16 theories', 'Evidence ratings', 'Checked references', 'Practical activities'] },
      alt: 'OSOM card: psychology theories with their evidence and critique, 16 theories with evidence ratings, references and activities.'
    }
  },
  {
    id: 'cases', route: '#cases', hubspot: false,
    ar: {
      name: 'محاكي الأخصائي',
      title: 'محاكي الأخصائي: فرضيات وخطط للتأكد | أوسوم OSOM',
      ogTitle: 'محاكي الأخصائي: فكّر في الحالة قبل أن تحكم | أوسوم',
      desc: 'اكتب ما سمعته عن الحالة، فتظهر العناصر المهمة وأكثر من فرضية تفسّرها، مع خطط محددة بوقت للتأكد منها، ثم الجلسات والتقدّم. أداة تفكير للأخصائي المؤهل، لا تشخّص.',
      h1: 'محاكي الأخصائي: فكّر في الحالة قبل أن تحكم',
      lead: 'تكتب ما سمعته عن الطفل كما قيل لك، فيستخرج المحاكي العناصر المهمة، ويضع بجانبها أكثر من تفسير، وخططًا تتحقق بها أي التفسيرات أقرب.',
      points: [
        ['الرواية والعناصر', 'من وصفك الحر يستخرج المحاكي ما يستحق الانتباه، ويفصل ما قاله ولي الأمر عمّا قاله المعلم وما لاحظته أنت.'],
        ['فرضيات متنافسة', 'أكثر من فرضية لكل حالة، مرتبة ترتيب عمل يبدأ بالصحة الجسدية، لا ترتيب احتمال.'],
        ['خطط تأكد محددة بوقت', 'لكل فرضية خطة مستقلة فيها ورقة تسجيل تُطبع وجدول قرار: إن وجدت كذا فالفرضية أقوى أو أضعف.'],
        ['الجلسات والتقدّم والتدريب', 'سجّل الجلسات وأهدافها، وشاهد قبل وبعد لكل هدف، وتمرّن على حالات تدريبية مكتوبة للتعلّم.']
      ],
      who: 'للأخصائي النفسي والاجتماعي المؤهل الذي يتابع أطفالًا، وللطلبة المتدربين تحت إشراف.',
      note: 'المحاكي لا يشخّص ولا يحكم على طفل. دون حساب تبقى بيانات الحالات على جهازك، ومع حساب تُحفظ في حسابك على خوادم المنصة (Google Firebase)، ويمكن لإدارة المنصة الاطلاع عليها للإشراف والدعم، ويُسجَّل كل اطلاع. ولا قياس للزيارات في هذه الصفحة.',
      cta: 'افتح محاكي الأخصائي',
      img: { l1: 'محاكي الأخصائي', l2: 'فكّر قبل أن تحكم', words: ['فرضيات متعددة', 'خطط تأكد', 'الجلسات والتقدّم', 'لا تشخيص'] },
      alt: 'بطاقة أوسوم: محاكي الأخصائي، فرضيات متعددة وخطط للتأكد ومتابعة الجلسات، دون تشخيص.'
    },
    en: {
      name: 'Specialist case workbench',
      title: 'Specialist case workbench: hypotheses and plans to check them | OSOM',
      ogTitle: 'Case workbench: think about the case before you judge | OSOM',
      desc: 'Write what you heard about a case and see the key elements, several hypotheses that could explain them, time-limited plans to check each one, then sessions and progress. A thinking tool for qualified specialists, not a diagnosis.',
      h1: 'Case workbench: think about the case before you judge',
      lead: 'Write what you heard about the child as it was told to you. The workbench picks out the important elements, sets more than one explanation beside them, and gives you plans to find out which is closest.',
      points: [
        ['Account and elements', 'From your free description the workbench picks out what deserves attention, and keeps what the parent said apart from what the teacher said and what you observed.'],
        ['Competing hypotheses', 'More than one hypothesis per case, in working order starting with physical health, not in order of likelihood.'],
        ['Time-limited plans to check', 'Each hypothesis has its own plan with a printable recording sheet and a decision table: if you find this, the hypothesis is stronger or weaker.'],
        ['Sessions, progress and practice', 'Record sessions and goals, see before and after for each goal, and practise on written training cases.']
      ],
      who: 'Qualified psychologists and social workers who follow children, and trainees under supervision.',
      note: 'The workbench does not diagnose or judge a child. Without an account, case data stays on your device; with an account it is saved in your account on the platform’s servers (Google Firebase), platform administrators can view it for supervision and support, and every view is logged. This page has no visit measurement.',
      cta: 'Open the case workbench',
      img: { l1: 'Case workbench:', l2: 'think before you judge', words: ['Several hypotheses', 'Plans to check', 'Sessions and progress', 'Not a diagnosis'] },
      alt: 'OSOM card: the specialist case workbench, with several hypotheses, plans to check them and session follow-up, without diagnosis.'
    }
  },
  {
    id: 'kids', route: '#kids', hubspot: false,
    ar: {
      name: 'ألعاب الأطفال وأنشطتهم',
      title: 'ألعاب تفكير قصيرة للأطفال من الصف الأول إلى السادس | أوسوم OSOM',
      ogTitle: 'ألعاب تفكير قصيرة تلعبها مع طفلك | أوسوم',
      desc: 'خمس ألعاب قصيرة لأطفال المرحلة الابتدائية، مبنية على مهام معروفة للذاكرة العاملة وضبط الاستجابة والمرونة والاستدلال والتخطيط. الصعوبة تتكيف مع الطفل، وولي الأمر يرى ماذا لعب وكيف. ليست اختبار ذكاء ولا علاجًا.',
      h1: 'ألعاب تفكير قصيرة تلعبها مع طفلك',
      lead: 'خمس ألعاب لأطفال الصف الأول إلى السادس الابتدائي، كل لعبة بضع دقائق، مبنية على مهام معروفة في علم النفس المعرفي، ومعها أنشطة بسيطة تلعبونها في البيت.',
      points: [
        ['خمس ألعاب، ولكل لعبة مهارة تفكير', '«النجوم المنوّرة» للذاكرة العاملة، و«قطة أم كلب؟» لضبط الاستجابة، و«غيّر القاعدة» للمرونة المعرفية، و«كمّل النمط» للاستدلال، و«برج الحلقات» للتخطيط.'],
        ['صعوبة تتكيف مع الطفل', 'تزيد الصعوبة درجة بعد كل نجاح، وتنقص بعد خطأين متتاليين، فيبقى الطفل في مستوى يناسبه.'],
        ['ما يراه ولي الأمر', 'حلقات أسبوعية تبيّن ما لعبه الطفل ومتى، ووصف بسيط لكل جلسة، وأنشطة للبيت بلا شاشة.'],
        ['عوالم يختارها الطفل', 'حيوانات، وفضاء، وسيارات، وبحر، وديناصورات، وروبوتات، وحكايات، وطعام.']
      ],
      who: 'لأولياء أمور أطفال المرحلة الابتدائية، وللأخصائيين الذين يتابعون أطفالًا.',
      note: 'أنشطة نمو وملاحظة، وليست اختبارات مقننة ولا تشخيصًا ولا مقياس ذكاء، ولا تعطي الطفل لقبًا ولا رقمًا. دون حساب تبقى بيانات الطفل على جهازك، ومع حساب تُحفظ في حساب ولي الأمر على خوادم المنصة (Google Firebase)، ويمكن لإدارة المنصة الاطلاع عليها، ويُسجَّل كل اطلاع، ولا يراها أخصائي إلا برمز ربط من ولي الأمر. ولا قياس للزيارات في هذه الصفحة.',
      cta: 'افتح ألعاب الأطفال',
      img: { l1: 'ألعاب تفكير قصيرة', l2: 'تلعبها مع طفلك', words: ['خمس ألعاب', 'الصف الأول إلى السادس', 'تتكيّف مع الطفل', 'ليست اختبار ذكاء'] },
      alt: 'بطاقة أوسوم: خمس ألعاب تفكير قصيرة للأطفال من الصف الأول إلى السادس، تتكيف مع الطفل، وليست اختبار ذكاء.'
    },
    en: {
      name: 'Children’s games and activities',
      title: 'Short thinking games for children, grades 1 to 6 | OSOM',
      ogTitle: 'Short thinking games to play with your child | OSOM',
      desc: 'Five short games for primary-school children, built on well-known tasks for working memory, response control, flexibility, reasoning and planning. Difficulty adapts to the child, and the parent sees what was played and how. Not an IQ test and not a treatment.',
      h1: 'Short thinking games to play with your child',
      lead: 'Five games for children in grades 1 to 6, a few minutes each, built on well-known tasks from cognitive psychology, with simple activities to play at home.',
      points: [
        ['Five games, one thinking skill each', '“Shining stars” for working memory, “Cat or dog?” for response control, “Change the rule” for cognitive flexibility, “Finish the pattern” for reasoning, and “Ring tower” for planning.'],
        ['Difficulty that adapts', 'Difficulty goes up a step after each success and down after two misses in a row, so the child stays at a level that suits them.'],
        ['What the parent sees', 'Weekly rings show what the child played and when, a plain description of each session, and screen-free activities for home.'],
        ['Worlds the child chooses', 'Animals, space, cars, the sea, dinosaurs, robots, tales and food.']
      ],
      who: 'Parents of primary-school children, and specialists who follow children.',
      note: 'These are development and observation activities, not standardized tests, not a diagnosis and not an IQ measure; they never give a child a label or a number. Without an account, the child’s data stays on your device; with an account it is saved in the parent’s account on the platform’s servers (Google Firebase), platform administrators can view it, every view is logged, and no specialist sees it without a link code from the parent. This page has no visit measurement.',
      cta: 'Open the children’s games',
      img: { l1: 'Short thinking games', l2: 'to play with your child', words: ['Five short games', 'Grades 1 to 6', 'Adapts to the child', 'Not an IQ test'] },
      alt: 'OSOM card: five short thinking games for children in grades 1 to 6 that adapt to the child and are not an IQ test.'
    }
  },
  {
    id: 'decide', route: '#decide', hubspot: true,
    ar: {
      name: 'بحوث العمليات والقرار',
      title: 'أدوات القرار للباحث: AHP وTOPSIS وتوزيع العينة | أوسوم OSOM',
      ogTitle: 'قرارات البحث والعمل، بالحساب لا بالتخمين | أوسوم',
      desc: 'سبع أدوات حسابية للباحث والأخصائي: المقارنة الزوجية AHP، والأقرب للمثالي TOPSIS، وتوزيع العينة الطبقية، والميزانية مقابل قوة الاختبار، وجدولة الجلسات، وطابور الانتظار، وصورة مختصرة من مقياس.',
      h1: 'قرارات البحث والعمل، بالحساب لا بالتخمين',
      lead: 'حين تختار بين بدائل، أو توزّع عينتك على طبقات، أو تسأل: كم مشاركًا أحتاج بهذه الميزانية؟ تعطيك هذه الأدوات حسابًا واضحًا تستطيع شرحه.',
      points: [
        ['المقارنة الزوجية (AHP)', 'قارن المعايير اثنين اثنين لتخرج بأوزان لها وترتيب للبدائل، مع نسبة اتساق لأحكامك.'],
        ['الأقرب للمثالي (TOPSIS)', 'رتّب بدائل لها أرقام على عدة معايير، بعضها مكسب وبعضها تكلفة، ويمكن أن تبدأ بأوزان AHP.'],
        ['توزيع العينة الطبقية، والميزانية مقابل القوة', 'وزّع عينتك على طبقات المجتمع توزيعًا متناسبًا أو بطريقة نيمان أو أمثل بالتكلفة، واعرف كم مشاركًا تحتاج وما القوة التي تشتريها ميزانيتك.'],
        ['جدولة الجلسات، وطابور الانتظار، وصورة مختصرة', 'وزّع الحالات على الأخصائيين والمواعيد، واحسب عدد الأخصائيين اللازم حتى لا يطول الانتظار، واختر أفضل البنود لصورة مختصرة من مقياس مع تمثيل كل مجال.']
      ],
      who: 'لباحثي الدراسات العليا، ولمن يدير خدمة نفسية أو مركزًا.',
      note: 'النتائج دعم للقرار لا قرار. جدولة الحالات والصورة المختصرة من المقياس تحتاجان إلى مراجعة شخص مسؤول قبل الاستخدام.',
      cta: 'افتح أدوات القرار',
      img: { l1: 'قرارات البحث', l2: 'بالحساب لا بالتخمين', words: ['AHP و TOPSIS', 'توزيع العينة الطبقية', 'الميزانية والقوة', 'جدولة الجلسات'] },
      alt: 'بطاقة أوسوم: أدوات بحوث العمليات والقرار، المقارنة الزوجية والأقرب للمثالي وتوزيع العينة والميزانية مقابل القوة وجدولة الجلسات.'
    },
    en: {
      name: 'Operations research and decisions',
      title: 'Decision tools for researchers: AHP, TOPSIS, sample allocation | OSOM',
      ogTitle: 'Research decisions, by calculation rather than guesswork | OSOM',
      desc: 'Seven calculation tools for researchers and specialists: AHP pairwise comparison, TOPSIS, stratified sample allocation, budget against statistical power, session scheduling, waiting queues and a short form of a scale.',
      h1: 'Research decisions, by calculation rather than guesswork',
      lead: 'When you choose between options, split your sample across strata, or ask how many participants your budget allows, these tools give you a clear calculation you can explain.',
      points: [
        ['Pairwise comparison (AHP)', 'Compare criteria two at a time to get weights and a ranking of options, with a consistency ratio for your judgements.'],
        ['Closest to ideal (TOPSIS)', 'Rank options that have numbers on several criteria, some benefits and some costs; you can start from AHP weights.'],
        ['Stratified allocation, budget and power', 'Allocate your sample across strata proportionally, by Neyman allocation or optimally by cost, and see how many participants you need and what power your budget buys.'],
        ['Scheduling, queues and short forms', 'Assign cases to specialists and time slots, work out how many specialists keep waiting times down, and pick the best items for a short form of a scale while covering each domain.']
      ],
      who: 'Postgraduate researchers, and people who run a psychological service or centre.',
      note: 'Results support a decision; they are not the decision. Case schedules and short forms need review by a responsible person before use.',
      cta: 'Open the decision tools',
      img: { l1: 'Research decisions,', l2: 'by calculation', words: ['AHP and TOPSIS', 'Stratified samples', 'Budget and power', 'Session scheduling'] },
      alt: 'OSOM card: operations research and decision tools, with AHP, TOPSIS, stratified sample allocation, budget against power and session scheduling.'
    }
  },
  {
    id: 'explore', route: '#explore', hubspot: true,
    ar: {
      name: 'مستكشف الأدبيات والفرص',
      title: 'ابحث في الأدبيات العلمية عبر OpenAlex | أوسوم OSOM',
      ogTitle: 'الأدبيات والفرص، من مصادرها | أوسوم',
      desc: 'ابحث في فهرس OpenAlex المفتوح عن دراسات بروابطها ومعرّفات DOI وعدد الاستشهادات، واحفظ ما يهمك ودوّن أفكارك، وتابع لوحة فرص لا تعرض إلا ما رُوجع مصدره وتاريخه.',
      h1: 'الأدبيات والفرص، من مصادرها',
      lead: 'ابحث عن الدراسات في فهرس علمي مفتوح، واقرأ بياناتها كما وردت فيه، واحفظ ما تحتاجه لبحثك.',
      points: [
        ['بحث في OpenAlex', 'نتائج بعناوينها ومؤلفيها وسنة نشرها ومصدرها وعدد الاستشهادات بها، مع رابط DOI وبيان الإتاحة المفتوحة.'],
        ['قائمتك وأفكارك', 'احفظ الدراسات التي تهمك، ودوّن أفكارك البحثية بجانبها، على جهازك أو في حسابك إن سجّلت الدخول.'],
        ['لوحة فرص موثّقة', 'منح دراسية، وزمالات، ومؤتمرات، ودعوات لتقديم أوراق. لا تظهر الفرصة إلا إذا رُوجع موعدها في صفحتها الرسمية خلال آخر 30 يومًا ولم يفت موعدها.'],
        ['فرصك أنت', 'سجّل الفرص التي تجدها بنفسك في قائمة خاصة بك.']
      ],
      who: 'للباحثين وطلبة الدراسات العليا.',
      note: 'لا نولّد دراسات ولا فرصًا: كل ما يظهر يأتي من الفهرس أو من قائمة تُراجع يدويًا. البحث يرسل كلماتك إلى OpenAlex.',
      cta: 'افتح مستكشف الأدبيات',
      img: { l1: 'الأدبيات والفرص', l2: 'من مصادرها', words: ['بحث في OpenAlex', 'روابط و DOI', 'قائمتك وأفكارك', 'فرص بتواريخها'] },
      alt: 'بطاقة أوسوم: مستكشف الأدبيات والفرص، بحث في OpenAlex بروابط DOI، وقائمتك، وفرص موثّقة بتواريخها.'
    },
    en: {
      name: 'Literature and opportunities',
      title: 'Search the research literature through OpenAlex | OSOM',
      ogTitle: 'Literature and opportunities, from their sources | OSOM',
      desc: 'Search the open OpenAlex index for studies with links, DOIs and citation counts, save what matters and note your ideas, and follow an opportunities board that only shows entries whose source and date were checked.',
      h1: 'Literature and opportunities, from their sources',
      lead: 'Search for studies in an open scholarly index, read their details as the index gives them, and keep what you need for your research.',
      points: [
        ['Search OpenAlex', 'Results with title, authors, year, source and citation count, a DOI link and open-access status.'],
        ['Your list and your ideas', 'Save the studies that matter to you and note your research ideas beside them, on your device or in your account when you sign in.'],
        ['A checked opportunities board', 'Scholarships, fellowships, conferences and calls for papers. An entry appears only if its deadline was checked on the official page within the last 30 days and has not passed.'],
        ['Your own opportunities', 'Record opportunities you find yourself in a list of your own.']
      ],
      who: 'Researchers and postgraduate students.',
      note: 'Nothing is generated: everything comes from the index or from a hand-checked list. Searching sends your words to OpenAlex.',
      cta: 'Open the literature explorer',
      img: { l1: 'Literature and', l2: 'opportunities', words: ['Search OpenAlex', 'Links and DOIs', 'Your list and ideas', 'Dated opportunities'] },
      alt: 'OSOM card: the literature and opportunities explorer, with OpenAlex search, DOI links, your own list and dated opportunities.'
    }
  },
  {
    id: 'integrity', route: '#integrity', hubspot: true,
    ar: {
      name: 'فحص قبل التسليم',
      title: 'افحص رسالتك أو بحثك قبل التسليم: المراجع والأرقام | أوسوم OSOM',
      ogTitle: 'فحص قبل التسليم: راجع ملفك بنفسك | أوسوم',
      desc: 'راجع ملفك قبل أن تسلّمه: الحروف الخفية، والنص المخفي وخصائص الملف، وتطابق الاستشهادات والمراجع، واتساق الأرقام الإحصائية، والتشابه مع ملفات ترفعها أنت. يُقرأ الملف داخل متصفحك ولا يُرفع.',
      h1: 'راجع ملفك قبل أن يراجعه غيرك',
      lead: 'فحص ذاتي تجريه على رسالتك أو بحثك قبل التسليم. كل نتيجة ملاحظة تستحق المراجعة: أين وجدناها، وما الذي رأيناه، ومدى تأكدنا، وتفسيرات بريئة محتملة، وما نقترح فعله.',
      points: [
        ['النص والملف', 'حروف لا تُرى تقسم الكلمات، وعلامات اتجاه، وحروف بأشكال غير معتادة؛ ونص مخفي أو أبيض على أبيض، وتعديلات متتبَّعة وتعليقات متبقية، واسم المؤلف في خصائص الملف.'],
        ['الاستشهادات والمراجع', 'لكل استشهاد مرجع ولكل مرجع استشهاد، والسنوات متطابقة، والمرجع موجود فعلًا في فهرس مفتوح بالبيانات نفسها (حين تطلب ذلك).'],
        ['اتساق الأرقام', 'قيمة p متسقة مع الإحصائي ودرجات الحرية، والمتوسطات ممكنة مع حجم العينة، والنسب صحيحة، وأحجام الأثر متسقة.'],
        ['التشابه مع ملفاتك', 'مقاطع متطابقة بين ملفك وملفات ترفعها أنت، مع بيان ما إذا كانت بين علامات تنصيص وموثّقة.']
      ],
      who: 'لطلبة الماجستير والدكتوراه، وللباحثين قبل إرسال بحث للنشر.',
      note: 'ليست أداة اتهام: لا درجة إجمالية، ولا حكم، ولا كاشف لكتابة الذكاء الاصطناعي. يُقرأ ملفك (Word أو PDF) داخل المتصفح ولا يُرفع إلى أي خادم.',
      cta: 'افتح فحص قبل التسليم',
      img: { l1: 'فحص قبل التسليم', l2: 'راجع ملفك بنفسك', words: ['المراجع والاستشهادات', 'اتساق الأرقام', 'النص المخفي', 'لا يُرفع ملفك'] },
      alt: 'بطاقة أوسوم: فحص قبل التسليم، يراجع المراجع والاستشهادات واتساق الأرقام والنص المخفي، وملفك لا يُرفع.'
    },
    en: {
      name: 'Pre-submission check',
      title: 'Check your thesis or paper before you submit: references and numbers | OSOM',
      ogTitle: 'Pre-submission check: review your own file | OSOM',
      desc: 'Check your file before you hand it in: invisible characters, hidden text and file properties, citations against references, consistency of reported statistics, and overlap with files you add yourself. The file is read in your browser and never uploaded.',
      h1: 'Check your file before someone else does',
      lead: 'A self-check you run on your thesis or paper before submission. Every result is a note worth reviewing: where we found it, what we saw, how sure we are, innocent explanations, and what we suggest.',
      points: [
        ['Text and file', 'Invisible characters that split words, direction marks and unusual character forms; hidden or white-on-white text, tracked changes and leftover comments, and the author’s name in the file properties.'],
        ['Citations and references', 'Every citation has a reference and every reference a citation, the years match, and the reference really exists in an open index with the same details (when you ask).'],
        ['Consistent numbers', 'p-values consistent with the test statistic and degrees of freedom, means possible for the sample size, correct percentages and consistent effect sizes.'],
        ['Overlap with your files', 'Identical passages between your file and files you add, and whether they are quoted and cited.']
      ],
      who: 'Master’s and PhD students, and researchers before sending a paper for publication.',
      note: 'Not an accusation tool: no overall score, no verdict and no AI-writing detector. Your Word or PDF file is read in the browser and never uploaded to a server.',
      cta: 'Open the pre-submission check',
      img: { l1: 'Pre-submission check:', l2: 'review your own file', words: ['Citations and references', 'Consistent numbers', 'Hidden text', 'Your file stays local'] },
      alt: 'OSOM card: the pre-submission check reviews citations and references, number consistency and hidden text, and your file stays on your device.'
    }
  },
  {
    id: 'exams', route: '#exams', hubspot: false,
    ar: {
      name: 'صانع الامتحانات',
      title: 'صانع الامتحانات للمعلم والمحاضر: جدول مواصفات وصعوبة مضبوطة | أوسوم OSOM',
      ogTitle: 'صانع الامتحانات: امتحانك على مقاس ما درّسته | أوسوم',
      desc: 'ابنِ امتحانك من جدول مواصفات، واضبط صعوبته بنفسك أو تلقائيًا أو على نمط امتحاناتك السابقة. أسئلة موضوعية ومقالية بنموذج إجابة وسلّم تقدير، ونسخ متكافئة، وورقة إجابة بفقاعات ورمز QR، وتحليل للفقرات بعد التصحيح.',
      h1: 'امتحانك على مقاس ما درّسته',
      lead: 'للمعلم والمحاضر: من جدول المواصفات إلى ورقة الأسئلة المطبوعة، ثم إلى تحليل النتائج. وتشرح كل خطوة القاعدة التي بُنيت عليها.',
      points: [
        ['جدول المواصفات', 'الموضوعات ومستويات بلوم وعدد الأسئلة والدرجات. اكتبه بنفسك، أو الصق امتحانات سابقة ليُستنتج منها نمطها، مع بيان القاعدة وراء كل تصنيف.'],
        ['صعوبة تحددها أنت', 'ثلاث طرق: نسب السهل والمتوسط والصعب أو متوسط درجات مستهدف، أو توازن تلقائي، أو نمط امتحاناتك السابقة. ويبيّن التقرير الفرق عن الهدف والحد المسموح به.'],
        ['ثمانية أنواع من الأسئلة', 'اختيار من متعدد، وصواب وخطأ، وإكمال، ومزاوجة، وإجابات قصيرة، ومواقف، ومسائل إحصائية محسوبة الإجابة بأرقام جديدة لكل نسخة، وأسئلة مقالية بنموذج إجابة وسلّم تقدير تحليلي.'],
        ['الطباعة وما بعدها', 'نسخ متكافئة، وورقة إجابة بفقاعات ورمز QR، ومفاتيح الإجابة، وتصدير إلى Moodle (صيغة GIFT) وإلى CSV. وبعد إدخال الإجابات: معامل الصعوبة والتمييز والارتباط الثنائي النقطي ومعامل KR-20، وتقرير لكل طالب.']
      ],
      who: 'لمعلمي المدارس ومحاضري الجامعات، وللباحثين والأخصائيين الذين يبنون اختبارات تحصيلية.',
      note: 'الامتحان المبني على امتحانات سابقة امتحان تدريبي على النمط نفسه، لا توقّع لأسئلة قادمة. وقيم الصعوبة تقديرية حتى تُدخل نتائج حقيقية. ودون حساب تبقى أسماء الطلبة وإجاباتهم في متصفحك. ومع حساب، وبعد أن تؤكد مرة واحدة أن لديك إذنًا بإدخالها، تُحفظ في حسابك على خوادم المنصة (Google Firebase)، ويمكن لإدارة المنصة الاطلاع عليها، ويُسجَّل كل اطلاع، ويمكنك حذفها.',
      cta: 'افتح صانع الامتحانات',
      img: { l1: 'صانع الامتحانات', l2: 'على مقاس ما درّسته', words: ['جدول المواصفات', 'صعوبة مضبوطة', 'أسئلة مقالية بسلّم تقدير', 'تحليل الفقرات'] },
      alt: 'بطاقة أوسوم: صانع الامتحانات للمعلم والمحاضر، بجدول مواصفات وصعوبة مضبوطة وأسئلة مقالية بسلّم تقدير وتحليل للفقرات.'
    },
    en: {
      name: 'Exam studio',
      title: 'Exam studio for teachers and lecturers: blueprints and controlled difficulty | OSOM',
      ogTitle: 'Exam studio: an exam shaped by what you taught | OSOM',
      desc: 'Build your exam from a table of specifications and set its difficulty yourself, automatically, or to match your past papers. Objective and essay questions with model answers and rubrics, parallel versions, a bubble answer sheet with a QR code, and item analysis after marking.',
      h1: 'An exam shaped by what you taught',
      lead: 'For teachers and lecturers: from the table of specifications to the printed paper, then to the analysis of results. Each step explains the rule behind it.',
      points: [
        ['Table of specifications', 'Topics, Bloom levels, number of questions and marks. Write it yourself, or paste past papers to infer their pattern, with the rule behind each classification shown.'],
        ['Difficulty you decide', 'Three ways: shares of easy, medium and hard or a target mean score, an automatic balance, or the pattern of your past papers. The report shows the gap from the target and the allowed limit.'],
        ['Eight question types', 'Multiple choice, true or false, fill in the blank, matching, short answer, scenarios, statistics problems with computed answers and new numbers in each version, and essay questions with a model answer and an analytic rubric.'],
        ['Printing and after', 'Parallel versions, a bubble answer sheet with a QR code, answer keys, and export to Moodle (GIFT format) and CSV. After you enter the answers: difficulty, discrimination, point-biserial correlation and KR-20, with a report for each student.']
      ],
      who: 'School teachers and university lecturers, and researchers and specialists who build achievement tests.',
      note: 'An exam built from past papers is a practice exam in the same pattern, not a prediction of future questions. Difficulty values are estimates until you enter real results. Without an account, students’ names and answers stay in your browser. With an account, once you confirm that you have permission to enter them, they are saved in your account on the platform’s servers (Google Firebase); platform administrators can view them, every view is logged, and you can delete them.',
      cta: 'Open the exam studio',
      img: { l1: 'Exam studio:', l2: 'shaped by what you taught', words: ['Table of specifications', 'Controlled difficulty', 'Essays with rubrics', 'Item analysis'] },
      alt: 'OSOM card: the exam studio for teachers and lecturers, with a table of specifications, controlled difficulty, essay questions with rubrics and item analysis.'
    }
  },
  {
    id: 'assistant', route: '#assistant', hubspot: true,
    ar: {
      name: 'المساعد «مُحكَم»',
      title: 'المساعد مُحكَم: اسأل عن بحثك النفسي | أوسوم OSOM',
      ogTitle: 'مُحكَم: مساعد يعمل معك في بحثك | أوسوم',
      desc: 'اسأل مُحكَم عن خطوات بحثك واختيار الاختبار الإحصائي وحجم العينة، أو دعه يعمل معك خطوة بخطوة داخل المنصة. يعمل دون اتصال من قواعد ومعرفة داخل المنصة، وفي الوضع المتصل يستعين بنموذج لغوي لدى شركة خارجية عبر خادم المنصة.',
      h1: 'مُحكَم: مساعد يعمل معك في بحثك',
      lead: 'اسأله عن بحثك، أو دعه يعمل معك خطوة بخطوة داخل أقسام المنصة، وكل خطوة يتخذها تظهر لك في المحادثة.',
      points: [
        ['اسأله عن بحثك', 'عن اختيار الاختبار الإحصائي، وصياغة الفروض، وحجم العينة، ومعاني مفاهيم القياس والإحصاء.'],
        ['يعمل داخل المنصة', 'ينشئ مشروعًا، ويضيف المتغيرات، ويقترح الاختبار، ويحسب حجم العينة، ويبحث في مكتبة النظريات.'],
        ['دون اتصال أو متصلًا', 'دون اتصال يجيب من قواعد وقاعدة معرفة داخل المنصة. وفي الوضع المتصل، حين يكون متاحًا، تمر رسائل المحادثة بخادم المنصة إلى نموذج لغوي لدى شركة خارجية (Cloudflare أو Google) ليرد عليها. خادم المنصة لا يحفظ المحادثات، لكن الخدمات المجانية لبعض هذه الشركات قد تحتفظ بالنص أو تستخدمه لتحسين نماذجها، لذلك لا تكتب أسماء أو بيانات تعرّف بأحد. والرسائل التي تخص حالة أو طفلًا أو طالبًا تذهب إلى نماذج Cloudflare وحدها.'],
        ['حدود واضحة', 'لا يشخّص، وتعليماته تمنعه من اختلاق الأرقام: يأخذها من كلامك أو من أدوات الحساب في المنصة.']
      ],
      who: 'للباحثين والطلبة والأخصائيين. لا يظهر على شاشات ألعاب الأطفال.',
      note: 'إجابات المساعد مساعدة على التفكير، فراجعها مع مشرفك أو مع مختص قبل الاعتماد عليها.',
      cta: 'افتح المساعد',
      img: { l1: 'مُحكَم', l2: 'مساعد يعمل معك', words: ['اسأل عن بحثك', 'يعمل داخل المنصة', 'دون اتصال أو متصلًا', 'حدود واضحة'] },
      alt: 'بطاقة أوسوم: المساعد مُحكَم، تسأله عن بحثك ويعمل داخل المنصة دون اتصال أو متصلًا، بحدود واضحة.'
    },
    en: {
      name: 'The assistant (Muhkam)',
      title: 'Muhkam, the research assistant inside OSOM | OSOM',
      ogTitle: 'Muhkam: an assistant that works on your study with you | OSOM',
      desc: 'Ask Muhkam about the steps of your study, choosing a statistical test or sample size, or let it work with you step by step inside the platform. Offline it answers from built-in rules and knowledge; online it uses a language model run by an outside company, through the platform’s server.',
      h1: 'Muhkam: an assistant that works on your study with you',
      lead: 'Ask about your research, or let it work with you step by step inside the platform’s sections. Every step it takes is shown in the conversation.',
      points: [
        ['Ask about your research', 'Choosing a statistical test, wording hypotheses, sample size, and what measurement and statistics concepts mean.'],
        ['Works inside the platform', 'It can create a project, add variables, suggest a test, calculate sample size and search the theory library.'],
        ['Offline or online', 'Offline it answers from built-in rules and a knowledge base. In online mode, when available, your chat messages pass through the platform’s server to a language model run by an outside company (Cloudflare or Google). The platform’s server does not store conversations, but the free services of some of these companies may keep the text or use it to improve their models, so do not write names or details that identify anyone. Messages about a case, a child or a student go only to Cloudflare’s models.'],
        ['Clear limits', 'It does not diagnose, and its instructions forbid inventing numbers: they must come from what you wrote or from the platform’s calculation tools.']
      ],
      who: 'Researchers, students and specialists. It never appears on children’s game screens.',
      note: 'The assistant helps you think; check its answers with your supervisor or a specialist before relying on them.',
      cta: 'Open the assistant',
      img: { l1: 'Muhkam: an assistant', l2: 'that works with you', words: ['Ask about your study', 'Works inside OSOM', 'Offline or online', 'Clear limits'] },
      alt: 'OSOM card: Muhkam, the assistant you can ask about your study, working inside the platform offline or online, with clear limits.'
    }
  }
];

/* The landing pages (/ar/ and /en/). */
export const LANDING = {
  ar: {
    title: 'أوسوم OSOM | منصة عربية للبحث النفسي والقياس وتنمية الأطفال',
    ogTitle: 'أوسوم OSOM: البحث النفسي من السؤال إلى النتيجة',
    desc: 'منصة عربية مجانية للباحث وطالب علم النفس والأخصائي والمعلم وولي الأمر: خطة بحثك في عشر مراحل، ومختبرا القياس والإحصاء، ومكتبة نظريات بأدلتها، وفحص قبل التسليم، وصانع امتحانات، وألعاب تفكير للأطفال.',
    eyebrow: 'منصة عربية للبحث النفسي والقياس',
    h1a: 'البحث النفسي،', h1b: 'من السؤال إلى النتيجة',
    lead: 'أوسوم مكان واحد لمن يعمل في علم النفس بالعربية: يكتب الباحث خطة بحثه ويختار الاختبار الإحصائي، ويرتّب الأخصائي تفكيره في الحالة، ويلعب ولي الأمر مع طفله ألعاب تفكير قصيرة. مجانية، وتعمل من المتصفح.',
    cta: 'افتح المنصة', cta2: 'تعرّف على الأقسام',
    ctaNote: 'مجانية. المكتبة والأدوات العامة بلا تسجيل، ولحفظ مشروعك أو حالاتك أو أطفالك أو امتحاناتك أنشئ حسابًا مجانيًا.',
    qHead: 'خمسة أسئلة يمر بها كل بحث، ولكل سؤال مكان في أوسوم',
    qs: [
      ['ماذا تريد أن تعرف؟', 'السؤال البحثي', 'خطة البحث ومكتبة النظريات'],
      ['بماذا ستقيسه؟', 'الأداة والمقياس', 'مختبر المقاييس النفسية'],
      ['من سيشارك؟', 'العينة', 'حجم العينة وتوزيعها'],
      ['كيف ستحلل؟', 'الاختبار الإحصائي', 'مرشد الاختبار ومختبر الإحصاء'],
      ['ماذا تعني النتيجة؟', 'التفسير', 'قراءة المخرجات والفحص قبل التسليم']
    ],
    probHead: 'أين يتعثر البحث النفسي عادةً؟',
    probs: [
      'الخطوات متفرقة: كتاب للمنهج، وشرح مصوّر لبرنامج SPSS، وسؤال في مجموعة دردشة عن الاختبار المناسب.',
      'اختيار الاختبار الإحصائي وحساب الثبات والصدق يحتاجان إلى من يشرح السبب، لا الخطوات فقط.',
      'النظريات تُنقل كثيرًا بلا أدلتها ولا نقدها، والمراجع أحيانًا من الذاكرة.',
      'ولي الأمر يسمع عن الذكاء ألقابًا وأرقامًا، بينما يحتاج طفله إلى أنشطة يومية ومتابعة هادئة.'
    ],
    howHead: 'كيف تعمل المنصة؟',
    how: [
      ['اختر دورك', 'باحث، أو طالب، أو أخصائي، أو معلّم أو محاضر، أو ولي أمر. يرتّب اختيارك الأقسام التي تظهر لك، ويمكنك تغييره في أي وقت.'],
      ['اعمل في قسمك', 'كل قسم يقرأ ما كتبته في الأقسام الأخرى: متغيرات مشروعك تقترح الاختبار الإحصائي، وجلسات الطفل تظهر في متابعة الأخصائي.'],
      ['افتح المختبر عند الحاجة', 'للحسابات المفصّلة: مختبر المقاييس النفسية للبناء والثبات والصدق وتحليل البنود، ومختبر الإحصاء النفسي للاختبارات وحجم العينة والقوة وقراءة مخرجات SPSS.'],
      ['راجع قبل أن تسلّم', 'يراجع فحص قبل التسليم المراجع والأرقام والنص المخفي في ملفك داخل متصفحك.']
    ],
    featHead: 'ما في المنصة الآن',
    featLead: 'تسعة أقسام ومختبران، كلها تعمل اليوم. اختر ما يخصك:',
    groups: [
      ['للباحث والطالب', ['projects', 'theories', 'explore', 'integrity', 'decide', 'assistant']],
      ['للأخصائي', ['cases', 'kids', 'theories']],
      ['للمعلم والمحاضر', ['exams', 'theories']],
      ['لولي الأمر', ['kids']]
    ],
    labsHead: 'المختبران',
    labs: [
      ['scales', 'بناء المقاييس خطوة بخطوة، والثبات والصدق، وتحليل البنود، ودروس وبنك أسئلة للتدريب.'],
      ['stats', 'الاختبارات الإحصائية بالتجربة، وحجم العينة والقوة، وقراءة مخرجات SPSS وAMOS، وامتحان محلول.']
    ],
    keepHead: 'ما نلتزم به',
    keep: [
      ['لا تشخيص ولا اختبار ذكاء', 'الأنشطة والنتائج أدوات للتعلّم والمتابعة، والقرار للمختص.'],
      ['أرقام من حساب واضح', 'كل رقم تعرضه المنصة يأتي من بياناتك أو من معادلة معروفة، ومعه شرح أو جدول.'],
      ['مراجع موثّقة', 'رُوجعت مراجع مكتبة النظريات على مصادرها، ويظهر تاريخ المراجعة بجانبها.'],
      ['أين تُحفظ بياناتك', 'دون حساب يُحفظ ما تعمله في المكتبة والأدوات على جهازك. ومع حساب تُحفظ المشاريع والحالات وبيانات الأطفال والامتحانات في حسابك على خوادم المنصة (Google Firebase)، ويمكن لإدارة المنصة الاطلاع عليها للإشراف والدعم، ويُسجَّل كل اطلاع، ويمكنك تنزيلها أو حذفها.']
    ],
    faqHead: 'أسئلة قبل أن تبدأ',
    faq: [
      ['هل المنصة مجانية؟', 'نعم. كل الأقسام الحالية مجانية، ولا نطلب بطاقة دفع ولا اشتراكًا.'],
      ['هل أحتاج إلى حساب؟', 'للأقسام العامة لا: مكتبة النظريات وأدوات القرار والأدبيات والمختبران والمساعد دون اتصال تعمل بلا تسجيل، ويُحفظ ما تعمله فيها في متصفحك. أما المشروع البحثي، ومتابعة الأطفال، ومحاكي الأخصائي، وصانع الامتحانات، وفحص قبل التسليم، والمساعد المتصل، فتحتاج إلى حساب مجاني على مقاس دورك، وتُحفظ بياناتها في حسابك فتجدها على أي جهاز.'],
      ['هل تشخّص المنصة طفلي أو تقيس ذكاءه؟', 'لا. ألعاب الأطفال أنشطة نمو وملاحظة، لا اختبارات مقننة. لا تعطي الطفل لقبًا ولا رقم ذكاء، ولا تعرض على ولي الأمر تشخيصًا. إن كان لديك قلق حقيقي فاستشر مختصًا.'],
      ['هل تغني عن المشرف أو المختص؟', 'لا. الاقتراحات مسودات تراجعها مع مشرفك، ومحاكي الأخصائي أداة تفكير للأخصائي المؤهل، لا حكم على الحالة.'],
      ['من أين جاء المحتوى العلمي؟', 'كُتبت نصوص النظريات بصياغة محافظة من المعرفة المتداولة في الكتب الجامعية، ورُوجعت المراجع على مصادرها، ويُذكر لكل نظرية مستوى أدلتها وحدودها. إن وجدت خطأ فأخبرنا من زر التواصل في المنصة.'],
      ['هل يرسل المساعد ما أكتبه إلى مكان آخر؟', 'دون اتصال يجيب المساعد من قواعد ومعرفة داخل المنصة على جهازك. وفي الوضع المتصل، حين يكون متاحًا، تمر رسائل المحادثة بخادم المنصة إلى نموذج لغوي لدى شركة خارجية (Cloudflare أو Google) ليرد عليها. خادم المنصة لا يحفظ المحادثات، لكن الخدمات المجانية لبعض هذه الشركات قد تحتفظ بالنص أو تستخدمه لتحسين نماذجها، لذلك لا تكتب أسماء أو بيانات تعرّف بأحد. والرسائل التي تخص حالة أو طفلًا أو طالبًا تذهب إلى نماذج Cloudflare وحدها.'],
      ['بأي لغة تعمل؟', 'الواجهة بالفصحى أو بالإنجليزية، ويمكن اختيار العامية المصرية للواجهة. وبعض نصوص الأقسام ما زالت بالعربية فقط.'],
      ['هل تعمل على الهاتف؟', 'نعم، صُممت لتعمل على شاشة الهاتف وعلى الحاسوب.']
    ],
    endHead: 'ابدأ بسؤالك الأول',
    endLead: 'افتح المنصة، واختر دورك، واكتب أول ما تريد أن تعرفه.',
    cookieHead: 'ملفات الارتباط وقياس الزيارات',
    cookieText: [
      'في الصفحات التعريفية فقط (هذه الصفحة، والنسخة الإنجليزية، وصفحات التعريف بالأقسام) نستخدم أداة HubSpot لقياس الزيارات: الصفحات التي تزورها، والموقع الذي جئت منه، ونوع الجهاز والمتصفح. ولا تعمل إلا إذا وافقت، وتُحفظ بياناتها لدى HubSpot في الاتحاد الأوروبي.',
      'لا تعمل HubSpot داخل المنصة نفسها، ولا في صفحات التعريف بألعاب الأطفال ومحاكي الأخصائي وصانع الامتحانات، ولا في مكتبة النظريات، ولا في أي صفحة فيها بيانات نفسية أو بيانات أطفال. ويمكنك تغيير اختيارك في أي وقت.'
    ]
  },
  en: {
    title: 'OSOM | An Arabic platform for psychology research, measurement and child development',
    ogTitle: 'OSOM: psychology research, from question to result',
    desc: 'A free Arabic platform for researchers, psychology students, specialists, teachers and parents: plan your study in ten stages, two labs for measurement and statistics, a theory library with evidence, a pre-submission check, an exam studio and short thinking games for children.',
    eyebrow: 'An Arabic platform for psychology research and measurement',
    h1a: 'Psychology research,', h1b: 'from question to result',
    lead: 'OSOM is one place for people who work in psychology in Arabic: researchers plan their study and choose the statistical test, specialists organise their thinking about a case, and parents play short thinking games with their child. Free, and it runs in the browser.',
    cta: 'Open OSOM', cta2: 'See the sections',
    ctaNote: 'Free. The library and public tools need no sign-up; to save your project, cases, children or exams, create a free account.',
    qHead: 'Five questions every study goes through, and a place for each one in OSOM',
    qs: [
      ['What do you want to know?', 'Research question', 'Research plan and theory library'],
      ['How will you measure it?', 'Instrument', 'Psychometrics lab'],
      ['Who will take part?', 'Sample', 'Sample size and allocation'],
      ['How will you analyse?', 'Statistical test', 'Test guide and statistics lab'],
      ['What does the result mean?', 'Interpretation', 'Reading output and the pre-submission check']
    ],
    probHead: 'Where does psychology research usually get stuck?',
    probs: [
      'The steps are scattered: one book for method, a video for SPSS, a question in a chat group about the right test.',
      'Choosing a statistical test and working out reliability and validity need someone who explains why, not only the clicks.',
      'Theories are often passed on without their evidence or criticisms, and references sometimes come from memory.',
      'Parents hear labels and numbers about intelligence, while their child needs everyday activities and calm follow-up.'
    ],
    howHead: 'How does it work?',
    how: [
      ['Choose your role', 'Researcher, student, specialist, teacher or lecturer, or parent. Your choice arranges the sections you see, and you can change it at any time.'],
      ['Work in your section', 'Each section reads what you wrote in the others: your project’s variables suggest the statistical test, and a child’s sessions appear in the specialist’s follow-up.'],
      ['Open a lab when you need it', 'For detailed calculations: the psychometrics lab for scale building, reliability, validity and item analysis, and the statistics lab for tests, sample size and power, and reading SPSS output.'],
      ['Check before you submit', 'The pre-submission check reviews the references, numbers and hidden text in your file, inside your browser.']
    ],
    featHead: 'What is in OSOM today',
    featLead: 'Nine sections and two labs, all working today. Pick what fits you:',
    groups: [
      ['For researchers and students', ['projects', 'theories', 'explore', 'integrity', 'decide', 'assistant']],
      ['For specialists', ['cases', 'kids', 'theories']],
      ['For teachers and lecturers', ['exams', 'theories']],
      ['For parents', ['kids']]
    ],
    labsHead: 'The two labs',
    labs: [
      ['scales', 'Step-by-step scale building, reliability and validity, item analysis, lessons and a practice question bank.'],
      ['stats', 'Statistical tests by doing, sample size and power, reading SPSS and AMOS output, and a worked exam.']
    ],
    keepHead: 'What we hold ourselves to',
    keep: [
      ['No diagnosis, no IQ test', 'Activities and results are tools for learning and follow-up; decisions belong to a specialist.'],
      ['Numbers from a clear calculation', 'Every number OSOM shows comes from your data or a known formula, with an explanation or a table.'],
      ['Checked references', 'The theory library’s references were checked against their sources, with the date of the check beside them.'],
      ['Where your data is kept', 'Without an account, what you do in the library and tools is saved on your device. With an account, projects, cases, children’s data and exams are saved in your account on the platform’s servers (Google Firebase); platform administrators can view them for supervision and support, every view is logged, and you can download or delete them.']
    ],
    faqHead: 'Questions before you start',
    faq: [
      ['Is it free?', 'Yes. All current sections are free, with no card and no subscription.'],
      ['Do I need an account?', 'Not for the public sections: the theory library, decision tools, literature, the two labs and the offline assistant work without sign-up, and what you do there is saved in your browser. Research projects, following children, the case workbench, the exam studio, the pre-submission check and the online assistant need a free account for your role, and their data is saved in your account so you find it on any device.'],
      ['Does it diagnose my child or measure their IQ?', 'No. The children’s games are development and observation activities, not standardized tests. They never give a child a label or an IQ number and never show a parent a diagnosis. If you have a real concern, see a specialist.'],
      ['Does it replace a supervisor or a specialist?', 'No. Suggestions are drafts to review with your supervisor, and the case workbench is a thinking tool for qualified specialists, not a judgement on a case.'],
      ['Where does the scientific content come from?', 'The theory text is written conservatively from standard textbook knowledge, references were checked against their sources, and each theory states its evidence level and limits. If you find a mistake, tell us with the contact button inside OSOM.'],
      ['Does the assistant send what I write anywhere?', 'Offline, the assistant answers from rules and knowledge built into OSOM on your device. In online mode, when available, chat messages pass through the platform’s server to a language model run by an outside company (Cloudflare or Google). The platform’s server does not store conversations, but the free services of some of these companies may keep the text or use it to improve their models, so do not write names or details that identify anyone. Messages about a case, a child or a student go only to Cloudflare’s models.'],
      ['Which languages?', 'The interface is in Modern Standard Arabic or English, with Egyptian Arabic as an interface option. Some section text is still in Arabic only.'],
      ['Does it work on a phone?', 'Yes, it is designed for phone and computer screens.']
    ],
    endHead: 'Start with your first question',
    endLead: 'Open OSOM, choose your role, and write down the first thing you want to know.',
    cookieHead: 'Cookies and visit measurement',
    cookieText: [
      'On the introduction pages only (this page, the Arabic version and the section introduction pages) we use HubSpot to measure visits: the pages you view, the site you came from, and your device and browser type. It runs only if you agree, and HubSpot stores the data in the European Union.',
      'HubSpot never runs inside the platform itself, on the introduction pages for the children’s games, the case workbench and the exam studio, in the theory library, or on any page with psychological or children’s data. You can change your choice at any time.'
    ]
  }
};

/* Library chrome: families, evidence scale, reference kinds and notes (the app keeps these in Egyptian Arabic). */
export const LIBRARY = {
  ar: {
    title: 'مكتبة نظريات علم النفس: 16 نظرية بأدلتها ونقدها | أوسوم OSOM',
    desc: '16 نظرية في النمو والمعرفة والتعلّم والدافعية والذكاء، لكل منها الفكرة الأساسية والمفاهيم ومستوى الأدلة وأهم أوجه النقد ومراجع موثّقة.',
    h1: 'مكتبة نظريات علم النفس',
    lead: 'ست عشرة نظرية في خمس عائلات. لكل نظرية فكرتها الأساسية، ومفاهيمها، وتطبيقاتها، ومستوى أدلتها وسببه، وأهم ما انتُقدت به، ومراجع رُوجعت على مصادرها.',
    scaleHead: 'كيف نصنّف الأدلة؟',
    inApp: 'في المنصة: أنشطة تطبيقية لكل نظرية، وخريطة المهارات، وتمرين «أي نظرية تفسّر هذا؟».',
    openApp: 'افتح النظرية في المنصة',
    family: 'العائلة', theorists: 'المنظّرون', period: 'الفترة', evidence: 'مستوى الأدلة',
    core: 'الفكرة الأساسية', concepts: 'المفاهيم الأساسية', apps: 'التطبيقات', context: 'أين تُستخدم',
    why: 'ماذا تقول الأدلة؟', crit: 'أهم أوجه النقد', related: 'نظريات مرتبطة', opposing: 'تقدّم تفسيرًا مختلفًا',
    refs: 'مراجع أساسية', recent: 'دراسات حديثة راجعناها', checked: 'رُوجعت المراجع في', arab: 'دراسة من المنطقة العربية',
    source: 'النص بالعامية المصرية في المنصة، وهذه صيغته بالفصحى.', glossLink: 'مسرد المصطلحات',
    families: { 'نمو': ['النمو', 'كيف يتغيّر الطفل مع العمر، ومن وما الذي يشكّل هذا التغيّر.'], 'معرفة': ['المعرفة', 'كيف يستقبل العقل المعلومة ويحتفظ بها ويتحكم في نفسه.'], 'تعلّم': ['التعلّم', 'ما الذي يجعل التعليم يصل ويثبت.'], 'دافعية وشخصية': ['الدافعية والشخصية', 'لماذا نبدأ، ولماذا نستمر، ولماذا نتوقف.'], 'ذكاء وموهبة': ['الذكاء والموهبة', 'كيف تنتظم القدرات وتُقاس، وكيف تُعرف الموهبة.'] },
    levels: { 'قوي': ['قوي', 'أدلة كثيرة من أنواع مختلفة ونتائج متكررة. ولا يعني هذا أن كل تفصيلة محسومة.'], 'مدعوم مع ملاحظات': ['مدعوم مع ملاحظات', 'على الأفكار الأساسية أدلة جيدة، مع حدود أو أجزاء تراجعت أو صعوبة في القياس.'], 'مختلَف عليه': ['مختلَف عليه', 'نتائج متضاربة، أو أثر صغير وغير ثابت، أو أجزاء أساسية يصعب اختبارها.'], 'ضعيف': ['ضعيف', 'لم يجد الادعاء الأساسي دعمًا تجريبيًا كافيًا رغم انتشار النظرية.'] },
    kinds: { 'نقد': 'نقد', 'دراسة حالة': 'دراسة حالة', 'تحليل بعدي': 'تحليل بعدي', 'مراجعة منهجية': 'مراجعة منهجية', 'مراجعة': 'مراجعة', 'دراسة طولية': 'دراسة طولية', 'دراسة ارتباطية': 'دراسة ارتباطية', 'دراسة قياس': 'دراسة قياس', 'تجربة كبيرة': 'تجربة واسعة', 'دراسة عاملية': 'دراسة عاملية' },
    glossTitle: 'مسرد مصطلحات علم النفس بالعربية والإنجليزية | أوسوم OSOM',
    glossDesc: 'مصطلحات أساسية في نظريات النمو والمعرفة والتعلّم والدافعية والذكاء، لكل مصطلح اسمه بالعربية والإنجليزية وتعريف قصير ورابط إلى نظريته.',
    glossH1: 'مسرد المصطلحات', glossLead: 'مصطلحات مكتبة النظريات مرتبة أبجديًا، لكل مصطلح تعريف قصير ورابط إلى النظرية التي جاء منها.',
    glossFrom: 'انظر: ', glossCount: 'مصطلحًا'
  },
  en: {
    title: 'Psychology theory library: 16 theories with evidence and critique | OSOM',
    desc: '16 theories of development, cognition, learning, motivation and intelligence, each with its core idea, key concepts, evidence rating, main criticisms and checked references.',
    h1: 'Psychology theory library',
    lead: 'Sixteen theories in five families. Each has its core idea, key concepts, applications, an evidence rating with the reason for it, the main criticisms, and references checked against their sources.',
    scaleHead: 'How we rate the evidence',
    inApp: 'Inside OSOM: practical activities for each theory, the skills map and a “which theory explains this?” exercise.',
    openApp: 'Open this theory in OSOM',
    family: 'Family', theorists: 'Theorists', period: 'Period', evidence: 'Evidence',
    core: 'Core idea', concepts: 'Key concepts', apps: 'Applications', context: 'Where it is used',
    why: 'What does the evidence say?', crit: 'Main criticisms', related: 'Related theories', opposing: 'Offers a different explanation',
    refs: 'Key references', recent: 'Recent studies we checked', checked: 'References checked on', arab: 'Study from the Arab region',
    source: 'Inside OSOM this entry is in Egyptian Arabic; this is its English version.', glossLink: 'Glossary',
    families: { 'نمو': ['Development', 'How children change with age, and who and what shapes that change.'], 'معرفة': ['Cognition', 'How the mind takes in information, keeps it and controls itself.'], 'تعلّم': ['Learning', 'What makes teaching reach the learner and last.'], 'دافعية وشخصية': ['Motivation and personality', 'Why we start, why we keep going, and why we stop.'], 'ذكاء وموهبة': ['Intelligence and giftedness', 'How abilities are organised and measured, and how giftedness is recognised.'] },
    levels: { 'قوي': ['Strong', 'Plenty of evidence of different kinds and replicated results. This does not mean every detail is settled.'], 'مدعوم مع ملاحظات': ['Supported, with caveats', 'Good evidence for the core ideas, with limits, revised parts or measurement difficulties.'], 'مختلَف عليه': ['Contested', 'Conflicting results, a small or unstable effect, or core parts that are hard to test.'], 'ضعيف': ['Weak', 'The core claim has not found enough empirical support despite the theory’s popularity.'] },
    kinds: { 'نقد': 'Critique', 'دراسة حالة': 'Case study', 'تحليل بعدي': 'Meta-analysis', 'مراجعة منهجية': 'Systematic review', 'مراجعة': 'Review', 'دراسة طولية': 'Longitudinal study', 'دراسة ارتباطية': 'Correlational study', 'دراسة قياس': 'Measurement study', 'تجربة كبيرة': 'Large trial', 'دراسة عاملية': 'Factor-analytic study' },
    glossTitle: 'Psychology glossary in Arabic and English | OSOM',
    glossDesc: 'Key terms from theories of development, cognition, learning, motivation and intelligence, each with its Arabic and English name, a short definition and a link to its theory.',
    glossH1: 'Glossary', glossLead: 'Terms from the theory library in alphabetical order, each with a short definition and a link to the theory it comes from.',
    glossFrom: 'See: ', glossCount: 'terms'
  }
};

/* Notes attached to a few checked references in the app, keyed by the app's Egyptian text. */
export const REF_NOTES = {
  'فهارس المكتبات بتكتب العنوان «Identity, youth, and crisis».': ['تكتب فهارس المكتبات العنوان «Identity, youth, and crisis».', 'Library catalogues give the title as “Identity, youth, and crisis”.'],
  'اتأكدنا من البيانات من قايمة مراجع ظهرت في البحث، مش من صفحة الناشر نفسها.': ['تحققنا من البيانات من قائمة مراجع ظهرت في البحث، لا من صفحة الناشر نفسها.', 'Details were checked against a reference list found in the search, not the publisher’s own page.'],
  'بعض صفحات الناشر الحالي بتكتب سنة 1979.': ['تكتب بعض صفحات الناشر الحالي سنة 1979.', 'Some pages of the current publisher give the year as 1979.'],
  'نتيجة البحث أكدت العنوان والمجلة والصفحات والمؤلف الأول؛ أسماء باقي المؤلفين ما ظهرتش فيها.': ['أكدت نتيجة البحث العنوان والمجلة والصفحات والمؤلف الأول، ولم تظهر فيها أسماء بقية المؤلفين.', 'The search result confirmed the title, journal, pages and first author; the other authors’ names did not appear in it.'],
  'أرقام الصفحات ما اتأكدناش منها.': ['لم نتحقق من أرقام الصفحات.', 'Page numbers were not verified.'],
  'فيه إعادة نشر سنة 2011 في نفس المجلة برقم DOI خاص بيها، مش بتاع الأصل.': ['أُعيد نشره عام 2011 في المجلة نفسها برقم DOI خاص بإعادة النشر، لا بالأصل.', 'It was republished in 2011 in the same journal with its own DOI, not the original’s.']
};

/* One line per section for directories and footers. */
export const SAY = {
  projects: ['خطة بحثك في عشر مراحل، ومرشد للاختبار الإحصائي', 'Your plan in ten stages, with a statistical test guide'],
  theories: ['كل نظرية بأدلتها ونقدها وأنشطتها', 'Each theory with its evidence, critique and activities'],
  cases: ['اكتب الحالة، وخذ فرضيات وخططًا تتحقق بها', 'Describe a case, then check hypotheses with a plan'],
  kids: ['خمس ألعاب للذاكرة وضبط الاستجابة والمرونة والاستدلال والتخطيط', 'Five games for memory, response control, flexibility, reasoning and planning'],
  decide: ['توزيع العينة، والميزانية مقابل القوة، والمفاضلة بين البدائل', 'Sample allocation, budget against power, comparing options'],
  explore: ['أبحاث بروابطها، وفرص موثّقة بتواريخها', 'Papers with links, and checked opportunities with their dates'],
  integrity: ['راجع ملفك ومراجعك وأرقامك قبل أن تسلّم', 'Check your file, references and numbers before you submit'],
  exams: ['جدول مواصفات، وصعوبة مضبوطة، ونسخ متكافئة، وتحليل للفقرات', 'Blueprints, controlled difficulty, parallel versions and item analysis'],
  assistant: ['اسأله عن بحثك، أو دعه يعمل معك خطوة بخطوة', 'Ask about your research, or work through it step by step']
};

/* Date written into the sitemap. Change it when the copy changes. */
export const UPDATED = '2026-11-29';

/* Reference venues written in Arabic inside the app, keyed by the app's text: [Modern Standard Arabic, English]. */
export const VENUES = {
  'New York: International Universities Press (ترجمة Margaret Cook؛ الأصل الفرنسي 1936)': ['New York: International Universities Press (ترجمة Margaret Cook؛ الأصل الفرنسي 1936)', 'New York: International Universities Press (trans. Margaret Cook; French original 1936)'],
  'New York: Basic Books (ترجمة Helen Weaver)': ['New York: Basic Books (ترجمة Helen Weaver)', 'New York: Basic Books (trans. Helen Weaver)'],
  'Cambridge, MA: Harvard University Press (تحرير M. Cole, V. John-Steiner, S. Scribner, E. Souberman)': ['Cambridge, MA: Harvard University Press (تحرير M. Cole, V. John-Steiner, S. Scribner, E. Souberman)', 'Cambridge, MA: Harvard University Press (eds. M. Cole, V. John-Steiner, S. Scribner, E. Souberman)'],
  'Cambridge, MA: MIT Press (ترجمة E. Hanfmann و G. Vakar؛ الأصل الروسي 1934)': ['Cambridge, MA: MIT Press (ترجمة E. Hanfmann و G. Vakar؛ الأصل الروسي 1934)', 'Cambridge, MA: MIT Press (trans. E. Hanfmann and G. Vakar; Russian original 1934)'],
  'الفصل 14 في Handbook of Child Psychology (الطبعة 6، المجلد 1)، Wiley، ص 793-828': ['الفصل 14 في Handbook of Child Psychology (الطبعة 6، المجلد 1)، Wiley، ص 793-828', 'Chapter 14 in Handbook of Child Psychology (6th ed., Vol. 1), Wiley, pp. 793-828'],
  'في K. W. Spence و J. T. Spence (محرران)، The Psychology of Learning and Motivation، المجلد 2، ص 89-195': ['في K. W. Spence و J. T. Spence (محرران)، The Psychology of Learning and Motivation، المجلد 2، ص 89-195', 'In K. W. Spence and J. T. Spence (Eds.), The Psychology of Learning and Motivation, Vol. 2, pp. 89-195'],
  'في G. H. Bower (محرر)، The Psychology of Learning and Motivation، المجلد 8، Academic Press، ص 47-89': ['في G. H. Bower (محرر)، The Psychology of Learning and Motivation، المجلد 8، Academic Press، ص 47-89', 'In G. H. Bower (Ed.), The Psychology of Learning and Motivation, Vol. 8, Academic Press, pp. 47-89'],
  'New York: Plenum Press (دلوقتي عند Springer)': ['New York: Plenum Press (اليوم لدى Springer)', 'New York: Plenum Press (now Springer)'],
  'الفصل 2 في M. Boekaerts, P. R. Pintrich, M. Zeidner (محررون)، Handbook of Self-Regulation، Academic Press': ['الفصل 2 في M. Boekaerts, P. R. Pintrich, M. Zeidner (محررون)، Handbook of Self-Regulation، Academic Press', 'Chapter 2 in M. Boekaerts, P. R. Pintrich and M. Zeidner (Eds.), Handbook of Self-Regulation, Academic Press'],
  'Intelligence, 37, 1-10 (افتتاحية)': ['Intelligence, 37, 1-10 (افتتاحية)', 'Intelligence, 37, 1-10 (editorial)']
};
