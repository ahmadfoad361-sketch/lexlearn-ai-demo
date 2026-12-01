export function demoScore(questions,answers){
 if(!Array.isArray(questions)||questions.length!==6||!Array.isArray(answers)||answers.length!==questions.length)throw Error("diagnostic_incomplete");
 let scores={recall:0,understanding:0},counts={recall:0,understanding:0};
 questions.forEach((q,i)=>{if(!Object.hasOwn(counts,q.skill)||!Number.isInteger(answers[i])||answers[i]<0||answers[i]>=q.options.length)throw Error("invalid_answer");counts[q.skill]++;if(answers[i]===q.correct)scores[q.skill]++;});
 if(counts.recall!==3||counts.understanding!==3)throw Error("unbalanced_diagnostic");
 for(const k of Object.keys(scores))scores[k]=Math.round(scores[k]/counts[k]*100);
 const weak=scores.recall===scores.understanding?"balanced":scores.recall<scores.understanding?"recall":"understanding";
 return {scores,weak};
}

export function demoPlan(weak,bank){
 if(!["recall","understanding","balanced"].includes(weak))throw Error("invalid_priority");
 const order=weak==="recall"?["understanding","recall","understanding","recall"]:weak==="understanding"?["recall","understanding","recall","understanding"]:["recall","understanding","recall","understanding"];
 const queues={recall:bank.filter(q=>q.skill==="recall"),understanding:bank.filter(q=>q.skill==="understanding")};
 return order.map(s=>{const q=queues[s].shift();if(!q)throw Error("practice_missing");return q;});
}

export function countryRoute(country){
 if(country==="qa")return "legacy_qatar";
 if(country==="kw")return "kuwait_local_preview";
 throw Error("country_selection_required");
}

export const asQuestions = (rows,lang)=>rows.map(([skill,ar,en,oa,oe,correct,fa,fe])=>({skill,prompt:lang==="ar"?ar:en,options:lang==="ar"?oa:oe,correct,feedback:lang==="ar"?fa:fe}))
export const bank={
  "study": {
    "ar": "القاعدة القانونية عامة ومجردة: تخاطب الأشخاص بصفاتهم، والوقائع بأوصافها. القاعدة الآمرة لا يجوز الاتفاق على مخالفتها، أما المكملة فتطبق عند عدم وجود اتفاق صحيح يخالفها. العرف يقوم على اعتياد سلوك والاعتقاد بإلزامه قانونًا.",
    "en": "A legal rule is general and abstract: it addresses people by their qualities and events by their characteristics. A mandatory rule cannot be contracted out of; a supplementary rule applies in the absence of a valid contrary agreement. Custom requires established practice and a belief in its legal obligatoriness."
  },
  "diagnostic": [
    [
      "recall",
      "ما المقصود بتجريد القاعدة القانونية؟",
      "What does abstraction of a legal rule mean?",
      [
        "تحديد شخص باسمه",
        "مخاطبة الأشخاص بصفاتهم والوقائع بأوصافها",
        "تطبيق القاعدة بلا شروط"
      ],
      [
        "Naming a particular person",
        "Addressing people by qualities and events by characteristics",
        "Applying a rule without conditions"
      ],
      1,
      "التجريد يتعلق بالصفات والأوصاف، لا بالأسماء.",
      "Abstraction concerns qualities and characteristics, not names."
    ],
    [
      "recall",
      "متى تطبق القاعدة المكملة؟",
      "When does a supplementary rule apply?",
      [
        "عند غياب اتفاق صحيح مخالف",
        "عند وجود اتفاق صحيح يستبعدها دائمًا",
        "لا تطبق مطلقًا"
      ],
      [
        "In the absence of a valid contrary agreement",
        "Always despite a valid exclusion agreement",
        "Never"
      ],
      0,
      "القاعدة المكملة ملزمة عند غياب اتفاق صحيح يخالفها.",
      "A supplementary rule binds when no valid contrary agreement exists."
    ],
    [
      "recall",
      "ما الركنان اللازمان للعرف القانوني؟",
      "What are the two elements of legal custom?",
      [
        "اعتياد السلوك وحده",
        "النشر والتوقيع",
        "اعتياد السلوك والاعتقاد بإلزامه قانونًا"
      ],
      [
        "Practice alone",
        "Publication and signature",
        "Established practice and belief in legal obligatoriness"
      ],
      2,
      "العرف يجمع الركنين المادي والمعنوي.",
      "Custom has material and psychological elements."
    ],
    [
      "understanding",
      "قاعدة تخاطب كل من يمارس مهنة معينة. هل فقدت عموميتها؟",
      "A rule addresses everyone in a particular profession. Has it lost its generality?",
      [
        "نعم لأنها لا تشمل كل السكان",
        "لا لأنها تخاطب فئة بالصفة",
        "نعم لأن المهنة محددة"
      ],
      [
        "Yes, because not everyone is covered",
        "No, because it addresses a class by qualification",
        "Yes, because the profession is specified"
      ],
      1,
      "العمومية لا تعني شمول جميع السكان.",
      "Generality does not mean covering every resident."
    ],
    [
      "understanding",
      "ينص حكم افتراضي على جواز الاتفاق على خلافه. سكت الطرفان. ماذا يحدث؟",
      "A hypothetical rule permits contrary agreement. The parties remain silent. What happens?",
      [
        "لا يطبق أي حكم",
        "يتحول الحكم إلى قاعدة آمرة",
        "يطبق الحكم المكمل"
      ],
      [
        "No rule applies",
        "The rule becomes mandatory",
        "The supplementary rule applies"
      ],
      2,
      "سكوت الطرفين يؤدي إلى تطبيق الحكم المكمل.",
      "Silence triggers the supplementary rule."
    ],
    [
      "understanding",
      "اعتاد أفراد تبادل هدايا مجاملة دون اعتبارها واجبة قانونًا. هل يكفي لقيام عرف قانوني؟",
      "People exchange gifts as a courtesy without considering them legally obligatory. Is this sufficient for legal custom?",
      [
        "لا، يغيب الاعتقاد بالإلزام",
        "نعم، كل عادة عرف قانوني",
        "نعم، لأن الهدية ذات قيمة"
      ],
      [
        "No, belief in legal obligatoriness is absent",
        "Yes, every habit is legal custom",
        "Yes, because a gift has value"
      ],
      0,
      "الاعتياد وحده لا يكفي.",
      "Practice alone is insufficient."
    ]
  ],
  "practice": [
    [
      "recall",
      "أكمل الخريطة: العرف = اعتياد + ...",
      "Complete the map: custom = practice + ...",
      [
        "اتفاق مكتوب",
        "اعتقاد بالإلزام القانوني",
        "قيمة مالية"
      ],
      [
        "Written agreement",
        "Belief in legal obligatoriness",
        "Financial value"
      ],
      1,
      "اربط مفهوم العرف بشرطيه المتلازمين.",
      "Connect custom with its two required elements."
    ],
    [
      "understanding",
      "تخاطب قاعدة كل من تتوافر فيه شروط محددة ولو تحقق الشرط في شخص واحد الآن. هل تتعلق القاعدة بشخص معين بذاته؟",
      "A rule addresses anyone meeting defined conditions, even if only one person currently meets them. Is it individualized?",
      [
        "لا، العبرة بالصفة والشرط",
        "نعم، العبرة بالعدد الحالي",
        "نعم، لا يمكن أن تتغير الفئة"
      ],
      [
        "No, the condition and quality matter",
        "Yes, current headcount determines it",
        "Yes, the class cannot change"
      ],
      0,
      "استخدم فهم العمومية لتثبيت مصطلح التجريد.",
      "Use your understanding of generality to reinforce abstraction."
    ],
    [
      "recall",
      "ما العبارة التي تميز القاعدة الآمرة؟",
      "Which phrase characterizes a mandatory rule?",
      [
        "تطبق فقط عند السكوت",
        "يجوز استبعادها باتفاق صحيح",
        "لا يجوز الاتفاق على مخالفتها"
      ],
      [
        "Applies only in silence",
        "May be excluded by valid agreement",
        "Cannot be contracted out of"
      ],
      2,
      "استرجع الفرق بين الآمرة والمكملة.",
      "Recall the distinction between mandatory and supplementary rules."
    ],
    [
      "understanding",
      "اتفق طرفان على خلاف قاعدة افتراضية آمرة. هل يكفي رضاهما لجعل المخالفة جائزة؟",
      "Parties agree against a hypothetical mandatory rule. Does consent alone make the departure permissible?",
      [
        "نعم، دائمًا",
        "لا، الرضا لا يزيل صفة الإلزام الآمر",
        "نعم، إذا كان الاتفاق شفهيًا"
      ],
      [
        "Yes, always",
        "No, consent does not remove mandatory force",
        "Yes, if oral"
      ],
      1,
      "طبّق المصطلح المحفوظ على واقعة مختلفة.",
      "Apply the recalled distinction to a new case."
    ]
  ]
};
