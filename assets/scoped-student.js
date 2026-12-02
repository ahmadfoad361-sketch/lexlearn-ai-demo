(function(root){
"use strict";
const STAGE="https://htctvnznmimylwvtwtnv.supabase.co";
function routeDecision(profile,config,route){
 if(!profile||profile.role!=="student"||profile.active!==true||profile.account_status!=="active")return "sign_in";
 if(profile.country_code==="qa")return "legacy_qa";
 if(!profile.country_code||profile.country_code==="other")return "country_required";
 if(profile.must_change_password===true)return "password_required";
 if(config?.supabaseUrl!==STAGE||config?.mode!=="staging")return "course_not_released";
 if(!route)return "resolve";
 if(route.status!=="route_identified_requires_lifecycle")return route.status||"course_not_released";
 if(!route.course||route.course.country_code!==profile.country_code||typeof route.course.course_id!=="string"||!route.course.course_id)return "scope_mismatch";
 return "open";
}
// A confirmed server save is distinct from a subsequent view refresh.
async function saveAndRefresh(save,refresh,onSaved){
 let response;
 try{response=await save();if(!response?.response_id)return "unconfirmed";}catch{return "unconfirmed";}
 onSaved();
 try{await refresh();return "saved";}catch{return "saved_refresh_failed";}
}
if(typeof module==="object"&&module.exports)module.exports={routeDecision,saveAndRefresh};
if(!root?.document)return;
const doc=root.document,app=doc.getElementById("scopedApp"),en=new URLSearchParams(root.location.search).get("lang")==="en",lang=en?"en":"ar",t=(ar,eng)=>en?eng:ar;
doc.documentElement.lang=lang;doc.documentElement.dir=en?"ltr":"rtl";doc.title=t("LexLearn — مسار الطالب","LexLearn — Student pathway");
doc.getElementById("portalLabel").textContent=t("مسار الطالب","Student pathway");
const sw=doc.getElementById("switchLang");sw.href="?lang="+(en?"ar":"en");sw.textContent=t("English","العربية");
const logout=doc.getElementById("logout");logout.textContent=t("تسجيل الخروج","Sign out");
let cloud=root.LEX_CLOUD,db=null,profile=null,course=null,activeRun=null,busy=false,drafts=new Map();
function el(tag,txt,cls){const x=doc.createElement(tag);if(txt!==undefined)x.textContent=txt;if(cls)x.className=cls;return x;}
function link(href,txt){const x=el("a",txt);x.href=href;return x;}
function btn(txt,fn){const x=el("button",txt,"btn primary");x.type="button";x.onclick=fn;return x;}
function replace(...nodes){app.replaceChildren(...nodes);}
function card(...nodes){const section=el("section",undefined,"stageCard");section.append(...nodes);return section;}
function notice(code){const messages={
 sign_in:[ "سجّل الدخول إلى حساب الطالب.","Sign in to your student account."],
 country_required:["يجب تحديد الدولة والكلية في حسابك أولًا. راجع المشرف.","Your country and faculty must be specified in your account. Contact the supervisor."],
 password_required:["يلزم استكمال تغيير كلمة المرور قبل بدء التدريب. تواصل مع المشرف إذا تعذر ذلك.","Change your password before training. Contact the supervisor if necessary."],
 enrollment_required:["لم يتم إسناد المقرر إلى حسابك بعد.","This course has not been assigned to your account yet."],
 faculty_details_required:["بيانات الجامعة والكلية والسنة الدراسية غير مكتملة.","University, faculty and year details are incomplete."],
 scope_mismatch:["تعذر التحقق من تطابق المقرر مع دولة حسابك.","The course could not be matched to your account country."],
 no_verified_faculty_course:["لا يوجد مقرر معتمد مطابق لبيانات كليتك حتى الآن.","No verified course matches your faculty yet."],
 ambiguous_faculty_course:["يوجد تعارض في تحديد المقرر. راجع المشرف.","Course selection is ambiguous. Contact the supervisor."],
 course_not_released:["المسار الخاص بدولتك قيد المراجعة والإعداد. لن تُعرض عليك أسئلة دولة أخرى.","Your country's pathway is under review. Questions from another country will not be shown."],
 access_or_release_blocked:["المسار غير متاح لحسابك حاليًا. راجع المشرف للتحقق من التسجيل والاعتماد.","This pathway is not available to your account. Ask the supervisor to verify enrollment and release."],
 temporarily_unavailable:["تعذر التحقق من المسار. لا تُفقد الإجابات المحفوظة.","Pathway verification failed. Saved answers are not lost."]
 };const m=messages[code]||messages.course_not_released;
 replace(card(el("h1",t("مسارك القانوني","Your legal pathway")),el("p",t(m[0],m[1]),"status"),link(en?"student-login-en.html":"student-login.html",t("تسجيل الدخول","Sign in"))));
}
async function invoke(name,body){const r=await db.functions.invoke(name,{body});if(r.error)throw Error("temporarily_unavailable");if(!r.data||typeof r.data!=="object")throw Error("temporarily_unavailable");return r.data;}
const AI_NOTICE="lexlearn-ai-grading-v1",AI_TYPE="external_ai_grading";
function consentAction(label,accepted,after){const button=btn(label,async()=>{if(busy)return;busy=true;button.disabled=true;try{const saved=await cloud.recordConsent(AI_NOTICE,AI_TYPE,accepted);if(!saved||saved.accepted!==accepted||saved.notice_version!==AI_NOTICE)throw Error("consent_not_saved");busy=false;await after();}catch{busy=false;button.disabled=false;app.appendChild(el("p",t("تعذر حفظ قرارك. أعد المحاولة.","Your decision could not be saved. Please retry."),"status"));}});return button;}
function showConsent(){replace(el("h1",t("موافقتك على التصحيح الذكي","Your consent to AI grading")),el("p",t("يستخدم LexLearn خدمة OpenAI لتقييم نص إجابتك ومعايير السؤال. لا نرسل اسم حسابك أو بريده أو رقم هاتفه ضمن طلب التصحيح. تجنب كتابة أي بيانات شخصية في إجاباتك. تحفظ إجاباتك ونتائجك وفق سياسة الخصوصية، والتقدير مبدئي وليس درجة جامعية معتمدة.","LexLearn uses OpenAI to assess your answer text against the task rubric. Your account name, email and phone are not included in the grading request. Do not include personal details in your answers. Answers and results are stored under the privacy policy; estimates are preliminary, not accredited grades.")),el("p",t("الموافقة اختيارية؛ عدم الموافقة أو سحبها يوقف إرسال إجابات جديدة للتصحيح الذكي، دون حذف ما سبق حفظه. ويمكن مراجعة المشرف بشأن البدائل المتاحة.","Consent is optional. Refusal or withdrawal stops new AI grading submissions without deleting previously saved work. Ask your supervisor about available alternatives.")),link(en?"privacy-en.html":"privacy.html",t("سياسة الخصوصية","Privacy policy")),consentAction(t("أوافق على التصحيح الذكي","I consent to AI grading"),true,async()=>{await startWithConsent();}),consentAction(t("لا أوافق","I do not consent"),false,async()=>{showConsentDeclined();}));}
function showConsentDeclined(){replace(el("h1",t("التصحيح الذكي متوقف","AI grading paused")),el("p",t("تم حفظ قرارك. لن يبدأ تصحيح جديد دون موافقتك؛ راجع المشرف بشأن البدائل.","Your decision was saved. No new AI grading will start without your consent; ask your supervisor about alternatives.")),btn(t("مراجعة خيارات الموافقة","Review consent options"),showConsent));}
async function startWithConsent(){if(!await cloud.getConsent(AI_NOTICE,AI_TYPE)){showConsent();return;}await open();}
async function open(){const o=await invoke("lexlearn-scoped-student-v1",{action:"open",course_id:course.course_id});if(!o.course||o.course.id!==course.course_id||o.course.country_code!==profile.country_code||!Array.isArray(o.tasks))throw Error("scope_mismatch");activeRun=o;render(o);}
function render(o){
 const phase={baseline:t("التشخيص الأولي","Baseline assessment"),training:t("التدريب التكيفي","Adaptive training"),post:t("التقييم النهائي","Final assessment"),completed:t("اكتمل المسار","Pathway complete")}[o.phase];
 if(!phase){notice("temporarily_unavailable");return;}
 const title=en&&typeof course.title_en==="string"&&course.title_en.trim()?course.title_en:course.title_ar;
 const heading=card(el("h1",title),el("p",t("المقرر ","Course ")+course.course_code+" · "+course.university+" · "+course.faculty,"meta"),el("h2",phase+(o.session?" · "+t("جلسة ","Session ")+o.session:"")),el("p",t("التقدير تعليمي مبدئي وليس درجة جامعية معتمدة.","Learning estimates are preliminary, not accredited university grades."),"meta"));
 replace(heading);
 const estimates=o.skill_estimates||{},period=o.phase==="completed"?"final":o.phase==="baseline"?"baseline":"current";
 const skills=el("section",undefined,"simpleProfile"),intro=el("div",undefined,"simpleIntro"),copy=el("div");
 copy.append(el("h3",t("مؤشرات مهاراتك","Your skill estimates")),el("p",t("نقيس الحفظ والفهم بصورة متوازنة.","We measure recall and understanding with equal weight."),"skillProfileLead"));intro.append(copy);
 const grid=el("div",undefined,"simpleSkillGrid");
 for(const dim of ["recall","understanding"]){const v=estimates[dim]||{},value=period==="final"?v.final:v.current;grid.insertAdjacentHTML("beforeend",root.LEX_SKILL_CARD.render({key:dim,value,lang,period}));}
 skills.append(intro,grid,el("p",t("الدرجات الحالية مبنية على آخر الإجابات المصححة؛ لا تعني وحدها نسبة تحسن علمية معتمدة.","Current estimates use recent graded answers; they are not a validated measure of learning gain."),"skillEstimateNote"));
 app.appendChild(skills);
 const actions=el("div",undefined,"scopedActions");const withdraw=consentAction(t("سحب الموافقة على التصحيح الذكي","Withdraw AI grading consent"),false,async()=>{showConsentDeclined();});withdraw.className="btn secondary";actions.appendChild(withdraw);app.appendChild(actions);
 if(o.phase==="completed"){app.appendChild(card(el("p",t("أتممت مراحل المسار.","You completed the pathway."),"status")));return;}
 const style=root.LEX_QUESTION_STYLE;
 for(const task of o.tasks){
  const box=el("section",undefined,"taskCard task");box.appendChild(el("h2",t("المهمة ","Task ")+task.slot));
  const translated=en&&typeof task.prompt_en==="string"&&!!task.prompt_en.trim();
  const prompt=translated?task.prompt_en:task.prompt_ar;
  if(typeof prompt!=="string"||!prompt.trim()){box.appendChild(el("p",t("تعذر عرض نص السؤال المعتمد.","The approved question could not be displayed."),"status"));app.appendChild(box);continue;}
  const promptLang=translated?"en":"ar",question=el("div");question.lang=promptLang;question.dir=promptLang==="ar"?"rtl":"ltr";
  if(en&&!translated)box.appendChild(el("p","Approved question text in Arabic.","meta"));
  const draftKey=o.run_id+":"+o.phase+":"+task.slot;
  const fieldId="scopedAnswer"+String(task.slot).replace(/[^0-9]/g,"");
  const split=task.status==="unanswered"&&style.hasThreeParts(prompt);
  if(split){
   question.innerHTML=style.answerFields(fieldId,promptLang,4000,prompt);
   style.bindAnswerFields(question,fieldId);
  }else{
   question.innerHTML=style.render(prompt,promptLang);
   if(task.status==="unanswered"){
    const label=el("label",t("اكتب إجابتك القانونية بأسلوبك","Write your legal explanation in your own words"));label.htmlFor=fieldId;
    const input=el("textarea");input.id=fieldId;input.rows=7;input.maxLength=4000;input.placeholder=t("اكتب إجابتك بأسلوبك…","Write your answer in your own words…");
    question.append(label,input);
   }
  }
  box.appendChild(question);
  if(task.status==="unanswered"){
   const fields=Array.from(question.querySelectorAll("textarea")),saved=drafts.get(draftKey);
   fields.forEach((f,i)=>{f.value=Array.isArray(saved)?saved[i]||"":typeof saved==="string"&&i===0?saved:"";f.addEventListener("input",()=>drafts.set(draftKey,fields.map(x=>x.value)));});
   const message=el("p",undefined,"meta");message.setAttribute("role","status");
   const submit=btn(t("حفظ الإجابة","Save answer"),async()=>{
    if(busy)return;
    const answer=style.readAnswer(question,fieldId,promptLang,4000);
    if(!answer.text){message.textContent=t("اكتب إجابتك أولًا.","Enter your answer first.");return;}
    if(answer.tooLong){message.textContent=t("يجب ألا يتجاوز مجموع الإجابات 4000 حرف.","Combined answers must not exceed 4000 characters.");return;}
    busy=true;submit.disabled=true;fields.forEach(f=>f.disabled=true);let outcome="unconfirmed";
    try{
     outcome=await saveAndRefresh(()=>invoke("lexlearn-scoped-student-v1",{action:"submit",course_id:course.course_id,run_id:o.run_id,phase:o.phase,slot:task.slot,answer:answer.text}),open,()=>{drafts.delete(draftKey);message.textContent=t("تم حفظ الإجابة.","Answer saved.");});
     if(outcome==="unconfirmed")message.textContent=t("تعذر تأكيد الحفظ. أعد المحاولة بنفس الإجابة.","Save could not be confirmed. Retry with the same answer.");
     if(outcome==="saved_refresh_failed")message.textContent=t("تم حفظ الإجابة، لكن تعذر تحديث الشاشة. استخدم تحديث حالة التصحيح دون إعادة الإرسال.","Your answer was saved, but the view could not refresh. Refresh grading status instead of resubmitting.");
    }finally{busy=false;submit.disabled=outcome!=="unconfirmed";fields.forEach(f=>f.disabled=submit.disabled);}
   });box.append(submit,message);
  }else{
   const status=task.status==="graded"?(Number.isFinite(task.score)?t("تم التصحيح: ","Graded: ")+task.score+"%":t("تم تقييم الإجابة. تظهر النتيجة بعد اكتمال المرحلة.","Answer assessed. Results appear after the stage is complete.")):task.status==="review_required"?t("تحتاج الإجابة إلى مراجعة.","Answer needs review."):t("الإجابة محفوظة وتنتظر التصحيح.","Answer saved; awaiting grading.");
   box.appendChild(el("p",status,"status"));const note=en?task.feedback_en:task.feedback_ar;if(o.phase==="training"&&typeof note==="string"&&note.trim())box.appendChild(el("p",note,"feedback"));
  }
  app.appendChild(box);
 }
 const refresh=btn(t("تحديث حالة التصحيح","Refresh grading status"),async()=>{if(busy)return;busy=true;try{await open();}catch{notice("temporarily_unavailable");}finally{busy=false;}});refresh.className="btn secondary";app.appendChild(refresh);
}
async function boot(){try{if(!cloud?.isConfigured?.()){notice("sign_in");return;}db=cloud.db();profile=await cloud.requireStudent();logout.hidden=false;logout.onclick=async()=>{await cloud.clearStudentSession();root.location.replace(en?"student-login-en.html":"student-login.html");};let d=routeDecision(profile,root.LEX_CONFIG,null);if(d==="legacy_qa"){root.location.replace(en?"student-en.html":"student.html");return;}if(d!=="resolve"){notice(d);return;}const route=await invoke("lexlearn-course-route-preview-v1",{});d=routeDecision(profile,root.LEX_CONFIG,route);if(d!=="open"){notice(d);return;}course=route.course;await startWithConsent();}catch(e){notice(e?.message==="scope_mismatch"?"scope_mismatch":cloud?.sessionFailure?.(e)?"sign_in":"temporarily_unavailable");}}
boot();
})(typeof window!=="undefined"?window:null);