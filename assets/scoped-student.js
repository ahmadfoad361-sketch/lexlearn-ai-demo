(function(root){
"use strict";
const PROJECTS=Object.freeze({staging:"https://htctvnznmimylwvtwtnv.supabase.co",production:"https://emxiuwcuxyljfynnzpnh.supabase.co"});
function routeDecision(profile,config,route){
 if(!profile||profile.role!=="student"||profile.active!==true||profile.account_status!=="active")return "sign_in";
 if(profile.country_code==="qa")return "legacy_qa";
 if(!profile.country_code||profile.country_code==="other")return "country_required";
 if(profile.must_change_password===true)return "password_required";
 if(!Object.prototype.hasOwnProperty.call(PROJECTS,config?.mode)||config?.supabaseUrl!==PROJECTS[config.mode])return "course_not_released";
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
const doc=root.document,app=doc.getElementById("officialDiagnostic")||doc.getElementById("scopedApp"),en=new URLSearchParams(root.location.search).get("lang")==="en",lang=en?"en":"ar",t=(ar,eng)=>en?eng:ar;
doc.documentElement.lang=lang;doc.documentElement.dir=en?"ltr":"rtl";doc.title=t("LexLearn — مسار الطالب","LexLearn — Student pathway");
const pageTitle=doc.getElementById("pageTitle"),pageSubtitle=doc.getElementById("pageSubtitle"),diagNotice=doc.getElementById("diagNotice"),diagFooter=doc.getElementById("diagFooter");
if(pageTitle)pageTitle.textContent=t("التقييم التشخيصي","Diagnostic assessment");
if(pageSubtitle)pageSubtitle.textContent=t("اكتشف نقطة انطلاقك في الحفظ والفهم والتطبيق القانوني","Find your starting point in recall, understanding and legal application");
if(diagNotice)diagNotice.textContent=t("تقييم تعليمي داخل LexLearn، وليس درجة جامعية أو اعتمادًا أكاديميًا مستقلًا. تُحفظ إجاباتك في حسابك.","This is a LexLearn learning assessment, not an accredited university grade. Your answers are saved to your account.");
if(diagFooter)diagFooter.textContent=t("LexLearn — نفهم طريقة تفكيرك، ونبني طريقك.","LexLearn — We understand how you think and build your path.");
const sw=doc.getElementById("switchLang");sw.href="?lang="+(en?"ar":"en");sw.textContent=t("English","العربية");
const logout=doc.getElementById("logout");logout.textContent=t("تسجيل الخروج","Sign out");
let cloud=root.LEX_CLOUD,db=null,profile=null,course=null,activeRun=null,busy=false,drafts=new Map();
function el(tag,txt,cls){const x=doc.createElement(tag);if(txt!==undefined)x.textContent=txt;if(cls)x.className=cls;return x;}
function link(href,txt){const x=el("a",txt);x.href=href;return x;}
function btn(txt,fn){const x=el("button",txt);x.type="button";x.onclick=fn;return x;}
function replace(...nodes){app.replaceChildren(...nodes);}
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
 replace(el("h1",t("مسارك القانوني","Your legal pathway")),el("p",t(m[0],m[1]),"status"),link(en?"student-login-en.html":"student-login.html",t("تسجيل الدخول","Sign in")));
}
function showPasswordGate(){
 const form=el("form",undefined,"passwordGate"),first=el("input"),confirm=el("input"),message=el("p",undefined,"status"),submit=el("button",t("حفظ كلمة المرور والمتابعة","Save password and continue"));
 first.type=confirm.type="password";first.autocomplete=confirm.autocomplete="new-password";first.required=confirm.required=true;first.minLength=confirm.minLength=10;first.maxLength=confirm.maxLength=72;
 first.id="scopedNewPassword";confirm.id="scopedConfirmPassword";submit.type="submit";message.hidden=true;message.setAttribute("role","alert");
 const label1=el("label",t("كلمة المرور الجديدة","New password")),label2=el("label",t("تأكيد كلمة المرور الجديدة","Confirm new password"));
 label1.htmlFor=first.id;label2.htmlFor=confirm.id;
 function error(ar,eng){message.textContent=t(ar,eng);message.hidden=false;}
 form.append(label1,first,label2,confirm,el("p",t("اختر كلمة مرور من 10 رموز على الأقل ولا تتجاوز 72 بايت.","Choose a password of at least 10 characters and no more than 72 bytes."),"meta"),message,submit);
 form.onsubmit=async(event)=>{
  event.preventDefault();if(busy)return;message.hidden=true;
  const password=first.value;
  if(password.length<10||new TextEncoder().encode(password).length>72){error("كلمة المرور يجب أن تكون 10 رموز على الأقل وألا تتجاوز 72 بايت.","Use at least 10 characters and no more than 72 bytes.");return;}
  if(password!==confirm.value){error("كلمتا المرور غير متطابقتين.","Passwords do not match.");return;}
  busy=true;submit.disabled=true;first.disabled=confirm.disabled=true;
  let saved=false;
  const accountId=profile.id,username=profile.username;
  try{
   const result=await cloud.setOwnPassword(password);
   saved=result?.ok===true&&result?.profile?.id===accountId&&result.profile.must_change_password===false;
   if(!saved)throw Error("password_change_unconfirmed");
   // A password change may revoke the old session. Authenticate once with the new credential.
   const fresh=await cloud.signInStudent(username,password);
   if(fresh?.profile?.id!==accountId||fresh.profile.must_change_password!==false)throw Error("new_session_unconfirmed");
   first.value=confirm.value="";busy=false;await boot();
  }catch(e){
   first.value=confirm.value="";
   // Never repeat a password mutation merely because session renewal failed.
   const go=btn(t("تسجيل الدخول بكلمة المرور الجديدة","Sign in with the new password"),async()=>{try{await cloud.clearStudentSession();}catch(_){}root.location.replace(en?"student-login-en.html":"student-login.html");});
   replace(el("h1",saved?t("تم تغيير كلمة المرور","Password changed"):t("تحقق من كلمة المرور الجديدة","Verify your new password")),el("p",saved?t("تم حفظ كلمة المرور الجديدة. سجّل الدخول بها لاستكمال التدريب.","Your new password was saved. Sign in with it to continue training."):t("تعذر تأكيد استجابة الحفظ. سجّل الدخول بكلمة المرور الجديدة للتحقق منها قبل إعادة المحاولة.","The save response could not be confirmed. Sign in with the new password to verify it before retrying."),"status"),go);
  }finally{busy=false;submit.disabled=false;first.disabled=confirm.disabled=false;}
 };
 replace(el("h1",t("اختر كلمة مرور جديدة","Choose a new password")),el("p",t("لأمان حسابك، غيّر كلمة المرور المؤقتة قبل بدء التدريب.","For your account security, change your temporary password before training.")),form);
}
async function invoke(name,body){const r=await db.functions.invoke(name,{body});if(r.error)throw Error("temporarily_unavailable");if(!r.data||typeof r.data!=="object")throw Error("temporarily_unavailable");return r.data;}
const AI_NOTICE="lexlearn-ai-grading-v1",AI_TYPE="external_ai_grading";
function consentAction(label,accepted,after){const button=btn(label,async()=>{if(busy)return;busy=true;button.disabled=true;try{const saved=await cloud.recordConsent(AI_NOTICE,AI_TYPE,accepted);if(!saved||saved.accepted!==accepted||saved.notice_version!==AI_NOTICE)throw Error("consent_not_saved");await after();busy=false;}catch{busy=false;button.disabled=false;app.appendChild(el("p",t("تعذر حفظ قرارك. أعد المحاولة.","Your decision could not be saved. Please retry."),"status"));}});return button;}
function showConsent(){replace(el("h1",t("موافقتك على التصحيح الذكي","Your consent to AI grading")),el("p",t("يستخدم LexLearn خدمة OpenAI لتقييم نص إجابتك ومعايير السؤال. لا نرسل اسم حسابك أو بريده أو رقم هاتفه ضمن طلب التصحيح. تجنب كتابة أي بيانات شخصية في إجاباتك. تحفظ إجاباتك ونتائجك وفق سياسة الخصوصية، والتقدير مبدئي وليس درجة جامعية معتمدة.","LexLearn uses OpenAI to assess your answer text against the task rubric. Your account name, email and phone are not included in the grading request. Do not include personal details in your answers. Answers and results are stored under the privacy policy; estimates are preliminary, not accredited grades.")),el("p",t("الموافقة اختيارية؛ عدم الموافقة أو سحبها يوقف إرسال إجابات جديدة للتصحيح الذكي، دون حذف ما سبق حفظه. ويمكن مراجعة المشرف بشأن البدائل المتاحة.","Consent is optional. Refusal or withdrawal stops new AI grading submissions without deleting previously saved work. Ask your supervisor about available alternatives.")),link(en?"privacy-en.html":"privacy.html",t("سياسة الخصوصية","Privacy policy")),consentAction(t("أوافق على التصحيح الذكي","I consent to AI grading"),true,async()=>{await startWithConsent();}),consentAction(t("لا أوافق","I do not consent"),false,async()=>{showConsentDeclined();}));}
function showConsentDeclined(){replace(el("h1",t("التصحيح الذكي متوقف","AI grading paused")),el("p",t("تم حفظ قرارك. لن يبدأ تصحيح جديد دون موافقتك؛ راجع المشرف بشأن البدائل.","Your decision was saved. No new AI grading will start without your consent; ask your supervisor about alternatives.")),btn(t("إعدادات الخصوصية — إدارة الموافقة","Privacy settings — manage consent"),showConsent));}
// Registration records the general agreement once. Never open a new consent form automatically.
async function startWithConsent(){
 const check=await db.from("consent_records").select("id,accepted,notice_version,created_at").eq("user_id",profile.id).eq("consent_type",AI_TYPE).order("created_at",{ascending:false}).order("id",{ascending:false}).limit(1).maybeSingle();
 if(check.error)throw Error("temporarily_unavailable");
 const decision=check.data;
 if(decision?.accepted===true&&decision.notice_version===AI_NOTICE){await open();return;}
 if(decision?.accepted===false&&decision.notice_version===AI_NOTICE){showConsentDeclined();return;}
 replace(el("h1",t("تعذر التحقق من سجل التسجيل","Registration agreement could not be verified")),el("p",t("لا توجد موافقة تسجيل سارية لهذا الحساب. راجع المشرف للتحقق من سجل التسجيل الأصلي. لن نطلب موافقة جديدة أثناء التدريب.","No valid registration agreement is available for this account. Ask your supervisor to verify the original registration record. No new agreement is requested during training."),"status"),link(en?"privacy-en.html":"privacy.html",t("سياسة الخصوصية","Privacy policy")),btn(t("إعادة التحقق","Check again"),boot));
}
let objectiveStatus=null,objectiveRun=null,seenDiagnosticResult=new Set();
async function objective(action,run,slot=null,selected=null){
 const r=await db.rpc("lex_scoped_objective_v1",{p_course:course.course_id,p_run:run,p_action:action,p_slot:slot,p_selected:selected});
 if(r.error||!r.data||!["study","question","completed","legacy"].includes(r.data.status))throw Error("objective_unavailable");
 return r.data;
}
function diagProgress(slot,total,completed){const pct=Math.round(100*completed/Math.max(total,1));const head=el("div",undefined,"diagProgressHeader"),track=el("div",undefined,"diagProgressTrack"),fill=el("span",undefined,"diagProgressFill");head.setAttribute("role","status");head.append(el("span",t("السؤال ","Question ")+slot+" / "+total),el("strong",pct+"%"));track.setAttribute("role","progressbar");track.setAttribute("aria-label",t("تقدّم الاختبار","Assessment progress"));track.setAttribute("aria-valuemin","0");track.setAttribute("aria-valuemax","100");track.setAttribute("aria-valuenow",String(pct));fill.setAttribute("style","width:"+pct+"%");track.appendChild(fill);return [head,track];}
function showObjective(o,s){
 const heading=el("h1",s.status==="study"?t("اقرأ المادة العلمية أولًا","Read the study material first"):t("الاختبار التشخيصي — الاختيارات","Diagnostic assessment — multiple choice"));
 const info=el("p",s.status==="study"?t("اقرأ هذه المفاهيم الستة من مقرر أصول القانون. بعد القراءة ستُخفى المادة وتبدأ الأسئلة دون الرجوع إليها.","Read these six Principles of Law concepts. The study material will then be hidden while you answer.") : t("اختر إجابة واحدة أو «لا أدري». لن تظهر الإجابات الصحيحة أثناء الاختبار.","Choose one answer or Not sure. Correct answers are not revealed during the assessment."),"meta");
 const box=el("section",undefined,s.status==="study"?"legalStudy":"objectiveCard"),message=el("p",undefined,"status");message.hidden=true;message.setAttribute("role","alert");
 let button;
 async function advance(action,slot=null,value=null){if(busy)return;busy=true;button.disabled=true;message.hidden=true;try{const state=await objective(action,o.run_id,slot,value);objectiveStatus=state;objectiveRun=o.run_id;busy=false;if(state.status==="completed"||state.status==="legacy"){render(o);}else showObjective(o,state);}catch{message.textContent=t("تعذر تأكيد حفظ الخطوة. حدّث حالة الاختبار قبل إعادة الإجابة.","Could not confirm the step. Refresh assessment status before answering again.");message.hidden=false;box.appendChild(btn(t("استكمال من آخر خطوة محفوظة","Resume last saved step"),async()=>{if(busy)return;busy=true;try{const state=await objective("open",o.run_id);objectiveStatus=state;objectiveRun=o.run_id;busy=false;if(["completed","legacy"].includes(state.status))render(o);else showObjective(o,state);}catch{busy=false;message.hidden=false;}}));}finally{busy=false;button.disabled=false;}}
 if(s.status==="study"){
  if(!Array.isArray(s.study)||s.study.length!==6){notice("temporarily_unavailable");return;}
  box.appendChild(el("p",t("قبل السؤال الأول","Before question one"),"legalStudyEyebrow"));for(const item of s.study){const figure=el("figure",undefined,"legalStudyArticle"),quote=el("blockquote",en?item.en:item.ar);quote.setAttribute("lang",lang);quote.setAttribute("dir",en?"ltr":"rtl");figure.appendChild(quote);box.appendChild(figure);}
  button=btn(t("أتممت القراءة — ابدأ الاختبار","I have read the material — start"),()=>advance("read"));
 }else{
  const options=en?s.question?.opts_en:s.question?.opts_ar;
  if(!Array.isArray(options)||options.length!==3){notice("temporarily_unavailable");return;}
  box.append(...diagProgress(s.slot,s.total,s.slot-1),el("h2",en?s.question.en:s.question.ar));
  let selected=null;const field=el("fieldset",undefined,"objectiveChoices");
  field.appendChild(el("legend",t("اختر إجابة","Choose an answer")));
  [...options,t("لا أدري (لم يُقَس)","Not sure (not measured)")].forEach((value,index)=>{const label=el("label",undefined,"choice objectiveChoice"),radio=el("input");radio.type="radio";radio.name="objectiveAnswer";radio.value=String(index===3?-1:index);radio.onchange=()=>{selected=Number(radio.value);message.hidden=true;};label.append(radio,el("span",value));field.appendChild(label);});
  box.appendChild(field);button=btn(t("حفظ والانتقال للسؤال التالي","Save and continue"),()=>{if(selected===null){message.textContent=t("اختر إجابة أو «لا أدري».","Choose an answer or Not sure.");message.hidden=false;return;}return advance("answer",s.slot,selected);});
 }
 button.id=s.status==="study"?"beginLegalQuestions":"serverNext";box.append(button,message);if(s.status==="study"){replace(heading,info,box);}else{replace(info,box);}appendPrivacy();
}
function showDiagnosticResult(o){
 const scores=o.skill_estimates||{},rec=scores.recall?.baseline,und=scores.understanding?.baseline;
 const known=Number.isFinite(rec)&&Number.isFinite(und);
 const headline=known?(rec>und?t("الحفظ أقوى — سنستخدمه لتطوير الفهم","Recall is stronger — use it to develop understanding"):und>rec?t("الفهم أقوى — سنستخدمه لتطوير الحفظ","Understanding is stronger — use it to develop recall"):t("المهارتان متقاربتان — تدريب متوازن","Skills are balanced — balanced training")):t("سنستكمل بناء الصورة بالتدريب","Training will build a fuller picture");
 const grid=el("div",undefined,"diagScoresGrid");
 for(const [label,v,dim] of [[t("تقدير الحفظ","Estimated recall"),rec,"recall"],[t("تقدير الفهم","Estimated understanding"),und,"understanding"]]){const card=el("article",undefined,"diagScoreCard"),value=Number.isFinite(v)&&v>=0&&v<=100?Math.round(v):null;card.setAttribute("data-score",dim);card.setAttribute("aria-label",label);card.appendChild(el("div",label,"diagScoreLabel"));if(root.LEX_MOMENTS){const ring=el("div");ring.innerHTML=root.LEX_MOMENTS.ring(value,dim);card.appendChild(ring);}const track=el("div",undefined,"diagScoreTrack"),fill=el("span");track.setAttribute("aria-hidden","true");fill.setAttribute("style","width:"+(value??0)+"%");track.appendChild(fill);card.append(el("div",value===null?t("لم يتوفر تقدير بعد","Estimate not available"):value+"%","diagScoreValue"+(value===null?" momentNoScore":"")),track,el("small",t("تقدير أولي من الإجابات الحرة","Preliminary estimate from free responses")));grid.appendChild(card);}
 const nodes=[];if(root.LEX_MOMENTS){const hero=el("div");hero.innerHTML=root.LEX_MOMENTS.hero({kind:"diagnostic",recall:rec,understanding:und},lang);nodes.push(hero);}nodes.push(el("h2",t("نتيجة الاختبار التشخيصي","Your diagnostic result")),grid,el("h2",headline),el("p",t("هذه تقديرات تعليمية مبدئية من إجاباتك الحرة، وليست درجة جامعية أو إثباتًا للتحسن.","These are preliminary learning estimates from free responses, not university grades or validated learning gains."),"diagScoreDisclaimer"));
 if(objectiveStatus?.status==="completed"){
  const detail=el("details",undefined,"privacySettings");detail.append(el("summary",t("نتيجة الاختيارات — مؤشر مساعد","Multiple-choice result — supporting indicator")),el("p",t("التعرّف على القاعدة: ","Rule recognition: ")+(Number.isFinite(objectiveStatus.recognition)?objectiveStatus.recognition+"%":t("غير مقاس","Not measured"))),el("p",t("الفهم الموضوعي: ","Objective understanding: ")+(Number.isFinite(objectiveStatus.understanding)?objectiveStatus.understanding+"%":t("غير مقاس","Not measured"))),el("p",t("لا تدخل هذه النسب في درجة الحفظ الحر.","These figures are not included in the free-recall grade."),"meta"));nodes.push(detail);
 }
 nodes.push(btn(t("ابدأ التدريب التكيفي","Begin adaptive training"),()=>{seenDiagnosticResult.add(o.run_id);render(o);}));replace(...nodes);appendPrivacy();
}
async function open(){
 const o=await invoke("lexlearn-scoped-student-v1",{action:"open",course_id:course.course_id});
 if(!o.course||o.course.id!==course.course_id||o.course.country_code!==profile.country_code||!Array.isArray(o.tasks))throw Error("scope_mismatch");activeRun=o;
 if(course.course_id==="kw-ku-law-104"&&["baseline","training"].includes(o.phase)){
  if(objectiveRun!==o.run_id||!["completed","legacy"].includes(objectiveStatus?.status)){objectiveStatus=await objective("open",o.run_id);objectiveRun=o.run_id;}
  if(o.phase==="baseline"&&!["completed","legacy"].includes(objectiveStatus.status)){showObjective(o,objectiveStatus);return;}
 }
 render(o);
}
let assessmentStarted=new Set();
function assessmentView(o){
 const tasks=o.tasks||[],answered=tasks.filter(x=>x.status!=="unanswered").length,next=tasks.find(x=>x.status==="unanswered");
 return {answered,total:tasks.length,next,waiting:!next&&tasks.some(x=>x.status!=="graded"),review:tasks.some(x=>x.status==="review_required")};
}
function assessmentIntro(o){
 const baseline=o.phase==="baseline";
 const box=el("section",undefined,"assessmentIntro"),tag=el("p",baseline?t("المرحلة 1 من 3 · الاختبار التشخيصي","Stage 1 of 3 · Diagnostic assessment"):t("المرحلة 3 من 3 · الاختبار النهائي","Stage 3 of 3 · Final assessment"),"meta");
 const title=el("h1",baseline?t("خلّينا نتعرف على طريقة تعلمك","Discover how you learn"):t("حان وقت التقييم النهائي","Time for your final assessment"));
 const text=el("p",baseline?t("الآن أجب عن ستة أسئلة قصيرة بأسلوبك ومن ذاكرتك، دون الرجوع إلى المادة أو الاختيارات السابقة. سنستخدم الإجابات الحرة لتقدير الحفظ والفهم وبناء تدريب يناسبك.","Now answer six short questions in your own words, without revisiting the study material or previous options. Free responses estimate recall and understanding and guide your training."):t("أجب عن ستة أسئلة جديدة من ذاكرتك لقياس مستواك بعد التدريب.","Answer six new questions from memory to assess your level after training."));
 const info=el("p",t("6 أسئلة · سؤال واحد في كل مرة · لا توجد درجة نجاح أو رسوب","6 questions · One at a time · No pass or fail"),"status");
 const start=btn(baseline?t("ابدأ الاختبار التشخيصي","Start diagnostic assessment"):t("ابدأ الاختبار النهائي","Start final assessment"),()=>{assessmentStarted.add(o.run_id+":"+o.phase);render(o);});
 box.append(tag,title,text,info,start);replace(box);appendPrivacy();
}
function appendPrivacy(){
 const settings=el("details",undefined,"privacySettings");settings.appendChild(el("summary",t("إعدادات الخصوصية والتصحيح الذكي","Privacy and AI grading settings")));
 settings.appendChild(link(en?"privacy-en.html":"privacy.html",t("سياسة الخصوصية","Privacy policy")));
 const withdraw=consentAction(t("تأكيد سحب الموافقة","Confirm withdrawal"),false,async()=>{showConsentDeclined();});
 const ask=btn(t("سحب الموافقة على التصحيح الذكي","Withdraw AI grading consent"),()=>{ask.hidden=true;explain.hidden=false;withdraw.hidden=false;cancel.hidden=false;});
 const explain=el("p",t("سيوقف ذلك إرسال الإجابات الجديدة للتصحيح الذكي دون حذف النتائج السابقة. هل تريد المتابعة؟","This stops new AI grading submissions without deleting previous results. Continue?"),"meta");
 const cancel=btn(t("إلغاء","Cancel"),()=>{ask.hidden=false;explain.hidden=true;withdraw.hidden=true;cancel.hidden=true;});
 explain.hidden=withdraw.hidden=cancel.hidden=true;settings.append(ask,explain,withdraw,cancel);app.appendChild(settings);
}
// A Kuwait 104 break is display-only; keep the training form and its drafts mounted.
function kuwaitBreak(courseId,phase){
 if(courseId!=="kw-ku-law-104"||phase!=="training")return null;
 const box=el("details",undefined,"privacySettings"), duration=el("select"), clock=el("output");
 const label=el("label",t("مدة الاستراحة","Break length"));
 duration.id="kw104BreakLength";label.htmlFor=duration.id;
 for(const n of [5,10,15]){const option=el("option",n+" "+t("دقائق","min"));option.value=String(n);duration.appendChild(option);}
 duration.value="10";clock.hidden=true;clock.setAttribute("aria-live","off");
 const status=el("p",undefined,"meta");status.setAttribute("role","status");
 let interval=0,ends=0;
 const start=btn(t("ابدأ الاستراحة","Start break"),()=>{
  if(interval)return;
  const minutes=Number(duration.value);if(![5,10,15].includes(minutes))return;
  ends=Date.now()+minutes*60000;duration.disabled=start.disabled=true;
  clock.hidden=false;status.textContent=t("بدأت الاستراحة. تقدر ترجع فورًا متى ما أحببت.","Break started. You can resume whenever you like.");
  function tick(){
   if(!box.isConnected){root.clearInterval(interval);interval=0;return;}
   const seconds=Math.max(0,Math.ceil((ends-Date.now())/1000));
   clock.textContent=" "+String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");
   if(!seconds){reset();status.textContent=t("انتهت الاستراحة. تقدر تكمّل تدريبك.","Break finished. You can continue training.");}
  }
  interval=root.setInterval(tick,1000);tick();
 });
 function reset(){if(interval)root.clearInterval(interval);interval=0;duration.disabled=start.disabled=false;}
 const resume=btn(t("ارجع للتدريب","Resume training"),()=>{reset();box.open=false;box.querySelector("summary")?.focus();});
 box.addEventListener("toggle",()=>{if(!box.open){reset();clock.hidden=true;status.textContent="";}});
 box.append(el("summary",t("استراحة اختيارية","Optional break")),
  el("p",t("الاستراحة لا ترسل إجاباتك ولا تغيّر درجتك. اترك الصفحة مفتوحة علشان المسودة تفضل موجودة.","The break does not submit answers or change your score. Keep this page open to retain your draft."),"meta"),
  label,doc.createTextNode(" "),duration,doc.createTextNode(" "),start,doc.createTextNode(" "),resume,clock,status);
 return box;
}
function render(o){const phase={baseline:t("التشخيص الأولي","Baseline assessment"),training:t("التدريب التكيفي","Adaptive training"),post:t("التقييم النهائي","Final assessment"),completed:t("اكتمل المسار","Pathway complete")}[o.phase];if(!phase){notice("temporarily_unavailable");return;}
 const assessment=o.phase==="baseline"||o.phase==="post",av=assessmentView(o);
 if(o.phase==="training"&&o.session===1&&o.tasks.every(x=>x.status==="unanswered")&&!seenDiagnosticResult.has(o.run_id)){showDiagnosticResult(o);return;}
 if(assessment&&av.answered===0&&!assessmentStarted.has(o.run_id+":"+o.phase)){assessmentIntro(o);return;}
 replace(el("h1",course.title_ar),el("p",t("المقرر ","Course ")+course.course_code+" · "+course.university+" · "+course.faculty,"meta"),el("h2",assessment?(o.phase==="baseline"?t("الاختبار التشخيصي","Diagnostic assessment"):t("الاختبار النهائي","Final assessment")):phase+(o.session?" · "+t("جلسة ","Session ")+o.session:"")));
 if(assessment){
  app.append(...diagProgress(Math.min(av.answered+1,av.total||6),av.total||6,av.answered));
 }
 app.appendChild(el("p",t("التقدير تعليمي مبدئي وليس درجة جامعية معتمدة.","Learning estimates are preliminary, not accredited university grades."),"meta"));
 if(!assessment){
  const estimates=o.skill_estimates||{},skills=el("section");
  skills.setAttribute("aria-labelledby","kwSkillHeading");
  const heading=el("h3",t("مؤشرات الحفظ والفهم","Recall and understanding estimates"));heading.id="kwSkillHeading";
  const grid=el("div",undefined,"kwSkillGrid");
  const format=new Intl.NumberFormat(en?"en":"ar-EG",{style:"percent",maximumFractionDigits:1});
  for(const [dim,label] of [["recall",t("الحفظ","Recall")],["understanding",t("الفهم","Understanding")]]){
   const v=estimates[dim]||{},value=o.phase==="completed"?v.final:v.current;
   const card=el("article",undefined,"kwSkillCard");card.setAttribute("data-skill",dim);
   card.appendChild(el("h4",label));
   if(Number.isFinite(value)&&value>=0&&value<=100){
    const display=el("bdi",format.format(value/100),"kwSkillNumber");display.setAttribute("aria-hidden","true");
    const meter=el("meter");meter.min=0;meter.max=100;meter.value=value;meter.setAttribute("aria-label",label);
    card.append(display,meter);
   }else card.appendChild(el("p",t("لم يكتمل القياس","Not yet measured"),"meta"));
   grid.appendChild(card);
  }
  skills.append(heading,grid,el("p",t("النسب تقديرات تعليمية من الإجابات المصححة، وليست درجات جامعية أو قياسًا معتمدًا للتحسن.","Percentages are learning estimates from graded answers, not university grades or a validated measure of improvement."),"meta"));
  app.appendChild(skills);
 }
 if(o.phase==="completed"){app.appendChild(el("p",t("أتممت مراحل المسار.","You completed the pathway."),"status"));appendPrivacy();return;}
 if(assessment&&!av.next){app.appendChild(el("p",av.review?t("تم حفظ إجاباتك، وبعضها يحتاج إلى مراجعة قبل استكمال المسار.","Your answers are saved; some require review before continuing."):t("تم حفظ جميع إجاباتك. ننتظر اكتمال التصحيح لإظهار النتيجة والانتقال للمرحلة التالية.","All answers are saved. Grading must finish before results and the next stage."),"status"));}
 const breakPanel=kuwaitBreak(course.course_id,o.phase);if(breakPanel)app.appendChild(breakPanel);
 for(const task of (assessment?(av.next?[av.next]:[]):o.tasks)){const box=el("section",undefined,"task");box.appendChild(el("p",(assessment?t("السؤال ","Question ")+task.slot+" / "+av.total:t("المهمة ","Task ")+task.slot),"meta"));box.appendChild(el("h2",task.prompt_ar));
 if(task.status==="unanswered"){const input=el("textarea");const draftKey=o.run_id+":"+o.phase+":"+task.slot;input.value=drafts.get(draftKey)||"";input.oninput=()=>drafts.set(draftKey,input.value);input.maxLength=4000;input.setAttribute("aria-label",t("إجابتك عن المهمة ","Answer to task ")+task.slot);const message=el("p",undefined,"meta");const submit=btn(assessment?t("حفظ الإجابة والمتابعة","Save answer and continue"):t("حفظ الإجابة","Save answer"),async()=>{if(busy)return;const answer=input.value.trim();if(!answer){message.textContent=t("اكتب إجابتك أولًا.","Enter your answer first.");return;}busy=true;submit.disabled=true;let outcome="unconfirmed";try{outcome=await saveAndRefresh(()=>invoke("lexlearn-scoped-student-v1",{action:"submit",course_id:course.course_id,run_id:o.run_id,phase:o.phase,slot:task.slot,answer}),open,()=>{drafts.delete(draftKey);input.disabled=true;message.textContent=t("تم حفظ الإجابة.","Answer saved.");});if(outcome==="unconfirmed")message.textContent=t("تعذر تأكيد الحفظ. أعد المحاولة بنفس الإجابة.","Save could not be confirmed. Retry with the same answer.");if(outcome==="saved_refresh_failed")message.textContent=t("تم حفظ الإجابة، لكن تعذر تحديث الشاشة. استخدم تحديث حالة التصحيح دون إعادة الإرسال.","Your answer was saved, but the view could not refresh. Refresh grading status instead of resubmitting.");}finally{busy=false;submit.disabled=outcome!=="unconfirmed";}});submit.id=assessment?"serverNext":"";box.append(input,submit,message);}
 else{const status=task.status==="graded"?(Number.isFinite(task.score)?t("تم التصحيح: ","Graded: ")+task.score+"%":t("تم تقييم الإجابة. تظهر النتيجة بعد اكتمال المرحلة.","Answer assessed. Results appear after the stage is complete.")):task.status==="review_required"?t("تحتاج الإجابة إلى مراجعة.","Answer needs review."):t("الإجابة محفوظة وتنتظر التصحيح.","Answer saved; awaiting grading.");box.appendChild(el("p",status,"status"));const note=en?task.feedback_en:task.feedback_ar;if(o.phase==="training"&&typeof note==="string"&&note.trim())box.appendChild(el("p",note));}
 app.appendChild(box);}
 app.appendChild(btn(t("تحديث حالة التصحيح","Refresh grading status"),async()=>{if(busy)return;busy=true;try{await open();}catch{notice("temporarily_unavailable");}finally{busy=false;}}));appendPrivacy();
}
const switchCourse=btn(t("تغيير المقرر","Switch course"),()=>boot());
switchCourse.hidden=true;
sw.after(switchCourse);
function courseLabel(c){
 const title=en?(c.title_en||c.title_ar):c.title_ar;
 const year=c.academic_year_index?t("السنة ","Year ")+c.academic_year_index:"";
 return [title,c.course_code,year].filter(Boolean).join(" · ");
}
function showCourses(courses){
 if(profile.country_code!=="kw"||!Array.isArray(courses)||!courses.length||
    courses.some(c=>c?.country_code!=="kw"||typeof c.course_id!=="string"||!c.course_id)){
  notice("scope_mismatch");return;
 }
 if(pageSubtitle)pageSubtitle.textContent=t("مقرراتي","My courses");
 const choices=el("section",undefined,"passwordGate");
 choices.appendChild(el("h2",t("اختر المقرر","Choose a course")));
 for(const c of courses)choices.appendChild(btn(courseLabel(c),()=>boot(c.course_id)));
 replace(choices);
}
async function boot(selected){
 if(busy)return;
 busy=true;
 try{
  // Clear the previous view before awaiting the new authorization. Drafts are
  // in memory only, indexed by the server's per-course run and slot.
  switchCourse.hidden=true;
  course=activeRun=objectiveRun=objectiveStatus=null;
  if(pageSubtitle)pageSubtitle.textContent="";
  replace(el("p",t("جارٍ التحقق من المقررات…","Checking courses…"),"status"));
  if(!cloud?.isConfigured?.()){notice("sign_in");return;}
  db=cloud.db();
  const previous=profile?.id;
  profile=await cloud.requireStudent();
  if(previous!==profile?.id){drafts.clear();assessmentStarted.clear();seenDiagnosticResult.clear();}
  logout.hidden=false;
  logout.onclick=async()=>{await cloud.clearStudentSession();root.location.replace(en?"student-login-en.html":"student-login.html");};
  let d=routeDecision(profile,root.LEX_CONFIG,null);
  if(d==="legacy_qa"){root.location.replace(en?"student-en.html":"student.html");return;}
  if(d==="password_required"){showPasswordGate();return;}
  if(d!=="resolve"){notice(d);return;}
  const requested=typeof selected==="string"?selected:null;
  switchCourse.hidden=!requested;
  const route=await invoke("lexlearn-course-route-preview-v1",requested?{course_id:requested}:{});
  d=routeDecision(profile,root.LEX_CONFIG,route);
  if(d==="course_selection_required"){showCourses(route.courses);return;}
  if(d!=="open"){notice(d);return;}
  if(requested&&route.course.course_id!==requested){notice("scope_mismatch");return;}
  course=route.course;
  switchCourse.hidden=!(route.courses?.length>1);
  if(pageSubtitle)pageSubtitle.textContent=courseLabel(course);
  await startWithConsent();
 }catch(e){
  notice(e?.message==="scope_mismatch"?"scope_mismatch":cloud?.sessionFailure?.(e)?"sign_in":"temporarily_unavailable");
 }finally{busy=false;}
}
boot();
})(typeof window!=="undefined"?window:null);
