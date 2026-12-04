/* LexLearn: authenticated, server-gated, founder-authorized 30-session internal pilot.
 * The four-task public demo and browser local scores never enter this student path.
 * Only confirmed semantic assessments enter the visual scores; completion remains server-authorized.
 */
(function(root){
"use strict";
var COURSE="qa-qu-lawc101-rights",host=root.document.getElementById("studentTrainingApp");
function lang(){return new URLSearchParams(root.location.search).get("lang")==="en"?"en":"ar";}
function t(ar,en){return lang()==="en"?en:ar;}
function esc(s){
 var visible=String(s==null?"":s).replace(/Open[\s-]*AI/gi,t("التصحيح الآلي","automated assessment"));
 return visible.replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});
}
function url(n){return "student-path.html?lang="+lang()+(n?"&session="+n:"")+"&app=20261024-assessment-release";}
function noHtmlScore(value){return typeof value==="number"&&isFinite(value)?Math.round(Math.max(0,Math.min(100,value)))+"%":t("غير قابل للتقدير","Not reliably measurable");}
function weakName(s){return {recall:t("الحفظ","Recall"),understanding:t("الفهم","Understanding"),exam_execution:t("بناء الإجابة","Exam answer structure")}[s]||t("التأسيس","Foundations");}
function byId(a,id){return (a||[]).find(function(x){return x.item_id===id;});}
// Student-only learning insights derived from verified saved answers. No claims of certified mastery.
function learningOverview(adaptation){
 // Individual criterion evidence and per-session history belong to the staff report.
 if(!adaptation||!adaptation.learning||adaptation.learning.status!=="provisional_learning_map")return "";
 return "<p class='scope'>"+t(
  "واصل التدريب خطوة بخطوة. يظهر لك مؤشر الحفظ والفهم الحالي؛ أما سجل الجلسات والتحليل التفصيلي فيتابعه المشرف.",
  "Keep learning step by step. Your current recall and understanding indicator is shown here; detailed session evidence remains with your supervisor."
 )+"</p>";
}

function previousAnswerTitle(item,task){
  var dimension=(task&&task.dimension)||(item&&item.dimension);
  var localizedTitle=task&&(lang()==="en"?task.title_en:task.title_ar);
  return t("إجابتك السابقة — ","Your previous answer — ")+weakName(dimension)+(localizedTitle?" · "+String(localizedTitle):"");
}
function lawContext(ids){return root.LEX_LEGAL_STUDY?root.LEX_LEGAL_STUDY.context(ids||[],lang()):"";}
// A small, always-readable reference index. Display numbers only; no answer text is disclosed.
function lawNumberRail(task,language){
 var study=root.LEX_LEGAL_STUDY;if(!study||typeof study.numbers!=="function")return "";
 var ids=task&&Array.isArray(task.sources)?task.sources:[];
 var numbers=study.numbers(ids);
 if(!numbers.length)return "";
 var english=language==="en",heading=english?"Articles for this question":"مواد السؤال الحالي";
 return "<aside class='legalNumberRail' aria-label='"+heading+"'><span class='legalNumberRailCaption'>"+heading+"</span>"+
 "<div class='legalNumberRailNumbers'>"+numbers.map(function(n){
 return "<span class='legalNumberChip' aria-label='"+(english?"Article ":"المادة ")+n+"'><small>"+(english?"Art.":"مادة")+"</small><strong>"+n+"</strong></span>";
 }).join("")+"</div></aside>";
}

// Built-in fallback: render a visible logo wait even if the optional widget file is unavailable.
function startGradingWait(settings){
 if(root.LEX_GRADING_WAIT&&typeof root.LEX_GRADING_WAIT.begin==="function"){
  try{return root.LEX_GRADING_WAIT.begin(settings);}catch(_){}
 }
 var doc=root.document;if(!doc||!doc.body)return null;
 var name=String(settings.name||"").trim().slice(0,65),english=settings.language==="en",done=false;
 var el=doc.createElement("div");
 el.className="lexGradingWait";el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");
 el.setAttribute("aria-label",english?"Processing the saved answer":"جاري حفظ الإجابة ومراجعتها");
 el.style.cssText="position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:16px;background:rgba(8,16,30,.93);color:white";
 var research=root.LEX_SESSION_MOMENTS&&root.LEX_SESSION_MOMENTS.phrases||[];
 var quote=research.length?(english?research[0].en:research[0].ar):(english?"Learning grows through practice and review.":"التعلّم ينمو بالمحاولة والمراجعة.");
 el.innerHTML="<section style='background:#111d31;color:white;border:1px solid #c4a773;border-radius:24px;padding:32px 22px;max-width:520px;width:100%;text-align:center'>"+
 "<img src='assets/lexlearn-logo.svg' alt='LexLearn' style='width:96px;height:96px;object-fit:contain' />"+
 "<h2 id='lexWaitFallbackTitle' style='color:white;margin:15px 0;font-size:1.5rem'></h2>"+
 "<p id='lexWaitFallbackLead' role='status' aria-live='polite' style='color:#dce7f5'></p>"+
 "<p style='color:#efcf92;line-height:1.85'>"+esc(quote)+"</p>"+
 "<span style='color:#c9d6e6;font-size:.8rem'>"+(english?"No score has been issued yet":"لم تصدر درجة بعد")+"</span></section>";
 doc.body.appendChild(el);
 var title=el.querySelector("#lexWaitFallbackTitle"),lead=el.querySelector("#lexWaitFallbackLead");
 function setPhase(phase){
  if(done)return;
  var grade=phase==="grading";
  title.textContent=english?(grade?"Reviewing your answer":"Saving your answer")+(name?", "+name:""):
   (name?"يا "+name+"، ":"")+(grade?"نراجع إجابتك بعناية":"نحفظ إجابتك");
  lead.textContent=english?(grade?"Preparing your result.":"Confirming your saved work."):
   (grade?"نجهّز نتيجتك.":"نتأكد من حفظ إجابتك.");
 }
 setPhase(settings.stage);
 return {setPhase:setPhase,setStep:function(i,total){setPhase("grading");lead.textContent=(english?"Reviewing answer ":"نراجع الإجابة ")+i+(english?" of ":" من ")+total;},finish:function(){if(!done){done=true;el.remove();}}};
}

// Only verified current-version OpenAI rubric results may affect displayed scores.
function confirmedGrade(ev){return !!(ev&&ev.status==="preliminary_ai"&&ev.rubric_version==="lexlearn-training-ai-v4"&&
 typeof ev.provisional_percent==="number"&&Number.isFinite(ev.provisional_percent)&&ev.provisional_percent>=0&&ev.provisional_percent<=100);}
function deterministicZero(ev){return !!(ev&&ev.status==="nonanswer_zero"&&ev.provisional_percent===0);}
function queuedGrade(v){return !!(v&&v.evaluation&&v.evaluation.status==="ai_queued"&&v.evaluation.queue_job_id);}
function pendingGrade(v){return !!(v&&v.evaluation&&["ai_queued","ai_pending","ai_verification_pending","queued","processing"].includes(v.evaluation.status));}
// Preserve the server's bounded 429 retry; never re-bill uncertain responses.
function closedWithoutScore(v){var e=v&&v.evaluation||{};return e.review_disposition==='closed_without_new_score'&&e.reason==='duplicate_question_no_new_evidence'&&e.provisional_percent===null;}
function heldGrade(v){
 if(closedWithoutScore(v))return false;
 var ev=v&&v.evaluation||{};
 return ["ai_review_required","review_required","human_review_required","needs_review"].includes(ev.status)&&ev.reason!=="provider_rate_limited";
}
function needsAssessment(v){return !closedWithoutScore(v)&&!pendingGrade(v)&&!heldGrade(v)&&!confirmedGrade(v&&v.evaluation)&&!deterministicZero(v&&v.evaluation);}
// Presentation-only continuation: never grants access or writes a grade.
function validAdaptation(value){
 if(!value||!value.skills||!["recall","understanding","foundation"].includes(value.priority))return false;
 return ["recall","understanding"].every(function(d){var n=value.skills[d];return n===null||(typeof n==="number"&&Number.isFinite(n)&&n>=0&&n<=100);});
}
function choosePriority(skills){
 var r=skills.recall,u=skills.understanding;
 return r===null?(u===null?"foundation":"recall"):u===null?"understanding":r<=u?"recall":"understanding";
}
function recoveryPending(row){
 var e=row&&row.evaluation||{};
 return (["ai_review_required","review_required"].includes(e.status)&&["provider_quota_exhausted","provider_rate_limited","provider_http_401"].includes(e.reason))||
  (pendingGrade(row)&&["provider_quota_exhausted","provider_rate_limited","provider_http_401"].includes(e.recovery_reason));
}
function deriveAdaptation(rows,prior){
 var skills={recall:null,understanding:null},safe=Array.isArray(rows)?rows:[];
 ["recall","understanding"].forEach(function(d){
  var measured=safe.filter(function(r){return r.dimension===d&&(confirmedGrade(r.evaluation)||deterministicZero(r.evaluation));})
   .sort(function(a,b){return b.session_number-a.session_number||String(b.submitted_at||"").localeCompare(String(a.submitted_at||""));}).slice(0,3);
  if(measured.length)skills[d]=Math.round(measured.reduce(function(n,r){return n+r.evaluation.provisional_percent;},0)/measured.length);
  else if(validAdaptation(prior))skills[d]=prior.skills[d];
 });
 var waiting=safe.some(recoveryPending);
 var priority=choosePriority(skills);
 if(waiting){
  if(validAdaptation(prior))priority=prior.priority;
  else{
   // First visit on this browser during an outage: use only evidence before the oldest held answer.
   var first=Math.min.apply(null,safe.filter(recoveryPending).map(function(r){return Date.parse(r.submitted_at);}).filter(Number.isFinite));
   var recovered=safe.map(function(r){return {start:Date.parse(r.submitted_at),end:Date.parse(r.evaluation&&r.evaluation.provider_recovery&&r.evaluation.provider_recovery.recovered_at)};}).filter(function(r){return Number.isFinite(r.start)&&Number.isFinite(r.end)&&r.start<=r.end;});
   for(var i=0;i<recovered.length;i++){
    var earlier=recovered.filter(function(r){return r.start<first&&r.end>=first;}).map(function(r){return r.start;});
    if(!earlier.length)break;
    first=Math.min.apply(null,[first].concat(earlier));
   }
   var prefix=Number.isFinite(first)?safe.filter(function(r){return Number.isFinite(Date.parse(r.submitted_at))&&Date.parse(r.submitted_at)<first;}):[];
   priority=deriveAdaptation(prefix,null).priority;
  }
 }
 return {skills:skills,priority:priority,
  status:skills.recall===null&&skills.understanding===null?"insufficient_evidence":"preliminary_evidence",
  continuity:waiting?"awaiting_recovery":"saved_evidence"};
}
function chooseAdaptation(summary,rows,prior){
 if(!validAdaptation(summary))return deriveAdaptation(rows,prior);
 var next=Object.assign({},summary);
 if((rows||[]).some(recoveryPending)&&summary.continuity!=="awaiting_recovery"){
  next.priority=deriveAdaptation(rows,prior).priority;next.continuity="awaiting_recovery";
 }
 return next;
}
function orderedTasks(tasks,saved,priority){
 return (tasks||[]).filter(function(q){return !byId(saved,q.id);}).sort(function(a,b){
  return (a.dimension===priority?0:1)-(b.dimension===priority?0:1);
 });
}
// Presentation only: same recent-three definition as the adaptive route.
function recentSkillWindow(rows,dim,through){
 return (rows||[]).filter(function(r){return r&&r.dimension===dim&&Number.isInteger(r.session_number)&&r.session_number>=1&&r.session_number<=through&&(confirmedGrade(r.evaluation)||deterministicZero(r.evaluation));}).sort(function(a,b){return b.session_number-a.session_number||String(b.submitted_at||"").localeCompare(String(a.submitted_at||""));}).slice(0,3);
}
function windowPercent(rows){return rows.length?Math.round(rows.reduce(function(n,r){return n+r.evaluation.provisional_percent;},0)/rows.length):null;}
function progressDisplay(adaptation,rows,session,historyAvailable,isCurrent,saved,taskCount,sessionPriority){
 var skills=validAdaptation(adaptation)?adaptation.skills:{recall:null,understanding:null};
 var waiting=adaptation&&adaptation.continuity==="awaiting_recovery";
 var assessed=(saved||[]).filter(function(r){return confirmedGrade(r.evaluation)||deterministicZero(r.evaluation);}).length;
 var excluded=(saved||[]).filter(closedWithoutScore).length;
 var other=(saved||[]).length-assessed-excluded,complete=assessed+excluded===taskCount&&other===0;
 var dimensions=["recall","understanding"].map(function(dim){
  var latest=recentSkillWindow(rows,dim,session),previous=recentSkillWindow(rows,dim,session-1),value=skills[dim],delta=null;
  // Compare complete windows only; no cached, historical, or unresolved comparisons.
  if(historyAvailable&&isCurrent&&!waiting&&complete&&latest.length===3&&previous.length===3&&latest.some(function(r){return r.session_number===session;})&&windowPercent(latest)===value&&!(rows||[]).some(function(r){return r.dimension===dim&&(pendingGrade(r)||heldGrade(r)||needsAssessment(r));}))delta=value-windowPercent(previous);
  return {dim:dim,value:value,delta:delta};
 });
 return {dimensions:dimensions,assessed:assessed,excluded:excluded,other:other,taskCount:taskCount,waiting:!!waiting,sessionPriority:sessionPriority,nextPriority:validAdaptation(adaptation)?adaptation.priority:"foundation",complete:complete};
}
function priorityAdvice(priority){
 return priority==="recall"?t("استرجع القاعدة من ذاكرتك باستخدام مفاتيح قصيرة.","Recall the rule from memory using brief cues."):priority==="understanding"?t("فسّر شروط القاعدة وغيّر شرطًا واحدًا لتوضيح أثره.","Explain the rule conditions and vary one condition to show its effect."):t("ابدأ بشرح القاعدة ثم استرجاعها.","Begin by explaining the rule, then retrieve it.");
}
function unifiedProgressHtml(model,showFocus,isCurrent){
 var visual=root.LEX_MOMENTS;
 return "<section class='unifiedStudentProgress' role='status' aria-live='polite'><h2>"+t(isCurrent?"مستواك التدريبي الحالي":"آخر مؤشر تدريبي متاح",isCurrent?"Your current practice level":"Latest available practice indicator")+"</h2>"+
 "<div class='progressSkills'>"+model.dimensions.map(function(d){
 var delta=d.delta===null?"":"<small class='scoreChange'>"+(d.delta===0?esc(t("دون تغير عن المؤشر السابق","No change from previous indicator")):
  esc(t("التغير عن المؤشر السابق: ","Change from previous indicator: "))+"<bdi dir='ltr'>"+esc((d.delta>0?"+":"")+d.delta)+"</bdi>"+esc(t(" نقطة مئوية"," percentage points")))+"</small>";
 var measured=d.value!==null;
 var value=measured?"<strong class='practiceScoreValue' dir='ltr'>"+esc(noHtmlScore(d.value))+"</strong>":
  "<strong class='practiceScoreMissing'>"+esc(t("لم يُقَس بعد","Not measured yet"))+"</strong>";
 return "<article class='practiceSkill' data-skill='"+esc(d.dim)+"' aria-label='"+esc(weakName(d.dim))+"'><div class='practiceScoreDial'>"+(visual?visual.ring(measured?d.value:0,d.dim):"")+value+"</div><h3>"+esc(weakName(d.dim))+"</h3>"+delta+"</article>";
 }).join("")+"</div><p class='practiceScoreScope'>"+t("مؤشر المسار التكيفي وفق أحدث ثلاث إجابات مقيمة لكل مهارة عند توفرها. ليس درجة جامعية.","Adaptive path indicator based on the latest three assessed answers per skill when available. Not a university grade.")+"</p>"+
 (model.dimensions.some(function(d){return d.delta!==null;})?"<small class='practiceScoreScope practiceScoreNote'>"+t("التغير في المؤشر وصفي، وقد يتأثر باستكمال تصحيح سابق؛ لا يثبت وحده تحسن التعلم.","Indicator change is descriptive and may reflect recovered assessments; it does not by itself establish learning gain.")+"</small>":"")+
 "<div class='sessionAssessmentSummary'><h3>"+t("نتيجة هذه الجلسة","This session's assessment")+"</h3><p>"+esc(t("تم تقييم ","Assessed "))+"<bdi dir='ltr'>"+esc(model.assessed+" / "+model.taskCount)+"</bdi>"+esc(t(" إجابات"," answers"))+"</p>"+
 (model.excluded?"<small>"+esc(t("محاولات مكررة مغلقة دون درجة: ","Repeated attempts closed without a score: ")+model.excluded)+"</small>":"")+
 (model.other?"<small>"+esc(t("إجابات غير مقيمة بعد: ","Answers not reliably assessed yet: ")+model.other)+"</small>":"")+"</div>"+
 (showFocus?"<p class='scope'>"+t("تركيز هذه الجلسة: ","This session's focus: ")+esc(weakName(model.sessionPriority))+(isCurrent&&model.sessionPriority===model.nextPriority?"":" · "+esc(priorityAdvice(model.sessionPriority)))+"</p>":"")+
 (isCurrent?"<p class='nextAdvice'><b>"+t("خطوتك القادمة: ","Your next step: ")+"</b>"+esc(priorityAdvice(model.nextPriority))+"</p>":"")+"</section>";
}
// Research-aligned review uses only confirmed feedback from the existing official grader.
function targetedReview(ev){
 if(!confirmedGrade(ev)||!Array.isArray(ev.learning_diagnostics))return "";
 var available=new Set((Array.isArray(ev.criteria)?ev.criteria:[]).filter(function(c){return typeof c.credit==="number"&&c.credit<1;}).map(function(c){return c.id;}));
 var actions={
  rebuild_memory_cues:["اربط مفتاح الحفظ بالشرط أو الأثر القانوني، ثم استرجع القاعدة دون النظر إليها.","Link your memory cue to the legal condition or consequence, then retrieve the rule without looking."],
  contrast_one_condition:["قارن العبارتين، وحدد الشرط الذي يغيّر الحكم القانوني، وفسّر أثره.","Compare the statements, identify the condition that changes the legal result, and explain its effect."],
  practice_exam_structure:["أعد ترتيب استدلالك: المسألة، ثم القاعدة، ثم التطبيق، ثم النتيجة.","Reorganize your reasoning: issue, rule, application, then conclusion."],
  reconstruct_from_memory:["أغلق النص، ثم استرجع عناصر القاعدة وشروطها واستثناءاتها من ذاكرتك.","Close the text, then retrieve the elements, conditions and exceptions from memory."],
  explain_then_vary_case:["فسّر القاعدة بأسلوبك، ثم تخيّل تغيّر واقعة مؤثرة وراجع أثرها القانوني.","Explain the rule in your own words, then consider how changing a material fact affects the legal result."]
 };
 var keys=Array.from(new Set(ev.learning_diagnostics.filter(function(d){return d&&available.has(d.criterion_id)&&Object.prototype.hasOwnProperty.call(actions,d.next_step);}).map(function(d){return d.next_step;})));
 if(!keys.length)return "";
 return "<section class='lexTargetedReview'><h3>"+t("خطوتك التالية وفق نتيجة التصحيح","Your next step based on the assessment")+"</h3><ul>"+keys.map(function(k){return "<li>"+esc(t(actions[k][0],actions[k][1]))+"</li>";}).join("")+"</ul><small>"+t("إرشادات للمراجعة مبنية على معايير الإجابة نفسها، دون إضافة درجة.","Review guidance based on the same assessment criteria, without adding a score.")+"</small></section>";
}

function feedback(item){
 var ev=item&&item.evaluation||{};
 if(closedWithoutScore(item))return "<div class='feedback' role='status'><b>"+t("محاولة مكررة — دون درجة جديدة","Repeated attempt — no new score")+"</b><p>"+esc(lang()==="en"?ev.feedback_en:ev.feedback_ar)+"</p></div>";
 if(heldGrade(item)){
  var quota=ev.reason==="provider_quota_exhausted";
  return "<div class='feedback' role='status'><b>"+t("إجابتك محفوظة — التصحيح غير مكتمل","Answer saved — assessment incomplete")+"</b><p>"+
    (quota?t("الخدمة متوقفة مؤقتًا بسبب الرصيد، وليس بسبب إجابتك. لم تصدر درجة ولا حاجة لإعادة إرسالها.","Provider credit is unavailable, not a problem with your answer. No score was issued; do not resubmit."):
    t("لم نتمكن من تأكيد نتيجة التصحيح. إجابتك محفوظة دون احتساب صفر أو تكرار طلب مدفوع.","No verified assessment was returned. Your answer is saved without a zero or duplicate paid request."))+
    "</p></div>";
 }
 if(pendingGrade(item))return "<div class='feedback' role='status'><b>"+t("إجابتك محفوظة — جارٍ التصحيح","Answer saved — assessment in progress")+"</b><p>"+t("النسبة لم تصدر بعد. ستُحدّث هذه الشاشة تلقائيًا بعد انتهاء المراجعة؛ لا ترسل الإجابة مرة أخرى.","No percentage has been issued yet. This page updates after verification; do not resubmit.")+"</p></div>";
 if(deterministicZero(ev)){
  return "<div class='feedback' role='status'><b>"+t("درجة السؤال: 0%","Task score: 0%")+"</b><p>"+
    t("الإجابة المكتوبة لا تحمل معنى يمكن تصحيحه. هذه درجة السؤال فقط؛ راجع القاعدة وأجب بوضوح في التدريب التالي.",
    "The submitted text has no assessable meaning. This is a task-level zero; review the rule and write a meaningful reply in later practice.")+
    "</p><small>"+t("تصنيف واضح للنص العشوائي، وليس حكمًا على مستواك العام.","Obvious nonsense classification; not a judgement of overall ability.")+"</small></div>";
 }
 if(confirmedGrade(ev)){
  var verdict={correct:t("إجابة صحيحة","Correct answer"),partially_correct:t("إجابة صحيحة جزئيًا","Partly correct answer"),needs_revision:t("الإجابة تحتاج تصحيحًا","Answer needs correction")}[ev.verdict]||t("تصحيح إجابتك","Your answer assessment");
  var details=Array.isArray(ev.criteria)?"<ul class='criterionFeedback'>"+ev.criteria.map(function(c){
   if(typeof c.credit!=="number")return "";
   var state=c.credit===1?t("✓ صحيح","✓ Correct"):c.credit>0?t("◐ صحيح جزئيًا","◐ Partly correct"):t("✗ ناقص أو يحتاج تصحيحًا","✗ Missing or needs correction");
   return "<li class='"+(c.credit===1?"criterionCorrect":c.credit>0?"criterionPartial":"criterionIncorrect")+"'><b>"+esc(state)+" — "+esc(lang()==="en"?c.label_en:c.label_ar)+"</b>"+(c.evidence?"<blockquote>«"+esc(c.evidence)+"»</blockquote>":"")+"<p>"+esc(lang()==="en"?c.explanation_en:c.explanation_ar)+"</p></li>";
  }).join("")+"</ul>":"";
  return "<div class='feedback' role='status'><b>"+esc(verdict)+": "+esc(noHtmlScore(ev.provisional_percent))+"</b><p style='white-space:pre-wrap'>"+esc(lang()==="en"?ev.feedback_en:ev.feedback_ar)+"</p>"+details+targetedReview(ev)+"<small>"+t("تقييم تدريبي أولي.","Preliminary practice assessment.")+"</small></div>";
 }
 return "<div class='feedback' role='status'><b>"+t("حُفظت الإجابة — التصحيح غير مكتمل","Answer saved — assessment incomplete")+"</b>"+
 "<p>"+t("لم يكتمل تصحيح الإجابة. يمكنك إعادة المحاولة من الزر أدناه.","Assessment has not finished. You can retry below.")+"</p>"+
 "<small>"+t("ستظهر الملاحظات بعد اكتمال التصحيح.","Feedback will appear when assessment finishes.")+"</small></div>";
}

function progressModel(rows,session){
 var start=Math.floor((session-1)/5)*5+1,checkpoint=session%5===0;
 function metric(dim,from,to){
  var all=(rows||[]).filter(function(x){return x.dimension===dim&&x.session_number>=from&&x.session_number<=to;});
  var scored=all.filter(function(x){return confirmedGrade(x.evaluation)||deterministicZero(x.evaluation);}).map(function(x){return x.evaluation&&x.evaluation.provisional_percent;}).filter(function(v){return typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=100;});
  return {score:scored.length?Math.round(scored.reduce(function(a,b){return a+b;},0)/scored.length):null,assessed:scored.length,total:all.length};
 }
 var skills=["recall","understanding"].map(function(dim){
  var current=metric(dim,session,session),earlier=metric(dim,start,session-1);
  return {dimension:dim,current:current,earlier:earlier,change:current.score!==null&&earlier.score!==null?current.score-earlier.score:null};
 });
 return {level:Math.ceil(session/5),checkpoint:checkpoint,skills:skills,needsReview:skills.filter(function(x){return x.current.score===null||x.current.score<70||x.current.assessed<x.current.total;}).map(function(x){return x.dimension;})};
}
function examSummary(rows,session){
 var entries=(rows||[]).filter(function(r){return r.session_number===session&&r.dimension==="exam_execution";});
 if(!entries.length)return "";
 var values=entries.filter(function(r){return confirmedGrade(r.evaluation)||deterministicZero(r.evaluation);}).map(function(r){return r.evaluation.provisional_percent;}).filter(function(v){return typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=100;});
 return "<p class='examSummary'><b>"+t("بناء الإجابة والتطبيق في هذه الجلسة: ","Answer structure and application in this session: ")+(values.length?noHtmlScore(values.reduce(function(a,b){return a+b;},0)/values.length):entries.some(pendingGrade)?t("جارٍ التصحيح","Assessment in progress"):t("التصحيح غير مكتمل","Assessment incomplete"))+"</b><br><small>"+t("هذه نتيجة سؤال التطبيق، وتُعرض منفصلة عن الحفظ والفهم.","This is the application question result, shown separately from recall and understanding.")+"</small></p>";
}
// Session-only detail, collapsed by default.
function progressHtml(rows,session,historyAvailable){
 var m=progressModel(rows,session);
 var title=t("تفاصيل نتيجة الجلسة","Session assessment details");
 var weekly=m.checkpoint&&historyAvailable?"<h3>"+t("ملخص الأسبوع ","Week summary ")+m.level+"</h3><p class='scope'>"+t("متوسط الإجابات المقيمة في هذا الأسبوع فقط.","Average of assessed answers in this week only.")+"</p>"+["recall","understanding"].map(function(dim){var w=(rows||[]).filter(function(r){return r.dimension===dim&&r.session_number>=session-4&&r.session_number<=session&&(confirmedGrade(r.evaluation)||deterministicZero(r.evaluation));});return "<p><b>"+esc(weakName(dim))+"</b> · "+esc(w.length?noHtmlScore(windowPercent(w)):t("لم يُقَس بعد","Not measured yet"))+" · "+w.length+" "+t("إجابة مقيمة","assessed answers")+"</p>";}).join(""):"";
 return "<details class='progressReport sessionResultDetails'><summary>"+esc(title)+"</summary><p class='scope'>"+t("هذه نتائج أسئلة الجلسة فقط وليست مؤشر مستواك الحالي.","These are task results for this session only, not your current level indicator.")+"</p>"+
 m.skills.map(function(x){return "<p><b>"+esc(weakName(x.dimension))+"</b> · "+esc(x.current.score===null?((rows||[]).some(function(r){return r.session_number===session&&r.dimension===x.dimension&&pendingGrade(r);})?t("جارٍ التصحيح","Assessment in progress"):t("لم يُقَس بعد","Not measured yet")):noHtmlScore(x.current.score))+" ("+x.current.assessed+" / "+x.current.total+")</p>";}).join("")+weekly+"</details>";
}
function momentData(rows,session){
 var data={kind:session%5===0?"level":"session",level:Math.ceil(session/5),session:session};
 ["recall","understanding"].forEach(function(dim){var a=(rows||[]).filter(function(r){return r.session_number===session&&r.dimension===dim&&r.evaluation&&(confirmedGrade(r.evaluation)||deterministicZero(r.evaluation));}).map(function(r){return r.evaluation.provisional_percent;}).filter(function(v){return typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=100;});data[dim]=a.length?Math.round(a.reduce(function(x,y){return x+y;},0)/a.length):null;});
 return data;
}

async function boot(){
 if(!host)return;
 var cloud=root.LEX_CLOUD;
 function show(x){host.innerHTML=x;}
 function reportError(e){show("<p role='alert'>"+t("تعذر تحميل تدريبك الآن. تحقق من اتصالك ثم حاول مجددًا، أو سجّل الدخول إلى حسابك. ","Your training could not be loaded. Check your connection and try again, or sign in to your account. ")+"</p><a href='student-login"+(lang()==="en"?"-en":"")+".html'>"+t("دخول الطالب","Sign in")+"</a>");}
 show("<p role='status'>"+t("جارٍ تحميل تدريبك المحفوظ...","Loading your saved training...")+"</p>");
 try{
  var scopeProfile=await cloud.requireStudent();
  if(scopeProfile.country_code!=="qa"){root.location.replace("scoped-student.html?lang="+lang());return;}
  var uid=await root.LEX_OFFICIAL_DIAGNOSTIC.identity(cloud);
  // The real authenticated profile is the only source for the personalized wait screen.
  var learnerDisplayName="";
  try{var ownProfile=await cloud.profile();if(ownProfile&&ownProfile.id===uid)learnerDisplayName=String(ownProfile.display_name||"");}catch(_){}
  var overview=await cloud.studentLifecycleRpc("trainingOverview",{courseId:COURSE});
  if(root.LEX_STUDY_COACH&&root.LEX_STUDY_COACH.enabled&&overview&&overview.allowed)root.LEX_STUDY_COACH.init({learnerId:uid,language:lang()});
  if(!overview||!overview.allowed){
    show("<p>"+t("ابدأ التقييم التشخيصي أولًا حتى تتكوّن خطتك.","Complete the diagnostic first to create your individual plan.")+"</p><a href='diagnostic.html?lang="+lang()+"'>"+t("ابدأ التشخيص","Start diagnostic")+"</a>");return;
  }
  var selected=Number(new URLSearchParams(root.location.search).get("session"));
  if(!Number.isInteger(selected)||selected<1||selected>30||selected>overview.unlocked)selected=overview.unlocked;
  var data=null,busy=false,progressRows=[],historyAvailable=false,adaptation=null,acceptedAi=false,aiUnavailable=false,gradingIssue="",studyRead=false,stopQueueWatch=null,glossaryAllowed=false;
  // Scope the small, non-authoritative cache to the authenticated learner/course.
  // Never cache answer text, raw assessment evidence, or grant permission from it.
  var continuityKey="lexlearn-route-v1:"+COURSE+":"+uid;
  var sessionPriority=null,sessionRouteKey="",hintedItems=new Set();
  var learningRounds=root.LEX_LEARNING_ROUNDS;
  function roundOptions(){return {cloud:cloud,uid:uid,session:selected,lang:lang(),data:data,renderLawRail:lawNumberRail,hasDraft:function(){return Array.from(host.querySelectorAll("textarea")).some(function(a){return String(a.value||"").trim().length>0;});}};}
  function readRoute(key){try{return JSON.parse(root.sessionStorage.getItem(key)||"null");}catch(_){return null;}}
  function writeRoute(key,value){try{root.sessionStorage.setItem(key,JSON.stringify(value));}catch(_){}}
  var lastRoute=readRoute(continuityKey);
  if(!validAdaptation(lastRoute))lastRoute=null;

  async function loadAssistanceLabels(){
   if(!learningRounds||!learningRounds.enabled())return;
   try{var r=await cloud.db().from("lex_learning_events").select("item_id").eq("student_id",uid).eq("course_id",COURSE).eq("session_number",selected).eq("event_type","hint_shown").limit(100);if(!r.error)(r.data||[]).forEach(function(x){if(x.item_id)hintedItems.add(x.item_id);});}catch(_){}
  }
  async function updateGlossaryAccess(){
   glossaryAllowed=false; // Failed checks are always closed, never guessed from browser state.
   try{
    if(root.LEX_GLOSSARY_ACCESS)glossaryAllowed=await root.LEX_GLOSSARY_ACCESS.check(cloud);
   }catch(_){glossaryAllowed=false;}
  }
  if(root.LEX_GLOSSARY_ACCESS)root.LEX_GLOSSARY_ACCESS.installLinkGuard(cloud);
  try{if(cloud.getConsent)acceptedAi=!!await cloud.getConsent("lexlearn-ai-grading-v1","external_ai_grading");}catch(_){}
  function gradingMessage(){
   if(gradingIssue==='queued')return t("إجابتك محفوظة، والتصحيح مستمر تلقائيًا. يمكنك متابعة التدريب أو العودة لاحقًا.","Your answer is saved and assessment continues automatically. You can continue practising or return later.");
   if(gradingIssue==='approved_rubric_required'||gradingIssue==='approved_sources_required')return t("لم تتمكن الخدمة من تحميل معايير السؤال ومصادره. إجابتك محفوظة؛ أعد التصحيح من الزر أدناه.","The question criteria or sources could not load. Your answer is saved; retry below.");
   if(gradingIssue==='answer_retry_limit')return t("لم نحصل على نتيجة مؤكدة بعد المحاولات المتاحة لهذه الإجابة. إجابتك محفوظة ولم تُحتسب صفرًا.","No confirmed result was obtained within this answer’s retry allowance. Your answer is saved and has not been scored zero.");
   if(gradingIssue==='provider_rate_limited')return t("توقف التصحيح بسبب حد الطلبات المؤقت. أعد المحاولة الآمنة لاحقًا دون إعادة كتابة الإجابة.","Assessment was rate-limited. Try the bounded safe retry later without rewriting the answer.");
   if(gradingIssue==='provider_timeout')return t("استغرق التصحيح وقتًا أطول من المتاح. إجابتك محفوظة؛ أعد التصحيح من الزر أدناه.","Assessment took longer than the available time. Your answer is saved; retry below.");
   return t("لم يكتمل التصحيح الآلي. إجابتك محفوظة؛ أعد التصحيح من الزر أدناه لتظهر النتيجة والملاحظات.","Automatic assessment did not complete. Your answer is saved; retry below to see the result and feedback.");
  }
  async function requestAssessment(itemId){
   try{var result=await cloud.gradeTrainingAi(selected,itemId);if(!result||!(result.status==="preliminary_ai"||result.status==="nonanswer_zero"))gradingIssue=result&&["queued","processing"].includes(result.status)?"queued":result&&result.reason||"assessment_unconfirmed";return result;}
   catch(error){gradingIssue=error&&error.code||error&&error.message||"assessment_unavailable";throw error;}
  }
  async function refreshAdaptation(){
   var summary=null;
   if(cloud.trainingAiSummary)try{summary=await cloud.trainingAiSummary();}catch(_){}
   adaptation=chooseAdaptation(summary,progressRows,lastRoute);
   // A failed/empty read cannot erase a verified previous route.
   if(validAdaptation(adaptation)&&(adaptation.status==="preliminary_evidence"||adaptation.continuity==="awaiting_recovery")){
    lastRoute={skills:adaptation.skills,priority:adaptation.priority,status:adaptation.status};
    writeRoute(continuityKey,lastRoute);
   }
   // A started session's order stays stable, including a reload in the same tab.
   // New server evidence changes only the next newly opened session.
   if(sessionPriority===null){
    var stored=readRoute(sessionRouteKey);
    sessionPriority=["recall","understanding","foundation"].includes(stored)?stored:adaptation.priority;
    writeRoute(sessionRouteKey,sessionPriority);
   }
  }
  async function loadProgress(){
   progressRows=(data.saved||[]).map(function(x){return Object.assign({},x,{session_number:selected});});historyAvailable=false;
   try{
    var client=cloud.db(),from=1;
    var response=await client.from("student_training_answers").select("session_number,item_id,dimension,evaluation,submitted_at").eq("user_id",uid).eq("course_id",COURSE).gte("session_number",from).lte("session_number",selected).order("session_number",{ascending:true}).limit(250);
    if(response.error||!Array.isArray(response.data))return;
    var rowsByTask=new Map();
    progressRows.forEach(function(x){rowsByTask.set(x.session_number+":"+x.item_id,x);});
    response.data.forEach(function(x){rowsByTask.set(x.session_number+":"+x.item_id,x);});
    progressRows=Array.from(rowsByTask.values());historyAvailable=true;
    data.saved=(data.saved||[]).map(function(x){var fresh=rowsByTask.get(selected+":"+x.item_id);return fresh?Object.assign({},x,{evaluation:fresh.evaluation,dimension:fresh.dimension}):x;});
   }catch(_){}
  }
  var programLabels=Array.from({length:30},function(_,i){return (i+1)%5===0?
    t("تقييم ومراجعة الأسبوع ","Week checkpoint ")+Math.ceil((i+1)/5):
    t("الجلسة ","Session ")+(i+1);});
  function nav(){
   return "<div class='heading'><div><b>"+t("مسارك التدريبي المتكيف","Your adaptive learning path")+"</b><p>"+t("المقرر: نظرية الحق • 6 أسابيع • 30 جلسة • نتائج لكل طالب","Theory of Rights • 6 weeks • 30 sessions • individual results")+"</p>"+lawContext([])+"</div><a href='student"+(lang()==="en"?"-en":"")+".html'>"+t("حساب الطالب","Student account")+"</a></div>"+
   (root.LEX_GLOSSARY&&root.LEX_GLOSSARY_ACCESS?root.LEX_GLOSSARY_ACCESS.linkHtml(glossaryAllowed,lang()):"")+"<p class='scope' role='note'>"+t("تدريب يتكيف مع أدائك، مع حفظ إجاباتك وتقدمك في حسابك. النتائج مؤشرات تدريبية والمشرف يتابع تقدمك، وليست درجات جامعية معتمدة.","Practice adapts to your performance, with answers and progress saved to your account. Results are training indicators instructor oversight only, not certified university marks.")+"</p>"+
   "<p class='overview'>"+t("التقدم المحفوظ: ","Verified practice progress: ")+overview.completed_count+" / 30 · "+t("الجلسة الحالية: ","Current session: ")+overview.unlocked+"</p>"+
   "<div class='levelStrip'>"+Array.from({length:6},function(_,i){
    var level=i+1,start=i*5+1,end=level*5,done=overview.completed_count>=end,unlocked=overview.unlocked>=start;
    var label=t("المستوى ","Level ")+level+(done?t(" · مكتمل ✓"," · completed ✓"):t(" · "," · ")+Math.max(0,Math.min(5,overview.completed_count-i*5))+" / 5");
    return unlocked?"<a class='levelCard "+(done?"complete":"")+"' href='"+url(done?end:Math.min(end,overview.unlocked))+"'>"+label+"</a>":"<span class='levelCard locked' aria-disabled='true'>"+label+" 🔒</span>";
   }).join("")+"</div><details class='allSessions'><summary>"+t("عرض جلسات البرنامج الثلاثين","Show all 30 programme sessions")+"</summary><div class='sessionGrid'>"+programLabels.map(function(v,i){
    var n=i+1,done=n<=overview.completed_count,active=n===selected,locked=n>overview.unlocked;
    return locked?"<span class='session locked' aria-disabled='true'>"+esc(v)+" 🔒</span>":
    "<a class='session "+(done?"complete ":"")+(active?"active":"")+"' href='"+url(n)+"'>"+esc(v)+(done?" ✓":"")+"</a>";
   }).join("")+"</div></details>";
  }
  async function open(n){
   busy=true;show(nav()+"<p role='status'>"+t("جارٍ تأكيد صلاحية الجلسة...","Verifying session access...")+"</p>");
   try{
    var result=await cloud.studentLifecycleRpc("trainingOpen",{courseId:COURSE,session:n});
    if(!result||!result.allowed||!Array.isArray(result.tasks)||!Array.isArray(result.saved))throw Error(result&&result.reason||"invalid_session");
    selected=n;data=result;studyRead=false;sessionPriority=null;sessionRouteKey=continuityKey+":session:"+selected;
    // Do not silently regrade saved work on navigation; use explicit retry controls.
    await loadProgress();await refreshAdaptation();await updateGlossaryAccess();busy=false;render();
   }catch(e){reportError(e);}
  }
  function render(){
   if(!data)return;
   if(stopQueueWatch)stopQueueWatch();
   // Read-only result updates: never enqueue paid grading or rewrite answers.
   var pendingRows=(data.saved||[]).filter(pendingGrade),refreshPendingScores=null;
   if(pendingRows.length&&acceptedAi){
    var stopped=false,refreshing=false,timer=null,checks=0;
    async function readPendingScores(){
     if(stopped||refreshing||busy||Array.from(host.querySelectorAll("textarea")).some(function(f){return f.value.trim();}))return false;
     refreshing=true;
     try{
      var before=JSON.stringify((data.saved||[]).map(function(v){return [v.item_id,v.evaluation];}));
      var updated=await cloud.studentLifecycleRpc("trainingOpen",{courseId:COURSE,session:selected});
      if(stopped||!updated||!updated.allowed||!Array.isArray(updated.saved))return false;
      data=updated;
      await loadProgress();
      if(stopped)return false;
      var after=JSON.stringify((data.saved||[]).map(function(v){return [v.item_id,v.evaluation];}));
      if(before!==after){await refreshAdaptation();render();return true;}
      return false;
     }finally{refreshing=false;}
    }
    function schedule(delay){if(!stopped&&checks<20)timer=setTimeout(check,delay);}
    async function check(){
     if(stopped)return;
     if(root.document&&root.document.hidden){schedule(25000);return;}
     checks++;
     try{if(await readPendingScores())return;}catch(_){}
     schedule(Math.min(30000,12000+checks*2000));
    }
    var ids=pendingRows.filter(queuedGrade).map(function(v){return v.evaluation.queue_job_id;});
    var stopJobs=cloud.watchGradeJobs&&ids.length?cloud.watchGradeJobs(ids,readPendingScores):null;
    schedule(12000); // Read-only fallback if queue notification is absent or delayed.
    stopQueueWatch=function(){stopped=true;clearTimeout(timer);if(stopJobs)stopJobs();};
    refreshPendingScores=readPendingScores;
   }
   if(!studyRead&&!(data.saved||[]).length&&!data.completed&&root.LEX_LEGAL_STUDY){
    var sourceIds=[];(data.tasks||[]).forEach(function(q){sourceIds=sourceIds.concat(q.sources||[]);});
    var reading=root.LEX_LEGAL_STUDY.render(sourceIds,lang());
    if(reading){
     show(nav()+reading);
     if(glossaryAllowed&&root.LEX_GLOSSARY)root.LEX_GLOSSARY.bindArticle(host.querySelector(".legalStudy"));
     host.querySelector("#beginLegalQuestions").onclick=function(){studyRead=true;render();};
     return;
    }
   }
   var saved=data.saved||[],remaining=orderedTasks(data.tasks,saved,sessionPriority||"foundation");
   var next=remaining[0],completed=data.completed;
   var name=t("الأسبوع ","Week ")+Math.ceil(selected/5)+" · "+programLabels[selected-1];
   var why="";
   var currentView=selected===overview.unlocked||(completed&&selected===overview.completed_count);
   why+=unifiedProgressHtml(progressDisplay(adaptation,progressRows,selected,historyAvailable,currentView,saved,data.tasks.length,sessionPriority),!completed,currentView);
   why+=learningOverview(adaptation);
   if(adaptation&&adaptation.continuity==="awaiting_recovery")why+="<p class='scope' role='status'>"+t("يستمر التدريب وفق آخر مسار موثوق. ستُحدّث أولوية الجلسات القادمة بعد استكمال التصحيح.","Practice continues on your last reliable path. Future session priorities update after assessment recovery.")+"</p>";
    if(aiUnavailable)why+="<p role='status'>"+t("تم حفظ الإجابة، لكن التصحيح لم يكتمل. يمكنك إعادة المحاولة.","Your answer was saved, but assessment is incomplete. You can retry.")+"</p>";
   var completedFeedback=(next&&next.dimension==="recall"?[]:saved).map(function(v,index){
    var task=(data.tasks||[]).find(function(q){return q.id===v.item_id;});
    return "<details class='past lexPastAnswer'><summary>"+(hintedItems.has(v.item_id)?"<span class='roundAssistanceLabel'>"+t("محاولة بمساعدة · ","Assisted attempt · ")+"</span>":"")+esc(previousAnswerTitle(v,task))+" <span class='lexPastTag'>"+t("مكتملة","Completed")+"</span></summary>"+lawContext(task&&task.sources)+"<p style='white-space:pre-wrap'>"+esc(v.answer_text)+"</p>"+feedback(v)+(needsAssessment(v)&&acceptedAi&&cloud.gradeTrainingAi?"<button type='button' id='retryGrade"+index+"'>"+t("أعد تصحيح هذه الإجابة","Retry assessment of this answer")+"</button>":"")+"</details>";
   }).join("");
   var resume=next?"<section class='learnerWelcome'><div><h2>"+t("تدريبك التالي جاهز","Your next practice is ready")+"</h2><p>"+t("إجاباتك السابقة محفوظة؛ أكمل خطوة واحدة الآن.","Your previous answers are saved. Continue one step at a time.")+"</p></div><a href='#currentPractice'>"+t("أكمل تدريبك","Continue practice")+"</a></section>":"";
   var stageKind=next&&["recall","understanding","exam_execution"].includes(next.dimension)?next.dimension:"foundation";
    // Distinguish task types visually; assessment fields and progression stay unchanged.
    var main="<div id='learningRoundSlot'></div>"+resume+"<section class='stage stage--"+stageKind+"'>"+(next&&!completed?lawNumberRail(next,lang()):"")+"<h1>"+esc(name)+"</h1>"+why+
    "<p>"+t("أُرسلت ","Saved ")+saved.length+" / "+data.tasks.length+t(" إجابات محفوظة في حسابك."," answers to your account.")+"</p>"+
    completedFeedback;
   if(saved.some(heldGrade))main+="<p class='assessmentRecovery' role='status'>"+t("هناك إجابات محفوظة تنتظر استكمال التصحيح بأمان. لم تُحتسب صفرًا، فلا تعِد إرسالها.","Saved answers await safe recovery. No zero was issued; do not resubmit.")+"</p>";
   if(pendingRows.length&&acceptedAi)main+="<p class='assessmentRecovery' role='status'>"+t("التصحيح جارٍ في الخلفية. لا حاجة لإعادة إرسال الإجابات.","Assessment continues in the background. Do not resubmit answers.")+" <button type='button' id='refreshGradesNow'>"+t("تحديث النسب الآن","Refresh percentages now")+"</button></p>";
   if(completed){
    main+=progressHtml(progressRows,selected,historyAvailable);
    if(learningRounds&&learningRounds.enabled())main+="<div id='learningPracticeSlot'></div>";
    // Non-credit recall and role challenges are shown only AFTER official session completion.
    if(root.LEX_CONFIG?.learningExtensionsV1===true&&root.LEX_LEARNER_EXTENSIONS&&root.LEX_LEARNER_EXTENSIONS.eligibleReview(selected))main+="<div id='lexReviewSlot'></div>";
    if(root.LEX_CONFIG?.learningExtensionsV1===true&&root.LEX_LEARNER_EXTENSIONS&&root.LEX_LEARNER_EXTENSIONS.isMilestone(selected)&&!(learningRounds&&learningRounds.enabled()))main+="<div id='lexCareerSlot'></div>";
    if(saved.some(needsAssessment)&&acceptedAi&&cloud.gradeTrainingAi)main+="<div class='assessmentRecovery' role='status'><p>"+gradingMessage()+"</p><button type='button' id='retrySessionGrades'>"+t("أعد تصحيح إجابات الجلسة","Retry session assessment")+"</button><p id='sessionGradeStatus' aria-live='polite'></p></div>";
    main+="<h2>"+t("اكتملت تدريبات الجلسة","Practice session completed")+"</h2>"+
    "<p>"+t("إجاباتك محفوظة. يمكنك متابعة الجلسة التالية.","Your answers are saved. You can continue to the next session.")+"</p>"+
    (selected<30?"<button type='button' id='nextSession'>"+(selected%5===0?t("انتقل إلى المستوى ","Continue to level ")+(Math.ceil(selected/5)+1):t("انتقل للجلسة التالية","Continue to next session"))+"</button>":
     "<p role='status'>"+t("اكتملت الجلسات التدريبية الثلاثون. احتفظ بنتائجك للمراجعة.","All 30 practice sessions completed; your results remain saved for review.")+"</p>"+(glossaryAllowed&&root.LEX_GLOSSARY&&root.LEX_GLOSSARY_ACCESS?"<p>"+t("الخطوة الختامية: راجع المصطلحات التي جمعتها واختبر تذكرك وفهمك لها.","Final step: review your saved terms and check your recall and understanding.")+"</p><p>"+root.LEX_GLOSSARY_ACCESS.linkHtml(true,lang())+"</p>":""));
   }else if(next){
    var style=root.LEX_QUESTION_STYLE||root.LEX_BEGINNER_PROMPTS;
    var prompt=style?style.prepare(next,lang()):(lang()==="en"?next.prompt_en:next.prompt_ar);
    if(root.LEX_LEGAL_STUDY)prompt=root.LEX_LEGAL_STUDY.qualify(prompt,lang());
    var guide=root.LEX_LEGAL_CASE_GUIDE;
    var guided=next.dimension==="exam_execution"&&guide&&guide.parse(prompt,lang());
    var splitAnswers=!guided&&style&&style.hasThreeParts&&style.hasThreeParts(prompt);
    main+="<h2 id='currentPractice' tabindex='-1'>"+esc((lang()==="en"?next.title_en:next.title_ar)||weakName(next.dimension))+"</h2>"+
      lawContext(next.sources)+"<p class='taskType'>"+t("تدريب على: ","Focus: ")+esc(weakName(next.dimension))+"</p>";
    if(guided){
     // The preserved legal question is presented one step at a time, but the
     // answer goes to the existing server rubric with explicit section headings.
     main+="<div id='legalExamGuide'></div>";
    }else{
     main+=(splitAnswers?"":style&&style.render?
       style.render(prompt,lang()):
       "<div class='prompt' style='white-space:pre-wrap'>"+esc(prompt)+"</div>")+
      (splitAnswers?style.answerFields("adaptiveEssay",lang(),4000,prompt):
      "<label for='adaptiveEssay'>"+t("اكتب إجابتك القانونية بأسلوبك","Write your legal explanation in your own words")+"</label>"+
      "<textarea id='adaptiveEssay' rows='7' maxlength='4000' placeholder='"+t("اكتب إجابتك بأسلوبك...","Write your answer in your own words...")+"'></textarea>")+
      "<button type='button' id='adaptiveSubmit'>"+t("احفظ الإجابة وحللها ثم انتقل","Save, analyse, and continue")+"</button>";
    }
    main+="<button type='button' id='adaptiveUnknown'>"+t("لا أعرف الإجابة — أعطني تلميحًا","I don't know — give me a hint")+"</button>"+
      "<div id='answerSaveProgress'></div><p id='adaptiveError' role='alert' aria-live='polite'></p>";
   }
   main+="</section>";
   show(nav()+main);
   if(learningRounds&&learningRounds.enabled()){learningRounds.mountRound(host.querySelector("#learningRoundSlot"),roundOptions());if(completed)learningRounds.mountPractice(host.querySelector("#learningPracticeSlot"),roundOptions());}
   if(splitAnswers&&style.bindAnswerFields)style.bindAnswerFields(host,"adaptiveEssay");
   if(next&&next.dimension==="understanding"&&root.LEX_COMPARISON_CARDS){
    root.LEX_COMPARISON_CARDS.mount(host,lang());
   }
   if(completed&&root.LEX_CONFIG?.learningExtensionsV1===true&&root.LEX_LEARNER_EXTENSIONS){
    root.LEX_LEARNER_EXTENSIONS.mountReview(host.querySelector("#lexReviewSlot"),{cloud:cloud,uid:uid,session:selected,lang:lang(),renderLawRail:lawNumberRail});
    root.LEX_LEARNER_EXTENSIONS.mountCareerCard(host.querySelector("#lexCareerSlot"),{session:selected,lang:lang()});
   }
   var refreshButton=host.querySelector("#refreshGradesNow");
   if(refreshButton&&refreshPendingScores)refreshButton.onclick=async function(){
    refreshButton.disabled=true;refreshButton.textContent=t("نراجع النتائج المحفوظة…","Checking saved results…");
    try{if(await refreshPendingScores())return;}catch(_){}
    if(refreshButton.isConnected!==false){refreshButton.disabled=false;refreshButton.textContent=t("تحديث النسب الآن","Refresh percentages now");}
   };
   if(completed&&root.LEX_MOMENTS)root.LEX_MOMENTS.bindDownload(host,momentData(progressRows,selected),lang());
   saved.forEach(function(v,index){var retry=host.querySelector("#retryGrade"+index);if(retry)retry.onclick=async function(){
    if(busy)return;busy=true;retry.disabled=true;retry.textContent=t("نصحح إجابتك…","Assessing your answer…");
    var wait=startGradingWait({name:learnerDisplayName,language:lang(),dimension:v.dimension,stage:"grading"});
    if(wait)wait.setPhase("grading");
    try{var graded=await requestAssessment(v.item_id);aiUnavailable=!graded||!(graded.status==="preliminary_ai"||graded.status==="nonanswer_zero"||graded.status==="queued"||graded.status==="processing");
     var reread=await cloud.studentLifecycleRpc("trainingOpen",{courseId:COURSE,session:selected});
     if(!reread||!reread.allowed||!Array.isArray(reread.saved))throw Error("grade_readback_failed");
     data=reread;await loadProgress();await refreshAdaptation();busy=false;render();
    }catch(_){busy=false;retry.disabled=false;retry.textContent=t("التصحيح غير متاح الآن؛ حاول لاحقًا","Assessment unavailable; retry later");}
    finally{if(wait)wait.finish();}
   };});
   var allRetry=host.querySelector("#retrySessionGrades");
   if(allRetry)allRetry.onclick=async function(){
    if(busy)return;busy=true;allRetry.disabled=true;
    var missing=saved.filter(needsAssessment),note=host.querySelector("#sessionGradeStatus");
    var wait=startGradingWait({name:learnerDisplayName,language:lang(),dimension:"exam_execution",stage:"grading"});
    if(wait)wait.setPhase("grading");
    for(var i=0;i<missing.length;i++){
     if(note)note.textContent=t("نصحح الإجابة ","Assessing answer ")+(i+1)+" / "+missing.length;
     if(wait)wait.setStep(i+1,missing.length);
     try{var outcome=await requestAssessment(missing[i].item_id);aiUnavailable=!outcome||!(outcome.status==="preliminary_ai"||outcome.status==="nonanswer_zero"||outcome.status==="queued"||outcome.status==="processing");}catch(_){aiUnavailable=true;}
    }
    try{var updated=await cloud.studentLifecycleRpc("trainingOpen",{courseId:COURSE,session:selected});if(!updated||!updated.allowed||!Array.isArray(updated.saved))throw Error();data=updated;await loadProgress();await refreshAdaptation();busy=false;render();}
    catch(_){busy=false;allRetry.disabled=false;if(note)note.textContent=t("تعذر تحديث النتيجة الآن. أعد المحاولة.","Results could not refresh. Retry.");}
    finally{if(wait)wait.finish();}
   };
   var nextButton=host.querySelector("#nextSession");
   if(nextButton)nextButton.onclick=function(){if(busy)return;var go=function(){root.location.href=url(selected+1);};if(root.LEX_STUDY_COACH&&root.LEX_STUDY_COACH.offerAtBoundary({learnerId:uid,go:go}))return;go();};
   async function submitAnswer(answer,button){
    if(busy)return;
    answer=String(answer||"").trim();
    var error=host.querySelector("#adaptiveError");
    if(!answer){if(error)error.textContent=t("اكتب إجابة أو اضغط «لا أعرف» للحصول على تلميح.","Write an answer or choose I don\u0027t know for a hint.");return;}
    // Include card decisions with the learner's own explanation in the same
    // official answer; no client-side grading or scoring is introduced.
    if(next&&next.dimension==="understanding"&&root.LEX_COMPARISON_CARDS&&
      answer!==t("لا أعلم","I don't know")){
     var cardClassification=root.LEX_COMPARISON_CARDS.answer(host,lang());
     if(cardClassification)answer=cardClassification+"\n"+answer;
    }
    if(answer.length>4000){if(error)error.textContent=t("مجموع النص والتقييم يتجاوز 4000 حرف. اختصر الإجابة.","The answer and card assessment exceed 4,000 characters. Shorten the response.");return;}
    busy=true;button.disabled=true;
    if(error)error.textContent=t("جارٍ حفظ إجابتك وتحليلها...","Saving and performing provisional review...");
    var savingView=host.querySelector("#answerSaveProgress");
    if(savingView&&root.LEX_MOMENTS){if(error)error.textContent="";savingView.innerHTML=root.LEX_MOMENTS.saveProgress("saving",lang());}
    // The wait experience is for EVERY submission, not just students who opted into external AI.
    // Previously the acceptedAi gate suppressed the entire overlay for some students.
    var wait=startGradingWait({name:learnerDisplayName,language:lang(),dimension:next.dimension,stage:"saving"});
    try{
     var v=await cloud.studentLifecycleRpc("trainingSubmit",{courseId:COURSE,session:selected,itemId:next.id,answer:answer});
     if(v&&v.status==="hint_required"){
      if(learningRounds&&learningRounds.enabled()){
       var hintLogged=await learningRounds.event(roundOptions(),'hint_shown',{itemId:next.id},true);
       if(!hintLogged){if(savingView)savingView.innerHTML='';if(error)error.textContent=t('تعذر فتح التلميح الآن. يمكنك متابعة الإجابة أو العودة لاحقًا.','The hint cannot open now. You can continue answering or return later.');busy=false;button.disabled=false;return;}
       hintedItems.add(next.id);
      }
      if(savingView)savingView.innerHTML="";
      if(error)error.textContent=String((lang()==="en"?v.hint_en:v.hint_ar)||t("ابدأ بأحد شروط القاعدة وحاول مرة ثانية.","Start with one rule condition and try again."));
      busy=false;button.disabled=false;return;
     }
     if(!v||!v.allowed||!v.saved||!byId(v.saved,next.id))throw Error("answer_not_verified");
     if(savingView&&root.LEX_MOMENTS)savingView.innerHTML=root.LEX_MOMENTS.saveProgress("assessment",lang());
     if(wait&&acceptedAi&&cloud.gradeTrainingAi)wait.setPhase("grading");
     aiUnavailable=false;
     if(acceptedAi&&cloud.gradeTrainingAi){
      try{var ai=await requestAssessment(next.id);aiUnavailable=!ai||!(ai.status==="preliminary_ai"||ai.status==="nonanswer_zero"||ai.status==="queued"||ai.status==="processing");}
      catch(_){aiUnavailable=true;}
     }
     var checked=await cloud.studentLifecycleRpc("trainingOpen",{courseId:COURSE,session:selected});
     if(!checked||!checked.allowed||!byId(checked.saved,next.id))throw Error("answer_readback_failed");
     if(learningRounds&&learningRounds.enabled())await learningRounds.event(roundOptions(),'answer_saved',{itemId:next.id});
     data=checked;await loadProgress();await refreshAdaptation();await updateGlossaryAccess();
     if(data.completed){
      var fresh=await cloud.studentLifecycleRpc("trainingOverview",{courseId:COURSE});
      if(fresh&&fresh.allowed)overview=fresh;
     }
     busy=false;render();
     if(data.completed&&root.LEX_STUDY_COACH)root.LEX_STUDY_COACH.recordCompleted(uid,selected);
     if(data.completed&&root.LEX_SESSION_MOMENTS)root.LEX_SESSION_MOMENTS.show(selected,lang(),uid+":"+COURSE+":"+selected,momentData(progressRows,selected));
     if(data.completed&&selected%5===0&&overview.completed_count>=selected&&root.LEX_MOMENTS)root.LEX_MOMENTS.celebrate((root.document.querySelector&&root.document.querySelector(".sessionMomentDialog[open]"))||host,uid+":"+COURSE+":"+selected);
    }catch(e){
     busy=false;button.disabled=false;
     if(savingView)savingView.innerHTML="";
     if(error)error.textContent=t("تعذر تأكيد حفظ الإجابة. إجابتك ما زالت هنا؛ تحقق من الاتصال ثم أعد المحاولة.","We could not confirm your answer was saved. Your text is still here; check the connection and try again.");
    }finally{if(wait)wait.finish();}
   }
   if(next){
    var unknown=host.querySelector("#adaptiveUnknown");
    if(unknown)unknown.onclick=function(){return submitAnswer(lang()==="en"?"I don't know":"لا أعلم",this);};
   }
   if(next&&guided){
    guide.mount(host.querySelector("#legalExamGuide"),{prompt:prompt,language:lang(),onSubmit:submitAnswer});
   }else if(next){
    var submit=host.querySelector("#adaptiveSubmit");
    if(submit)submit.onclick=function(){
     if(!splitAnswers)return submitAnswer(host.querySelector("#adaptiveEssay").value,this);
     var parts=style.collectAnswers(host,"adaptiveEssay",lang(),4000);
     var error=host.querySelector("#adaptiveError");
     if(parts.tooLong){if(error)error.textContent=t("مجموع الإجابات يتجاوز 4000 حرف. اختصر النص ثم أعد المحاولة.","The combined answers exceed 4,000 characters. Shorten them and retry.");return;}
     if(parts.missing>0&&parts.missing<3&&!root.confirm(t("بعض الأسئلة بلا إجابة. هل تريد إرسال الإجابات المتاحة؟","Some questions are unanswered. Submit the available answers?")))return;
     return submitAnswer(parts.text,this);
    };
   }
  }
  await loadAssistanceLabels();
  await open(selected);
 }catch(e){reportError(e);}
}
root.LEX_STUDENT_PATH={mount:boot,lawNumberRail:lawNumberRail,noHtmlScore:noHtmlScore,previousAnswerTitle:previousAnswerTitle,progressModel:progressModel,progressHtml:progressHtml,progressDisplay:progressDisplay,unifiedProgressHtml:unifiedProgressHtml,closedWithoutScore:closedWithoutScore,heldGrade:heldGrade,needsAssessment:needsAssessment,chooseAdaptation:chooseAdaptation,deriveAdaptation:deriveAdaptation,orderedTasks:orderedTasks,recoveryPending:recoveryPending};
if(typeof module!=="undefined"&&module.exports)module.exports=root.LEX_STUDENT_PATH;
})(typeof window!=="undefined"?window:globalThis);








