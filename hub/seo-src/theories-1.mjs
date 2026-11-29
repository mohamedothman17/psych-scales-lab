/* Static library pages: Modern Standard Arabic and English text for the theories in hub/data/theories.js.
   Each entry renders the app's own entry (same id) faithfully; nothing is added beyond it. Read by hub/tools-seo.mjs.
   Shape: { ar|en: { who, period, core, concepts: [[term, definition]], partsLabel, parts: [[name, text]], apps: [], context, why, crit: [] } } */
export default {
  piaget: {
    ar: {
      who: ['جان بياجيه (Jean Piaget)'],
      period: 'من عشرينيات القرن العشرين حتى سبعينياته',
      core: 'الطفل ليس نسخة مصغّرة من الراشد؛ إنه يبني فهمه للعالم بنفسه من خلال تعامله مع الأشياء. وتتغيّر طريقة تفكيره تغيّرًا نوعيًا مع العمر، لا كميًا فقط. ويحدث هذا التغيّر حين لا تتّسق معلومة جديدة مع ما يعرفه، فيضطر إلى تعديل طريقة تفكيره.',
      concepts: [
        ['المخطط (Schema)', 'قالب ذهني يفهم به الطفل موقفًا أو شيئًا، مثل: «كل ما له أربع أرجل كلب».'],
        ['التمثّل (Assimilation)', 'إدخال الخبرة الجديدة في مخطط موجود دون تغييره.'],
        ['المواءمة (Accommodation)', 'تعديل المخطط نفسه حين لا تتّسق معه الخبرة الجديدة.'],
        ['التوازن (Equilibration)', 'التنقّل بين التمثّل والمواءمة حتى يستقر الفهم على مستوى أعلى.'],
        ['الاحتفاظ (Conservation)', 'إدراك أن الكمية لا تتغيّر حين يتغيّر الشكل.'],
        ['التمركز حول الذات (Egocentrism)', 'صعوبة أن يتبنّى الطفل منظورًا غير منظوره، ولا علاقة لها بالأنانية.']
      ],
      partsLabel: 'المراحل (الأعمار تقريبية)',
      parts: [
        ['الحسية الحركية (Sensorimotor)', 'من الولادة حتى نحو عامين: المعرفة عن طريق الحواس والحركة، ويتكوّن مفهوم بقاء الشيء.'],
        ['ما قبل العمليات (Preoperational)', 'من نحو عامين إلى سبعة أعوام: لغة ولعب رمزي، مع صعوبة في الاحتفاظ وفي تبنّي منظور الآخرين.'],
        ['العمليات المحسوسة (Concrete operational)', 'من نحو سبعة أعوام إلى أحد عشر عامًا: تفكير منطقي في أشياء ملموسة، كالاحتفاظ والتصنيف والترتيب.'],
        ['العمليات الشكلية (Formal operational)', 'من نحو أحد عشر عامًا: تفكير مجرّد وفرضي، واختبار منظّم للاحتمالات.']
      ],
      apps: [
        'تقديم المفهوم بأشياء ملموسة قبل الرموز، خاصة في الحساب والعلوم في المرحلة الابتدائية.',
        'النظر إلى أخطاء الطفل بوصفها نافذة على طريقة تفكيره، لا مجرد إجابات خاطئة.',
        'تصميم مواقف فيها «تعارض معرفي» بسيط يدفع الطفل إلى مراجعة فكرته.'
      ],
      context: 'من الولادة حتى المراهقة، وأكثر استخدامها في رياض الأطفال والمرحلة الابتدائية.',
      why: 'تكررت ملاحظات بياجيه الأساسية (مثل أخطاء الاحتفاظ وترتيب ظهور القدرات) كثيرًا في ثقافات مختلفة. لكن أبحاثًا لاحقة بيّنت أنه قلّل من قدرات الأطفال الصغار حين تُبسَّط المهمة أو تتغيّر لغتها، وأن الطفل قد يكون في «مرحلة» في مجال وفي مرحلة أخرى في مجال آخر؛ أي إن فكرة المرحلة العامة المتماسكة أضعف مما قدّمها.',
      crit: [
        'اعتمدت مهامّه على اللغة والذاكرة، فالإخفاق فيها لا يعني دائمًا غياب المفهوم.',
        'يختلف أداء الطفل نفسه من مجال إلى آخر، وهذا يعارض فكرة المرحلة الواحدة الشاملة.',
        'لم يُعطِ دور الثقافة والتعليم والكبار وزنًا كافيًا.',
        'لا يبلغ كل الراشدين التفكير الشكلي في كل المجالات.'
      ]
    },
    en: {
      who: ['Jean Piaget'],
      period: 'From the 1920s to the 1970s',
      core: 'A child is not a small adult; children build their understanding of the world themselves by acting on objects. Their way of thinking changes in kind with age, not only in amount. The change happens when new information does not fit what they already know, so they have to adjust how they think.',
      concepts: [
        ['Schema', 'A mental template a child uses to understand a situation or object, such as “anything with four legs is a dog”.'],
        ['Assimilation', 'Fitting a new experience into an existing schema without changing it.'],
        ['Accommodation', 'Changing the schema itself when a new experience does not fit it.'],
        ['Equilibration', 'Moving between assimilation and accommodation until understanding settles at a higher level.'],
        ['Conservation', 'Understanding that a quantity does not change when its shape changes.'],
        ['Egocentrism', 'Difficulty taking a point of view other than one’s own; it has nothing to do with selfishness.']
      ],
      partsLabel: 'Stages (ages are approximate)',
      parts: [
        ['Sensorimotor', 'Birth to about 2 years: knowing through the senses and movement; object permanence forms.'],
        ['Preoperational', 'About 2 to 7 years: language and symbolic play, with difficulty in conservation and in taking others’ perspective.'],
        ['Concrete operational', 'About 7 to 11 years: logical thinking about concrete things: conservation, classification, ordering.'],
        ['Formal operational', 'From about 11 years: abstract and hypothetical thinking and systematic testing of possibilities.']
      ],
      apps: [
        'Introduce a concept with concrete objects before symbols, especially in primary-school arithmetic and science.',
        'Treat a child’s errors as a window on how they think rather than simply as wrong answers.',
        'Design situations with a small “cognitive conflict” that leads the child to rethink an idea.'
      ],
      context: 'Birth to adolescence; used most in kindergarten and primary school.',
      why: 'Piaget’s core observations (such as conservation errors and the order in which abilities appear) have been replicated many times across cultures. Later research showed that he underestimated young children when tasks were simplified or worded differently, and that a child can be at one “stage” in one domain and another stage in another, so the idea of a general, coherent stage is weaker than he presented it.',
      crit: [
        'His tasks relied on language and memory, so failing them does not always mean the concept is absent.',
        'The same child performs differently across domains, which argues against a single, all-embracing stage.',
        'He gave too little weight to culture, schooling and adults.',
        'Not all adults reach formal thinking in every domain.'
      ]
    }
  },

  vygotsky: {
    ar: {
      who: ['ليف فيجوتسكي (Lev Vygotsky)'],
      period: 'عشرينيات القرن العشرين وثلاثينياته، وانتشرت بالإنجليزية منذ الستينيات والسبعينيات',
      core: 'يبدأ التفكير العالي بين الناس قبل أن يصبح داخل الفرد: يؤدي الطفل المهمة مع شخص أقدر منه، ثم يؤديها وحده. واللغة والأدوات الثقافية هي التي تشكّل التفكير، والتعليم الجيد هو الذي يسبق النمو بخطوة.',
      concepts: [
        ['منطقة النمو القريبة (ZPD)', 'المسافة بين ما يستطيع الطفل أداءه وحده وما يستطيع أداءه بمساعدة شخص أقدر.'],
        ['الآخر الأكثر معرفة (MKO)', 'أي شخص يعرف أكثر في هذه المهمة: معلّم، أو أب، أو أخ أكبر، أو زميل.'],
        ['السقالات (Scaffolding)', 'دعم مؤقت بقدر الحاجة يُسحب تدريجيًا. والمصطلح نفسه من وود وبرونر وروس (1976)، لا من فيجوتسكي.'],
        ['الكلام الخاص (Private speech)', 'كلام الطفل مع نفسه بصوت مسموع وهو يحل مشكلة، ويتحوّل مع الوقت إلى كلام داخلي ينظّم السلوك.'],
        ['الاستدخال (Internalization)', 'تحوّل ما كان يُؤدّى مع الآخرين إلى قدرة ذاتية.']
      ],
      apps: [
        'التدريس في مستوى أعلى قليلًا مما يستطيعه الطفل وحده، مع دعم يُسحب تدريجيًا.',
        'التعلّم التعاوني وتدريس الأقران.',
        'التقييم الدينامي: اختبار ثم تعليم ثم إعادة اختبار، لمعرفة القابلية للتعلّم.'
      ],
      context: 'كل الأعمار، وأوضح استخدام لها في التعليم وفي تقييم الأطفال الذين تظلمهم الاختبارات الثابتة.',
      why: 'هناك دعم بحثي جيد لفائدة الدعم المتدرّج والتفاعل مع شخص أقدر، ولدور الكلام الخاص في تنظيم السلوك. لكن منطقة النمو القريبة نفسها يصعب قياسها بدقة، وقد توفي فيجوتسكي مبكرًا تاركًا أفكارًا كثيرة دون تفصيل، وجزء كبير مما يُنسب إليه اليوم تفسيرات لاحقة.',
      crit: [
        'المنطقة مفهوم جذّاب، لكن لا توجد طريقة متفق عليها لقياسها.',
        'لم يوضّح بما يكفي دور الطفل نفسه ونضجه البيولوجي.',
        'اختلفت ترجمات كتاباته، وبعض الأفكار المشهورة عنه مبسّطة أكثر من اللازم.',
        'ليست كل مساعدة مفيدة: الدعم الزائد قد يعطّل الاستقلال.'
      ]
    },
    en: {
      who: ['Lev Vygotsky'],
      period: '1920s and 1930s; spread in English from the 1960s and 1970s',
      core: 'Higher thinking starts between people before it moves inside the individual: a child does a task with someone more capable, then does it alone. Language and cultural tools shape thinking, and good teaching stays one step ahead of development.',
      concepts: [
        ['Zone of proximal development (ZPD)', 'The gap between what a child can do alone and what they can do with help from someone more capable.'],
        ['More knowledgeable other (MKO)', 'Anyone who knows more about this task: a teacher, parent, older sibling or peer.'],
        ['Scaffolding', 'Temporary support matched to need and withdrawn gradually. The term itself comes from Wood, Bruner and Ross (1976), not from Vygotsky.'],
        ['Private speech', 'A child talking aloud to themselves while solving a problem; over time it becomes inner speech that regulates behaviour.'],
        ['Internalization', 'What was done with others becoming one’s own ability.']
      ],
      apps: [
        'Teach slightly above what the child can do alone, with support that is gradually withdrawn.',
        'Cooperative learning and peer tutoring.',
        'Dynamic assessment: test, teach, then test again to see the capacity to learn.'
      ],
      context: 'All ages; clearest use in teaching and in assessing children whom static tests treat unfairly.',
      why: 'There is good research support for graduated help, for interaction with a more capable person, and for the role of private speech in regulating behaviour. But the zone of proximal development itself is hard to measure precisely, Vygotsky died young and left many ideas undeveloped, and much of what is attributed to him today is later interpretation.',
      crit: [
        'The zone is an attractive concept with no agreed way to measure it.',
        'He did not say enough about the child’s own role and biological maturation.',
        'Translations of his writing differ, and some famous ideas attributed to him are oversimplified.',
        'Not all help is useful: too much support can hold back independence.'
      ]
    }
  },

  erikson: {
    ar: {
      who: ['إريك إريكسون (Erik Erikson)'],
      period: 'منذ الخمسينيات',
      core: 'تتكوّن الشخصية على امتداد العمر كله، لا في الطفولة وحدها. ففي كل فترة «أزمة» نفسية اجتماعية بين قطبين، وطريقة حلها تؤثر في ما بعدها. والحل ليس أبيض أو أسود؛ إنه توازن يميل إلى أحد الطرفين أكثر من الآخر.',
      concepts: [
        ['الأزمة النفسية الاجتماعية', 'نقطة تحوّل بين حاجات الفرد ومطالب المجتمع في سن معيّنة.'],
        ['هوية الأنا (Ego identity)', 'إحساس متماسك بـ«من أنا» يتبلور خاصة في المراهقة.'],
        ['الفضيلة (Virtue)', 'القوة التي تنتج عن حل الأزمة حلًا إيجابيًا، مثل الأمل أو الكفاءة.'],
        ['المبدأ التخلّقي (Epigenetic principle)', 'تتفتّح المراحل بترتيب، وتُبنى كل مرحلة على ما قبلها.']
      ],
      partsLabel: 'المراحل الثماني (الأعمار تقريبية)',
      parts: [
        ['الثقة مقابل عدم الثقة', 'السنة الأولى تقريبًا. الفضيلة: الأمل.'],
        ['الاستقلال مقابل الخجل والشك', 'من نحو عام ونصف إلى ثلاثة أعوام. الفضيلة: الإرادة.'],
        ['المبادرة مقابل الذنب', 'من نحو ثلاثة أعوام إلى ستة. الفضيلة: الهدف.'],
        ['الاجتهاد مقابل النقص', 'سن المدرسة الابتدائية. الفضيلة: الكفاءة.'],
        ['الهوية مقابل تشتت الدور', 'المراهقة. الفضيلة: الإخلاص.'],
        ['الألفة مقابل العزلة', 'بداية الرشد. الفضيلة: الحب.'],
        ['الإنتاجية مقابل الركود', 'منتصف العمر. الفضيلة: الرعاية.'],
        ['التكامل مقابل اليأس', 'الشيخوخة. الفضيلة: الحكمة.']
      ],
      apps: [
        'فهم حاجات كل سن: فرص اختيار للصغير، ومهام يستطيع طفل المرحلة الابتدائية أن ينجح فيها، ومساحة استكشاف للمراهق.',
        'إطار للإرشاد النفسي والتربوي على امتداد العمر.',
        'أساس لأبحاث الهوية في المراهقة (مثل حالات الهوية عند مارشيا).'
      ],
      context: 'العمر كله، وأكثر استخدامها في الطفولة والمراهقة والإرشاد.',
      why: 'النظرية مؤثرة جدًا بوصفها إطارًا وصفيًا، وبُنيت أبحاث كثيرة على أجزاء منها، خاصة الهوية في المراهقة والإنتاجية في منتصف العمر. لكن فكرة أن المراحل الثماني تحدث بالترتيب والتوقيت نفسيهما عند كل الناس يصعب اختبارها، ومفاهيمها واسعة، وهي مبنية أساسًا على ملاحظات إكلينيكية ودراسات حالة.',
      crit: [
        'مفاهيمها واسعة ويصعب تحويلها إلى قياس دقيق.',
        'قد يختلف الترتيب والأعمار باختلاف الثقافة والجنس والظروف.',
        'تصف أكثر مما تفسّر: لا تقول بدقة كيف تُحل الأزمة.',
        'بُنيت على عيّنات غربية وعلى الخبرة الإكلينيكية أكثر من الدراسات المنظّمة.'
      ]
    },
    en: {
      who: ['Erik Erikson'],
      period: 'From the 1950s',
      core: 'Personality develops across the whole lifespan, not only in childhood. Each period brings a psychosocial “crisis” between two poles, and how it is resolved affects what follows. The resolution is not black or white; it is a balance that leans more to one side.',
      concepts: [
        ['Psychosocial crisis', 'A turning point between the person’s needs and society’s demands at a given age.'],
        ['Ego identity', 'A coherent sense of “who I am” that takes shape especially in adolescence.'],
        ['Virtue', 'The strength that comes from resolving a crisis positively, such as hope or competence.'],
        ['Epigenetic principle', 'Stages unfold in order, each built on the one before.']
      ],
      partsLabel: 'The eight stages (ages are approximate)',
      parts: [
        ['Trust vs mistrust', 'Roughly the first year. Virtue: hope.'],
        ['Autonomy vs shame and doubt', 'About 18 months to 3 years. Virtue: will.'],
        ['Initiative vs guilt', 'About 3 to 6 years. Virtue: purpose.'],
        ['Industry vs inferiority', 'Primary-school age. Virtue: competence.'],
        ['Identity vs role confusion', 'Adolescence. Virtue: fidelity.'],
        ['Intimacy vs isolation', 'Early adulthood. Virtue: love.'],
        ['Generativity vs stagnation', 'Middle age. Virtue: care.'],
        ['Integrity vs despair', 'Old age. Virtue: wisdom.']
      ],
      apps: [
        'Understanding what each age needs: choices for toddlers, tasks a primary-school child can succeed at, room to explore for adolescents.',
        'A framework for psychological and educational counselling across the lifespan.',
        'A basis for research on adolescent identity (such as Marcia’s identity statuses).'
      ],
      context: 'The whole lifespan; used most in childhood, adolescence and counselling.',
      why: 'The theory is very influential as a descriptive framework, and much research builds on parts of it, especially adolescent identity and generativity in midlife. But the claim that all eight stages occur in the same order and timing for everyone is hard to test, its concepts are broad, and it rests mainly on clinical observation and case studies.',
      crit: [
        'Its concepts are broad and hard to turn into precise measurement.',
        'Order and ages may differ by culture, gender and circumstance.',
        'It describes more than it explains: it does not say exactly how a crisis is resolved.',
        'It was built on Western samples and clinical experience more than on systematic studies.'
      ]
    }
  },

  bronfenbrenner: {
    ar: {
      who: ['يوري برونفنبرنر (Urie Bronfenbrenner)'],
      period: 'منذ السبعينيات، وتطورت إلى النموذج الحيوي البيئي في التسعينيات وبداية الألفية',
      core: 'ينمو الطفل داخل دوائر متداخلة من البيئات، من الأسرة والفصل حتى الثقافة والقوانين. وما يحدث في دائرة يؤثر في غيرها، والطفل نفسه يؤثر في بيئته. وفي الصيغة المتأخرة، المحرّك الأساسي للنمو هو التفاعلات اليومية المنتظمة بين الطفل والناس والأشياء القريبة منه.',
      concepts: [
        ['العمليات القريبة (Proximal processes)', 'تفاعلات متكررة ومنتظمة مع أشخاص وأشياء في البيئة المباشرة، مثل القراءة مع الأم كل يوم.'],
        ['نموذج PPCT', 'العملية، والشخص، والسياق، والزمن: العناصر الأربعة التي يطلب النموذج المتأخر دراستها معًا.'],
        ['التأثير المتبادل', 'الطفل ليس متلقيًا فقط؛ فطبعه وسلوكه يغيّران استجابة من حوله.']
      ],
      partsLabel: 'الأنظمة',
      parts: [
        ['النظام الصغير (Microsystem)', 'البيئات التي يوجد فيها الطفل مباشرة: البيت، والفصل، والأصدقاء.'],
        ['النظام الأوسط (Mesosystem)', 'العلاقات بين هذه البيئات، مثل علاقة الأسرة بالمدرسة.'],
        ['النظام الخارجي (Exosystem)', 'أماكن لا يوجد فيها الطفل لكنها تؤثر فيه، مثل عمل الأب أو الأم.'],
        ['النظام الكبير (Macrosystem)', 'الثقافة والقيم والاقتصاد والقوانين.'],
        ['النظام الزمني (Chronosystem)', 'التغيرات عبر الزمن: انتقال، أو طلاق، أو جائحة، أو تحوّل تقني.']
      ],
      apps: [
        'دراسة الحالة: جمع المعلومات من البيت والمدرسة معًا بدل التركيز على الطفل وحده.',
        'تصميم تدخلات على أكثر من مستوى (الطفل، والأسرة، والمدرسة).',
        'تفسير نجاح البرنامج نفسه في مدرسة وإخفاقه في أخرى.'
      ],
      context: 'كل الأعمار، وهي أساسية في علم النفس المدرسي والخدمة الاجتماعية والبحوث النمائية.',
      why: 'هناك أدلة كثيرة على أن السياقات المتعددة والعلاقات بينها تؤثر في النمو، والإطار مستخدم على نطاق واسع جدًا. لكنه إطار عام أكثر منه نظرية تخرج بتنبؤات محددة، فيصعب تخطئته. كما أن دراسات كثيرة تستشهد به دون أن تختبر النموذج المتأخر (PPCT) فعلًا.',
      crit: [
        'عام جدًا: يقول إن كل شيء يؤثر دون أن يحدد ما الأهم ومتى.',
        'يصعب تحويله إلى تصميم بحثي واحد يختبره كله.',
        'أعطت النسخة الأولى العوامل البيولوجية وزنًا قليلًا، وهو ما حاولت النسخة الحيوية البيئية إصلاحه.'
      ]
    },
    en: {
      who: ['Urie Bronfenbrenner'],
      period: 'From the 1970s; developed into the bioecological model in the 1990s and 2000s',
      core: 'A child develops inside nested circles of environments, from family and classroom to culture and law. What happens in one circle affects the others, and the child also affects their environment. In the later version, the main engine of development is regular everyday interaction between the child and the people and objects close to them.',
      concepts: [
        ['Proximal processes', 'Repeated, regular interactions with people and objects in the immediate environment, such as reading with a parent every day.'],
        ['PPCT model', 'Process, Person, Context, Time: the four elements the later model asks researchers to study together.'],
        ['Bidirectional influence', 'The child is not only a receiver; their temperament and behaviour change how others respond.']
      ],
      partsLabel: 'The systems',
      parts: [
        ['Microsystem', 'Settings the child is directly in: home, classroom, friends.'],
        ['Mesosystem', 'The links between those settings, such as parents’ relationship with the school.'],
        ['Exosystem', 'Settings the child is not in but that affect them, such as a parent’s workplace.'],
        ['Macrosystem', 'Culture, values, economy and law.'],
        ['Chronosystem', 'Change over time: a move, a divorce, a pandemic, a technological shift.']
      ],
      apps: [
        'Case work: gather information from home and school together instead of looking at the child alone.',
        'Design interventions at more than one level (child, family, school).',
        'Explain why the same programme works in one school and fails in another.'
      ],
      context: 'All ages; central in school psychology, social work and developmental research.',
      why: 'There is much evidence that multiple contexts and the links between them affect development, and the framework is used very widely. But it is a general framework more than a theory with specific predictions, so it is hard to falsify, and many studies cite it without actually testing the later PPCT model.',
      crit: [
        'Very general: it says everything matters without saying what matters most, or when.',
        'Hard to turn into a single research design that tests all of it.',
        'The first version gave little weight to biology, which the bioecological version tried to correct.'
      ]
    }
  }
};
