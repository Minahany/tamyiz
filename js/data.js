/* Tamyiz data - generated from data/problem-set.json (version 2).
   Loaded as a plain script so the app also works when index.html is opened
   straight from disk (file://), where fetch() of a local JSON file is blocked.
   fix_line / short_label / teacherDemo are derived: fix_line copies the matching
   correct_solution step, the class view is the design's sample class (no server).
   Every answer_check was verified against its equation and its correct_answer. */
window.TAMYIZ_DATA = {
 "product": "Tamyiz (تمييز)",
 "version": 2,
 "language": "ar",
 "direction": "rtl",
 "rule": "الإجابة الصحيحة للبناء والمراجعة بس. الشاشات عمرها ما بتعرضها، وكل شرح من التلات مستويات مكتوب بحيث ميقولهاش.",
 "taxonomy": [
  {
   "id": "sign",
   "label": "خطأ إشارة",
   "definition": "إشارة اتغيرت في النقل بين الطرفين، أو في فك الأقواس، أو في الضرب في سالب."
  },
  {
   "id": "order-of-operations",
   "label": "ترتيب العمليات",
   "definition": "عملية اتنفذت قبل العملية اللي أولى منها، أو الأولوية اتفهمت غلط."
  },
  {
   "id": "misread-question",
   "label": "قراءة السؤال غلط",
   "definition": "حلّيت اللي مش مطلوب، أو فوّت شرط في السؤال، أو حسبت قيمة مش مطلوبة."
  },
  {
   "id": "unit",
   "label": "خطأ وحدة قياس",
   "definition": "الوحدة مش متسقة مع المطلوب، أو التحويل اتعمل في اتجاه غلط."
  }
 ],
 "levels": [
  {
   "id": "simple",
   "label": "بسيط · جمل قصيرة"
  },
  {
   "id": "medium",
   "label": "متوسط"
  },
  {
   "id": "full",
   "label": "كامل"
  }
 ],
 "problems": [
  {
   "id": "P1",
   "order": 1,
   "used_in": [
    "01-landing (بطاقة 1)",
    "02-solve",
    "03-diagnosis",
    "04-clarify",
    "05-explain",
    "07-profile",
    "08-export"
   ],
   "subject": "جبر",
   "grade": "تالتة إعدادي",
   "unit": "الوحدة 2 · المعادلات من الدرجة الأولى · الترم الأول",
   "question": "3(x − 4) = 2x − 5",
   "question_change_from_design": null,
   "wrong_working": [
    "3x + 12 = 2x − 5",
    "3x − 2x = −5 − 12",
    "x = −17"
   ],
   "lines": [
    {
     "n": 1,
     "text": "3x + 12 = 2x − 5",
     "status": "introduced-error",
     "error_type_id": "sign",
     "note": "القوس فيه −4، و3 × (−4) = −12 مش +12.",
     "match_key": "3x + 12 = 2x - 5"
    },
    {
     "n": 2,
     "text": "3x − 2x = −5 − 12",
     "status": "consequence",
     "error_type_id": null,
     "note": "النقل صح بالنسبة للسطر الغلط: −4 اتنقلت +4.",
     "match_key": "3x - 2x = -5 - 12"
    },
    {
     "n": 3,
     "text": "x = −17",
     "status": "consequence",
     "error_type_id": null,
     "note": "حساب صح لسطر غلط.",
     "match_key": "x = -17"
    }
   ],
   "correct_answer": "x = 7",
   "answer_check": {
    "kind": "equation",
    "variable": "x",
    "value": 7
   },
   "correct_solution": [
    "3(x − 4) = 3x − 12",
    "3x − 12 = 2x − 5",
    "3x − 2x = −5 + 12",
    "x = 7"
   ],
   "mistake_type_id": "sign",
   "mistake_type": "خطأ إشارة",
   "mistake_subtype": "فك الأقواس · ضرب في سالب",
   "evidence": {
    "line": 1,
    "quote": "3x + 12 = 2x − 5",
    "span": "+ 12",
    "note": "ضربت 3 في x صح، وضربت 3 في (−4) بس الإشارة اتقلبت: 3 × (−4) = −12، مش +12.",
    "span_start": 3,
    "span_end": 7,
    "line_text": "3x + 12 = 2x − 5"
   },
   "why_not_other_types": [
    {
     "type_id": "order-of-operations",
     "type": "ترتيب العمليات",
     "reason": "مفيش عملية اتنفذت قبل عملية أولى منها. التوزيع والضرب في ترتيبهم."
    },
    {
     "type_id": "misread-question",
     "type": "قراءة السؤال",
     "reason": "المطلوب قيمة x، والطالب حل قيمة x."
    },
    {
     "type_id": "unit",
     "type": "خطأ وحدة قياس",
     "reason": "مفيش وحدات في المسألة."
    }
   ],
   "explain": {
    "simple": {
     "label": "بسيط · جمل قصيرة",
     "text": "جوه القوس فيه ناقص. 3 × (−4) = −12، مش +12. الإشارة هي الغلط."
    },
    "medium": {
     "label": "متوسط",
     "text": "التوزيع بياخد إشارة اللي جوه القوس معاه. 3(x − 4) = 3x − 12، وانت كتبت 3x + 12. السطرين اللي بعد كده اتنقلوا صح، بس اتبنوا على إشارة غلط، فالناتج كله اتحرك."
    },
    "full": {
     "label": "كامل",
     "text": "3(x − 4) = 3x − 12. الخطأ في السطر الأول بس: الإشارة اتقلبت لـ +12، والحساب بعد كده مشي على السطر الغلط. لو الإشارة صح، 3x − 12 = 2x − 5، تنقل −12 للطرف التاني بإشارة موجبة: 3x − 2x = −5 + 12، وكمّل انت من هنا. طريقة النقل اللي عملتها هي نفسها الصح، فالغلط كله في الإشارة."
    }
   },
   "clarify": null,
   "clarify_note": "مفيش سؤال توضيح ليه لازمة هنا: البديل الحقيقي (نسيان ضرب −4) مش موجود في القائمة المنشورة، فالسؤال مش بيفرّق بين نوعين منشورين.",
   "retry": {
    "question": "4(x − 2) = 3x + 1",
    "correct_answer": "x = 9",
    "answer_check": {
     "kind": "equation",
     "variable": "x",
     "value": 9
    },
    "correct_solution": [
     "4(x − 2) = 4x − 8",
     "4x − 8 = 3x + 1",
     "4x − 3x = 1 + 8",
     "x = 9"
    ],
    "wrong_working": [
     "4x + 8 = 3x + 1",
     "4x − 3x = 1 − 8",
     "x = −7"
    ],
    "evidence": {
     "line": 1,
     "quote": "4x + 8 = 3x + 1",
     "span": "+ 8",
     "span_start": 3,
     "span_end": 6,
     "line_text": "4x + 8 = 3x + 1"
    },
    "recap": "في المسألة اللي فاتت، الإشارة اتقلبت وانت بتضرب في القوس. المرة دي، 4 × (−2) لازم تطلع سالبة.",
    "same_type_id": "sign",
    "question_key": "4(x - 2) = 3x + 1",
    "lines": [
     {
      "n": 1,
      "text": "4x + 8 = 3x + 1",
      "match_key": "4x + 8 = 3x + 1"
     },
     {
      "n": 2,
      "text": "4x − 3x = 1 − 8",
      "match_key": "4x - 3x = 1 - 8"
     },
     {
      "n": 3,
      "text": "x = −7",
      "match_key": "x = -7"
     }
    ]
   },
   "build_edits": [
    "02-solve · سطر 1: «3x − 4 = 2x − 5» → «3x + 12 = 2x − 5»",
    "02-solve · سطر 2: «3x − 2x = −5 + 4» → «3x − 2x = −5 − 12»",
    "02-solve · سطر 3: «x = −1» → «x = −17»",
    "03-diagnosis · سطر 1 والعلامة: «3x − 4 = 2x − 5» → «3x + 12 = 2x − 5»، والـ hl على «+ 12»",
    "03-diagnosis · سطر 2: «3x − 2x = −5 + 4» → «3x − 2x = −5 − 12»؛ سطر 3: «x = −1» → «x = −17»",
    "03-diagnosis · الملاحظة تحت الدليل: تتغير لـ «ضربت 3 في x صح، وضربت 3 في (−4) بس الإشارة اتقلبت: −12 مش +12.»",
    "03-diagnosis · بانل «ليه ده النوع ده؟» يفضل زي ما هو — بعد التصليح بقى صحيح فعلًا: الإشارة هي اللي اتغيرت.",
    "04-clarify · يتشال من مسألة الجبر: الدليل بقى واضح ومفيش احتمالين. تفاصيل البديل في P3.",
    "05-explain · compare: «3x − 4 = 2x − 5» → «3x + 12 = 2x − 5»",
    "05-explain · النص: «الـ −4 سيبتها زي ما هي» → «الإشارة اتقلبت: كتبت +12 بدل −12»؛ و«3 × (−4) = −12، مش −4» → «3 × (−4) = −12، مش +12»",
    "06-retry · «فاكر إيه؟»: «ضربت الرقم اللي برا القوس في الأول بس…» → «ضربت 3 في (−4) وطلعت +12 بدل −12. الإشارة هي اللي اتقلبت.»"
   ],
   "curriculum_note": "معادلة من الدرجة الأولى بأقواس: مناسبة لمرحلة إعدادية. تصنيف الصف/الترم زي ما هو في التصميم، مش متحقق منه ضد المنهج الحالي.",
   "question_key": "3(x - 4) = 2x - 5",
   "fix_line": "3x − 12 = 2x − 5",
   "fix_line_from": "correct_solution[1]",
   "short_label": "3(x − 4) = 2x − 5"
  },
  {
   "id": "P2",
   "order": 2,
   "used_in": [
    "06-retry"
   ],
   "subject": "جبر",
   "grade": "تالتة إعدادي",
   "unit": "الوحدة 2 · المعادلات من الدرجة الأولى",
   "question": "4(x − 2) = 3x + 1",
   "question_change_from_design": null,
   "wrong_working": [
    "4x + 8 = 3x + 1",
    "4x − 3x = 1 − 8",
    "x = −7"
   ],
   "lines": [
    {
     "n": 1,
     "text": "4x + 8 = 3x + 1",
     "status": "introduced-error",
     "error_type_id": "sign",
     "note": "4 × (−2) = −8 مش +8.",
     "match_key": "4x + 8 = 3x + 1"
    },
    {
     "n": 2,
     "text": "4x − 3x = 1 − 8",
     "status": "consequence",
     "error_type_id": null,
     "note": "نفس النقل، مبني على السطر الغلط.",
     "match_key": "4x - 3x = 1 - 8"
    },
    {
     "n": 3,
     "text": "x = −7",
     "status": "consequence",
     "error_type_id": null,
     "note": "حساب صح لسطر غلط.",
     "match_key": "x = -7"
    }
   ],
   "correct_answer": "x = 9",
   "answer_check": {
    "kind": "equation",
    "variable": "x",
    "value": 9
   },
   "correct_solution": [
    "4(x − 2) = 4x − 8",
    "4x − 8 = 3x + 1",
    "4x − 3x = 1 + 8",
    "x = 9"
   ],
   "mistake_type_id": "sign",
   "mistake_type": "خطأ إشارة",
   "mistake_subtype": "فك الأقواس · ضرب في سالب (نفس نوع P1)",
   "evidence": {
    "line": 1,
    "quote": "4x + 8 = 3x + 1",
    "span": "+ 8",
    "note": "4 × (−2) = −8، مش +8. نفس الغلط اللي في المسألة اللي فاتت، بأرقام مختلفة.",
    "span_start": 3,
    "span_end": 6,
    "line_text": "4x + 8 = 3x + 1"
   },
   "why_not_other_types": [
    {
     "type_id": "order-of-operations",
     "type": "ترتيب العمليات",
     "reason": "مفيش أولوية اتحركت."
    },
    {
     "type_id": "misread-question",
     "type": "قراءة السؤال",
     "reason": "المطلوب x، والطالب حل x."
    },
    {
     "type_id": "unit",
     "type": "خطأ وحدة قياس",
     "reason": "مفيش وحدات."
    }
   ],
   "explain": {
    "simple": {
     "label": "بسيط · جمل قصيرة",
     "text": "4 × (−2) = −8، مش +8. القوس فيه ناقص، فالناتج سالب."
    },
    "medium": {
     "label": "متوسط",
     "text": "زي المسألة اللي فاتت: التوزيع بياخد إشارة اللي جوه القوس. 4(x − 2) = 4x − 8. انت كتبت 4x + 8، والسطرين اللي بعدهم اتبنوا على الإشارة الغلط."
    },
    "full": {
     "label": "كامل",
     "text": "4(x − 2) = 4x − 8. من 4x − 8 = 3x + 1، انقل −8 بإشارة موجبة: 4x − 3x = 1 + 8، وكمّل انت. عندك في السطر التاني 1 − 8، وده ناتج النقل من السطر الغلط. الطريقة صح، الإشارة هي الغلط."
    }
   },
   "clarify": null,
   "clarify_note": "إعادة بنفس النوع: مفيش توضيح، الهدف إنه يعدي المسألة من غير نفس الغلط.",
   "retry": {
    "question": "5(x − 3) = 4x + 2",
    "correct_answer": "x = 17",
    "answer_check": {
     "kind": "equation",
     "variable": "x",
     "value": 17
    },
    "correct_solution": [
     "5(x − 3) = 5x − 15",
     "5x − 15 = 4x + 2",
     "5x − 4x = 2 + 15",
     "x = 17"
    ],
    "wrong_working": [
     "5x + 15 = 4x + 2",
     "5x − 4x = 2 − 15",
     "x = −13"
    ],
    "evidence": {
     "line": 1,
     "quote": "5x + 15 = 4x + 2",
     "span": "+ 15",
     "span_start": 3,
     "span_end": 7,
     "line_text": "5x + 15 = 4x + 2"
    },
    "recap": "نفس الغلط للمرة التالتة معناه إن المشكلة في قاعدة التوزيع نفسها، مش في المسألة. 5 × (−3) = −15.",
    "same_type_id": "sign",
    "question_key": "5(x - 3) = 4x + 2",
    "lines": [
     {
      "n": 1,
      "text": "5x + 15 = 4x + 2",
      "match_key": "5x + 15 = 4x + 2"
     },
     {
      "n": 2,
      "text": "5x − 4x = 2 − 15",
      "match_key": "5x - 4x = 2 - 15"
     },
     {
      "n": 3,
      "text": "x = −13",
      "match_key": "x = -13"
     }
    ]
   },
   "build_edits": [
    "06-retry · المسألة نفسها مش بتتغير. الحل الغلط اللي بيتعرض بعد الإجابة يبقى: 4x + 8 = 3x + 1 ← 4x − 3x = 1 − 8 ← x = −7",
    "06-retry · chip «نفس النوع · خطأ إشارة» يفضل زي ما هو (بقى صح)."
   ],
   "curriculum_note": "نفس مستوى P1.",
   "question_key": "4(x - 2) = 3x + 1",
   "fix_line": "4x − 8 = 3x + 1",
   "fix_line_from": "correct_solution[1]",
   "short_label": "4(x − 2) = 3x + 1"
  },
  {
   "id": "P3",
   "order": 3,
   "used_in": [
    "01-landing (بطاقة 2)",
    "09-teacher (جدول المسائل)"
   ],
   "subject": "جبر · ترتيب العمليات",
   "grade": "أولى إعدادي",
   "unit": "الأولوية بين القسمة والضرب",
   "question": "8 ÷ 2 × (2 + 2)",
   "question_change_from_design": "التصميم مكتوب فيه 8 ÷ 2(2 + 2) من غير علامة ضرب. الصيغة دي ليها قراءتين (16 و 1)، فمش صالحة كمسألة تشخيص. الحل: علامة الضرب صريحة زي فوق، أو قوس صريح 8 ÷ (2 × (2 + 2)) لو المقصود 1.",
   "wrong_working": [
    "8 ÷ 2 × 4",
    "8 ÷ 8 = 1"
   ],
   "lines": [
    {
     "n": 1,
     "text": "8 ÷ 2 × 4",
     "status": "ok",
     "error_type_id": null,
     "note": "الأقواس اتحلت صح، والتعبير اتكتب صح.",
     "match_key": "8 / 2 * 4"
    },
    {
     "n": 2,
     "text": "8 ÷ 8 = 1",
     "status": "introduced-error",
     "error_type_id": "order-of-operations",
     "note": "2 × 4 اتنفذت قبل 8 ÷ 2، والاتنين نفس الدرجة.",
     "match_key": "8 / 8 = 1"
    }
   ],
   "correct_answer": "16",
   "answer_check": {
    "kind": "value",
    "value": 16
   },
   "correct_solution": [
    "8 ÷ 2 × (2 + 2)",
    "8 ÷ 2 × 4",
    "4 × 4",
    "16"
   ],
   "mistake_type_id": "order-of-operations",
   "mistake_type": "ترتيب العمليات",
   "mistake_subtype": "ضرب اتنفذ قبل قسمة من نفس الدرجة",
   "evidence": {
    "line": 2,
    "quote": "8 ÷ 8 = 1",
    "span": "8 ÷ 8",
    "note": "2 × 4 اتنفذت الأول (طلعت 8)، وبعدها القسمة. الصح: 8 ÷ 2 الأول، بعدين × 4.",
    "span_start": 0,
    "span_end": 5,
    "line_text": "8 ÷ 8 = 1"
   },
   "why_not_other_types": [
    {
     "type_id": "sign",
     "type": "خطأ إشارة",
     "reason": "مفيش إشارة اتغيرت ولا قوس اتفك."
    },
    {
     "type_id": "misread-question",
     "type": "قراءة السؤال",
     "reason": "لو الطالب قري 2(2 + 2) كأنها حاجة واحدة، ده قراءة غلط للتعبير — وده بالظبط اللي سؤال التوضيح يفصل فيه."
    },
    {
     "type_id": "unit",
     "type": "خطأ وحدة قياس",
     "reason": "مفيش وحدات."
    }
   ],
   "explain": {
    "simple": {
     "label": "بسيط · جمل قصيرة",
     "text": "القسمة والضرب نفس الدرجة. ابدأ من الشمال: 8 ÷ 2 = 4، بعدين 4 × 4."
    },
    "medium": {
     "label": "متوسط",
     "text": "8 ÷ 2 × 4: الضرب مش أولى من القسمة. انت عملت 2 × 4 الأول، فبقى عندك 8 ÷ 8. الصح: 8 ÷ 2 = 4، وبعدين 4 × 4."
    },
    "full": {
     "label": "كامل",
     "text": "الترتيب: الأقواس، بعدين الضرب والقسمة من الشمال لليمين وبنفس الدرجة، بعدين الجمع والطرح. 8 ÷ 2 × (2 + 2) = 8 ÷ 2 × 4 = 4 × 4. الغلط إن 2 × 4 اتنفذت قبل 8 ÷ 2. لو كان المقصود 8 ÷ (2 × 4) كان لازم القوس يبقى مكتوب في المسألة؛ من غير قوس، القسمة الأول."
    }
   },
   "clarify": {
    "question": "وانت بتقرا المسألة، شفت 2 × (2 + 2) كأنها حاجة واحدة، ولا عملت الضرب الأول قبل القسمة؟",
    "option_1": {
     "text": "شفتها كأنها حاجة واحدة",
     "type": "قراءة السؤال غلط"
    },
    "option_2": {
     "text": "عملت الضرب الأول",
     "type": "ترتيب العمليات"
    },
    "note": "ده المكان الوحيد في المجموعة اللي سؤال التوضيح فيه بيفرّق فعلًا بين نوعين منشورين."
   },
   "clarify_note": "ده المكان الوحيد في المجموعة اللي سؤال التوضيح فيه بيفرّق فعلًا بين نوعين منشورين.",
   "retry": {
    "question": "12 ÷ 3 × (1 + 3)",
    "correct_answer": "16",
    "answer_check": {
     "kind": "value",
     "value": 16
    },
    "correct_solution": [
     "12 ÷ 3 × (1 + 3)",
     "12 ÷ 3 × 4",
     "4 × 4",
     "16"
    ],
    "wrong_working": [
     "12 ÷ 3 × 4",
     "12 ÷ 12 = 1"
    ],
    "evidence": {
     "line": 2,
     "quote": "12 ÷ 12 = 1",
     "span": "12 ÷ 12",
     "span_start": 0,
     "span_end": 7,
     "line_text": "12 ÷ 12 = 1"
    },
    "recap": "نفس التعبير، أرقام مختلفة. القسمة الأول من الشمال، بعدين الضرب.",
    "same_type_id": "order-of-operations",
    "question_key": "12 / 3 * (1 + 3)",
    "lines": [
     {
      "n": 1,
      "text": "12 ÷ 3 × 4",
      "match_key": "12 / 3 * 4"
     },
     {
      "n": 2,
      "text": "12 ÷ 12 = 1",
      "match_key": "12 / 12 = 1"
     }
    ]
   },
   "build_edits": [
    "01-landing بطاقة 2: «8 ÷ 2(2 + 2)» → «8 ÷ 2 × (2 + 2)»",
    "09-teacher الجدول: «8 ÷ 2(2 + 2)» → «8 ÷ 2 × (2 + 2)»",
    "01-landing · meta البطاقة: «الأولوية بين القسمة والضرب» → «الضرب والقسمة نفس الدرجة»",
    "04-clarify · لو الشاشة اتشالت من مسألة الجبر، محتواها يتحول للمسألة دي بالسؤال والاختيارين اللي فوق."
   ],
   "curriculum_note": "ترتيب العمليات: أولى إعدادي، مناسب.",
   "question_key": "8 / 2 * (2 + 2)",
   "fix_line": "4 × 4",
   "fix_line_from": "correct_solution[2]",
   "short_label": "8 ÷ 2 × (2 + 2)"
  },
  {
   "id": "P4",
   "order": 4,
   "used_in": [
    "01-landing (بطاقة 3)",
    "09-teacher (جدول المسائل)"
   ],
   "subject": "علوم · وحدة قياس",
   "grade": "تالتة إعدادي",
   "unit": "السرعة والمسافة · تحويل الوحدة قبل الحساب",
   "question": "قطار سرعته 72 كم/س. إيه المسافة اللي بيقطعها في 30 دقيقة؟",
   "question_change_from_design": null,
   "wrong_working": [
    "72 × 30 = 2160",
    "المسافة = 2160 كم"
   ],
   "lines": [
    {
     "n": 1,
     "text": "72 × 30 = 2160",
     "status": "introduced-error",
     "error_type_id": "unit",
     "note": "الـ 30 دقيقة اتعاملت كأنها 30 ساعة.",
     "match_key": "72 * 30 = 2160"
    },
    {
     "n": 2,
     "text": "المسافة = 2160 كم",
     "status": "consequence",
     "error_type_id": null,
     "note": "الوحدة اتكتبت على نفس الرقم الغلط.",
     "match_key": "المسافة = 2160 كم"
    }
   ],
   "correct_answer": "36 كم",
   "answer_check": {
    "kind": "value",
    "value": 36,
    "unit": "كم"
   },
   "correct_solution": [
    "30 دقيقة = 30 ÷ 60 = 0.5 ساعة",
    "المسافة = السرعة × الزمن = 72 × 0.5",
    "المسافة = 36 كم"
   ],
   "mistake_type_id": "unit",
   "mistake_type": "خطأ وحدة قياس",
   "mistake_subtype": "الزمن بالدقايق اتضرب في سرعة بالساعة",
   "evidence": {
    "line": 1,
    "quote": "72 × 30 = 2160",
    "span": "30",
    "note": "الـ 30 دقايق اتعاملت كأنها 30 ساعة. لازم تتحول لساعات الأول (0.5)، أو السرعة تتحول لكم/دقيقة (1.2).",
    "span_start": 5,
    "span_end": 7,
    "line_text": "72 × 30 = 2160"
   },
   "why_not_other_types": [
    {
     "type_id": "sign",
     "type": "خطأ إشارة",
     "reason": "مفيش إشارات."
    },
    {
     "type_id": "order-of-operations",
     "type": "ترتيب العمليات",
     "reason": "الضرب هو العملية الصح؛ الغلط في الوحدة اللي اتدخلت في الضرب."
    },
    {
     "type_id": "misread-question",
     "type": "قراءة السؤال",
     "reason": "المطلوب المسافة، والطالب حسب المسافة — مش الزمن."
    }
   ],
   "explain": {
    "simple": {
     "label": "بسيط · جمل قصيرة",
     "text": "السرعة بالساعة، والوقت بالدقايق. حوّل الأول: 30 دقيقة = نص ساعة، بعدين اضرب."
    },
    "medium": {
     "label": "متوسط",
     "text": "72 كم/س معناها 72 كم كل ساعة كاملة. الـ 30 دقيقة نص ساعة، فالمسافة نص الـ 72. انت ضربت في 30 على إنها ساعات، فالرقم طلع أكبر بكتير."
    },
    "full": {
     "label": "كامل",
     "text": "قبل أي حساب، الوحدات لازم تتطابق. المسافة = السرعة × الزمن، والزمن لازم يكون بالساعات: 30 ÷ 60 = 0.5 ساعة. أو حوّل السرعة: 72 ÷ 60 = 1.2 كم/دقيقة، واضربها في 30 دقيقة. الاتنين نفس الطريق. وفي الآخر قدّر: 2160 كم في نص ساعة معناه سرعة 4320 كم/س، أسرع من أي طيارة — الرقم نفسه بيقولك إن فيه غلط."
    }
   },
   "clarify": null,
   "clarify_note": "مش محتاج توضيح: الغلط واضح من السطر الأول.",
   "retry": {
    "question": "عربية سرعتها 90 كم/س. إيه المسافة اللي بتقطعها في 20 دقيقة؟",
    "correct_answer": "30 كم",
    "answer_check": {
     "kind": "value",
     "value": 30,
     "unit": "كم"
    },
    "correct_solution": [
     "20 دقيقة = 20 ÷ 60 = 1/3 ساعة",
     "المسافة = 90 × 1/3",
     "المسافة = 30 كم"
    ],
    "wrong_working": [
     "90 × 20 = 1800",
     "المسافة = 1800 كم"
    ],
    "evidence": {
     "line": 1,
     "quote": "90 × 20 = 1800",
     "span": "20",
     "span_start": 5,
     "span_end": 7,
     "line_text": "90 × 20 = 1800"
    },
    "recap": "نفس الغلط: السرعة بالساعة والوقت بالدقايق. حوّل الزمن لساعات الأول.",
    "same_type_id": "unit",
    "question_key": "عربية سرعتها 90 كم/س. إيه المسافة اللي بتقطعها في 20 دقيقة؟",
    "lines": [
     {
      "n": 1,
      "text": "90 × 20 = 1800",
      "match_key": "90 * 20 = 1800"
     },
     {
      "n": 2,
      "text": "المسافة = 1800 كم",
      "match_key": "المسافة = 1800 كم"
     }
    ]
   },
   "build_edits": [
    "01-landing بطاقة 3: السؤال سليم زي ما هو.",
    "09-teacher · المسألة متحطة في فصل «جبر»: يا إما تتحول لصف علوم، يا إما تتشال من جدول الجبر."
   ],
   "curriculum_note": "تحويل وحدات الزمن + المسافة = السرعة × الزمن: مناسب لإعدادي. ملاحظة: التصميم بيصنّفها «علوم» في اللاندينج وبيحطها في فصل «جبر» في شاشة المدرّس.",
   "question_key": "قطار سرعته 72 كم/س. إيه المسافة اللي بيقطعها في 30 دقيقة؟",
   "fix_line": "المسافة = السرعة × الزمن = 72 × 0.5",
   "fix_line_from": "correct_solution[1]",
   "short_label": "72 كم/س في 30 دقيقة"
  },
  {
   "id": "P5",
   "order": 5,
   "used_in": [
    "09-teacher (جدول المسائل) — من غير حل معروض في التصميم"
   ],
   "subject": "جبر",
   "grade": "تالتة إعدادي",
   "unit": "المعادلات من الدرجة الأولى · الضرب في سالب",
   "question": "−2(3 − x) = 8",
   "question_change_from_design": null,
   "wrong_working": [
    "−6 − 2x = 8",
    "−2x = 14",
    "x = −7"
   ],
   "lines": [
    {
     "n": 1,
     "text": "−6 − 2x = 8",
     "status": "introduced-error",
     "error_type_id": "sign",
     "note": "−2 × (−x) = +2x، مش −2x.",
     "match_key": "-6 - 2x = 8"
    },
    {
     "n": 2,
     "text": "−2x = 14",
     "status": "consequence",
     "error_type_id": null,
     "note": "نقل صح لسطر غلط.",
     "match_key": "-2x = 14"
    },
    {
     "n": 3,
     "text": "x = −7",
     "status": "consequence",
     "error_type_id": null,
     "note": "حساب صح لسطر غلط.",
     "match_key": "x = -7"
    }
   ],
   "correct_answer": "x = 7",
   "answer_check": {
    "kind": "equation",
    "variable": "x",
    "value": 7
   },
   "correct_solution": [
    "−2(3 − x) = −6 + 2x",
    "−6 + 2x = 8",
    "2x = 8 + 6",
    "x = 7"
   ],
   "mistake_type_id": "sign",
   "mistake_type": "خطأ إشارة",
   "mistake_subtype": "فك الأقواس · سالب × سالب",
   "evidence": {
    "line": 1,
    "quote": "−6 − 2x = 8",
    "span": "− 2x",
    "note": "−2 × (−x) = +2x. سالب في سالب موجب. الحد التاني لازم يطلع +2x.",
    "span_start": 3,
    "span_end": 7,
    "line_text": "−6 − 2x = 8"
   },
   "why_not_other_types": [
    {
     "type_id": "order-of-operations",
     "type": "ترتيب العمليات",
     "reason": "الضرب اتنفذ في وقته."
    },
    {
     "type_id": "misread-question",
     "type": "قراءة السؤال",
     "reason": "المطلوب x، والطالب حل x."
    },
    {
     "type_id": "unit",
     "type": "خطأ وحدة قياس",
     "reason": "مفيش وحدات."
    }
   ],
   "explain": {
    "simple": {
     "label": "بسيط · جمل قصيرة",
     "text": "سالب في سالب = موجب. −2 × (−x) = +2x، مش −2x."
    },
    "medium": {
     "label": "متوسط",
     "text": "وزّع −2 على الحدين: −2 × 3 = −6، و −2 × (−x) = +2x. فالسطر الأول يبقى −6 + 2x = 8. انت كتبت −6 − 2x، والإشارة دي هي اللي قلبت الناتج."
    },
    "full": {
     "label": "كامل",
     "text": "−2(3 − x) = −6 + 2x. الإشارة الغلط في الحد التاني: ضرب سالب في سالب بيدّي موجب. من −6 + 2x = 8، انقل −6 بإشارة موجبة: 2x = 8 + 6، وكمّل انت. عندك في السطر التاني −2x = 14، وده ناتج النقل من سطر غلط — الطريقة نفسها صح."
    }
   },
   "clarify": null,
   "clarify_note": "مفيش حل معروض في التصميم، فالحل ده مقترح كامل للشاشة.",
   "retry": {
    "question": "−3(2 − x) = 12",
    "correct_answer": "x = 6",
    "answer_check": {
     "kind": "equation",
     "variable": "x",
     "value": 6
    },
    "correct_solution": [
     "−3(2 − x) = −6 + 3x",
     "−6 + 3x = 12",
     "3x = 12 + 6",
     "x = 6"
    ],
    "wrong_working": [
     "−6 − 3x = 12",
     "−3x = 18",
     "x = −6"
    ],
    "evidence": {
     "line": 1,
     "quote": "−6 − 3x = 12",
     "span": "− 3x",
     "span_start": 3,
     "span_end": 7,
     "line_text": "−6 − 3x = 12"
    },
    "recap": "سالب في سالب موجب. −3 × (−x) = +3x، مش −3x.",
    "same_type_id": "sign",
    "question_key": "-3(2 - x) = 12",
    "lines": [
     {
      "n": 1,
      "text": "−6 − 3x = 12",
      "match_key": "-6 - 3x = 12"
     },
     {
      "n": 2,
      "text": "−3x = 18",
      "match_key": "-3x = 18"
     },
     {
      "n": 3,
      "text": "x = −6",
      "match_key": "x = -6"
     }
    ]
   },
   "build_edits": [
    "09-teacher · المسألة موجودة في الجدول من غير حل. الحل الغلط والشرح اللي فوق جاهزين لو الشاشة هتوصل لمسار تشخيص."
   ],
   "curriculum_note": "مناسبة لتالتة إعدادي.",
   "question_key": "-2(3 - x) = 8",
   "fix_line": "−6 + 2x = 8",
   "fix_line_from": "correct_solution[1]",
   "short_label": "−2(3 − x) = 8"
  }
 ],
 "count_fixes": {
  "07-profile": {
   "errors_found": [
    "«توزيع الأنواع · 5 مسائل»: الشرائط 3 + 1 + 0 + 0 = 4، مش 5. المسألة اللي مفيهاش غلط مش موجودة في الشرائط.",
    "«أول 3 مسائل: 3 أخطاء إشارة» بيناقض الرسمة اللي بتقول إن المسألة 2 مفيهاش غلط.",
    "«آخر مسألتين: واحد صح، وواحد إشارة» بيناقض نفس البانل اللي فوقه (المسألة 4 = ترتيب عمليات، المسألة 5 = خطأ إشارة).",
    "الرسمة: الخمس أعمدة كلهم height:100%، فمفيش بيانات ظاهرة، الفرق باللون بس."
   ],
   "fix": [
    "زوّد سطر «مفيش غلط — 1» في توزيع الأنواع، فيبقى 3 + 1 + 0 + 0 + 1 = 5.",
    "«أول 3 مسائل»: خطأين إشارة (1 و 3).",
    "«آخر مسلتين»: واحد ترتيب عمليات (4)، وواحد خطأ إشارة (5).",
    "خلي ارتفاع الأعمدة نسبي، أو اكتب إنها زخرفة مش مقياس."
   ]
  },
  "08-export": {
   "errors_found": [
    "نفس مشكلة الشرائط: 3 + 1 + 0 + 0 = 4، والورقة مكتوب عليها «5 مسائل»."
   ],
   "fix": [
    "زوّد سطر «مفيش غلط — 1»."
   ]
  },
  "09-teacher": {
   "errors_found": [
    "العنوان «آخر 5 مسائل» والجدول فيه 4 صفوف."
   ],
   "fix": [
    "غيّر العنوان لـ «آخر 4 مسائل»، أو زوّد صف خامس. النسب (38 + 28 + 20 + 14 = 100%) سليمة ومتوافقة مع 50 خطأ من 60 مسألة."
   ]
  }
 },
 "teacherDemo": {
  "class_code": "TZ-4821",
  "grade": "جبر",
  "problems_count": 60,
  "errors_count": 50,
  "students": 12,
  "distribution": [
   [
    "order-of-operations",
    38
   ],
   [
    "sign",
    28
   ],
   [
    "misread-question",
    20
   ],
   [
    "unit",
    14
   ]
  ],
  "top_type": "order-of-operations",
  "table": [
   [
    "P3",
    9
   ],
   [
    "P1",
    7
   ],
   [
    "P5",
    5
   ],
   [
    "P4",
    4
   ]
  ]
 }
};
