/* LexLearn authenticated server-only diagnostic UI. Public showcase has no access. */
(function(root){
"use strict";
var D=root.LEX_OFFICIAL_DIAGNOSTIC, COURSE_ID="qa-qu-lawc101-rights", Q=D&&D.QUESTIONS||[];
var exportData=null;
function lang(){return new URLSearchParams(root.location.search).get("lang")==="en"?"en":"ar";}
function tr(ar,en){return lang()==="en"?en:ar;}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&quot;"}[c];});}
function lawContext(ids){return root.LEX_LEGAL_STUDY?root.LEX_LEGAL_STUDY.context(ids||[],lang()):"";}
function legalPrompt(text){return root.LEX_LEGAL_STUDY?root.LEX_LEGAL_STUDY.qualify(text,lang()):text;}
function program(){return "program"+(lang()==="en"?"-en":"")+".html?country=qa&subject=rights";}
function portal(){return "student"+(lang()==="en"?"-en":"")+".html";}
function login(){return "student-login"+(lang()==="en"?"-en":"")+".html";}

function taskLabel(key){
 var labels={
  explain_rule:["شرح القاعدة بأسلوبك","Explain the rule"],change_one_fact:["تغيير واقعة واحدة","Change one fact"],supported_retrieval:["استرجاع بمساعدة","Supported recall"],
  memory_cues:["مفاتيح للذاكرة","Memory cues"],reconstruct:["إعادة بناء القاعدة","Reconstruct the rule"],delayed_retrieval:["استرجاع بعد فترة","Spaced recall"],
  supported_rule:["مراجعة القاعدة","Review the rule"],one_fact:["تطبيق على واقعة","Apply to a fact"],retrieval_check:["اختبار الاسترجاع","Recall check"],
  worked_example:["مثال محلول","Worked example"],supported_decision:["تطبيق مع إرشاد","Guided application"],unaided_check:["اختبار دون مساعدة","Unaided practice"]
 };
 return (labels[key]||labels.worked_example)[lang()==="en"?1:0];
}

function criterionLabel(key){
 var labels={live_birth:["بداية الشخصية بالولادة الحية","Personality begins with live birth"],death_end:["نهاية الشخصية بالوفاة","Personality ends at death"],prenatal_conditional_rights:["حقوق الحمل المشروطة","Conditional prenatal rights"]};
 return (labels[key]||["عنصر من القاعدة يحتاج مراجعة","Rule element to review"])[lang()==="en"?1:0];
}
function report(status,uid){
 var d=status&&status.result||{};
 if(status.status!=="completed"||d.source!=="server_finalized_diagnostic"||d.student_id!==uid)
  throw Error("unverified_diagnostic_report");
 var rec=d.measurements&&d.measurements.recall||{},
  ai=rec.ai_grade||{},corrected=rec.corrected_internal_grade||{},internal=rec.internal_grade||{};
 function score(value){return typeof value==="number"&&Number.isFinite(value)&&value>=0&&value<=100?Math.round(value):null;}
 // Academic estimate, not a validated memory-capacity measure:
 // 1. successfully saved semantic AI weighted criterion coverage;
 // 2. the corrected three-criterion server rubric, including legacy correction;
 // 3. only a new internal grade that explicitly covers all three criteria.
 var memory=null,origin="";
 if(ai.status==="preliminary_ai"&&score(ai.provisional_percent)!==null){
  memory=score(ai.provisional_percent);origin="openai";
 }else if(corrected.status==="preliminary_internal"&&score(corrected.provisional_percent)!==null){
  memory=score(corrected.provisional_percent);origin="internal";
 }else if(internal.status==="preliminary_internal"&&score(internal.provisional_percent)!==null){
  var names=(Array.isArray(internal.criteria_met)?internal.criteria_met:[])
    .concat(Array.isArray(internal.criteria_missing)?internal.criteria_missing:[]);
  if(["live_birth","death_end","prenatal_conditional_rights"].every(function(c){return names.indexOf(c)>=0;})){
   memory=score(internal.provisional_percent);origin="internal";
  }
 }
 var understanding=score(d.metrics&&d.metrics.understanding);
 exportData={kind:"diagnostic",recall:memory,understanding:understanding};
 // The outcome screen has exactly two skill indicators; the training link is navigation.
 function metric(name,value,id,description){
  var shown=value===null?tr("لم يتوفر تقدير بعد","Estimate not available"):value+"%";
  return "<article class='diagScoreCard' data-score='"+id+"' aria-label='"+esc(name)+"'>"+
   "<div class='diagScoreLabel'>"+esc(name)+"</div>"+
   (root.LEX_MOMENTS?root.LEX_MOMENTS.ring(value,id):"")+
   "<div class='diagScoreValue"+(value===null?" momentNoScore":"")+"' data-score-value='"+id+"'>"+esc(shown)+"</div>"+
   "<div class='diagScoreTrack' aria-hidden='true'><span style='width:"+(value===null?0:value)+"%'></span></div>"+
   "<small>"+esc(description)+"</small></article>";
 }
 return "<section class='diagnosticReport diagnosticTwoScores' role='region' aria-label='"+tr("نتيجة التشخيص","Diagnostic results")+"'>"+
  (root.LEX_MOMENTS?root.LEX_MOMENTS.hero(exportData,lang()):"")+
  "<h2>"+tr("نتيجة الاختبار التشخيصي","Your diagnostic result")+"</h2>"+
  lawContext([39,40,49,50,62,63])+"<div class='diagScoresGrid'>"+
  metric(tr("تقدير الحفظ","Estimated recall"),memory,"recall",
    origin==="openai"?tr("تقدير أولي من تحليل الإجابة الحرة","Preliminary assessment of your free answer"):
    origin==="internal"?tr("تقدير أولي لتغطية عناصر القاعدة","Preliminary legal-rule coverage"):
    tr("الإجابة الحرة لم تُقيّم بدرجة موثوقة","No reliable free-answer estimate"))+
  metric(tr("تقدير الفهم","Estimated understanding"),understanding,"understanding",
    understanding===null?tr("لم تتوفر إجابات فهم كافية","Insufficient understanding responses"):
    tr("تقدير أولي من أسئلة الفهم","Preliminary result from understanding questions"))+
  "</div>"+
  "<p class='diagScoreDisclaimer'>"+tr("هذه تقديرات مبدئية للتدريب. التصحيح آلي، والمشرف لمتابعة التقدم. ليست درجات جامعية.","These are preliminary practice estimates, not official grades or validated mastery measures.")+"</p>"+
  (root.LEX_MOMENTS?root.LEX_MOMENTS.downloadButton(lang()):"")+
  "<div class='actions'><a class='actionCard' style='display:inline-block;background:#111D31;color:white;padding:1rem 1.3rem;border-radius:10px;text-decoration:none' href='student-path.html?lang="+lang()+"'>"+
  tr("ابدأ التدريب","Start training")+"</a></div></section>";
}

async function startUI(){
 var area=root.document.getElementById("officialDiagnostic");if(!area)return;
 var cloud=root.LEX_CLOUD,stopQueueWatch=null;
 function render(html){area.innerHTML=html;}
 async function showCompleted(status){
  var queued=status.result&&status.result.measurements&&status.result.measurements.recall&&status.result.measurements.recall.ai_grade;
  var waiting=queued&&queued.status==="ai_queued"&&queued.queue_job_id;
  render((waiting?"<p role='status'>"+tr("إجابتك محفوظة وتنتظر التصحيح الآلي. يستمر التصحيح حتى لو أغلقت الصفحة، وتُحدَّث النتيجة بعد المراجعة.","Your answer is saved and waiting for AI assessment. Assessment continues if you close this page; the result updates after verification.")+"</p>":"")+report(status,student));
  if(stopQueueWatch)stopQueueWatch();
  if(waiting&&cloud.watchGradeJobs)stopQueueWatch=cloud.watchGradeJobs([queued.queue_job_id],async function(){await showCompleted(await cloud.studentLifecycleRpc("status",{courseId:COURSE_ID}));});
  if(root.LEX_MOMENTS)root.LEX_MOMENTS.bindDownload(area,exportData,lang());
 }
 function fail(err){
  if(root.console&&root.console.warn)root.console.warn("LexLearn diagnostic unavailable:",String(err&&err.message||err));
  render("<p role='alert'>"+tr("تعذّر فتح الاختبار أو تأكيد حفظه. بياناتك المحفوظة لم تُحذف. حاول إعادة فتح الصفحة، وإذا استمرت المشكلة تواصل مع المشرف.","Unable to open or confirm this assessment. Your saved work has not been deleted. Reload or contact the supervisor.")+
   "</p><a href='"+portal()+"'>"+tr("حساب الطالب","Student account")+"</a>");
 }
 render("<p role='status'>"+tr("جارٍ تحميل تقييمك…","Loading your assessment…")+"</p>");
 var student,studentName;
 try{
  var scopeProfile=await cloud.requireStudent();
  if(scopeProfile.country_code!=="qa"){root.location.replace("scoped-student.html?lang="+lang());return;}
  student=await D.identity(cloud);
  var profile=await cloud.profile();studentName=profile.display_name||profile.username||student;
  var header=root.document.querySelector("header");
  if(header){
    var identity=root.document.createElement("p");identity.setAttribute("role","status");
    identity.textContent=tr("حساب الطالب: ","Student account: ")+studentName;header.appendChild(identity);
    var logout=root.document.createElement("button");logout.textContent=tr("تسجيل الخروج","Sign out");
    logout.type="button";logout.onclick=async function(){await cloud.signOut();root.location.replace(login());};header.appendChild(logout);
  }
  var status=await cloud.studentLifecycleRpc("status",{courseId:COURSE_ID});
  if(status.status==="completed"){await showCompleted(status);return;}
  if(!await D.academicItemsApproved(cloud))throw new Error("diagnostic_academic_approval_pending");
  if(status.status==="not_started"){
   render("<p>"+tr("ابدأ بتقييم قصير لتحديد نقطة انطلاقك. تُحفظ إجاباتك في حسابك، وتحصل الإجابة الحرة على تقدير مبدئي عند توفر أدلة كافية لتقييمها.","Start with a short assessment to find your starting point. Answers are saved to your account; free responses receive a preliminary estimate when there is enough evidence to assess them.")+"</p>"+
    "<button id='beginDiagnostic'>"+tr("ابدأ التشخيص الرسمي","Begin official diagnostic")+"</button><p id='startError' role='alert'></p>");
   root.document.getElementById("beginDiagnostic").onclick=async function(){
    this.disabled=true;
    try{var s=await cloud.studentLifecycleRpc("begin",{courseId:COURSE_ID});await present(s);}
    catch(e){fail(e);}
   };
  }else if(status.status==="in_progress"){await present(status);}
  else throw new Error("unknown_diagnostic_status");
 }catch(e){fail(e);}
 async function present(status){
  if(status.status==="completed"){await showCompleted(status);return;}
  var answers=Array.isArray(status.draft)?status.draft.slice():[];
  if(answers.length>Q.length){fail(new Error("invalid_server_draft"));return;}
  if(answers.some(function(x,i){return !Q[i]||x.question_id!==Q[i].id;})){fail(new Error("inconsistent_server_draft"));return;}
  var acceptedAi=false;
  try{if(cloud.getConsent)acceptedAi=!!await cloud.getConsent("lexlearn-ai-grading-v1","external_ai_grading");}catch(_){}
  var idx=answers.length, saving=false,studyRead=false;
  function page(){
   if(idx===0&&!studyRead&&root.LEX_LEGAL_STUDY){
    render(root.LEX_LEGAL_STUDY.render([39,40,49,50,62,63],lang()));
    root.document.getElementById("beginLegalQuestions").onclick=function(){studyRead=true;page();};
    return;
   }
   var done=idx===Q.length,q=Q[idx],progress=Math.round(100*idx/(Q.length+1));
   var html="<div class='diagProgressHeader' role='status'><span>"+tr("السؤال ","Question ")+(idx+1)+" / "+(Q.length+1)+"</span><strong>"+progress+"%</strong></div>"+
    "<div class='diagProgressTrack' role='progressbar' aria-label='"+tr("تقدّم الاختبار","Assessment progress")+"' aria-valuemin='0' aria-valuemax='100' aria-valuenow='"+progress+"'><span class='diagProgressFill' style='width:"+progress+"%'></span></div>";
   html+=lawContext(done?[39,40]:({q39r:[39],q49r:[49],q62r:[62],q39u:[39],q50u:[50],q63a:[63]}[q.id]||[]));
   if(!done){
    var presented=root.LEX_QUESTION_STYLE?root.LEX_QUESTION_STYLE.diagnostic(q,lang()):{prompt:q[lang()],options:q[lang()+"Options"]};
    html+="<h2>"+esc(legalPrompt(presented.prompt))+"</h2><fieldset><legend>"+tr("اختر إجابتك أو «لا أدري»","Choose your answer or Not sure")+"</legend>"+
      presented.options.map(function(o,j){return "<label class='choice'><input name='selected' type='radio' value='"+j+"'>"+esc(o)+"</label>";}).join("")+
      "<label class='choice'><input name='selected' type='radio' value='-1'>"+tr("لا أدري (لم يُقَس)","Not sure (not measured)")+"</label></fieldset>";
   }else{
    html+="<h2>"+tr("استرجاع من الذاكرة (اختياري)","Recall from memory (optional)")+"</h2>"+
      (root.LEX_QUESTION_STYLE&&root.LEX_QUESTION_STYLE.answerFields?root.LEX_QUESTION_STYLE.answerFields("ungradedText",lang(),2000,root.LEX_QUESTION_STYLE.freeDiagnostic(lang())):
"<p>"+tr("اكتب من ذاكرتك: متى تبدأ الشخصية القانونية للإنسان؟ عبّر عن القاعدة بأسلوبك دون الرجوع إلى النص.","From memory, when does a human being’s legal personality begin? State the rule in your own words without consulting the text.")+"</p>"+
      "<p>"+tr("اكتب أيضًا: متى تنتهي الشخصية القانونية؟ وماذا يقول النص عن حقوق الجنين قبل ولادته (المادة 40 من القانون المدني القطري الصادر بالقانون رقم (22) لسنة 2004)؟ اكتب بجمل قصيرة من ذاكرتك، دون فتح النص.","Also answer: when does legal personality end? What does Article 40 of the Qatar Civil Code, promulgated by Law No. 22 of 2004, say about an unborn child's rights? Use short sentences from memory, without reopening the text.")+"</p>"+
      "<textarea id='ungradedText' rows='5' maxlength='2000' aria-label='"+tr("إجابة حرة","Free answer")+"'></textarea>");
   }
   html+="<button id='serverNext'>"+(done?tr("احفظ التقييم واعرض نتيجتي","Save assessment and show my result"):tr("حفظ والانتقال للسؤال التالي","Save and continue"))+"</button>"+
   "<p id='serverError' role='alert'></p>";
   render(html);
   if(done&&root.LEX_QUESTION_STYLE&&root.LEX_QUESTION_STYLE.bindAnswerFields)root.LEX_QUESTION_STYLE.bindAnswerFields(area,"ungradedText");
   root.document.getElementById("serverNext").onclick=async function(){
    if(saving)return;
    saving=true;this.disabled=true;
    var error=root.document.getElementById("serverError");
    try{
     if(!done){
      var sel=area.querySelector("input[name=selected]:checked");
      if(!sel){throw new Error(tr("اختر إجابة أو «لا أدري»","Choose an answer or Not sure"));}
      var next=answers.concat([{question_id:q.id,selected:Number(sel.value)}]);
      var reply=await cloud.studentLifecycleRpc("draft",{courseId:COURSE_ID,answers:next});
      if(reply.status!=="in_progress"||!Array.isArray(reply.draft)||reply.draft.length!==next.length)throw new Error("draft_not_confirmed");
      answers=reply.draft;idx=answers.length;saving=false;page();
     }else{
      var split=root.LEX_QUESTION_STYLE&&root.LEX_QUESTION_STYLE.collectAnswers&&area.querySelector("#ungradedTextPart2");
      var free=split?root.LEX_QUESTION_STYLE.collectAnswers(area,"ungradedText",lang(),2000):{text:root.document.getElementById("ungradedText").value||"",missing:0,tooLong:false};
      if(free.tooLong){error.textContent=tr("مجموع الإجابات يتجاوز 2000 حرف. اختصر النص ثم أعد المحاولة.","The combined answers exceed 2,000 characters. Shorten them and retry.");saving=false;this.disabled=false;return;}
      if(free.missing>0&&free.missing<3&&!root.confirm(tr("بعض الأسئلة بلا إجابة. هل تريد إرسال الإجابات المتاحة؟","Some questions are unanswered. Submit the available answers?"))){saving=false;this.disabled=false;return;}
      var aiRequested=!!free.text.trim()&&acceptedAi;
      var reply=await cloud.studentLifecycleRpc("complete",{courseId:COURSE_ID,answers:answers,freeText:free.text});
      if(reply.status!=="completed"||!reply.result||reply.result.source!=="server_finalized_diagnostic"||reply.result.student_id!==student||!reply.training_plan)throw new Error("completion_not_confirmed");
      // Give the optional free recall an internally generated preliminary percentage;
      // if interpretation is inconclusive, preserve pending review rather than invent success.
      if(free.text.trim()){
       try{await cloud.studentLifecycleRpc("reviewDiagnostic",{courseId:COURSE_ID});}
       catch(e){if(root.console&&root.console.warn)root.console.warn("Provisional diagnostic review pending:",String(e&&e.message||e));}
      }
      if(aiRequested){try{await cloud.gradeDiagnosticAi();}catch(_){}}
      var check=await cloud.studentLifecycleRpc("status",{courseId:COURSE_ID});
      if(check.status!=="completed"||check.attempt_id!==reply.attempt_id)throw new Error("completion_readback_failed");
      saving=false;await showCompleted(check);
     }
    }catch(e){error.textContent=tr("تعذّر حفظ هذه الخطوة. إجابتك ما زالت موجودة؛ حاول مرة أخرى، وإذا استمرت المشكلة تواصل مع المشرف.","Could not save this step. Your answer is still here; retry or contact the supervisor.");saving=false;var btn=root.document.getElementById("serverNext");if(btn)btn.disabled=false;}
   };
  }
  page();
 }
}
root.LEX_SERVER_DIAGNOSTIC={mount:startUI};
if(typeof module!=="undefined"&&module.exports)module.exports={mount:startUI};
})(typeof window!=="undefined"?window:globalThis);




