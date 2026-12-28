/* Tamyiz data — the published taxonomy, and four examples.
   ---------------------------------------------------------------------
   The app has no problem catalogue on purpose: js/diagnose.js reads whatever
   the student writes. The four entries under `examples` are examples of the
   input, not a curriculum — each one is a real submission that shows one of
   the four types.

   Loaded as a plain script so the site also works from file://, where fetch()
   of a local JSON file is blocked. data/problem-set.json stays in the repo as
   the long-form source for the taxonomy wording.
   --------------------------------------------------------------------- */
window.TAMYIZ_DATA = {
  product: 'Tamyiz (تمييز)',
  version: 4,
  language: 'ar',
  direction: 'rtl',

  taxonomy: [
    {
      id: 'sign',
      plain: 'الإشارة في السطر ده غلط: موجب مكان سالب، أو العكس.',
      glyph: '±',
      label: 'خطأ إشارة',
      short: 'إشارة اتقلبت',
      definition: 'إشارة اتغيرت في النقل بين الطرفين، أو في فك الأقواس، أو في الضرب في سالب.',
      rule: 'ضرب موجب في سالب = سالب، وسالب في سالب = موجب. يعني إشارة اللي بره القوس هي اللي بتحدد إشارة كل حد جواه.',
      avoid: 'بعد ما تفك أي قوس، عدّي على الحدود واحد واحد واسأل نفسك: الضرب ده موجب ولا سالب؟',
      /* practice: local templates, {x} = a random value in vars[x], {=expr} = computed */
      practice: {vars:{a:[3,5],b:[2,6],d:[1,9],e:[2,5],f:[1,6],k:[2,6],h:[8,30],m:[1,9]},items:['{a}(x − {b}) = {=a-1}x + {d}','−{e}(x + {f}) = {=e*k}','{h} − (x − {k}) = {m}']}
    },
    {
      id: 'order-of-operations',
      plain: 'عملية اتنفذت قبل العملية اللي أولى منها.',
      glyph: '×',
      label: 'ترتيب العمليات',
      short: 'عملية سبقت عملية',
      definition: 'عملية اتنفذت قبل العملية اللي أولى منها، أو الأولوية اتفهمت غلط.',
      rule: 'الأقواس الأول، وبعدها الضرب والقسمة من الشمال لليمين، وبعدها الجمع والطرح من الشمال لليمين.',
      avoid: 'علّم على الأقواس الأول قبل أي حساب، وبعدها اشتغل من الشمال لليمين على نفس الدرجة.',
      /* practice: local templates, {x} = a random value in vars[x], {=expr} = computed */
      practice: {vars:{a:[8,20],b:[2,6],c:[2,6],d:[2,9],h:[50,99]},items:['{a} + {b} × {c} − {d}','{=a*b} ÷ {b} × ({c} + {d})','{h} − {b} × {c}']}
    },
    {
      id: 'misread-question',
      plain: 'إجابتك مش هي الكمية اللي السؤال طالبها.',
      glyph: '؟',
      label: 'قراءة السؤال غلط',
      short: 'جاوبت حاجة تانية',
      definition: 'حلّيت اللي مش مطلوب، أو فوّت شرط في السؤال، أو حسبت قيمة مش مطلوبة.',
      rule: 'آخر سطر لازم يجاوب على نفس الكمية المطلوبة بالظبط، مش كمية قريبة منها.',
      avoid: 'قبل ما تقفل، اقرا آخر جملة في السؤال تاني واسأل: هو ده اللي أنا جبته؟',
      /* practice: local templates, {x} = a random value in vars[x], {=expr} = computed */
      practice: {vars:{m:[2,5],a:[1,6],x:[2,9],y:[2,9]},items:['أوجد {=m+1}x لو {m}x = {=m*x}','أوجد x + {a} لو {m}x = {=m*y}','أوجد {=m+2}x لو {m}x + {a} = {=m*x+a}']}
    },
    {
      id: 'distribution',
      plain: 'العدد اللي بره القوس ماضربش في كل الحدود اللي جواه.',
      glyph: '⤢',
      label: 'توزيع ناقص',
      short: 'حد من القوس ما اتضربش',
      definition: 'قوس فيه أكتر من حد، والضرب اللي بره القوس وصل لبعض الحدود بس.',
      rule: 'a(b + c) = ab + ac. الضرب بيتوزّع على كل حد جوه القوس، مش على الأول بس.',
      avoid: 'بعد فك أي قوس، عُدّ الحدود: عدد حدود الناتج لازم يساوي عدد حدود القوس.',
      practice: {vars:{a:[2,7],b:[2,9],c:[2,9]},items:['{a}(x + {b})','(x + {b})(x + {c})','{a}(2x − {b})']}
    },
    {
      id: 'square',
      plain: 'مربع القوس مش مربع كل حد لوحده.',
      glyph: '²',
      label: 'مربع القوس',
      short: 'الحد الأوسط ناقص',
      definition: 'مربع قوس فيه حدين بيتكتب بتلات حدود، والحد الأوسط هو اللي بيتنسي.',
      rule: '(a + b)² = a² + 2ab + b²، و(a − b)² = a² − 2ab + b². الحد الأوسط هو ضعف حاصل ضرب الحدين.',
      avoid: 'اكتب الحد الأوسط (2ab) الأول قبل المربعين، وبعدها شوف إشارته: موجب لو بينهم زائد، سالب لو بينهم ناقص.',
      practice: {vars:{a:[2,9],b:[2,9],c:[2,4]},items:['(x + {a})^2','(x − {b})^2','({c}x + {a})^2']}
    },
    {
      id: 'fraction',
      plain: 'الكسور اتجمعت من غير ما توحّد المقام.',
      glyph: '½',
      label: 'جمع كسور غلط',
      short: 'مقام مشترك ناقص',
      definition: 'جمع أو طرح كسور بمقامات مختلفة من غير توحيد المقام: البسوط اتجمعت والمقامات اتجمعت.',
      rule: 'توحّد المقام الأول (المضاعف المشترك)، وبعدها تجمع البسوط بس، والمقام بيفضل زي ما هو.',
      avoid: 'قبل أي جمع كسور، حط المقامين جنب بعض واسأل: هما زي بعض؟ لو لأ، وحّدهم الأول.',
      practice: {vars:{a:[1,5],b:[2,6],c:[1,5],d:[2,6]},items:['{a}/{b} + {c}/{d}','{a}/{b} − {c}/{d}','1/{b} + 1/{d}']}
    },
    {
      id: 'like-terms',
      plain: 'حد فيه متغير اتجمع مع رقم كأنهم حاجة واحدة.',
      glyph: 'x',
      label: 'جمع حدود غير متشابهة',
      short: 'حد ورقم اتجمعوا',
      definition: 'جمع حد فيه متغير مع حد ثابت، أو جمع حدود بمتغيرات مختلفة، كأنهم نفس النوع.',
      rule: 'الحدود المتشابهة بس هي اللي بتتجمع: 2x + 3x = 5x، لكن 2x + 3 بتفضل 2x + 3.',
      avoid: 'حط خط تحت الحدود اللي فيها نفس المتغير واجمعها لوحدها، والثابتة لوحدها.',
      practice: {vars:{a:[2,8],b:[2,9],c:[1,4]},items:['{a}x + {b}','{a}x + {b} − {c}x','{b} + {a}x']}
    },
    {
      id: 'arithmetic',
      plain: 'العملية الحسابية نفسها غلط، مش شكل الخطوة.',
      glyph: '=',
      label: 'غلط حسابي',
      short: 'الناتج مش مظبوط',
      definition: 'العملية الحسابية اتنفذت غلط: الناتج مش ناتج الأرقام اللي مكتوبة في السطر.',
      rule: 'كل عملية تتأكد لوحدها قبل ما تكمّل: الجمع بالطرح، والضرب بالقسمة.',
      avoid: 'راجع العملية بالعكس (اطرح عشان تتأكد من الجمع، واقسم عشان تتأكد من الضرب) قبل ما تكتب السطر اللي بعده.',
      practice: {vars:{a:[12,49],b:[3,9],c:[2,9]},items:['{a} × {b}','{a} + {b} × {c}','{a} − {b}']}
    },
    {
      id: 'unit',
      plain: 'رقم بوحدة اتحسب مع رقم بوحدة تانية من غير تحويل.',
      glyph: '⇄',
      label: 'خطأ وحدة قياس',
      short: 'وحدتين مختلفتين',
      definition: 'الوحدة مش متسقة مع المطلوب، أو التحويل اتعمل في اتجاه غلط.',
      rule: 'قبل أي عملية، الوحدات لازم تبقى من نفس النوع ونفس الوحدة. التحويل بيتعمل قبل الضرب مش بعده.',
      avoid: 'اكتب الوحدة جنب كل رقم في السطر قبل ما تحسب، وشوف الوحدات بتتقص مع بعضها ولا لأ.',
      /* practice: local templates, {x} = a random value in vars[x], {=expr} = computed */
      practice: {vars:{s:[2,9],t:[1,3],n:[3,6],len:[2,4],wid:[20,90]},items:['عربية سرعتها {=20*s} كم/س. إيه المسافة اللي بتقطعها في {=15*t} دقيقة؟','سرعة الصوت 340 م/ث. إيه المسافة اللي بيقطعها في {n} دقايق؟','لوح خشب طوله {len} متر وعرضه {wid} سم. إيه مساحته بالسنتيمتر المربع؟']}
    }
  ],

  /* the engine keeps its own custom problems here (js/diagnose.js); the app
     itself never reads this list, it exists so a saved session still restores */
  problems: [],

  levels: [
    { id: 'simple', label: 'بسيط' },
    { id: 'medium', label: 'متوسط' },
    { id: 'full', label: 'كامل' }
  ],

  examples: [
    {
      id: 'X1',
      chip: '3(x − 4) = 2x − 5',
      type: 'sign',
      question: '3(x − 4) = 2x − 5',
      working: ['3x + 12 = 2x − 5', '3x − 2x = −5 − 12', 'x = −17']
    },
    {
      id: 'X2',
      chip: '8 ÷ 2 × (2 + 2)',
      type: 'order-of-operations',
      question: '8 ÷ 2 × (2 + 2)',
      working: ['8 ÷ 2 × 4', '8 ÷ 8 = 1']
    },
    {
      id: 'X3',
      chip: 'أوجد 2x لو 3x = 12',
      type: 'misread-question',
      question: 'أوجد 2x لو 3x = 12',
      working: ['3x = 12', 'x = 4']
    },
    {
      id: 'X4',
      chip: 'قطار في 30 دقيقة',
      type: 'unit',
      question: 'قطار سرعته 72 كم/س. إيه المسافة اللي بيقطعها في 30 دقيقة؟',
      working: ['72 × 30 = 2160', 'المسافة = 2160 كم']
    }
  ]
};
