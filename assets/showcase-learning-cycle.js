(function (root) {
"use strict";

// A short, source-grounded learning cycle. This is educational feedback,
// not certified essay grading or a delayed-memory measurement.
function pick(ar, a, b) { return ar ? a : b; }
function esc(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, function(c) {
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
  });
}
function plan(weak, lang) {
  var ar = lang !== "en", mode = ["recall","understanding","foundation"].indexOf(weak)>=0 ? weak : "balanced";
  var recall = {
    type:"free",
    title:pick(ar,"ابدأ بما تتذكره","Begin with what you recall"),
    prompt:pick(ar,"من ذاكرتك، اكتب متى تبدأ شخصية الإنسان ومتى تنتهي، وما شرط حقوق الحمل المذكورة في المادتين 39 و40.","Without looking back, state when legal personality begins and ends, and the condition attached to the stated prenatal rights."),
    comparison:pick(ar,"تبدأ شخصية الإنسان بتمام ولادته حيًا وتنتهي بموته. وللحمل المستكن حقوق لا يحتاج سببها إلى قبول، بشرط تمام ولادته حيًا.","Legal personality begins with complete live birth and ends at death. The stated prenatal rights, whose causes do not require acceptance, depend on complete live birth."),
    lesson:pick(ar,"قارن العناصر الثلاثة بمعناها، لا بمجرد تشابه الألفاظ.","Compare the three legal elements by meaning, not merely matching words.")
  };
  var meaning = {
    type:"choice",
    title:pick(ar,"من القاعدة إلى المعنى","From the rule to its meaning"),
    prompt:pick(ar,"لماذا لا يعني إمكان ثبوت حقوق معينة للحمل أن الشخصية القانونية تبدأ قبل الولادة؟","Why do certain prenatal rights not mean that legal personality begins before birth?"),
    options: ar ? [
      "لأن بدء الشخصية مرتبط بالولادة حية، أما حقوق الحمل المذكورة فمشروطة بتمام الولادة حية.",
      "لأن جميع حقوق الحمل تثبت دون أي شروط.",
      "لأن الشخصية القانونية تبدأ بمجرد الحمل."
    ] : [
      "Because personality begins at live birth, while the stated prenatal rights are conditional on live birth.",
      "Because all prenatal rights vest without conditions.",
      "Because legal personality begins at conception."
    ],
    correct:0,
    feedback:pick(ar,"التمييز الأساسي بين بدء الشخصية وبين حقوق محددة مشروطة بالولادة حية؛ فلا نخلط بين المركزين.","Distinguish the start of legal personality from particular conditional prenatal rights.")
  };
  var memoryCues = {
    type:"free",
    title:pick(ar,"حوّل المعنى إلى مفاتيح ذاكرة","Turn meaning into retrieval cues"),
    prompt:pick(ar,"من فهمك للقاعدة، اختر كلمتين أو ثلاث كلمات مفتاحية من عندك. أمام كل واحدة اشرح أي شرط أو أثر قانوني ستذكّرك به.","From your understanding, create two or three retrieval cues of your own. Explain which condition or legal effect each cue should help you remember."),
    comparison:pick(ar,"مثال توضيحي، وليس كلمات إلزامية: «ولادة حية ← بدء الشخصية»؛ «الموت ← نهاية الشخصية»؛ «الحمل ← حقوق محددة مشروطة بولادته حيًا».","Illustrative cues, not required wording: 'Live birth → personality begins'; 'Death → personality ends'; 'Unborn child → certain rights conditional on live birth'."),
    lesson:pick(ar,"المفتاح مفيد عندما يربط اللفظ بعلاقته القانونية الصحيحة، لا عندما يكون مجرد كلمة محفوظة.","A cue is useful when it links wording to the correct legal relationship, not simply to an isolated word.")
  };
  var explain = {
    type:"free",
    title:pick(ar,"لماذا نحتاج إلى هذا الشرط؟","Why does this condition matter?"),
    prompt:pick(ar,"اشرح بأسلوبك: إذا نشأ سبب حق للحمل لا يحتاج إلى قبول، فما أهمية شرط الولادة حية في تقرير ثبوت هذا الحق؟","In your own words: if the cause of a prenatal right does not require acceptance, why does live birth still matter for that right?"),
    comparison:pick(ar,"عدم احتياج سبب الحق إلى قبول لا يلغي الشرط الآخر الذي نص عليه القانون: تمام الولادة حية. إذا تخلف هذا الشرط، فلا يثبت الحق المذكور استنادًا إلى هذا الحكم.","The fact that a right's cause requires no acceptance does not remove the separate statutory condition of complete live birth. Without that condition, the specified right does not vest under this rule."),
    lesson:pick(ar,"اربط في شرحك بين شرط الولادة حيًا وثبوت الحق. يمكنك التعبير عن الفكرة بكلماتك.","Connect the live-birth condition to the right in your explanation. Use your own words.")
  };
  var capacity = {
    type:"choice",
    title:pick(ar,"استثمر فهمك قبل الاسترجاع","Use understanding before recall"),
    prompt:pick(ar,"ولد طفل حيًا، فهل ثبوت شخصيته القانونية يعني أنه أصبح كامل أهلية الأداء فورًا؟","A child is born alive. Does having legal personality mean the child immediately has full capacity to act?"),
    options:ar ? [
      "لا؛ بداية الشخصية تختلف عن كمال أهلية الأداء.",
      "نعم؛ لأن الولادة الحية تمنح كامل أهلية الأداء فورًا.",
      "لا؛ لأن الشخصية لا تثبت للإنسان إلا عند بلوغ سن الرشد."
    ] : [
      "No. Legal personality and full capacity to act are distinct.",
      "Yes. Live birth immediately confers full capacity to act.",
      "No. Legal personality begins only at adulthood."
    ],
    correct:0,
    feedback:pick(ar,"أنت تستخدم معنى القاعدة للتمييز بين مفاهيم متقاربة قبل بناء مفاتيح لاسترجاعها.","You use the meaning to distinguish related legal concepts before building cues for later recall.")
  };
  var reconstruct = {
    type:"free",
    title:pick(ar,"أعد بناء القاعدة من دون النص","Rebuild the rule without the text"),
    prompt:pick(ar,"أخفينا القاعدة والمثال. استخدم المفاتيح التي كتبتها لتعيد صياغة بداية الشخصية ونهايتها وشرط الحقوق المذكورة للحمل.","The rule and example are hidden. Use your own cues to reconstruct the start and end of personality and the condition attached to the stated prenatal rights."),
    comparison:recall.comparison,
    lesson:pick(ar,"قارن إجابتك بالنموذج: ما الذي تذكرته؟ وما العنصر الذي تحتاج إلى إضافته؟ هذا تدريب ذاتي دون درجة آلية.","Compare your answer with the reference: what did you recall, and what could you add? This is self-practice without an automated score.")
  };
  var transfer = {
    type:"choice",
    title:pick(ar,"جرّب القاعدة على واقعة جديدة","Apply the rule to a new case"),
    prompt:pick(ar,"وُلِد طفل حيًا ثم توفي بعد مدة قصيرة. قال شخص: «لم تكن له شخصية قانونية لأنه توفي صغيرًا». ما الرد الصحيح؟","A child was born alive but died shortly afterward. Someone argues that the child never had legal personality because of the early death. Which answer is correct?"),
    options:ar ? [
      "كانت له شخصية منذ الولادة الحية، وانتهت بموته.",
      "لا تثبت الشخصية إلا إذا استمر حيًا حتى سن الرشد.",
      "الشخصية تبدأ عند الوفاة ثم تنتهي عند بلوغ الرشد."
    ] : [
      "Personality began at live birth and ended at death.",
      "Personality does not begin unless the child survives to adulthood.",
      "Personality begins at death and ends at adulthood."
    ],
    correct:0,
    feedback:pick(ar,"تغيّر الوقائع لا يغيّر شرط بدء الشخصية: الولادة حية. الوفاة حدث مستقل ينهي الشخصية بعد قيامها.","Changing the facts does not change the live-birth condition. Death independently ends personality after it has begun.")
  };
  var noBirth = {
    type:"choice",
    title:pick(ar,"اختبر أثر تغيير شرط واحد","Test the effect of one changed condition"),
    prompt:pick(ar,"وُجد سبب لحق الحمل لا يحتاج إلى قبول، لكن لم تتم الولادة حية. هل يكفي نشوء السبب لثبوت هذا الحق وفق المادة 40؟","A prenatal right's cause required no acceptance, but live birth did not occur. Is the cause alone sufficient for the right under Article 40?"),
    options:ar ? [
      "لا؛ لم يتحقق شرط تمام الولادة حية.",
      "نعم؛ لأن عدم اشتراط القبول يلغي شرط الولادة.",
      "نعم؛ لأن الشخصية القانونية تبدأ من وقت الحمل."
    ] : [
      "No. The live-birth condition was not met.",
      "Yes. The absence of an acceptance requirement removes the live-birth condition.",
      "Yes. Personality begins at conception."
    ],
    correct:0,
    feedback:pick(ar,"لاحظ ما تغيّر في الواقعة، ثم اربطه بالشرط المطلوب في النص.","Notice what changed in the facts, then connect it to the condition in the rule.")
  };
  var worked = {
    type:"choice",
    title:pick(ar,"ابدأ بمثال قانوني محلول","Begin with a worked legal example"),
    prompt:pick(ar,"مثال محلول: وُلد طفل حيًا ثم توفي بعد ساعة؛ بدأت شخصيته القانونية بالولادة الحية وانتهت بالوفاة. ما الذي يفسر النتيجة؟","Worked example: A child was born alive and died an hour later. Legal personality began at live birth and ended at death. What explains this?"),
    options:ar ? [
      "بدء الشخصية وانتهاؤها يرتبطان بواقعتين مختلفتين: الولادة حية والوفاة.",
      "لا تبدأ الشخصية إلا إذا عاش الطفل سنوات طويلة.",
      "تبدأ الشخصية عند الوفاة."
    ] : [
      "Beginning and ending legal personality depend on different events: live birth and death.",
      "Personality requires survival for many years.",
      "Personality begins on death."
    ],
    correct:0,
    feedback:pick(ar,"نلاحظ الشرط أولًا، ثم نربطه بالأثر القانوني. هذه خطوة دعم تدريبي، وليست دليلًا على الإتقان.","Identify the condition, then its legal consequence. This is guided instruction, not proof of mastery.")
  };

 // Explanations identify the selected misconception, with statutory references.
 meaning.wrongExplanations=ar?[
  '',
  'المادة 40 تتناول حقوقًا محددة للحمل مشروطة بالولادة الحية، ولا تجعل كل الحقوق ثابتة بلا شرط.',
  'المادة 39 تحدد بداية الشخصية القانونية بالولادة الحية لا بمجرد الحمل.'
 ]:[
  '',
  'Article 40 recognizes specific prenatal rights conditional on live birth, not every right without conditions.',
  'Article 39 begins legal personality at live birth, not at conception.'
 ];
 capacity.wrongExplanations=ar?[
  '',
  'المادة 39 تثبت الشخصية بالولادة الحية؛ أما المادة 49 فتشترط لتمام أهلية الأداء بلوغ 18 سنة كاملة وعدم استمرار ولاية أو وصاية أو حجر.',
  'المادة 39 تثبت الشخصية منذ الولادة حية، فلا تنتظر سن الرشد. أهلية الأداء أمر منفصل تحكمه المواد 49–51.'
 ]:[
  '',
  'Article 39 establishes personality at live birth. Article 49 separately requires majority (18 full years) and no continuing legal restriction for full capacity to act.',
  'Article 39 establishes personality at live birth, not adulthood. Capacity to act is governed separately by Articles 49–51.'
 ];
 transfer.wrongExplanations=ar?[
  '',
  'المادة 39: الولادة الحية تكفي لبدء الشخصية، ولا يشترط استمرار الحياة حتى سن الرشد.',
  'المادة 39: تبدأ الشخصية بالولادة الحية وتنتهي بالوفاة، وليس العكس.'
 ]:[
  '',
  'Article 39: personality begins at live birth; surviving to adulthood is not required.',
  'Article 39: personality begins at live birth and ends at death, not the reverse.'
 ];
 noBirth.wrongExplanations=ar?[
  '',
  'المادة 40: عدم اشتراط القبول في سبب الحق لا يسقط شرط تمام الولادة حية.',
  'المادتان 39 و40: الحمل ليس بدءًا للشخصية، والحق المحدد يظل مشروطًا بالولادة الحية.'
 ]:[
  '',
  'Article 40: no acceptance requirement does not remove the live-birth condition.',
  'Articles 39–40: conception does not begin personality, and the stated right depends on live birth.'
 ];
 worked.wrongExplanations=ar?[
  '',
  'المادة 39 لا تشترط حياة طويلة؛ تبدأ الشخصية بالولادة الحية وتنتهي بالوفاة.',
  'المادة 39 تجعل الوفاة نهاية الشخصية لا بدايتها.'
 ]:[
  '',
  'Article 39 does not require long survival; personality begins at live birth and ends at death.',
  'Article 39 makes death the end of personality, not its beginning.'
 ];
  if(mode === "foundation") return [worked,capacity,reconstruct,noBirth];
  if(mode === "recall") return [capacity,memoryCues,reconstruct,transfer];
  if(mode === "understanding") return [recall,meaning,explain,noBirth];
  return [recall,meaning,memoryCues,transfer];
}
function run(options) {
  options = options || {};
  if(typeof options.stage !== "function" || typeof options.goBack !== "function") return false;
  var ar = options.lang !== "en";
  var flowArrow = pick(ar,"←","→");
  var weak = ["recall","understanding","foundation"].indexOf(options.weak)>=0 ? options.weak : "balanced";
  var tasks = options.tasks || plan(weak,options.lang), pos = 0, choiceScores = [];
  if(!Array.isArray(tasks)||tasks.length!==4||tasks.some(function(t){return !t||!["choice","free"].includes(t.type)||(t.type==="choice"&&(!Array.isArray(t.options)||t.options.length!==3||!Number.isInteger(t.correct)||t.correct<0||t.correct>2));}))return false;
  var completionKey=options.country==="kw"?"lexlearn-showcase-first-session-kw-v2":"lexlearn-showcase-first-session-v1";
  var attemptId=typeof options.attemptId==="string"?options.attemptId:"";
  var previousAnswer=typeof options.previousAnswer==="string"?options.previousAnswer:"";
  var description = weak === "recall" ?
    pick(ar,"ظهر الفهم أقوى من الاسترجاع في هذه المحاولة؛ سنبدأ من المعنى لنُثبّت عناصر القاعدة في الذاكرة.","Understanding appeared stronger than recall in this attempt; use meaning to strengthen recall.") :
    weak === "understanding" ?
    pick(ar,"ظهر الاسترجاع أقوى من الفهم في هذه المحاولة؛ سنستخدم القاعدة التي تتذكرها لتفسير الشروط وتطبيقها.","Recall appeared stronger than understanding in this attempt; use the recalled rule to explain and apply it.") :
    weak === "foundation" ?
    pick(ar,"سنبدأ بمثال محلول، ثم نتدرّب خطوة خطوة على الفهم والتذكّر. هذه المحاولة القصيرة مجرد نقطة بداية.","Begin with a worked example, then build understanding and recall step by step. This short attempt is only a starting point.") :
    pick(ar,"سنجرّب مسارًا يجمع التذكّر والشرح والتطبيق حتى تتضح الخطوة الأنسب لك.","Try a balanced mix of recall, explanation and application to explore your next useful step.");
  function stage(html) {
    options.stage(100,'<div class="learningCycle">'+html+'</div>');
  }
  function backButton() {
    return '<button type="button" class="btn secondary" id="cycleBack">'+pick(ar,"العودة للنتيجة","Back to results")+'</button>';
  }
  function wireBack() {
    var el=document.getElementById("cycleBack");
    if(el) el.onclick=options.goBack;
  }
  function intro() {
    // A repeated practice cycle must not count as a completed preview handoff.
    try { root.sessionStorage.removeItem(completionKey); } catch (_) {}
    stage('<span class="demoEyebrow">'+pick(ar,"بعد التشخيص · تطبيق عملي","After diagnosis · guided practice")+'</span>'+
      '<h2>'+pick(ar,"استخدم قوتك لتطوّر ما تحتاجه","Use your strength to build your next skill")+'</h2>'+
      '<p class="cycleLead">'+esc(description)+'</p>'+
      '<div class="cyclePath"><span>'+pick(ar,"تشخيص","Diagnosis")+'</span><span aria-hidden="true">'+flowArrow+'</span><span>'+pick(ar,"تدريب مخصص","Targeted practice")+'</span><span aria-hidden="true">'+flowArrow+'</span><span>'+pick(ar,"واقعة جديدة","New case")+'</span></div>'+
      '<p class="cycleSmall">'+pick(ar,"أربع مهام قصيرة. تظهر الإجابة المرجعية بعد محاولتك. الكتابة الحرة تُقارن ذاتيًا ولا تُصحَّح آليًا هنا؛ هذه معاينة تعليمية لا اختبار إتقان.","Four short activities with reference feedback. Free text is for self-comparison, not automatic essay grading; this illustrates the learning path.")+'</p>'+
      '<div class="demoActions"><button type="button" class="btn primary" id="cycleStart">'+pick(ar,"ابدأ التدريب المخصص","Start targeted practice")+'</button>'+backButton()+'</div>');
    document.getElementById("cycleStart").onclick=render;
    wireBack();
  }
  function render() {
    if(pos>=tasks.length){finish();return;}
    var task=tasks[pos], free=task.type==="free";
    var progress='<div class="cycleProgress"><span>'+pick(ar,"التدريب","Practice")+' '+(pos+1)+' / '+tasks.length+'</span><div class="cycleMeter"><i style="width:'+((pos+1)*100/tasks.length)+'%"></i></div></div>';
    var question=free ?
      '<textarea class="freeInput cycleInput" id="cycleAnswer" autocomplete="off" name="fresh-cycle-'+esc(attemptId)+'-'+pos+'" maxlength="1600" aria-label="'+pick(ar,"إجابتك التدريبية","Your practice answer")+'" placeholder="'+pick(ar,"اكتب بطريقتك؛ لا يلزم حفظ الصياغة حرفيًا.","Write in your own words; exact wording is not required.")+'"></textarea><p class="cycleHint">'+pick(ar,"لن تُحسب هذه الكتابة ضمن درجتك السابقة.","This text does not change your earlier score.")+'</p><button type="button" class="btn primary" id="cycleCompare">'+pick(ar,"اعرض النموذج للمقارنة الذاتية","Show reference for self-comparison")+'</button>' :
      '<div class="choices cycleChoices">'+[2,0,1].map(function(index){return '<button type="button" class="choice" data-cycle-choice="'+index+'">'+esc(task.options[index])+'</button>';}).join("")+'</div>';
    stage(progress+'<h2>'+esc(task.title)+'</h2><p class="cycleLead">'+esc(task.prompt)+'</p>'+question+
      '<div id="cycleFeedback" class="cycleFeedback" aria-live="polite"></div>'+
      '<div class="demoActions">'+backButton()+'</div>');
    wireBack();
    if(free){
      // Clear before each retrieval exercise; diagnostic text is never prefilled.
      document.getElementById("cycleAnswer").value="";
      document.getElementById("cycleCompare").onclick=function(){
        var field=document.getElementById("cycleAnswer"),value=field.value.trim();
        if(!value){document.getElementById("cycleFeedback").textContent=pick(ar,"اكتب محاولتك أولًا، حتى لو كانت غير مكتملة.","Write an attempt first, even if incomplete.");field.focus();return;}
        field.disabled=true;this.disabled=true;
        feedback('<span class="cycleLabel">'+pick(ar,"نموذج للمقارنة الذاتية","Reference for self-comparison")+'</span><p>'+esc(task.comparison)+'</p><small>'+esc(task.lesson)+'</small><small>'+pick(ar,"هذه مقارنة ذاتية؛ لم يُمنح نصك درجة آلية.","This is self-comparison; your text has not received an automated score.")+'</small>'+
         (previousAnswer?'<details class="cyclePreviousAnswer"><summary>'+pick(ar,"راجع إجابتك السابقة في التشخيص","Review your earlier diagnostic answer")+'</summary><p>'+esc(previousAnswer)+'</p></details>':''),true);
      };
    } else {
      document.querySelectorAll("[data-cycle-choice]").forEach(function(btn){
        btn.onclick=function(){
          var selected=Number(this.getAttribute("data-cycle-choice")),correct=selected===task.correct;
          choiceScores.push(correct);
          document.querySelectorAll("[data-cycle-choice]").forEach(function(b){
            b.disabled=true;
            if(Number(b.getAttribute("data-cycle-choice"))===task.correct)b.classList.add("good");
          });
          if(!correct)this.classList.add("bad");
          var detail=correct?'<p>'+esc(task.feedback)+'</p>':
            '<p><b>'+pick(ar,"اختيارك: ","Your choice: ")+'</b>'+esc(task.options[selected])+'</p>'+
            '<p><b>'+pick(ar,"الإجابة الصحيحة: ","Correct choice: ")+'</b>'+esc(task.options[task.correct])+'</p>'+
            '<p><b>'+pick(ar,"السبب القانوني: ","Legal reason: ")+'</b>'+esc((task.wrongExplanations||[])[selected]||task.feedback)+'</p>';
           feedback('<span class="cycleLabel">'+(correct?pick(ar,"إجابة صحيحة","Correct answer"):pick(ar,"مراجعة الإجابة","Answer review"))+'</span>'+detail,correct);
        };
      });
    }
  }
  function feedback(content,good) {
    document.getElementById("cycleFeedback").innerHTML='<div class="cycleNote '+(good?"cycleNoteOk":"cycleNoteReview")+'">'+content+'</div><button type="button" class="btn primary" id="cycleNext">'+(pos===tasks.length-1?pick(ar,"عرض خلاصة التدريب","View practice summary"):pick(ar,"المهمة التالية","Next activity"))+'</button>';
    document.getElementById("cycleNext").onclick=function(){pos++;render();};
  }
  function finish() {
    var correct=choiceScores.filter(Boolean).length;
    // One-tab, non-credentialed preview entry. Never write a certified diagnostic
    // or university score into the student's permanent profile.
    try { root.sessionStorage.setItem(completionKey,
      JSON.stringify({completed:true,attemptId:attemptId,at:Date.now(),lang:options.lang==="en"?"en":"ar"})); } catch (_) {}
    stage('<span class="demoEyebrow">'+pick(ar,"اكتملت دورة التدريب","Practice cycle complete")+'</span>'+
      '<div class="cycleFinishIcon" aria-hidden="true">✓</div>'+
      '<h2>'+pick(ar,"من التشخيص إلى تدريب موجّه","From diagnosis to targeted practice")+'</h2>'+
      '<p class="cycleLead">'+pick(ar,"استخدمت معلومة أو مهارة أظهرتها محاولتك لتتدرّب على مهارة أخرى، ثم واجهت سؤالًا بواقعة مختلفة.","You used an observed strength to practise another skill, then addressed a changed fact pattern.")+'</p>'+
      '<div class="cycleSummary"><div><b>'+tasks.length+'</b><span>'+pick(ar,"خطوات تدريبية","Practice steps")+'</span></div><div><b>'+correct+' / '+choiceScores.length+'</b><span>'+pick(ar,"أسئلة اختيار صحيحة أثناء التدريب","Correct multiple-choice checks")+'</span></div></div>'+
      '<p class="cycleSmall">'+(options.country==="kw"?pick(ar,"الكتابة الحرة كانت للمقارنة الذاتية ولم تدخل في العدد. تابع من حساب الطالب بعد إسناد المقرر؛ نتائج الديمو لا تُضاف إلى حسابك ولا تُعد درجات جامعية.","Free-text comparisons were not scored. Continue in your student account after course assignment; demo results do not enter your account or count as university marks."):pick(ar,"الكتابة الحرة كانت للمقارنة الذاتية ولم تدخل في العدد. يمكنك الآن معاينة الجلسة الأولى. نتائج الديمو تدريبية، ولا تُضاف إلى حساب الطالب أو تُعد درجات جامعية معتمدة.","Free-text comparisons were not scored. Preview the first session next. Demo results are for practice; they do not enter student accounts or count as certified university marks."))+'</p>'+
      '<div class="demoActions cycleCompleteActions"><a class="btn primary" id="cycleFirstStage" href="'+esc(options.nextHref||(ar?"showcase-level1.html":"showcase-level1-en.html"))+'">'+esc(options.nextLabel||pick(ar,"ابدأ معاينة المرحلة الأولى","Preview stage one"))+'</a>'+
      '<button type="button" class="btn secondary" id="cycleAgain">'+pick(ar,"أعد دورة التدريب","Repeat practice")+'</button>'+backButton()+'</div>');
    document.getElementById("cycleAgain").onclick=function(){pos=0;choiceScores=[];intro();};
    wireBack();
  }
  intro();
  return true;
}
function recommend(recall,understanding){
  // Tentative task indicators, not a psychometric diagnosis or a validated cutoff.
  if(recall==null||understanding==null)return "balanced";
  if(typeof recall!=="number"||typeof understanding!=="number"||
      !Number.isFinite(recall)||!Number.isFinite(understanding)||
      recall<0||recall>100||understanding<0||understanding>100)return "balanced";
  if(recall<45&&understanding<45)return "foundation";
  if(recall<understanding)return "recall";
  if(understanding<recall)return "understanding";
  return "balanced";
}
var api={plan:plan,run:run,recommend:recommend};
root.LEX_SHOWCASE_CYCLE=api;
if(typeof module!=="undefined" && module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
