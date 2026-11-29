/* Knowledge for multi-diagnosis reasoning in the case workbench (Modern Standard Arabic).
   Every feature below is our own short paraphrase written for this tool; no criteria text is copied from DSM-5-TR or
   ICD-11. Codes and names were checked on 2026-11-29 (see the sources list kept with the project). The thresholds
   ("need") are this tool's own working thresholds for weighing evidence, not the manuals' diagnostic thresholds.
   Nothing here is a diagnosis: a qualified specialist decides after a full assessment with standard tools. */
(function (root) {
  'use strict';

  /* Features: key -> [label, the question that would settle it]. Keys shared with the lexicon of cases-data.js are
     filled from what informants said; the others are filled by the specialist's own marks or by scenario facts. */
  var F = {
    inatt: ['صعوبة في استبقاء الانتباه وكثرة السرحان', 'هل يسرح حتى في المهام القصيرة، وفي أكثر من مكان؟'],
    forget: ['نسيان متكرر وفقدان للأغراض', 'هل ينسى أغراضه ومهامه اليومية بصورة متكررة؟'],
    unfinished: ['لا يُكمل ما يبدؤه من مهام', 'هل يترك المهام قبل إتمامها حتى السهلة منها؟'],
    hyper: ['حركة زائدة وصعوبة في البقاء جالسًا', 'هل يصعب عليه البقاء في مقعده حين يُنتظر منه ذلك؟'],
    impuls: ['اندفاع ومقاطعة وصعوبة في انتظار الدور', 'هل يقاطع الآخرين أو يجيب قبل اكتمال السؤال؟'],
    early: ['ظهرت الصعوبة في الطفولة المبكرة', 'هل كانت هذه الصعوبة ملحوظة قبل المدرسة أو في سنواتها الأولى؟'],
    long: ['الصعوبة مستمرة منذ مدة طويلة (ستة أشهر أو أكثر)', 'منذ متى بدأت الصعوبة بالتحديد؟'],
    persist: ['الأعراض مستمرة أسابيع عدة، لا أيامًا قليلة', 'منذ كم أسبوعًا تتكرر هذه الأعراض بصورة شبه يومية؟'],
    recent: ['بدأت الصعوبة حديثًا أو فجأة', 'هل بدأت الصعوبة فجأة خلال الأسابيع أو الأشهر الأخيرة؟'],
    multi: ['تظهر في أكثر من مكان (البيت والمدرسة مثلًا)', 'هل يظهر ذلك في البيت والمدرسة معًا، أم في مكان واحد؟'],
    impair: ['تعطّل واضح في الدراسة أو العلاقات أو حياة الأسرة', 'كيف تؤثر الصعوبة في دراسته وصداقاته وحياة الأسرة؟'],
    onlytask: ['الشرود يظهر في مهام القراءة أو الكتابة أو الحساب فقط', 'هل يسرح في كل المهام، أم في القراءة والكتابة والحساب فقط؟'],
    morning: ['الصعوبة أوضح في الصباح أو بعد ليلة سهر', 'هل يختلف تركيزه بعد ليلة نوم جيدة عنه بعد السهر؟'],
    read: ['صعوبة في القراءة', 'كيف يقرأ كلمات من مستوى صفه: بدقة؟ بسرعة؟ بفهم؟'],
    write: ['صعوبة في الكتابة والإملاء والتعبير الكتابي', 'كيف يكتب جملة يمليها أو يؤلفها: الإملاء، الخط، تنظيم الفكرة؟'],
    math: ['صعوبة في الحساب', 'هل يتعثر في الحقائق الحسابية والعمليات المناسبة لصفه؟'],
    grades: ['تراجع في المستوى الدراسي', 'كيف تغيّرت درجاته خلال العام؟'],
    iqok: ['قدرات عامة جيدة في غير المجال المتعثّر', 'كيف يبدو فهمه وتفكيره في الأمور غير الدراسية؟'],
    teachok: ['تلقّى تعليمًا منتظمًا ومناسبًا في هذه المهارة', 'هل حصل على تعليم منتظم ومناسب في هذه المهارة؟'],
    persists: ['الصعوبة باقية رغم مساعدة مركّزة لعدة أشهر', 'هل حصل على مساعدة مركّزة؟ وماذا تغيّر بعدها؟'],
    globaldelay: ['تأخر عام في الفهم والمهارات اليومية مقارنة بأقرانه', 'هل التأخر في كل المجالات (الفهم، الاعتماد على النفس) أم في مهارة محددة؟'],
    adaptive: ['صعوبة في مهارات الحياة اليومية المناسبة لسنه', 'هل يعتمد على نفسه في اللبس والأكل والتنقل كما يُنتظر في سنه؟'],
    speechlate: ['كلام قليل أو متأخر', 'متى قال كلماته الأولى وجمله الأولى؟ وكيف كلامه اليوم مقارنة بأقرانه؟'],
    understand: ['صعوبة في فهم الكلام والتعليمات', 'هل يفهم تعليمات من خطوتين دون إشارات أو تقليد لزملائه؟'],
    stutter: ['تكرار الأصوات أو إطالتها أو توقّف الكلام (تأتأة)', 'متى بدأت التأتأة؟ وهل تؤثر في رغبته في الكلام؟'],
    noresp: ['لا يستجيب أحيانًا حين يُنادى', 'هل يستجيب حين يُنادى من الخلف أو بصوت منخفض؟'],
    socrecip: ['ضعف في التبادل الاجتماعي والمبادرة ومشاركة الاهتمام', 'هل يشارك غيره اهتمامه، ويبادر بالتواصل، ويتبادل الحديث؟'],
    eyecontact: ['تواصل بصري قليل', 'هل ينظر إلى من يكلمه وهو مرتاح، أم يتجنب النظر في أغلب المواقف؟'],
    withdraw: ['انسحاب وعزلة عن الآخرين', 'هل يبتعد عن الناس حتى ممن يعرفهم؟ ومنذ متى؟'],
    nofriends: ['لا أصدقاء أو صداقات قليلة جدًا', 'هل له صديق واحد على الأقل يلعب أو يتحدث معه؟'],
    socialok: ['علاقات جيدة مع أقرانه', 'كيف علاقته بأقرانه؟'],
    repet: ['حركات أو أفعال نمطية متكررة', 'هل يكرر حركات أو أصواتًا أو ترتيبًا معيّنًا بصورة لافتة؟'],
    routines: ['تمسك شديد بالروتين وضيق كبير من التغيير', 'ماذا يحدث حين يتغير روتينه اليومي؟'],
    interests: ['اهتمامات ضيقة وشديدة غير معتادة', 'هل له اهتمام واحد يستغرق معظم وقته وكلامه؟'],
    noise: ['حساسية زائدة للأصوات أو اللمس', 'هل تزعجه أصوات أو ملمسات لا تزعج غيره؟'],
    pretend: ['لعب تخيّلي وتواصل جيد حين يكون مرتاحًا', 'هل يلعب ألعابًا تخيلية ويتواصل جيدًا مع من يعرفهم؟'],
    mute: ['صمت ثابت في مواقف محددة رغم قدرته على الكلام', 'هل يصمت تمامًا في مواقف بعينها (المدرسة، الغرباء) مع أنه يتكلم في غيرها؟'],
    speakhome: ['يتكلم بطلاقة في البيت ويصمت في المدرسة أو مع الغرباء', 'هل يتكلم بطلاقة مع أسرته في البيت؟ وأين يصمت؟'],
    tics: ['حركات أو أصوات لا إرادية متكررة (لزمات)', 'منذ متى تظهر الحركات أو الأصوات؟ وهل تختفي ثم تعود؟'],
    fear: ['خوف وقلق ظاهران', 'متى يظهر الخوف؟ وممّ يخاف بالتحديد؟'],
    worry: ['قلق على أمور كثيرة يصعب إيقافه', 'هل يقلق على أمور كثيرة (الدراسة، الصحة، الأسرة) ويصعب عليه إيقاف القلق؟'],
    onefear: ['الخوف محصور في شيء أو موقف واحد', 'هل الخوف من شيء واحد محدد، أم من أشياء كثيرة؟'],
    phobia: ['خوف شديد من شيء أو موقف محدد (حيوان مثلًا)', 'ماذا يحدث حين يقترب من الشيء الذي يخافه؟'],
    avoid: ['تجنّب واضح للمواقف المخيفة', 'ما المواقف التي يتجنبها؟ وماذا يحدث إذا أُجبر عليها؟'],
    socfear: ['خوف من تقييم الآخرين والإحراج أمامهم', 'هل يخاف أن يخطئ أو يُسخر منه أمام الناس؟'],
    sep: ['ضيق شديد عند الابتعاد عن الأهل', 'ماذا يحدث حين يبتعد عن أمه أو أبيه؟ وما الذي يخشاه حينها؟'],
    schoolrefuse: ['رفض الذهاب إلى المدرسة', 'ما الذي يقوله عن سبب رفض المدرسة؟ وماذا يفعل في أيام الغياب؟'],
    somatic: ['شكاوى جسدية متكررة (بطن، صداع)', 'متى تظهر الشكاوى الجسدية؟ وهل تظهر في الإجازات؟'],
    sad: ['حزن وانطفاء', 'كيف مزاجه معظم اليوم في الأسابيع الأخيرة؟'],
    anhed: ['فقدان الاستمتاع بما كان يحبه', 'هل ما زال يستمتع بما كان يحبه؟'],
    irrit: ['مزاج عصبي متهيج معظم اليوم', 'كيف مزاجه بين النوبات: هادئ أم متهيج معظم اليوم؟'],
    moodcore: ['تغير جوهري في المزاج (حزن أو تهيج أو فقدان متعة) معظم اليوم', 'هل تغيّر مزاجه معظم اليوم تقريبًا؟'],
    sleepprob: ['مشكلات في النوم', 'متى ينام ومتى يستيقظ؟ وهل يستيقظ ليلًا؟'],
    eatless: ['تغيّر في الأكل أو قلة الشهية', 'هل تغيّرت شهيته أو وزنه؟'],
    tired: ['تعب وإرهاق', 'هل يبدو متعبًا معظم الوقت؟'],
    riskself: ['أفكار تمنّي الاختفاء أو الموت أو إيذاء النفس', 'هل قال أو فعل ما يدل على تمنّي الموت أو إيذاء نفسه؟'],
    tantrum: ['نوبات غضب وصراخ', 'كم مرة تحدث نوبات الغضب أسبوعيًا؟ وكم تستمر؟'],
    outburst: ['نوبات غضب شديدة متكررة لا تتناسب مع الموقف', 'هل النوبات شديدة لا تتناسب مع الموقف، وتتكرر أكثر من مرة أسبوعيًا؟'],
    onset10: ['بدأت النوبات قبل سن العاشرة', 'في أي سن بدأت النوبات؟'],
    episodes: ['فترات منفصلة من المزاج المرتفع أو قلة النوم دون تعب', 'هل مرت به أيام من المرح أو النشاط المفرط وقلة النوم دون تعب، تختلف عن طبعه؟'],
    aggress: ['عدوان على الآخرين', 'هل يؤذي غيره؟ في أي مواقف؟'],
    defy: ['جدال وتحدٍّ ورفض للتعليمات', 'هل يرفض التعليمات عمدًا ويجادل الكبار؟ مع من بالتحديد؟'],
    vindict: ['كيدية أو رغبة في الانتقام', 'هل يتعمد مضايقة غيره أو الانتقام منه؟'],
    trauma: ['تعرّض لحدث صادم (تهديد أو أذى شديد)', 'هل تعرّض لحادث أو عنف أو إساءة أو تهديد شديد؟'],
    intrusion: ['ذكريات أو صور أو كوابيس متطفلة عن الحدث', 'هل تعود إليه صور الحدث أو أحلام عنه رغمًا عنه؟'],
    avoidtr: ['تجنّب ما يذكّر بالحدث', 'هل يتجنب أماكن أو أشخاصًا أو أحاديث تذكّره بما حدث؟'],
    hyperarous: ['يقظة مفرطة وفزع سريع', 'هل يفزع بسرعة أو يبدو متحفزًا دائمًا؟'],
    nightmare: ['كوابيس أو فزع ليلي', 'هل يرى كوابيس متكررة؟ وعن ماذا؟'],
    stressor: ['ضغط أو تغيير حياتي واضح قبل بداية المشكلة', 'ماذا تغيّر في حياته قبل أن تبدأ المشكلة؟'],
    within3m: ['بدأت الأعراض خلال ثلاثة أشهر من الضغط', 'كم من الوقت مرّ بين الضغط وبداية الأعراض؟'],
    neglectctx: ['رعاية غير كافية أو إهمال عاطفي', 'من يرعاه يوميًا؟ وهل يجد من يسأله عن يومه ويهتم بطعامه ونومه؟'],
    inhibattach: ['لا يلجأ للكبار طلبًا للراحة ولا يستجيب للمواساة', 'حين يتألم أو يخاف، هل يلجأ إلى من يرعاه ويهدأ بمواساته؟'],
    attnseek: ['سلوك يزداد حين ينشغل الكبار عنه ويجلب انتباههم', 'هل يزداد السلوك حين ينشغل الكبار؟ وماذا يحدث بعده مباشرة؟'],
    parentphone: ['انشغال الكبار بالهاتف أثناء الوقت معه', 'كم من الوقت معه يقضيه الكبار على الهاتف؟'],
    screenhrs: ['استخدام طويل للشاشات يزاحم النوم أو الدراسة أو العلاقات', 'كم ساعة يقضيها على الشاشات يوميًا؟ وما الذي تزاحمه؟'],
    gameplay: ['الاستخدام في معظمه ألعاب إلكترونية', 'ماذا يفعل على الجهاز بالتحديد: ألعاب، أم مقاطع، أم محادثة؟'],
    losectl: ['صعوبة في التحكم في وقت الاستخدام رغم المحاولة', 'هل حاول هو أو أهله تقليل الوقت؟ وماذا حدث؟'],
    priority: ['يأخذ الاستخدام أولوية على الاهتمامات والأنشطة الأخرى', 'هل ترك أنشطة كان يحبها من أجل اللعب أو الهاتف؟'],
    contdesp: ['يستمر رغم عواقب سلبية واضحة', 'هل يستمر رغم الأضرار التي يراها هو نفسه؟'],
    phonenight: ['استخدام الهاتف ليلًا في السرير وتأخّر النوم', 'أين يكون الهاتف وقت النوم؟ ومتى ينام فعلًا؟'],
    shortvid: ['مشاهدة مقاطع قصيرة متتابعة لفترات طويلة', 'ماذا يشاهد؟ وكم يستمر في كل مرة؟'],
    aicomp: ['محادثة يومية مكثفة مع رفيق آلي يفضّلها على الناس', 'ماذا يجد في المحادثة مع التطبيق لا يجده مع الناس؟'],
    aiwork: ['واجبات مكتوبة بأداة لتوليد النصوص', 'لماذا لجأ إلى الأداة؟ وما الذي يصعب عليه في الكتابة بنفسه؟'],
    deepfake: ['صور أو مقاطع مزيّفة أو معدّلة عنه منتشرة بين زملائه', 'هل انتشر عنه شيء على الإنترنت أو في مجموعات الفصل؟'],
    bully: ['تنمّر أو سخرية من زملائه', 'هل يتعرض لسخرية أو إيذاء من زملائه، داخل المدرسة أو على الإنترنت؟'],
    sleepcue: ['نوم قليل أو متقطع أو شخير', 'كم ساعة ينام؟ وهل يشخر أو يستيقظ متعبًا؟'],
    sleepok: ['نوم منتظم وكافٍ', 'هل نومه منتظم وكافٍ؟'],
    hearingcue: ['إشارات تستدعي فحص السمع', 'هل يطلب إعادة الكلام أو يرفع صوت التلفاز؟'],
    visioncue: ['إشارات تستدعي فحص النظر', 'هل يقترب من السبورة أو الكتاب أكثر من اللازم؟'],
    medscue: ['يتناول دواءً بانتظام', 'هل يتناول أي دواء بانتظام؟ ومنذ متى؟'],
    paincue: ['ألم أو مرض جسدي معروف', 'هل لديه ألم أو مرض جسدي معروف؟'],
    hungercue: ['يأتي دون طعام أو بملابس غير نظيفة', 'هل يأتي جائعًا أو بملابس غير نظيفة؟'],
    checkedok: ['فُحص طبيًا وكانت النتيجة سليمة', 'متى كان آخر فحص طبي؟ وما نتيجته؟'],
    support: ['أسرة أو مدرسة متعاونة', 'من يمكن أن يساعد في الخطة؟'],
    modelperson: ['شخص قريب منه لديه السلوك نفسه', 'هل لدى أحد المقربين منه السلوك نفسه؟']
  };

  /* Medical rule-outs. chk = the intake screening field that records it (hear, vis, sleep, health). */
  var MED = {
    hear: ['فحص السمع', 'hear'], vis: ['فحص النظر', 'vis'],
    sleep: ['تقييم النوم: كميته، والشخير، وتوقّف التنفس أثناء النوم', 'sleep'],
    thyroid: ['وظائف الغدة الدرقية بحسب رأي الطبيب', 'health'],
    meds: ['مراجعة الأدوية الحالية وآثارها الجانبية', 'health'],
    seizures: ['تقييم عصبي إذا وُجدت فترات «تحديق» قصيرة متكررة (نوبات غياب)', 'health'],
    pain: ['فحص طبيب أطفال للشكاوى الجسدية قبل تفسيرها نفسيًا', 'health'],
    neuro: ['تقييم عصبي عند ظهور مفاجئ أو تراجع في المهارات', 'health'],
    nutrition: ['التغذية وفقر الدم', 'health'],
    general: ['فحص عام لدى طبيب الأطفال', 'health']
  };

  /* Candidates. kind 'dx' = a diagnosis in DSM-5-TR and/or ICD-11; kind 'ctx' = a clinically important situation that
     is not a diagnosis. dsm / icd = [official English name, code]. key = key features, need = this tool's threshold,
     gates = conditions [key, label, hard] (a hard condition confirmed absent excludes the candidate; '@age' checks the
     recorded age; '!' inverts: the feature must be absent), against = findings that weaken it, core = the defining
     feature(s): without them the candidate stays at «ضعيف» at most. */
  var DX = [
    { id: 'adhd', kind: 'dx', ar: 'اضطراب نقص الانتباه وفرط الحركة', en: 'ADHD',
      dsm: ['Attention-Deficit/Hyperactivity Disorder', 'F90.0 / F90.1 / F90.2'], icd: ['Attention deficit hyperactivity disorder', '6A05'],
      key: [['inatt'], ['forget'], ['unfinished'], ['hyper'], ['impuls']], need: 3,
      gates: [['early', 'ظهرت الأعراض في الطفولة (قبل سن الثانية عشرة)', true], ['multi', 'تظهر في أكثر من مكان'], ['long', 'مستمرة ستة أشهر أو أكثر'], ['impair', 'تعطّل واضح في الأداء']],
      against: [['recent'], ['onlytask'], ['morning']], med: ['hear', 'vis', 'sleep', 'thyroid', 'meds', 'seizures'], rate: 'adhd',
      tx: 'تثقيف الأسرة، وتدريب الوالدين على إدارة السلوك، وتعديلات صفية مكتوبة. أي قرار دوائي للطبيب المختص وحده.' },
    { id: 'sld', kind: 'dx', ar: 'اضطراب التعلّم المحدد', en: 'Specific learning disorder',
      dsm: ['Specific Learning Disorder', 'F81.0 قراءة / F81.81 تعبير كتابي / F81.2 رياضيات'], icd: ['Developmental learning disorder', '6A03'],
      key: [['read'], ['write'], ['math']], need: 1,
      gates: [['persists', 'باقية رغم مساعدة مركّزة'], ['teachok', 'تلقّى تعليمًا مناسبًا'], ['iqok', 'قدرات عامة جيدة'], ['long', 'مستمرة منذ مدة']],
      against: [['globaldelay']], med: ['hear', 'vis'],
      tx: 'تقييم تربوي ونفسي للمهارة المتعثرة، وتدخّل تعليمي مركّز ومتدرج، وتسهيلات في الاختبارات.' },
    { id: 'idd', kind: 'dx', ar: 'اضطراب النمو الذهني', en: 'Intellectual developmental disorder',
      dsm: ['Intellectual Developmental Disorder (Intellectual Disability)', 'F7x بحسب الشدة (غير المحدد F79)'], icd: ['Disorders of intellectual development', '6A00'],
      key: [['globaldelay'], ['adaptive'], ['understand'], ['grades']], need: 2,
      gates: [['early', 'بدأ التأخر في فترة النمو'], ['multi', 'يظهر في مجالات وأماكن عدة']],
      against: [['iqok'], ['onlytask']], med: ['hear', 'vis', 'general', 'nutrition'],
      tx: 'تقييم معياري للقدرات والسلوك التكيّفي لدى مختص، ثم خطة تعليمية فردية تركز على المهارات اليومية.' },
    { id: 'asd', kind: 'dx', ar: 'اضطراب طيف التوحد', en: 'Autism spectrum disorder',
      dsm: ['Autism Spectrum Disorder', 'F84.0'], icd: ['Autism spectrum disorder', '6A02'],
      key: [['socrecip'], ['eyecontact'], ['withdraw'], ['repet'], ['routines'], ['interests'], ['noise']], need: 3, core: ['socrecip'],
      gates: [['early', 'العلامات ظاهرة منذ الطفولة المبكرة'], ['multi', 'تظهر في أكثر من سياق']],
      against: [['pretend'], ['socialok']], med: ['hear', 'general'],
      tx: 'تقييم تشخيصي شامل بأداة ملاحظة معيارية وتاريخ نمائي مفصل، ثم تدخّل في التواصل والمهارات مع الأسرة.' },
    { id: 'lang', kind: 'dx', ar: 'اضطراب اللغة النمائي', en: 'Language disorder',
      dsm: ['Language Disorder', 'F80.2'], icd: ['Developmental speech or language disorders', '6A01'],
      key: [['speechlate'], ['understand']], need: 1,
      gates: [['early', 'ظاهر منذ الطفولة المبكرة'], ['multi', 'في أكثر من سياق']],
      against: [['globaldelay'], ['speakhome'], ['neglectctx']], med: ['hear'],
      tx: 'فحص سمع أولًا، ثم تقييم لدى أخصائي تخاطب ولغة، وتدريب الأسرة على إثراء اللغة في الروتين اليومي.' },
    { id: 'fluency', kind: 'dx', ar: 'اضطراب الطلاقة الذي يبدأ في الطفولة (التأتأة)', en: 'Childhood-onset fluency disorder',
      dsm: ['Childhood-Onset Fluency Disorder (Stuttering)', 'F80.81'], icd: ['Developmental speech or language disorders (speech fluency)', '6A01'],
      key: [['stutter']], need: 1, gates: [['long', 'مستمرة منذ مدة'], ['impair', 'تؤثر في التواصل أو المشاركة']],
      against: [['recent']], med: ['neuro'],
      tx: 'تقييم لدى أخصائي تخاطب، وإرشاد الأسرة: إبطاء الإيقاع، وعدم إكمال كلامه عنه، وعدم لفت انتباهه للتأتأة.' },
    { id: 'tic', kind: 'dx', ar: 'اضطراب توريت أو اللزمات المزمنة', en: 'Tourette or persistent tic disorder',
      dsm: ["Tourette's Disorder / Persistent Motor or Vocal Tic Disorder", 'F95.2 / F95.1'], icd: ['Primary tics or tic disorders (Tourette syndrome 8A05.00)', '8A05.0'],
      key: [['tics']], need: 1, gates: [['long', 'مستمرة منذ مدة'], ['early', 'بدأت في الطفولة']],
      against: [['medscue']], med: ['neuro', 'meds'],
      tx: 'تقييم طبي وعصبي، وتثقيف الأسرة والمدرسة بعدم لوم الطفل على اللزمات، وتدخّل سلوكي متخصص عند الحاجة.' },
    { id: 'sm', kind: 'dx', ar: 'الصمت الانتقائي', en: 'Selective mutism',
      dsm: ['Selective Mutism', 'F94.0'], icd: ['Selective mutism', '6B06'],
      key: [['mute'], ['speakhome'], ['socfear'], ['withdraw']], need: 2, core: ['mute'],
      gates: [['speakhome', 'يتكلم بطلاقة في البيت', true], ['long', 'مستمر منذ مدة'], ['impair', 'يعطّل الدراسة أو التواصل']],
      against: [['speechlate']], med: ['hear'],
      tx: 'خطة تدريجية للكلام تبدأ بمن يتكلم معهم في البيت ثم تتسع خطوة خطوة، مع المدرسة، ودون ضغط أو مكافأة على الصمت.' },
    { id: 'sep', kind: 'dx', ar: 'قلق الانفصال', en: 'Separation anxiety disorder',
      dsm: ['Separation Anxiety Disorder', 'F93.0'], icd: ['Separation anxiety disorder', '6B05'],
      key: [['sep'], ['worry'], ['schoolrefuse'], ['somatic'], ['nightmare']], need: 2, core: ['sep'],
      gates: [['persist', 'مستمر أسابيع عدة'], ['impair', 'يعطّل الدراسة أو الأسرة']],
      against: [['bully']], med: ['pain'], rate: 'anx',
      tx: 'علاج معرفي سلوكي بالتعرّض المتدرج للانفصال مع إشراك الوالدين، وخطة رجوع تدريجي للمدرسة.' },
    { id: 'gad', kind: 'dx', ar: 'اضطراب القلق العام', en: 'Generalized anxiety disorder',
      dsm: ['Generalized Anxiety Disorder', 'F41.1'], icd: ['Generalised anxiety disorder', '6B00'],
      key: [['worry'], ['fear'], ['somatic'], ['sleepprob'], ['irrit'], ['tired']], need: 3, core: ['worry'],
      gates: [['long', 'مستمر مدة طويلة'], ['impair', 'يعطّل الأداء']],
      against: [['onefear']], med: ['thyroid', 'meds', 'general'], rate: 'anx',
      tx: 'علاج معرفي سلوكي للقلق مع إشراك الوالدين: تسمية القلق، ومهارات التهدئة، والتعرّض المتدرج، وتقليل الطمأنة الزائدة.' },
    { id: 'socanx', kind: 'dx', ar: 'اضطراب القلق الاجتماعي', en: 'Social anxiety disorder',
      dsm: ['Social Anxiety Disorder', 'F40.10'], icd: ['Social anxiety disorder', '6B04'],
      key: [['socfear'], ['avoid'], ['withdraw']], need: 2, core: ['socfear'],
      gates: [['long', 'مستمر مدة طويلة'], ['impair', 'يعطّل الدراسة أو العلاقات']],
      against: [['socrecip']], med: ['general'], rate: 'anx',
      tx: 'علاج معرفي سلوكي بالتعرّض المتدرج للمواقف الاجتماعية، وتعاون مع المدرسة في مهام المشاركة الشفهية.' },
    { id: 'phobia', kind: 'dx', ar: 'الرهاب المحدد', en: 'Specific phobia',
      dsm: ['Specific Phobia', 'F40.218 (نوع الحيوان) ورموز أخرى بحسب النوع'], icd: ['Specific phobia', '6B03'],
      key: [['phobia'], ['fear'], ['avoid']], need: 2, core: ['phobia'],
      gates: [['persist', 'مستمر أسابيع عدة'], ['impair', 'يعطّل الحياة اليومية'], ['onefear', 'الخوف محصور في شيء محدد']],
      against: [['worry']], med: ['general'], rate: 'anx',
      tx: 'تعرّض متدرج للشيء المخيف بخطوات يختارها الطفل، مع نمذجة من الكبار وتشجيع، دون إجبار أو سخرية.' },
    { id: 'mdd', kind: 'dx', ar: 'الاضطراب الاكتئابي', en: 'Depressive disorder',
      dsm: ['Major Depressive Disorder, single episode', 'F32.x'], icd: ['Single episode / Recurrent depressive disorder', '6A70 / 6A71'],
      key: [['sad'], ['anhed'], ['irrit'], ['sleepprob'], ['eatless'], ['tired'], ['withdraw'], ['riskself']], need: 3,
      gates: [['moodcore', 'تغيّر جوهري في المزاج أو فقدان للمتعة', true], ['persist', 'مستمر أسابيع'], ['impair', 'يعطّل الأداء']],
      against: [['episodes']], med: ['thyroid', 'nutrition', 'sleep', 'meds'], rate: 'dep',
      tx: 'تقييم الخطورة أولًا، ثم علاج نفسي مناسب لسنه (معرفي سلوكي أو بين شخصي) مع إشراك الأسرة، وتقييم طبي نفسي عند الشدة.' },
    { id: 'dmdd', kind: 'dx', ar: 'اضطراب خلل تنظيم المزاج التخريبي', en: 'Disruptive mood dysregulation disorder',
      dsm: ['Disruptive Mood Dysregulation Disorder', 'F34.81'], icd: ['لا فئة مستقلة: أقرب مقابل هو اضطراب العناد المتحدي مع تهيّج وغضب مزمنين', '6C90'],
      key: [['outburst'], ['irrit'], ['tantrum'], ['aggress']], need: 2, core: ['outburst', 'irrit'],
      gates: [['@age', 'السن بين 6 و18 سنة عند أول تشخيص', true, [6, 18]], ['onset10', 'بدأت النوبات قبل العاشرة', true], ['!episodes', 'لا فترات منفصلة من المزاج المرتفع', true], ['long', 'مستمر مدة طويلة'], ['multi', 'في أكثر من مكان']],
      against: [], med: ['meds', 'general'],
      tx: 'تدريب الوالدين على التعامل مع التهيّج، وعلاج معرفي سلوكي لتنظيم الانفعال، وتقييم طبي نفسي للأطفال.' },
    { id: 'odd', kind: 'dx', ar: 'اضطراب العناد المتحدي', en: 'Oppositional defiant disorder',
      dsm: ['Oppositional Defiant Disorder', 'F91.3'], icd: ['Oppositional defiant disorder', '6C90'],
      key: [['defy'], ['tantrum'], ['irrit'], ['vindict']], need: 2,
      gates: [['long', 'مستمر ستة أشهر أو أكثر'], ['impair', 'يعطّل العلاقات أو الدراسة']],
      against: [['episodes']], med: ['hear'], rate: 'disr',
      tx: 'تدريب الوالدين على إدارة السلوك (قواعد قليلة واضحة، وتعزيز للسلوك البديل، وعواقب متسقة غير عنيفة)، وتنسيق مع المدرسة.' },
    { id: 'ptsd', kind: 'dx', ar: 'اضطراب ما بعد الصدمة', en: 'Post-traumatic stress disorder',
      dsm: ['Posttraumatic Stress Disorder', 'F43.10 / F43.11 / F43.12 بحسب تحديثات الترميز'], icd: ['Post traumatic stress disorder', '6B40'],
      key: [['intrusion'], ['avoidtr'], ['hyperarous'], ['nightmare']], need: 2, core: [],
      gates: [['trauma', 'تعرّض لحدث صادم', true], ['persist', 'مستمر أسابيع'], ['impair', 'يعطّل الأداء']],
      against: [], med: ['general'],
      tx: 'الأمان أولًا، ثم علاج مركّز على الصدمة لدى مختص مدرَّب (مثل العلاج المعرفي السلوكي المركّز على الصدمة) مع إشراك من يرعاه.' },
    { id: 'adj', kind: 'dx', ar: 'اضطراب التكيّف', en: 'Adjustment disorder',
      dsm: ['Adjustment Disorders', 'F43.20 – F43.25'], icd: ['Adjustment disorder', '6B43'],
      key: [['sad'], ['fear'], ['worry'], ['somatic'], ['schoolrefuse'], ['tantrum'], ['withdraw']], need: 2,
      gates: [['stressor', 'ضغط حياتي واضح قبل البداية', true], ['within3m', 'بدأت خلال ثلاثة أشهر من الضغط'], ['impair', 'يعطّل الأداء']],
      against: [['early']], med: ['general'],
      tx: 'دعم قصير مركّز على الضغط نفسه: تخفيفه حيث يمكن، وتسمية المشاعر، ومهارات التكيّف، ومتابعة للتأكد من التحسن.' },
    { id: 'rad', kind: 'dx', ar: 'اضطراب التعلّق التفاعلي', en: 'Reactive attachment disorder',
      dsm: ['Reactive Attachment Disorder', 'F94.1'], icd: ['Reactive attachment disorder', '6B44'],
      key: [['inhibattach'], ['withdraw'], ['sad'], ['irrit']], need: 2, core: ['inhibattach'],
      gates: [['neglectctx', 'تاريخ من رعاية غير كافية أو حرمان', true], ['early', 'ظاهر منذ الطفولة المبكرة']],
      against: [['pretend'], ['socialok']], med: ['general', 'nutrition'],
      tx: 'رعاية مستقرة دافئة أولًا (مسألة حماية)، ثم تدخّل يقوّي العلاقة بين الطفل ومن يرعاه لدى مختص.' },
    { id: 'gaming', kind: 'dx', ar: 'اضطراب الألعاب الإلكترونية', en: 'Gaming disorder',
      dsm: ['Internet Gaming Disorder: في القسم الثالث حالةً تحتاج إلى مزيد من البحث، بلا رمز', '—'], icd: ['Gaming disorder', '6C51'],
      key: [['gameplay'], ['losectl'], ['priority'], ['contdesp'], ['screenhrs']], need: 3, core: ['gameplay', 'losectl'],
      gates: [['long', 'النمط مستمر مدة طويلة'], ['impair', 'يعطّل الدراسة أو الأسرة أو العلاقات']],
      against: [], med: ['sleep'],
      tx: 'اتفاق أسري واضح على اللعب بدل المنع المفاجئ، وعلاج معرفي سلوكي، واستعادة أنشطة بديلة والنوم، وفحص ما قد يكون تحته (قلق، اكتئاب، فرط حركة).' },
    { id: 'sleepdep', kind: 'ctx', ar: 'نوم غير كافٍ أو مضطرب', en: 'Insufficient sleep',
      key: [['sleepcue'], ['phonenight'], ['morning'], ['tired'], ['sleepprob']], need: 2, gates: [], against: [['sleepok']], med: ['sleep'],
      tx: 'خطة نوم: موعد ثابت، والأجهزة خارج غرفة النوم، ثم إعادة تقييم الانتباه والمزاج بعد أسابيع.' },
    { id: 'screen', kind: 'ctx', ar: 'استخدام إشكالي للشاشات', en: 'Problematic screen use',
      key: [['screenhrs'], ['phonenight'], ['shortvid'], ['losectl'], ['priority']], need: 2, gates: [['impair', 'يعطّل النوم أو الدراسة أو العلاقات']], against: [], med: [],
      tx: 'خطة استخدام يتفق عليها الطفل والأسرة، وبدائل ممتعة، وقدوة من الكبار في استخدامهم.' },
    { id: 'aidep', kind: 'ctx', ar: 'اعتماد على رفيق محادثة آلي', en: 'Reliance on an AI companion',
      key: [['aicomp'], ['withdraw'], ['losectl'], ['avoid']], need: 2, core: ['aicomp'], gates: [['impair', 'يزاحم العلاقات أو النوم أو الدراسة']], against: [], med: [],
      tx: 'فهم ما يقدمه التطبيق للطفل قبل تقليله، وعلاج ما يتجنبه (قلق اجتماعي أو حزن أو تنمر)، وتدرّج نحو علاقات حقيقية.' },
    { id: 'techno', kind: 'ctx', ar: 'انشغال الكبار بالهاتف (technoference)', en: 'Technoference',
      key: [['parentphone'], ['attnseek']], need: 2, core: ['parentphone'], gates: [], against: [], med: [],
      tx: 'أوقات يومية قصيرة خالية من الهاتف مع الطفل، واهتمام منتظم غير مشروط، وتعليمه طريقة مقبولة لطلب الانتباه.' },
    { id: 'neglect', kind: 'ctx', ar: 'إهمال عاطفي أو رعاية غير كافية (مسألة حماية)', en: 'Emotional neglect',
      key: [['neglectctx'], ['hungercue'], ['sad'], ['attnseek']], need: 2, core: ['neglectctx'], gates: [], against: [], med: ['general', 'nutrition'],
      tx: 'إجراءات حماية الطفل في مؤسستك أولًا، والعمل مع الأسرة باحترام على الاحتياجات، وشخص بالغ ثابت يهتم به.' },
    { id: 'bullyctx', kind: 'ctx', ar: 'تنمّر، ومنه التنمّر الرقمي بالمقاطع المعدّلة', en: 'Bullying, including cyberbullying',
      key: [['bully'], ['deepfake']], need: 1, gates: [['impair', 'يعطّل حياته اليومية']], against: [], med: [],
      tx: 'إيقاف الأذى أولًا: إبلاغ المدرسة، وحفظ الأدلة، والإبلاغ عن المحتوى في المنصة، ودعم الطفل دون لومه.' }
  ];

  /* Exclusion rules (applied after the first pass). */
  var EXCL = [
    { 'if': 'dmdd', min: 'mid', then: 'odd', why: 'في DSM-5-TR: إذا انطبقت صورة خلل تنظيم المزاج التخريبي لا يُعطى العناد المتحدي معه، ويُكتفى بالأول. وفي ICD-11 لا فئة مستقلة، ويُسجَّل عنادًا متحديًا مع تهيّج وغضب مزمنين.' },
    { 'if': 'mdd', min: 'mid', then: 'adj', why: 'اضطراب التكيّف لا يُعطى إذا كانت الأعراض تستوفي اضطرابًا محددًا آخر (هنا: الاكتئاب).' },
    { 'if': 'gad', min: 'mid', then: 'adj', why: 'اضطراب التكيّف لا يُعطى إذا كانت الأعراض تستوفي اضطرابًا محددًا آخر (هنا: القلق العام).' },
    { 'if': 'sep', min: 'mid', then: 'adj', why: 'اضطراب التكيّف لا يُعطى إذا كانت الأعراض تستوفي اضطرابًا محددًا آخر (هنا: قلق الانفصال).' },
    { 'if': 'ptsd', min: 'mid', then: 'adj', why: 'اضطراب التكيّف لا يُعطى إذا كانت الأعراض تستوفي اضطرابًا محددًا آخر (هنا: ما بعد الصدمة).' },
    { 'if': 'asd', min: 'mid', then: 'sm', why: 'الصمت الانتقائي لا يُعطى إذا كان الصمت يُفسَّر بالتوحد.' },
    { 'if': 'lang', min: 'mid', then: 'sm', why: 'الصمت الانتقائي لا يُعطى إذا كان الصمت يُفسَّر باضطراب في اللغة والتواصل.' },
    { 'if': 'asd', min: 'mid', then: 'rad', why: 'التعلّق التفاعلي لا يُعطى إذا انطبقت صورة التوحد.' },
    { 'if': 'idd', min: 'mid', then: 'sld', why: 'اضطراب التعلّم المحدد لا يُعطى إذا كانت الصعوبات تُفسَّر باضطراب النمو الذهني.' },
    { 'if': 'gaming', min: 'mid', then: 'screen', why: 'قاعدة هذه الأداة لا الدليلين: «الاستخدام الإشكالي للشاشات» وصف عام يدخل في اضطراب الألعاب الإلكترونية حين تنطبق صورته، فيُكتفى بالأخص.' },
    { 'if': 'aidep', min: 'mid', then: 'screen', why: 'قاعدة هذه الأداة: «الاستخدام الإشكالي للشاشات» وصف عام يدخل في الاعتماد على رفيق المحادثة الآلي حين تنطبق صورته، فيُكتفى بالأخص.' },
    { 'if': 'sld', min: 'mid', feat: 'onlytask', then: 'adhd', why: 'في ICD-11: إذا كان ضعف الانتباه يظهر فقط في مهام المجال المتعثّر مع دليل على صعوبة تعلّم فيه، يُعطى اضطراب التعلّم لا فرط الحركة.' }
  ];

  /* Differential pairs: two candidates that can look alike, and the question that best separates them. */
  var PAIRS = [
    ['adhd', 'gad', 'هل يظهر التململ والشرود في كل المواقف، أم يرتبط بمواقف القلق والتوقّع (الاختبارات، الابتعاد عن الأهل)؟'],
    ['adhd', 'sleepdep', 'كيف يكون تركيزه بعد أسبوعين من نوم كافٍ؟ وهل الصعوبة أوضح في الصباح؟'],
    ['adhd', 'sld', 'هل يسرح في كل المهام، أم في القراءة والكتابة والحساب فقط؟'],
    ['adhd', 'ptsd', 'هل بدأت الأعراض بعد حدث صادم، وتشتد عند ما يذكّر به؟'],
    ['adhd', 'asd', 'هل هناك ضعف مستمر في التبادل الاجتماعي مع اهتمامات ضيقة وسلوك متكرر، أم أن الصعوبة في الانتباه والاندفاع وحدهما؟'],
    ['adhd', 'screen', 'هل كانت الصعوبة موجودة قبل الاستخدام الكثيف للشاشات، في سنوات الطفولة الأولى؟'],
    ['adhd', 'odd', 'هل عدم الامتثال سببه النسيان والاندفاع، أم رفض مقصود للتعليمات؟'],
    ['adhd', 'neglect', 'هل يتغير السلوك حين يجد اهتمامًا منتظمًا ورعاية كافية؟'],
    ['asd', 'lang', 'هل الضعف في استعمال اللغة للتواصل الاجتماعي، أم في اللغة نفسها مع رغبة واضحة في التواصل؟'],
    ['asd', 'socanx', 'هل يرغب في الصداقة ويخاف من الحكم عليه، أم أن الاهتمام بالتواصل نفسه محدود؟'],
    ['asd', 'rad', 'هل في تاريخه رعاية مضطربة أو حرمان شديد؟ وهل يتحسن تواصله سريعًا مع رعاية مستقرة؟'],
    ['asd', 'techno', 'هل يتغير التواصل البصري والمبادرة حين يلعب معه الكبار دون هاتف؟'],
    ['asd', 'idd', 'هل الصعوبة الاجتماعية أكبر مما يتوقع من مستوى نموه العام؟'],
    ['sm', 'asd', 'هل يتكلم بطلاقة ويتواصل جيدًا في البيت مع أسرته؟'],
    ['sm', 'lang', 'هل لغته في البيت مناسبة لسنه؟'],
    ['sm', 'socanx', 'هل الصمت هو الصورة الأساسية للخوف الاجتماعي؟ (قد يجتمعان)'],
    ['dmdd', 'odd', 'هل المزاج بين النوبات متهيج معظم اليوم تقريبًا، والنوبات شديدة ومتكررة منذ ما قبل العاشرة؟'],
    ['mdd', 'adj', 'هل تكتمل صورة الاكتئاب، أم أنه ضيق مرتبط بضغط محدد بدأ خلال ثلاثة أشهر منه؟'],
    ['mdd', 'neglect', 'هل الحزن مرتبط بنقص رعاية واهتمام مستمر؟ وما وضع الأمان؟'],
    ['gad', 'sep', 'هل يتركز القلق على الابتعاد عن الأهل وسلامتهم، أم يمتد لموضوعات كثيرة؟'],
    ['gad', 'phobia', 'هل الخوف محصور في شيء محدد، أم قلق على أمور كثيرة؟'],
    ['sep', 'bullyctx', 'هل يرفض المدرسة لأنه يبتعد عن أهله، أم بسبب ما يحدث له في المدرسة نفسها؟'],
    ['ptsd', 'adj', 'هل ما تعرّض له تهديد أو أذى شديد، أم ضغط حياتي مؤلم؟'],
    ['gaming', 'mdd', 'هل اللعب هروب من مزاج حزين، أم أن الحزن نتيجة فقدان السيطرة على اللعب؟'],
    ['gaming', 'adhd', 'هل كانت أعراض الانتباه والاندفاع موجودة قبل اللعب وفي سنوات المدرسة الأولى؟'],
    ['aidep', 'socanx', 'هل يلجأ إلى الرفيق الآلي لأن الناس يخيفونه؟ وماذا يحدث في موقف اجتماعي صغير متدرج؟'],
    ['aidep', 'mdd', 'هل المحادثة مع التطبيق بديل عن علاقات فقدها بسبب حزن مستمر؟'],
    ['sld', 'idd', 'هل التعثر في مهارة محددة مع قدرات عامة جيدة، أم تأخر عام في الفهم والاعتماد على النفس؟'],
    ['idd', 'neglect', 'هل سبق التأخرُ الحرمانَ أم نتج عنه؟ وكيف يتغير مع رعاية وتعليم مستقرين؟'],
    ['lang', 'techno', 'هل يقل كلامه لأن فرص الحوار معه قليلة؟ وكيف يتغير حين يُحاوَر يوميًا؟']
  ];
  /* Pairs that may co-occur (both can be present at once). No rates are given: only that it happens. */
  var CO = [
    ['adhd', 'odd'], ['adhd', 'sld'], ['adhd', 'asd'], ['adhd', 'tic'], ['adhd', 'lang'], ['adhd', 'idd'], ['adhd', 'gaming'], ['adhd', 'dmdd'],
    ['asd', 'idd'], ['asd', 'gad'], ['asd', 'lang'], ['gad', 'sep'], ['gad', 'mdd'], ['socanx', 'sm'], ['socanx', 'mdd'], ['socanx', 'aidep'],
    ['ptsd', 'mdd'], ['gaming', 'mdd'], ['screen', 'sleepdep'], ['neglect', 'mdd'], ['bullyctx', 'adj'], ['bullyctx', 'ptsd'], ['techno', 'lang']
  ];

  /* Diagnostic overshadowing and related cautions. A warning shows when its candidates are live (at least weak) or
     its features are present, as written: dx = any of these candidates live; f = any of these features present;
     and = also needs one of these features. */
  var WARN = [
    { dx: ['asd', 'idd'], and: ['inatt', 'hyper', 'worry', 'sad', 'somatic', 'impuls'], t: 'تظليل تشخيصي (diagnostic overshadowing): وجود التوحد أو تأخر النمو الذهني لا يفسّر تلقائيًا كل عرض جديد. فرط الحركة والقلق والاكتئاب والألم الجسدي قد تتزامن معهما وتحتاج تقييمًا مستقلًا.' },
    { f: ['hearingcue', 'visioncue', 'sleepcue', 'paincue', 'medscue', 'noresp'], t: 'قبل أي تفسير نفسي: في الرواية إشارة جسدية (سمع، نظر، نوم، ألم، دواء). افحصها أولًا، فقد تفسّر الصورة كلها أو جزءًا منها.' },
    { f: ['trauma', 'neglectctx', 'deepfake'], and: ['inatt', 'hyper', 'defy', 'tantrum', 'aggress'], t: 'سلوك يشبه فرط الحركة أو العناد قد يكون استجابة لصدمة أو إهمال. اسأل عن الأمان قبل أي تسمية سلوكية.' },
    { f: ['screenhrs', 'phonenight', 'shortvid', 'aicomp'], t: 'تظليل معاكس: تحميل الشاشات كل المسؤولية قد يخفي قلقًا أو اكتئابًا أو تنمرًا أو صعوبة تعلّم سابقة. اسأل: ماذا كان قبل الشاشة؟ وماذا تؤدي له الشاشة؟' },
    { f: ['attnseek'], t: 'وصف السلوك بأنه «لجذب الانتباه» يصف وظيفته لا سببه. الحاجة إلى انتباه الكبار حاجة مشروعة، وقد يكون وراءها ضيق حقيقي أو إهمال.' },
    { f: ['iqok'], and: ['read', 'write', 'math', 'inatt'], t: 'القدرة العامة الجيدة قد تُخفي صعوبة تعلّم أو انتباه لسنوات، والصعوبة قد تُخفي القدرة. قيّم كلًّا منهما على حدة.' },
    { f: ['aiwork'], t: 'نسب «النص المولَّد آليًا» التي تعطيها أدوات الكشف لا تصلح دليلًا للاتهام. افهم لماذا استعان الطالب بالأداة، وما الذي يصعب عليه في الكتابة، قبل أي حكم.' },
    { f: ['episodes'], t: 'فترات منفصلة من المزاج المرتفع أو قلة النوم دون تعب تحتاج تقييمًا لدى طبيب نفسي للأطفال قبل أي تسمية أخرى.' },
    { f: ['modelperson'], and: ['stutter', 'tics', 'somatic', 'tantrum'], t: 'وجود الشخص نفسه في الأسرة لا يعني أن الطفل «يقلّد» فقط: قد يكون هناك استعداد وراثي، وقد يجتمع الاثنان.' }
  ];

  /* Treatment sequencing: the order in which first steps usually go. Each step shows only when its condition holds. */
  var SEQ = [
    { id: 'safety', t: 'الأمان أولًا', d: 'أي إشارة خطر (إيذاء النفس، أذى من آخرين، إهمال، مقاطع مسيئة منتشرة) تسبق كل تقييم أو خطة: اتبع إجراءات الحماية في مؤسستك.' },
    { id: 'medical', t: 'استبعاد الأسباب الجسدية', d: 'الفحوص المذكورة لكل فرضية لم تُسجَّل نتيجتها بعد. ابدأ بها، فهي قد تغيّر الصورة كلها.' },
    { id: 'sleep', t: 'النوم والروتين', d: 'النوم غير الكافي يقلّد ضعف الانتباه والتهيج والحزن. نظّمه أولًا، ثم أعد تقدير ما تبقى.' },
    { id: 'context', t: 'تخفيف الضغط في السياق', d: 'تغيّر في الأسرة أو المدرسة، أو تنمّر، أو انشغال الكبار: ما يمكن تغييره في السياق يُغيَّر قبل علاج الطفل وحده.' },
    { id: 'main', t: 'العمل على الفرضيات الأقوى', d: 'ابدأ بما يعطّل الطفل أكثر، أو بما يعيق علاج غيره (القلق قبل المهارات الأكاديمية مثلًا).' },
    { id: 'measure', t: 'القياس والمراجعة', d: 'حدّد هدفين قابلين للقياس، وسجّل خطًا قاعديًا في تبويب الجلسات، وراجع الفرضيات بعد أسابيع من التطبيق.' },
    { id: 'refer', t: 'الإحالة للتقييم التشخيصي', d: 'الفرضيات التي بلغت «متوسط» أو «قوي» تحتاج تقييمًا كاملًا لدى مختص مؤهل بأدوات معيارية.' }
  ];

  /* Prognostic factors read from the features. */
  var PROG = {
    good: [['support', 'أسرة أو مدرسة متعاونة'], ['socialok', 'علاقات جيدة مع الأقران'], ['iqok', 'قدرات عامة جيدة'], ['sleepok', 'نوم منتظم'], ['pretend', 'لعب وتواصل جيدان حين يرتاح'], ['checkedok', 'فحص طبي سليم']],
    bad: [['long', 'المشكلة قديمة ومستمرة'], ['multi', 'تظهر في أكثر من مكان'], ['impair', 'تعطّل واضح'], ['neglectctx', 'رعاية غير كافية'], ['bully', 'تنمّر مستمر'], ['deepfake', 'تنمّر رقمي بمقطع معدّل منتشر'], ['trauma', 'حدث صادم'], ['riskself', 'أفكار إيذاء النفس'], ['losectl', 'فقدان السيطرة على الاستخدام']]
  };

  /* Formulation lenses: what each lens asks. The drafts are assembled in the interface from the case elements. */
  var LENS = [
    { id: 'cbt', t: 'المعرفي السلوكي', en: 'CBT', ask: ['ما الموقف الذي يسبق المشكلة؟', 'ما الفكرة التلقائية المحتملة لدى الطفل؟', 'ما الشعور، وما السلوك؟', 'ما الذي يحدث بعده ويحافظ عليه؟'] },
    { id: 'sys', t: 'الأسري والنسقي', en: 'Systemic', ask: ['من يتأثر بالمشكلة، وكيف يتصرف كل فرد؟', 'ما القواعد والأدوار والتحالفات في الأسرة؟', 'في أي مرحلة من دورة حياة الأسرة نحن (مولود، انتقال، انفصال)؟', 'ماذا تقول المشكلة عن الأسرة، ومن «يستفيد» من بقائها دون قصد؟'] },
    { id: 'dev', t: 'النمائي', en: 'Developmental', ask: ['ما المتوقع في هذا السن؟', 'ما الانتقالات التي مرّ بها؟', 'ما المهارة الناقصة التي يبدو غيابها «سوء سلوك»؟', 'كيف علاقة التعلّق بمن يرعاه؟'] },
    { id: 'psy', t: 'الدينامي', en: 'Psychodynamic', ask: ['ما الصراع الداخلي المحتمل وراء العرض؟', 'ما الدفاعات الظاهرة (إنكار، نكوص، إزاحة)؟', 'هل هناك تماهٍ (identification) مع شخص مهم: أخ، أو والد، أو حتى مع من آذاه؟', 'ما المعنى الذي قد يحمله العرض، وما الذي يتكرر في العلاقة بالمعالج (التحويل)؟'] },
    { id: 'int', t: 'التكاملي', en: 'Integrative', ask: ['ما الذي جعل الطفل أكثر عرضة (المهيِّئات)؟', 'ما الذي أطلق المشكلة الآن (المفجِّر)؟', 'ما الذي يبقيها (المحافِظات)؟', 'على ماذا نبني (الحماية)؟'] }
  ];

  /* Rates: one verified source only (PubMed abstract checked 2026-11-29). Population rates, not this child's chance. */
  var RATES = {
    cite: 'Polanczyk وآخرون (2015)، تحليل بعدي لـ41 دراسة في 27 بلدًا، مجلة Journal of Child Psychology and Psychiatry، 56(3).',
    url: 'https://pubmed.ncbi.nlm.nih.gov/25649325/',
    any: [13.4, 11.3, 15.9, 'أي اضطراب نفسي'], anx: [6.5, 4.7, 9.1, 'أي اضطراب قلق'], dep: [2.6, 1.7, 3.9, 'أي اضطراب اكتئابي'],
    adhd: [3.4, 2.6, 4.5, 'اضطراب نقص الانتباه وفرط الحركة'], disr: [5.7, 4.0, 8.1, 'أي اضطراب سلوكي تخريبي']
  };

  /* From the lexicon chips of a case to features: extra features implied by a chip key or tag. */
  var FROM = {
    key: { grades: ['impair'], nofriends: ['impair'], schoolrefuse: ['impair'], stomach: ['somatic'], headache: ['somatic'], vomit: ['somatic'],
      smart: ['iqok'], calm: [], socialok: ['socialok'], sleepok: ['sleepok'], support: ['support'], focusok: [],
      screens: ['screenhrs'], phonebed: ['phonenight', 'sleepcue'], aichat: ['aicomp'], parentphone: ['parentphone'],
      'r-self': ['riskself'], 'r-neglect': ['neglectctx'], everywhere: ['multi'] },
    tag: { 'long': ['long', 'early'], multi: ['multi'], change: ['stressor'], bully: ['stressor', 'bully'], attention: ['attnseek'], medok: ['checkedok'] },
    /* a told feature that implies another */
    imply: { sad: ['moodcore'], anhed: ['moodcore'], irrit: ['moodcore'], outburst: ['tantrum'], phonenight: ['sleepcue'] },
    /* a told feature that denies another (one setting means "not in several settings") */
    deny: { onesetting: ['multi'], onlyhome: ['multi'], onlyschool: ['multi'], recent: ['early', 'long'] }
  };

  var K = { F: F, MED: MED, DX: DX, EXCL: EXCL, PAIRS: PAIRS, CO: CO, WARN: WARN, SEQ: SEQ, PROG: PROG, LENS: LENS, RATES: RATES, FROM: FROM };
  if (typeof module !== 'undefined' && module.exports) module.exports = K;
  if (root) root.HubCasesDx = K;
})(typeof window !== 'undefined' ? window : null);
