(function(){
"use strict";
var APP=document.getElementById("adminApp");
var SKEY="lexlearn_admin_session";
var ss=null;try{ss=JSON.parse(localStorage.getItem(SKEY)||"null");}catch(e){}
if(!ss||!ss.cloud||!window.LEX_CLOUD||!LEX_CLOUD.isConfigured()){location.replace("admin-login.html");return;}
var state={tab:location.hash==="#cohorts"?"cohorts":"dashboard",students:[],cohorts:[],audit:[],content:[],snapshots:[],attempts:[],pilotAttempts:[],pilotGrades:[],pilotAi:[],selected:null,q:"",busy:false,error:"",creds:null,staffRole:null,officialRecords:{},recordDetail:null,recordStudent:null,recordError:"",instructors:[],instructorAssignments:[],enrollments:[],treeOpen:{},sectionOpen:{},instructorLoadWarning:false,cohortContext:null,cohortDraft:null};

function nextStudentUsername(){
 var used=new Set(state.students.map(function(s){return String(s.username||"").toLowerCase();}));
 var n=1;while(used.has("student"+String(n).padStart(2,"0")))n++;
 return "student"+String(n).padStart(2,"0");
}
async function adminReadableError(error){
 var message=String(error&&error.message||"تعذر الاتصال بخدمة إنشاء الحساب");
 try{
  if(error&&error.context&&typeof error.context.json==="function"){
   var body=await error.context.json();
   var code=body&&body.error;
   if(code==="country_course_unavailable")return "لا يوجد مسار تدريبي مستقل مفعّل لهذه الدولة حاليًا.";
   if(code==="kuwait_scope_invalid")return "تحقق من مطابقة الجامعة والكلية والفرقة للمقرر.";
   if(code==="cohort_scope_mismatch"||code==="kuwait_group_or_trial_invalid")return "المجموعة أو التجربة لا تطابق المسار المختار.";
   if(code==="course_country_mismatch")return "المقرر لا يطابق الدولة المختارة.";
   if(code==="invalid_username")return "اسم المستخدم يجب أن يكون بالإنجليزية، من 3 إلى 32 حرفًا أو رقمًا.";
   if(code==="password_too_short")return "كلمة المرور أقصر من الحد المطلوب.";
   if(code==="create_user_failed")return "رفضت خدمة الحسابات إنشاء الطالب: "+String(body.detail||"تحقق من عدم تكرار اسم المستخدم.");
   if(code==="FORBIDDEN")return "ليس لديك صلاحية إنشاء حساب طالب.";
   if(code==="UNAUTHORIZED")return "انتهت جلسة دخول الإدارة. سجّل الدخول مجددًا.";
   return String(body.detail||body.error||message);
  }
 }catch(e){}
 return message;
}
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"})[c];});}
function ico(n){var p={chart:'<path d="M12 50h40M17 43V29M28 43V19M39 43V34M50 43V13"/>',users:'<circle cx="23" cy="22" r="8"/><circle cx="44" cy="25" r="6"/><path d="M9 50c2-10 8-15 14-15s12 5 14 15M38 39c7 0 12 4 14 11"/>',group:'<circle cx="22" cy="23" r="7"/><circle cx="42" cy="23" r="7"/><path d="M8 49c2-10 7-15 14-15s12 5 14 15M28 49c2-10 7-15 14-15s12 5 14 15"/>',audit:'<path d="M17 10h30v44H17z"/><path d="M24 21h16M24 29h16M24 37h11"/>',plus:'<path d="M32 13v38M13 32h38"/>',key:'<path d="M10 35a12 12 0 1 0 18-10l22-11 5 5-4 7-7-1-2 7-7-1-6 4"/>'};return '<svg class="uiIcon" viewBox="0 0 64 64">'+(p[n]||p.chart)+'</svg>';}
function label(k){return({recall:"الحفظ",understanding:"الفهم",application:"التطبيق على الوقائع",legal_precision:"الدقة القانونية",retention:"ثبات المعلومة",exam:"الأداء الامتحاني"})[k]||k;}
function staffCourse(c){
 return c==="kw"?document.getElementById("kwCourse")?.value||null:c==="qa"?"qa-qu-lawc101-rights":null;
}
function kwCourses(){
 return (state.trials?.courses||[]).filter(c=>c.country_code==="kw"&&/^[1-4]$/.test(c.year_index));
}
function kwTrialForm(){
 var courses=kwCourses();
 if(!courses.length)return "";
 return '<details class="panel" id="kwTrialPanel"><summary>إنشاء تجربة جماعية كويتية</summary>'+
  '<p>الأوقات حسب جهازك. بعد الحفظ، اختر الطالب من القائمة واربطه بالمجموعة من مقررات الطالب.</p>'+
  '<form id="kwTrialForm" class="formGrid">'+
  '<label>اسم المجموعة<input name="group" required maxlength="160"></label>'+
  '<label>المقرر والفرقة<select required name="course"><option value="">اختر المقرر المعتمد</option>'+
  courses.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name+' · '+displayYear(c.year_index))+'</option>').join("")+
  '</select></label><label>السعة<input type="number" name="capacity" value="10" required min="1" max="10000"></label>'+
  '<label>الأستاذ (اختياري)<select name="professor"><option value="">بلا أستاذ</option>'+
  (state.trials.professors||[]).map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join("")+
  '</select></label><label>بداية التجربة<input type="datetime-local" name="start" required></label>'+
  '<label>نهاية التجربة<input type="datetime-local" name="end" required></label>'+
  '<button class="btn primary" type="submit">حفظ التجربة الجماعية</button><span role="status"></span></form></details>';
}
function kwGroupChoices(s,c,row,rows){
 if(s.university!==c.university||s.faculty!==c.faculty||(!s.active&&s.accountStatus!=="pending"))return "";
 if(!row&&displayYear(s.year)!==displayYear(c.year_index)&&
    !(s.active&&rows.some(r=>["approved","paused"].includes(r.admission_status))))return "";
 var current=state.trials.trials.find(t=>t.id===row?.trial_id);
 var groups=state.trials.trials.filter(t=>t.country_code==="kw"&&t.evaluation_only===false&&
   t.course_id===c.id&&t.university===c.university&&t.faculty===c.faculty&&t.id!==row?.trial_id&&
   displayYear(t.year_label)===displayYear(c.year_index)&&t.active&&Number(t.reserved)<Number(t.capacity)&&
   Date.parse(t.starts_at)<=Date.now()&&Date.now()<Date.parse(t.ends_at));
 var prefix=current?' · المجموعة الحالية '+esc(current.name):'';
 if(!groups.length)return prefix;
 return prefix+' <label>المجموعة <select><option value="">اختر مجموعة متاحة</option>'+
  groups.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.name)+'</option>').join("")+'</select></label>'+
  ' <button type="button" class="btn secondary" data-kw-group-action="'+(row?'move':'assign')+
  '" disabled>'+(row?'نقل مع حفظ حالة التسجيل':'إسناد بانتظار التأكيد')+'</button>';
}
function bindKwTrials(){
 var form=document.getElementById("kwTrialForm");
 if(form)form.onsubmit=async function(e){
  e.preventDefault();
  var button=form.querySelector("button"),result=form.querySelector('[role="status"]');
  if(button.disabled)return;
  var inputs=new FormData(form),course=kwCourses().find(c=>c.id===inputs.get("course"));
  var start=new Date(inputs.get("start")),end=new Date(inputs.get("end")),name=inputs.get("group").trim();
  if(!course||!name||!(end>start)||end<=Date.now()){
   result.textContent="اختر المقرر واكتب اسم المجموعة وحدد نهاية مستقبلية بعد البداية.";return;
  }
  var data={name,subject:course.name,course_id:course.id,country_code:"kw",university:course.university,
    faculty:course.faculty,year_label:displayYear(course.year_index),professor_id:inputs.get("professor")||null,
    capacity:Number(inputs.get("capacity")),starts_at:start.toISOString(),ends_at:end.toISOString()};
  button.disabled=true;
  try{
   var r=await LEX_CLOUD.db().functions.invoke("admin-university-trials",{body:{action:"save",data}});
   if(r.error||!r.data?.ok||!r.data.trial_id)throw Error();
   await load();
   var panel=document.getElementById("kwSupervisors");
   if(panel)panel.open=true;
   if(!state.trials?.trials.some(t=>t.id===r.data.trial_id))alert("حُفظت المجموعة. حدّث الصفحة للتحقق من القائمة.");
  }catch(_){result.textContent="تعذر تأكيد الحفظ. حدّث القائمة وتحقق من المجموعة قبل إعادة المحاولة.";button.disabled=false;}
 };
 var membership=document.getElementById("kwMembership");
 if(!membership)return;
 membership.querySelectorAll("[data-kw-group-action]").forEach(function(button){
  var line=button.parentElement,select=line.querySelector("select"),course=line.querySelector("[data-kw-action]");
  select.onchange=()=>{button.disabled=!select.value;};
  button.onclick=async function(){
   var user=membership.dataset.user,action=button.dataset.kwGroupAction;
   if(!select.value||!confirm(button.textContent+" · "+line.firstChild.textContent+" · "+select.selectedOptions[0].text+"؟"))return;
   var data={course_id:course.dataset.course,trial_id:select.value};
   if(action==="move"){data.user_id=user;data.expected_trial_id=course.dataset.trial||null;}
   else data.user_ids=[user];
   select.disabled=button.disabled=course.disabled=true;
   try{
    var r=await LEX_CLOUD.db().functions.invoke("admin-university-trials",{body:{action,data}});
    if(r.error||!r.data?.ok)throw Error();
    await load();
   }catch(_){
    alert("تعذر تأكيد الإسناد. راجع سعة التجربة وتواريخها وبيانات الطالب وموافقته ثم حدّث القائمة.");
    select.disabled=button.disabled=course.disabled=false;
   }
  };
 });
}
function kwMembership(s){
 if(s.country!=="kw")return "";
 if(!state.trials)return '<p role="status">تعذّر التحقق من المقررات. أعد تحميل الصفحة قبل تعديل التسجيل.</p>';
 var rows=state.trials.students.filter(x=>x.id===s.id&&x.course_id);
 var personal=rows.some(x=>state.trials.trials.some(t=>t.id===x.trial_id&&t.evaluation_only));
 if(personal)return '<p>هذا الحساب مخصص للتقييم الفردي.</p>';
 return '<section class="panel" id="kwMembership" data-user="'+esc(s.id)+'"><h3>مقررات الطالب</h3>'+
  (kwCourses().map(function(c){
   var row=rows.find(x=>x.course_id===c.id),status=row?.admission_status;
   var action=status==="approved"?"pause":row?"approve":"enroll_kw";
   var label=status==="approved"?"إيقاف هذا المقرر":status==="paused"?"استئناف":row?"تأكيد التسجيل":"إضافة إلى الحساب";
   return '<p>'+esc(c.name)+' · الفرقة '+esc(c.year_index)+' <button type="button" class="btn secondary" data-kw-action="'+action+'" data-course="'+esc(c.id)+'" data-trial="'+esc(row?.trial_id||"")+'">'+label+'</button>'+kwGroupChoices(s,c,row,rows)+'</p>';
  }).join("")||'<p>لا توجد مقررات معتمدة متاحة.</p>')+'</section>';
}
function countryName(c){return ({qa:"قطر",kw:"الكويت",eg:"مصر",sa:"السعودية",ae:"الإمارات"})[c]||"دولة أخرى";}
function countryFlagSvg(c){
 if(c==="kw")return '<svg class="countryFlagSvg" viewBox="0 0 60 30" width="26" height="19" aria-hidden="true"><path fill="#007a3d" d="M0 0h60v10H0z"/><path fill="#fff" d="M0 10h60v10H0z"/><path fill="#ce1126" d="M0 20h60v10H0z"/><path fill="#000" d="M0 0l15 10v10L0 30z"/></svg>';
 return '<img class="countryFlagSvg" src="assets/flags/'+c+'.svg" width="26" height="19" alt="" aria-hidden="true">';
}
var academic=window.LEX_ACADEMIC;
function displayYear(s){return academic.year(s);}
function universityLabel(s){return academic.university(s);}

function courseKey(s){var country=s.country||"qa";return country+"-"+(country==="qa"?"rights":"sources");}
function profileSnap(id,country){country=country||"qa";var key=country+"-"+(country==="qa"?"rights":"sources");return state.snapshots.find(function(x){return x.user_id===id&&x.course_id===key&&x.snapshot_type==="profile";});}
function courseSnap(id,country){country=country||"qa";var key=country+"-"+(country==="qa"?"rights":"sources");return state.snapshots.find(function(x){return x.user_id===id&&x.course_id===key&&x.snapshot_type==="course";});}
function view(s){
 var ps=profileSnap(s.id,s.country),cs=courseSnap(s.id,s.country),profile=ps&&ps.state||{results:{}},course=cs&&cs.state||{};
 var res=profile.results&&profile.results[courseKey(s)]||{},base=res.metrics||{};
 var model=course.adaptiveModel||res.adaptiveModel||{},m={};
 ["recall","understanding","application","legal_precision","retention","exam"].forEach(function(k){
   var axis=model.axes&&model.axes[k];
   m[k]=(axis&&axis.evidence>0&&axis.value!=null)?axis.value:(base[k]==null?null:base[k]);
 });
 var official=window.LEX_STUDENT_RECORDS&&window.LEX_STUDENT_RECORDS.summary(state.officialRecords,s.id);
 if(official&&official.hasRecords)return {s:s,m:official.metrics,model:{},course:{completed:official.completedSessions,completedProgram:official.complete},completed:official.completed,session:official.session,errors:[],profileUpdated:official.updated,courseUpdated:official.updated,official:official};
 return {s:s,m:m,model:model,course:course,completed:(course.completed||[]).length,session:Number(course.session)||1,errors:course.errors||[],profileUpdated:ps&&ps.updated_at||null,courseUpdated:cs&&cs.updated_at||null};
}
function risk(v){
 var vals=["recall","understanding","application","legal_precision","retention","exam"].map(function(k){return v.m[k];}).filter(function(x){return x!=null;});
 if(!vals.length)return "none";
 var min=Math.min.apply(null,vals);
 var highConfidenceWrong=(state.attempts||[]).some(function(a){return a.user_id===v.s.id&&a.confidence===3&&a.score!=null&&Number(a.score)<.55;});
 return min<45||highConfidenceWrong?"high":min<65?"mid":"low";
}
function rlabel(r,v){if(r==="none"&&v&&v.official&&v.official.started)return "قيد التصحيح";return r==="high"?"عاجل":r==="mid"?"متابعة":r==="low"?"مستقر":"لم يبدأ";}
function metric(k,v,meta){
 var t=v==null?"—":Math.round(v)+"%";
 var note=meta&&meta.status?meta.status:(v==null?"لم يُقَس":v>=80?"قوي":v>=60?"نامٍ":"أولوية");
 return '<div class="metric '+(k==='recall'?'axis-recall':k==='understanding'?'axis-understanding':'')+'"><span>'+label(k)+'</span><b>'+t+'</b><small>'+esc(note)+'</small><div class="bar"><i style="width:'+(v==null?((k==='recall'||k==='understanding')?0:3):Math.max((k==='recall'||k==='understanding')?0:3,Math.min(100,v)))+'%"></i></div></div>';
}
function modelText(v){
 if(v.model&&v.model.bridge&&v.model.bridge.label)return v.model.bridge.label;
 var entries=["recall","understanding","application","legal_precision","retention","exam"].filter(function(k){return v.m[k]!=null;}).sort(function(a,b){return v.m[a]-v.m[b];});
 return entries.length?"الأولوية الحالية: "+label(entries[0]):v.official&&v.official.started?"بدأ الطالب المسار؛ بعض التصحيحات لم تكتمل بعد.":"يحتاج تقييمًا تشخيصيًا أولًا.";
}
function adminAdvice(v){
 var keys=["recall","understanding","application","legal_precision","retention","exam"];
 var livePlan=v.course&&v.course.teachingPlan||null;
 var essay=v.course&&v.course.lastEssayProfile||null;
 var measured=keys.filter(function(k){return v.m[k]!=null;}).sort(function(a,b){return v.m[a]-v.m[b];});
 if(!measured.length)return {
   summary:v.official&&v.official.started?"أكمل الطالب "+v.completed+" جلسات وحفظ "+v.official.answers+" إجابات. التصحيح المؤكد لم يكتمل بعد.":"لا توجد نتائج حقيقية لهذا الطالب حتى الآن. اطلب منه إكمال التقييم التشخيصي من حسابه المسجل.",
   advice:"لا تتخذ قرار تدريب قبل ظهور بيانات الطالب المركزية.",
   watch:"بعد التقييم، راقب أول جلستين للتأكد من أن البرنامج يتغير وفق الأداء."
 };
 var weak=measured[0],strong=measured[measured.length-1],gap=Math.round((v.m[strong]||0)-(v.m[weak]||0));
 var errs=(v.errors||[]).slice().sort(function(a,b){return (b.count||0)-(a.count||0);}),topErr=errs[0];
 var attempts=(state.attempts||[]).filter(function(a){return a.user_id===v.s.id;}),highConf=attempts.filter(function(a){return Number(a.confidence)===3&&a.score!=null&&Number(a.score)<.55;}).length;
 var summary="أقوى جانب حاليًا: "+label(strong)+" ("+Math.round(v.m[strong])+"%). أولوية التحسين: "+label(weak)+" ("+Math.round(v.m[weak])+"%).";
 if(gap>=20)summary+=" الفجوة بينهما واضحة ("+gap+" نقطة)، لذلك لا يُفضّل إعطاء تدريب عام موحد.";
 if(topErr)summary+=" أكثر خطأ متكرر: «"+topErr.label+"»"+(topErr.count?" ("+topErr.count+" مرات).":".");
 if(highConf)summary+=" توجد "+highConf+" محاولة خاطئة بثقة مرتفعة؛ راجع الفهم قبل زيادة الصعوبة.";
 var adviceMap={
   recall:"اختبر الحفظ من غير فتح النص، ثم استخدم مراجعة متباعدة بدل إعادة الشرح الكامل.",
   understanding:"اطلب من الطالب تفسير «لماذا» تعمل القاعدة وربط كل عنصر بأثره القانوني قبل الانتقال للحفظ.",
   application:"قلّل الشرح النظري وزِد مسائل اكتشف الواقعة الحاسمة وغيّر واقعة واحدة؛ يحدد الطالب أولًا الواقعة الحاسمة ثم يطبق القاعدة.",
   legal_precision:"استخدم اكتشف العنصر الناقص والمقارنات بين صيغ متقاربة، واطلب تحديد اللفظ الذي يغيّر التكييف أو النتيجة.",
   retention:"حوّل ما يفهمه الطالب إلى مفاتيح ذاكرة قصيرة، ثم اختبره بعد فاصل زمني بدل المراجعة الفورية.",
   exam:"درّبه على قالب ثابت: المسألة → القاعدة → العناصر → التطبيق → النتيجة، مع إجابات قصيرة تحت وقت."
 };
 var watch="راقب "+label(weak)+" في الجلستين القادمتين";
 if(topErr)watch+="، وهل يقل تكرار خطأ «"+topErr.label+"»";
 watch+=". إذا لم يظهر تحسن، استخدم «جلسة تثبيت» قبل فتح مستوى أصعب.";
 var systemAdvice=livePlan&&livePlan.method?livePlan.method:(adviceMap[weak]||modelText(v));
 if(essay&&essay.note)summary+=" آخر فحص مقالي أولي (راجع الإجابة قبل اعتماد النتيجة): "+essay.note;
 if(livePlan&&livePlan.tasks&&livePlan.tasks.length)watch+=" المهام التي سيطبقها النظام تلقائيًا: "+livePlan.tasks.join("، ")+".";
 if(essay&&essay.checks)systemAdvice+=" العناصر التي تحتاج مراجعة: "+essay.checks.filter(function(c){return !c.matched;}).map(function(c){return c.label;}).join("، ")+". النتائج اللفظية مؤشرات أولية وليست تصحيحًا دلاليًا معتمدًا.";
 return {summary:summary,advice:systemAdvice,watch:watch,plan:livePlan,essay:essay};
}
function shell(body){
 APP.innerHTML='<header class="top"><div class="topin"><a class="brand lexlearnBrandHome" href="index.html" title="الصفحة الرئيسية لـ LexLearn"><div class="mark"><img src="assets/lexlearn-logo.svg" alt="LexLearn"></div><div><b>LexLearn Admin</b><small>قاعدة بيانات مركزية</small></div></a>'+
 '<nav class="nav adminNav" aria-label="الأقسام الرئيسية للوحة المشرف">'+
 '<button data-tab="dashboard" class="'+(state.tab==="dashboard"?"active":"")+'"><span>الرئيسية</span></button>'+
 '<details class="adminNavGroup" '+(["students","cohorts"].includes(state.tab)?"open":"")+'><summary>الطلاب والمجموعات</summary><div class="adminNavItems">'+
 '<button data-tab="students" class="'+(state.tab==="students"?"active":"")+'">الطلاب</button>'+
 '<button data-tab="cohorts" class="'+(state.tab==="cohorts"?"active":"")+'">المجموعات</button>'+'<a href="admin-bulk.html">إنشاء حسابات جماعية</a><a href="admin-archive.html">الأرشيف</a></div></details>'+
 '<details class="adminNavGroup"><summary>الأساتذة والجامعات</summary><div class="adminNavItems">'+
 '<a href="admin-instructors.html">حسابات أساتذة الجامعات</a>'+
 '<a href="references.html">الجامعات والمراجع الأكاديمية</a></div></details>'+
 '<details class="adminNavGroup" '+(["grading","content"].includes(state.tab)?"open":"")+'><summary>التعلم والتقارير</summary><div class="adminNavItems">'+
 '<button data-tab="grading" class="'+(state.tab==="grading"?"active":"")+'">تصحيح التدريب</button>'+
 '<button data-tab="content" class="'+(state.tab==="content"?"active":"")+'">اعتماد المحتوى</button>'+
 '<a href="admin-progress.html">تدرّج الحفظ والفهم</a><a href="admin-glossaries.html">قواميس الطلاب</a>'+
 '<a href="pilot-review.html">مراجعة التدريب</a>'+
 '<button type="button" id="openAnalytics">حضور الطلاب والأساتذة</button>'+
 '<a href="demo-supervisor.html">نتائج الديمو</a></div></details>'+
 '<details class="adminNavGroup" '+(state.tab==="audit"?"open":"")+'><summary>إدارة المنصة</summary><div class="adminNavItems">'+
 '<button data-tab="audit" class="'+(state.tab==="audit"?"active":"")+'">سجل العمليات</button>'+
 '<a href="references.html">تغذية الذكاء الاصطناعي</a>'+
 '<a href="admin-research.html">مختبر الأبحاث والأسئلة التكيفية</a></div></details></nav>'+
 '<div class="topActions"><span class="topLink">● لوحة مركزية</span><a class="topLink" href="admin-instructors.html">الأساتذة الجامعيون</a>'+
 '<a class="topLink" href="index.html">عرض الموقع</a>'+
 '<button class="topLink" id="logout">تسجيل الخروج</button></div></div></header><main class="wrap">'+body+'</main>'+modal();
 document.querySelectorAll("[data-tab]").forEach(function(b){b.onclick=function(){state.tab=b.dataset.tab;render();};});
 var analyticsLink=document.getElementById("openAnalytics");if(analyticsLink)analyticsLink.onclick=function(){location.href="admin-analytics.html";};
 var lo=document.getElementById("logout");if(lo)lo.onclick=async function(){await LEX_CLOUD.signOut();localStorage.removeItem(SKEY);location.replace("admin-login.html");};
 bind();
 if(window.LEX_ACADEMIC_PICKER){LEX_ACADEMIC_PICKER.remember(state.students.concat(state.cohorts,state.instructorAssignments||[]));LEX_ACADEMIC_PICKER.mountAll(APP);}
 syncStaffRegistration();
}
function kpis(){
 var a=state.students.filter(function(s){return s.active!==false;}).map(view);
 return '<section class="kpis"><div><span>الطلاب النشطون</span><b>'+a.length+'</b></div><div><span>بدأوا القياس</span><b>'+a.filter(function(v){return v.official&&v.official.started||Object.keys(v.m).some(function(k){return v.m[k]!=null;});}).length+'</b></div><div><span>متابعة عاجلة</span><b>'+a.filter(function(v){return risk(v)==="high";}).length+'</b></div><div><span>أكملوا البرنامج</span><b>'+a.filter(function(v){return v.course.completedProgram;}).length+'</b></div></section>';
}
function studentList(){
 var q=state.q.trim().toLowerCase();
 return state.students.filter(function(s){return s.accountStatus!=="archived"&&(!q||String([s.name,s.username,s.cohort,countryName(s.country),s.university,universityLabel(s.university),s.faculty,s.year,displayYear(s.year)].join(" ")).toLowerCase().indexOf(q)>=0);});
}

function studentTree(list){
 // Group strictly by the recorded country AND university AND faculty AND year;
 // an empty college/year stays in a visible "incomplete data" branch.
 // A professor only precedes students enrolled in that professor's scoped subject.
 var countries=new Map([["qa",new Map()],["kw",new Map()],["eg",new Map()],["sa",new Map()],["ae",new Map()]]),selected=state.selected,allEnrollments=new Set(
  (state.enrollments||[]).map(function(e){return String(e.user_id)+"|"+String(e.course_id);})
 );
 function known(s){return String(s||"").trim()||"غير محدد — استكمل البيانات";}
 var canonical=academic.text;
 function branch(country,university,facultyValue,yearValue){
  var c=String(country||"other").toLowerCase(),uni=known(university),faculty=academic.faculty(known(facultyValue),uni),year=displayYear(known(yearValue));
  if(!countries.has(c))countries.set(c,new Map());
  var schools=countries.get(c),school=academic.universityKey(uni)+"|"+academic.facultyKey(faculty,uni);
  if(!schools.has(school))schools.set(school,{university:universityLabel(uni),faculty:faculty,years:new Map()});
  var y=schools.get(school).years;if(!y.has(year))y.set(year,[]);
  return y.get(year);
 }
 var seenStudents=new Set();
 list.forEach(function(s){
  if(seenStudents.has(s.id))return;seenStudents.add(s.id);
  branch(s.country,s.university,s.faculty,s.year).push(s);
 });
 // A valid teaching assignment remains discoverable before the first enrollment.
 if(!state.q.trim())state.instructorAssignments.forEach(function(a){
  if(a.active!==false&&state.instructors.some(function(t){return t.instructor_id===a.instructor_id&&t.profiles&&t.profiles.active!==false;}))
   branch(a.country_code,a.university,a.faculty,a.year_label);
 });
 var sort=function(a,b){return String(a).localeCompare(String(b),"ar");};
 function expanded(key,contains){
  if(state.q.trim())return true;
  return Object.prototype.hasOwnProperty.call(state.treeOpen,key)?state.treeOpen[key]:contains;
 }
 function node(key,label,count,level,body,contains){
  return '<details class="studentTreeNode level-'+level+'" data-tree="'+esc(key)+'"'+(expanded(key,contains)?' open':'')+'>'+
   '<summary><span class="treeTitle">'+esc(label)+'</span><span class="treeCount">'+count+'</span></summary>'+
   '<div class="studentTreeChildren">'+body+'</div></details>';
 }
 function tile(s){
  var v=view(s),rr=risk(v);
  return '<button type="button" class="studentBtn '+(s.id===state.selected?"active":"")+'" data-student="'+esc(s.id)+'">'+
    '<div><b>'+esc(s.name||s.username)+'</b><small>@'+esc(s.username)+' • '+v.completed+'/30</small></div>'+
    '<span class="risk '+(s.active===false?"none":rr)+'">'+
    (s.active===false?(s.accountStatus==="pending"?"التسجيل لم يكتمل":s.accountStatus==="paused"?"موقوف مؤقتًا":"معطّل"):rlabel(rr,v))+
    '</span></button>';
 }

 var parts=[];
 Array.from(countries.keys()).forEach(function(country){
  var schools=countries.get(country),countryStudents=[];
  schools.forEach(function(school){school.years.forEach(function(students){countryStudents.push.apply(countryStudents,students);});});
  var collegeNodes=[];
  Array.from(schools.keys()).sort(sort).forEach(function(schoolKey){
   var school=schools.get(schoolKey),schoolStudents=[];
   school.years.forEach(function(xs){schoolStudents.push.apply(schoolStudents,xs);});
   var yearNodes=[];
   Array.from(school.years.keys()).sort(sort).forEach(function(year){
    var students=school.years.get(year),selectedHere=students.some(function(x){return x.id===selected;});
    var assigned=state.instructorAssignments.filter(function(a){
     return a.active!==false&&String(a.country_code)===country&&
       academic.universityKey(a.university)===academic.universityKey(school.university)&&
       academic.facultyKey(a.faculty,a.university)===academic.facultyKey(school.faculty,school.university)&&
       canonical(displayYear(a.year_label))===canonical(year)&&
       state.instructors.some(function(t){return t.instructor_id===a.instructor_id&&t.profiles&&t.profiles.active!==false;});
    });
    var professorCards=[],covered=new Set(),seenAssignments=new Set();
    assigned.forEach(function(a){
      var assignmentKey=String(a.instructor_id)+"|"+String(a.course_id);
      if(seenAssignments.has(assignmentKey))return;
      seenAssignments.add(assignmentKey);
      var prof=state.instructors.find(function(t){return t.instructor_id===a.instructor_id;});
      if(!prof)return;
      var subset=students.filter(function(s){return allEnrollments.has(String(s.id)+"|"+String(a.course_id));});
      subset.forEach(function(st){covered.add(st.id);});
      var label=(prof.academic_title||"دكتور")+" "+(prof.profiles&&prof.profiles.display_name||"");
      professorCards.push('<div class="treeProfessor"><div class="treeProfessorHeader"><div><b>'+esc(label)+'</b>'+
       '<small>'+esc(a.subject_name||"المادة المكلف بها")+' • '+subset.length+' طالب</small></div>'+
       '<a class="treeEditTeacher" href="admin-instructors.html?edit='+encodeURIComponent(a.instructor_id)+'">ملف الدكتور وتعديله</a></div>'+
       '<div class="treeStudentGroup">'+(subset.length?subset.map(tile).join(""):'<small class="treeEmpty">'+(students.length?'يوجد طلاب في الفرقة، لكن مقرر التكليف لا يطابق تسجيلهم. راجع المادة من ملف الدكتور.':'التكليف مسجل. لا يوجد طلاب في هذه المادة ضمن الكلية والفرقة بعد.')+'</small>')+'</div></div>');
    });
    var other=students.filter(function(st){return !covered.has(st.id);});
    if(other.length||!professorCards.length){
     professorCards.push('<div class="treeUnassigned"><span class="treeUnassignedLabel">'+
      (assigned.length?"طلاب بدون تكليف مادة مطابق":"لم يُسجّل دكتور مختص لهذه الفرقة")+'</span>'+
      '<div class="treeStudentGroup">'+other.map(tile).join("")+'</div></div>');
    }
    var yearKey="year|"+country+"|"+schoolKey+"|"+year;
    yearNodes.push(node(yearKey,year,students.length,"year",professorCards.join(""),selectedHere));
   });
   var collegeKey="faculty|"+country+"|"+schoolKey;
   collegeNodes.push(node(collegeKey,school.faculty+" — "+school.university,schoolStudents.length,
     "faculty",yearNodes.join(""),schoolStudents.some(function(st){return st.id===selected;})));
  });
  var flags={qa:"🇶🇦",eg:"🇪🇬",sa:"🇸🇦",ae:"🇦🇪"},safeCountry=/^(qa|kw|eg|sa|ae)$/.test(country)?country:"other";
  var countryKey="country|"+country;
  parts.push('<details class="studentTreeNode level-country country-'+safeCountry+'" data-tree="'+esc(countryKey)+'"'+
    (expanded(countryKey,countryStudents.some(function(st){return st.id===selected;}))?' open':'')+'>'+
    '<summary><span class="treeTitle countryTitle"><span class="countryFlag" aria-hidden="true">'+
    (safeCountry==="other"?(flags[country]||"🌐"):countryFlagSvg(safeCountry))+'</span><span>'+esc(countryName(country))+'</span></span>'+
    '<span class="treeCount">'+countryStudents.length+'</span></summary>'+
    '<div class="studentTreeChildren">'+
    (collegeNodes.join("")||'<small class="treeEmpty">لا توجد كليات أو طلاب مسجلون حاليًا.</small>')+
    '</div></details>');
 });
 return parts.join("");
}
function academicEditor(s){
 if(["owner","admin"].indexOf(state.staffRole)<0)return "";
 function field(name,label,value,max,type){return '<label>'+label+'<input name="'+name+'" type="'+(type||"text")+'" maxlength="'+max+'" value="'+esc(value||"")+'"></label>';}
 return kwMembership(s)+'<section class="panel"><h3>استكمال بيانات الطالب الأكاديمية</h3><p class="managementHint">اكتب الجامعة والكلية والفرقة كما تظهر في تكليف الدكتور؛ عدم التطابق يمنع ظهور الطالب حفاظًا على خصوصيته. رقم القيد اختياري ولا يُعرض للدكتور.</p>'+
 '<form class="formGrid" id="studentAcademicForm" data-student="'+esc(s.id)+'">'+
 '<label>الدولة<select name="country_code">'+[["qa","قطر"],["kw","الكويت"],["eg","مصر"],["sa","السعودية"],["ae","الإمارات"],["other","أخرى"]].map(function(x){return '<option value="'+x[0]+'"'+(s.country===x[0]?" selected":"")+'>'+x[1]+'</option>';}).join("")+'</select></label>'+
 field("university","الجامعة",universityLabel(s.university),160)+
 field("faculty","الكلية",academic.faculty(s.faculty,s.university),160)+
 field("year_label","الفرقة",displayYear(s.year),80)+
 field("academic_section","القسم / الشعبة (اختياري)",s.section,100)+
 field("student_registration_number","رقم القيد الجامعي (اختياري)",s.studentRegistrationNumber,80)+
 field("institutional_group_email","البريد المؤسسي للمجموعة (اختياري)",s.groupEmail,254,"email")+
 '<div><button class="btn primary" type="submit">حفظ البيانات</button><p id="academicSaveStatus" role="status"></p></div></form></section>';
}
function recordSection(key,number,title,description){
 var open=Object.prototype.hasOwnProperty.call(state.sectionOpen,key)?state.sectionOpen[key]:key!=="notes";
 return '<details class="studentRecordSection" data-record-section="'+key+'"'+(open?' open':'')+'><summary class="studentSectionBanner"><span>'+number+'</span><div><b>'+title+'</b><small>'+description+'</small></div></summary><div class="studentSectionContent">';
}
function detail(v){
 var s=v.s,r=risk(v),axes=v.model.axes||{},advice=adminAdvice(v),lastUpdate=v.courseUpdated||v.profileUpdated;
 return '<section class="panel studentHero"><div><span class="overline">'+esc(s.cohort||"طالب مستقل · دون مجموعة")+'</span><h2>'+esc(s.name||s.username)+'</h2><p>@'+esc(s.username)+' • '+countryName(s.country)+' • '+esc(universityLabel(s.university||"—"))+' • '+esc(displayYear(s.year||"—"))+'</p>'+
 '<p><button type="button" class="btn secondary" data-transfer-student="'+esc(s.id)+'">نقل الطالب</button></p><p><a class="btn secondary" href="admin-glossaries.html?student='+encodeURIComponent(s.id)+'">عرض القاموس الشخصي</a></p>'+
 '<p>الكلية: '+esc(academic.faculty(s.faculty||"—",s.university))+' • الشعبة/القسم: '+esc(s.section||"—")+'</p>'+
 (s.studentRegistrationNumber?'<p>رقم القيد الجامعي: <b>'+esc(s.studentRegistrationNumber)+'</b></p>':'')+
 (s.groupEmail?'<p>بريد المجموعة: <b dir="ltr">'+esc(s.groupEmail)+'</b></p>':'')+
 (s.whatsapp?'<p class="studentPhone">واتساب: <b dir="ltr">'+esc(s.whatsapp)+'</b> • '+(s.whatsappVerified?'تم التحقق':'لم يتم التحقق بعد')+'</p>':'')+'</div><span class="risk big '+r+'">'+(v.official&&r==="none"?(v.official.pending>0?"التصحيح جارٍ أو ينتظر المراجعة":"لا توجد مؤشرات مؤكدة بعد"):rlabel(r,v))+'</span></section>'+
 recordSection("identity","01","البيانات الأكاديمية","الجامعة والكلية والفرقة وبيانات التواصل")+academicEditor(s)+'</div></details>'+recordSection("training","02","التدريب والتقييم","المؤشرات المسجلة والمهارات التي تحتاج متابعة")+'<section class="panel metricsPanel"><div class="panelHead"><div><h3>الملف التكيفي</h3><p>'+esc(modelText(v))+'</p></div><span class="realTag">Central DB</span></div><div class="metricGrid">'+
 ["recall","understanding","application","legal_precision","retention","exam"].map(function(k){return metric(k,v.m[k],axes[k]);}).join("")+'</div>'+(lastUpdate?'<p style="margin:14px 0 0">آخر بيانات مستلمة: '+new Date(lastUpdate).toLocaleString("ar-EG")+'</p>':'')+'</section></div></details>'+
 recordSection("notes","03","ملاحظات المشرف","قراءة الأداء والتوصيات والخطوة التالية")+'<section class="panel"><div class="panelHead"><div><h3>ملاحظات ونصائح للمشرف</h3><p>قراءة تلقائية مبنية على تجربة الطالب الفعلية، وليست درجة جامعية.</p></div><span class="realTag">Supervisor Note</span></div>'+
 '<p><a class="btn secondary" href="admin-progress.html?student_id='+encodeURIComponent(s.id)+'">خريطة التعلم والتصحيح التفصيلية للطالب</a></p>'+
 '<div class="recommend"><b>ملحوظة على الأداء</b><span>'+esc(advice.summary)+'</span></div>'+
 '<div class="recommend" style="margin-top:10px"><b>النصيحة للمشرف</b><span>'+esc(advice.advice)+'</span></div>'+
 '<div class="recommend" style="margin-top:10px"><b>ما الذي نراقبه بعد ذلك؟</b><span>'+esc(advice.watch)+'</span></div>'+
 (advice.plan?'<div class="recommend appliedPlan" style="margin-top:10px"><b>ما يطبقه LexLearn فعليًا في الجلسات التالية</b><span>'+esc(advice.plan.method)+'<br><small>'+esc((advice.plan.tasks||[]).join(" • "))+'</small></span></div>':'')+
 (advice.essay?'<div class="recommend" style="margin-top:10px"><b>تحليل آخر إجابة مقالية</b><span>'+esc(advice.essay.style||"—")+' — '+esc(advice.essay.note||"")+'</span></div>':'')+
 (advice.essay&&advice.essay.answer?'<details class="recommend"><summary>إجابة الطالب وأدلة المعيار</summary><p style="white-space:pre-wrap">'+esc(advice.essay.answer)+'</p><ul>'+(advice.essay.checks||[]).map(function(c){return '<li>'+esc(c.label)+' — '+(c.matched?'ظهر مؤشر: '+esc(c.evidence):'يحتاج مراجعة')+'</li>';}).join('')+'</ul><small>فحص أولي؛ اعتماد صحة الإجابة للمشرف. راجع النفي والاستثناء وصحة ربط القاعدة بالوقائع، حتى لو ظهرت جميع الكلمات المطلوبة.</small></details>':'')+
 '</section></div></details>'+officialSteps(v)+essayAttempts(v)+
 '<section class="twoCols"><div class="panel"><h3>التقدم</h3><div class="progressWrap"><div class="progressLine"><i style="width:'+Math.round(v.completed/30*100)+'%"></i></div><b>'+v.completed+'/30</b></div><p>الجلسة الحالية: '+v.session+' • '+(v.course.completedProgram?"البرنامج مكتمل":"البرنامج مستمر")+'</p><div class="recommend"><b>التدخل المقترح</b><span>'+esc(modelText(v))+'</span></div></div>'+
 '<div class="panel studentManagement"><h3>إدارة حساب الطالب</h3><p class="managementHint">إيقاف مؤقت أو تعطيل دون حذف نتائج التدريب. يمكنك استخراج ملف PDF أو نص كامل للتوثيق قبل أي حذف نهائي.</p><div class="accountState '+(s.accountStatus||"active")+'">حالة الحساب: '+({"active":"نشط","paused":"موقوف مؤقتًا","disabled":"معطّل","pending":"التسجيل لم يكتمل"}[s.accountStatus||"active"]||"غير محددة")+'</div><div class="adminActions"><button class="reportBtn" data-report="'+s.id+'">'+ico("audit")+' تصدير ملف الطالب / PDF</button><button data-reset="'+s.id+'">'+ico("key")+' إصدار كلمة مرور بديلة</button>'+(s.accountStatus!=="paused"&&s.active!==false?'<button data-set-status="paused" data-user="'+s.id+'">إيقاف مؤقت</button>':'')+(s.accountStatus!=="disabled"?'<button data-set-status="disabled" data-user="'+s.id+'">تعطيل الحساب</button>':'')+(s.active===false?'<button data-set-status="active" data-user="'+s.id+'">'+(s.accountStatus==="pending"?"تفعيل حساب الطالب":"إعادة التفعيل")+'</button>':'')+'<button data-unlock="'+s.id+'">فتح الأسبوع التالي</button><button data-repair="'+s.id+'">جلسة تثبيت</button>'+(["owner","admin"].indexOf(state.staffRole)>=0?'<button class="deleteStudentButton" data-delete-student="'+s.id+'">حذف الحساب نهائيًا</button>':'')+'</div></div></section>'+
 '<section class="panel evidence"><h3>لماذا اتخذ النظام هذا القرار؟</h3><div class="evidenceGrid">'+["recall","understanding","application","legal_precision","retention","exam"].map(function(k){var a=axes[k];return '<div><b>'+label(k)+'</b><span>'+(a?("تقدير "+a.value+"% • عدم يقين ±"+a.uncertainty+" • اتجاه "+(a.trend>0?"+":"")+a.trend):v.official&&v.m[k]!==null?"مؤشر مسجل: "+Math.round(v.m[k])+"% — من التشخيص أو التصحيح المحفوظ":"لا توجد أدلة كافية بعد")+'</span></div>';}).join("")+'</div></section>';
}
function officialSteps(v){
 var loaded=state.recordStudent===v.s.id&&state.recordDetail;
 return '<section class="panel"><div class="panelHead"><div><h3>سجل الطالب الكامل</h3><p>التشخيص والجلسات والخطوات والأسئلة والإجابات والتصحيح المحفوظ.</p></div><button class="reportBtn" data-report="'+esc(v.s.id)+'">طباعة / حفظ PDF</button></div><button class="btn secondary" data-record="'+esc(v.s.id)+'">'+(loaded?'تحديث سجل الطالب':'عرض جميع خطوات الطالب وإجاباته')+'</button>'+(state.recordError?'<p role="alert">'+esc(state.recordError)+'</p>':'')+(loaded?window.LEX_STUDENT_RECORDS.html(state.recordDetail.records):'')+'</section>';
}
function essayAttempts(v){
 var rows=state.attempts.filter(function(a){return a.user_id===v.s.id&&a.answer_text&&a.course_id==='qa-qu-lawc101-rights';}).slice(0,20);
 if(!rows.length)return '';
 return '<details class="panel"><summary>الإجابات المقالية السابقة · '+rows.length+' من أحدث المحاولات المتاحة</summary><p>اقرأ الإجابة نفسها قبل اعتماد التقدير الآلي. درجة التنظيم لا تثبت صحة الحكم القانوني.</p>'+rows.map(function(a){return '<article class="recommend"><b>'+esc(label(a.dimension))+' · '+esc(new Date(a.created_at).toLocaleString('ar-EG'))+'</b><p style="white-space:pre-wrap">'+esc(a.answer_text)+'</p><small>المؤشر الأولي: '+(a.score==null?'لم يُقَس':Math.round(Number(a.score)*100)+'%')+' · '+esc(a.grading_method||'فحص أولي')+'</small></article>';}).join('')+'</details>';
}
function kwSupervisors(){
 var groups=state.trials?.trials.filter(t=>t.country_code==="kw"&&t.evaluation_only===false&&Array.isArray(t.supervisor_ids))||[];
 if(!groups.length)return "";
 var staff=state.trials.professors||[];
 return '<details class="panel" id="kwSupervisors"><summary>مشرفو مجموعات الكويت</summary>'+
  '<p>الإشراف اختياري. اختر كل مجموعة على حدة لمنح المشرف صلاحية الاطلاع على ملخصات الدرجات.</p>'+
  groups.map(function(t){
   var course=kwCourses().find(c=>c.id===t.course_id);
   var available=staff.filter(p=>p.id!==t.professor_id&&!t.supervisor_ids.includes(p.id));
   return '<fieldset data-kw-group="'+esc(t.id)+'"><legend>'+esc([t.name,course?.name||t.course_id,t.year_label].join(" · "))+'</legend>'+
    (t.supervisor_ids.map(function(id){
     var name=staff.find(p=>p.id===id)?.name||id;
     return '<p>'+esc(name)+' <button type="button" class="btn secondary" data-revoke="'+esc(id)+'">إلغاء الإشراف</button></p>';
    }).join("")||'<p>بلا مشرف</p>')+
    (course&&t.active&&available.length?'<label>المشرف <select><option value="">اختر المشرف</option>'+
      available.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join("")+
      '</select></label> <button type="button" class="btn secondary" data-grant disabled>إضافة مشرف</button>':"")+'</fieldset>';
  }).join("")+'</details>';
}
function dashboard(){
 var list=studentList(),selected=state.students.find(function(s){return s.id===state.selected;})||list[0],v=selected?view(selected):null;if(selected)state.selected=selected.id;
 return '<section class="hero"><div><span class="demoTag">لوحة المشرف</span><h1>متابعة الطالب خطوة بخطوة</h1><p>التشخيص والجلسات والإجابات والتصحيح في مكان واحد، مع تقارير قابلة للطباعة والحفظ PDF.</p></div><button class="btn light" id="refresh">تحديث البيانات</button></section>'+
 '<section class="adminQuickActions" aria-label="الإجراءات السريعة"><button type="button" class="btn primary" id="quickAddHome">+ إضافة طالب</button><button type="button" class="btn secondary" data-tab="cohorts">المجموعات</button><a class="btn secondary" href="admin-instructors.html">إدارة الأساتذة</a><a class="btn secondary" href="admin-progress.html?view=cohort">لوحة أثر المشروع</a><a class="btn secondary" href="admin-progress.html">تقارير الحفظ والفهم</a></section>'+kpis()+kwTrialForm()+kwSupervisors()+
 '<section class="dashboardGrid"><aside class="panel studentAside"><div class="panelHead"><div><h3>الطلاب</h3><p>'+list.length+' حساب</p></div><button class="iconBtn" id="quickAdd">'+ico("plus")+'</button></div><input class="search" id="search" value="'+esc(state.q)+'" placeholder="اسم أو مستخدم..."><div class="studentList studentHierarchy" aria-label="الطلاب حسب الدولة والكلية والفرقة">'+
  (state.instructorLoadWarning?'<p class="treeUnassignedLabel">تعذر تحديث تكليفات الدكاترة؛ الطلاب ظاهرون لكن قد لا تظهر بيانات الأساتذة. أعد تحديث الصفحة.</p>':'')+
  studentTree(list)+'</div></aside><div>'+(v?detail(v):'<div class="panel empty">لا يوجد طلاب بعد.</div>')+'</div></section>';
}
function studentsTab(){
 var a=studentList(),pending=state.students.filter(function(x){return x.accountStatus==="pending";}).length;
 return '<section class="pageTitle"><div><span class="overline">Central Accounts</span><h1>الطلاب</h1><p>'+(pending?'حسابات قديمة تحتاج استكمال التفعيل: '+pending+' • ':'')+'حسابات مركزية، والمجموعة والأستاذ اختياريان. يمكن للمشرف مساعدة أي طالب تعثر في التسجيل.</p></div><div class="pageActions"><button class="btn primary" id="add">'+ico("plus")+' إضافة طالب</button><button class="btn secondary" id="export">تصدير CSV</button></div></section><section class="panel"><input class="search" id="ssearch" value="'+esc(state.q)+'" placeholder="بحث..."><div class="studentTable"><div class="tr head"><span>الطالب</span><span>المجموعة</span><span>التقدم</span><span>الأولوية</span><span>الحالة</span></div>'+a.map(function(s){var v=view(s),r=risk(v);return '<button class="tr" data-open="'+s.id+'"><span><b>'+esc(s.name||s.username)+'</b><small>@'+esc(s.username)+'</small></span><span>'+esc(s.cohort||"—")+'</span><span>'+v.completed+'/30</span><span>'+esc(v.model.weakest?label(v.model.weakest):"—")+'</span><span class="risk '+(s.active===false?"none":r)+'">'+(s.active===false?(s.accountStatus==="pending"?"التسجيل لم يكتمل":s.accountStatus==="paused"?"موقوف مؤقتًا":"معطّل"):rlabel(r,v))+'</span></button>';}).join("")+'</div></section>';
}
function cohortDefaults(c){
 var first=state.students.find(function(s){return s.cohortId===c.id;})||{};
 return {university:c.institution||first.university||"",
  faculty:c.faculty||first.faculty||"كلية الحقوق",
  year:c.academic_year||first.year||"السنة الأولى",
  country:c.country_code||first.country||"qa",
  course:c.course_id||"qa-qu-lawc101-rights",
  subject:c.subject_name||"نظرية الحق"};
}
function sameAcademicYear(a,b){
 return String(a||"").replace("الفرقة","السنة").trim()===String(b||"").replace("الفرقة","السنة").trim();
}
function cohortProfessors(c){
 var scope=cohortDefaults(c),names=new Map();
 (state.instructorAssignments||[]).forEach(function(a){
  if(!a.active||a.country_code!==scope.country||a.university!==scope.university||
     a.faculty!==scope.faculty||!sameAcademicYear(a.year_label,scope.year)||a.course_id!==scope.course)return;
  var t=state.instructors.find(function(p){return p.instructor_id===a.instructor_id;});
  if(t&&t.profiles?.active)names.set(a.instructor_id,t.profiles.display_name||t.official_email);
 });
 return Array.from(names.values());
}
function cohortsTab(){
 return '<section class="pageTitle"><div><span class="overline">إدارة المجموعات</span><h1>المجموعات</h1>'+
 '<p>افتح المجموعة لإضافة الطلاب والأساتذة ومراجعة بياناتها. بيانات المادة والجامعة والفرقة تُورّث تلقائيًا.</p></div>'+
 '<button class="btn primary" id="newCohort">+ مجموعة جديدة</button></section>'+
 '<section class="cohortGrid cohortGridManagement">'+state.cohorts.map(function(c){
  var defaults=cohortDefaults(c),students=state.students.filter(function(s){return s.cohortId===c.id&&s.accountStatus!=="archived";}),
  professors=cohortProfessors(c);
  return '<article class="panel cohortCard cohortManaged"><div class="cohortHead"><div><span class="cohortIcon">'+ico("group")+
  '</span><h2>'+esc(c.name)+'</h2></div><span class="cohortCount">'+students.length+' طالب</span></div>'+
  '<p class="cohortScope">'+esc(defaults.university||"الجامعة غير محددة")+' · '+esc(defaults.faculty)+
  ' · '+esc(displayYear(defaults.year))+' · '+esc(defaults.subject)+'</p>'+
  '<div class="cohortButtons"><button type="button" class="btn primary" data-cohort-add="'+esc(c.id)+'">+ طالب</button>'+'<button type="button" class="btn secondary" data-cohort-bulk="'+esc(c.id)+'">إنشاء جماعي + ملفات PDF</button>'+'<button type="button" class="btn secondary" data-cohort-archive="'+esc(c.id)+'">أرشفة الطلاب</button>'+
  '<button type="button" class="btn secondary" data-cohort-professor="'+esc(c.id)+'">+ أستاذ جامعي</button>'+
  '<button type="button" class="btn secondary" data-cohort-edit="'+esc(c.id)+'">تعديل بيانات المجموعة</button></div>'+
  '<details class="cohortMembers" open><summary>الطلاب ('+students.length+')</summary><div class="cohortMemberList">'+
  (students.length?students.map(function(s){return '<button type="button" class="cohortStudentButton" data-cohort-student="'+esc(s.id)+'">'+
   '<span>'+esc(s.name||s.username)+'</span><small>@'+esc(s.username)+' · '+(s.active===false?'بانتظار التفعيل/موقوف':'نشط')+'</small></button>';}).join(""):
   '<p class="cohortEmpty">لا يوجد طلاب في هذه المجموعة بعد. اضغط «+ طالب» لتسجيل أول طالب.</p>')+
  '</div></details>'+
  '<div class="cohortProfessorList"><b>أعضاء هيئة التدريس</b><p>'+(professors.length?professors.map(esc).join("، "):
  'لم يتم تكليف دكتور مطابق لجامعة المجموعة وكليتها وفرقتها ومادتها.')+'</p></div></article>';
 }).join("")+'</section>';
}
function pilotSourceLinks(ids){
 var urls={"qa-civil-2004-art39":"https://www.almeezan.qa/LawArticles.aspx?LawArticleID=36483&LawID=2559&language=ar","qa-civil-2004-art40":"https://www.almeezan.qa/LawArticles.aspx?LawArticleID=36484&LawID=2559&language=ar","qa-civil-2004-art63":"https://www.almeezan.qa/LawArticles.aspx?LawArticleID=36507&LawID=2559&language=ar"};
 return (ids||[]).map(function(id){return urls[id]?'<a href="'+urls[id]+'" target="_blank" rel="noopener noreferrer">'+esc(id)+'</a>':esc(id);}).join("، ")||"—";
}
function contentStatusLabel(s){return ({draft:"مسودة",legal_review:"مراجعة قانونية",learning_review:"مراجعة تعليمية",approved:"معتمد",retired:"متقاعد"})[s]||s;}
function contentTab(){
 var items=state.content||[],pending=items.filter(function(x){return x.status!=="approved"&&x.status!=="retired";});
 return '<section class="pageTitle"><div><span class="overline">Content Governance</span><h1>اعتماد المحتوى القانوني</h1><p>يمكن للمشرف الواحد مراجعة أسئلة s1 وs22 واعتمادها؛ تبقى بقية الأسئلة وفق إجراءاتها.</p></div><span class="risk '+(pending.length?"mid":"low")+'">'+pending.length+' قيد المراجعة</span></section>'+
 '<section class="panel"><div class="studentTable"><div class="tr head"><span>السؤال</span><span>البعد</span><span>المصادر</span><span>الحالة</span><span>الإجراء</span></div>'+
 items.map(function(x){var next=x.status==="draft"?"إرسال للمراجعة القانونية":x.status==="legal_review"&&/^rights-v1-s(?:1|22)-(?:recall|understanding|exam)$/.test(x.id)?"اعتماد المشرف":x.status==="legal_review"?"اعتماد قانوني":x.status==="learning_review"?"اعتماد تعليمي ونشر":x.status==="approved"?"معتمد":"—";return '<div class="tr"><span><b>'+esc(x.prompt_ar)+'</b><small>'+esc(x.id)+'</small></span><span>'+esc(label(x.dimension))+' • مستوى '+x.difficulty+'</span><span>'+pilotSourceLinks(x.source_ids)+'</span><span class="risk '+(x.status==="approved"?"low":"mid")+'">'+contentStatusLabel(x.status)+'</span><span>'+(x.status!=="approved"&&x.status!=="retired"?'<button class="btn secondary" data-review="'+x.id+'">'+next+'</button>':'✓')+'</span></div>';}).join("")+
 '</div><div class="warn" style="margin-top:14px">أسئلة s1 وs22 الستة: اعتماد واحد من المشرف المخول بعد فحص القاعدة والسؤال والمصدر. بقية بنك الأسئلة يحتفظ بمسار المراجعة الأصلي.</div></section>';
}
function auditTab(){
 return '<section class="pageTitle"><div><span class="overline">Audit Log</span><h1>السجل المركزي</h1><p>أثر تدقيقي لتدخلات الإدارة.</p></div></section><section class="panel"><div class="auditList">'+(state.audit.length?state.audit.map(function(x){return '<div class="auditRow"><span class="auditIcon">'+ico("audit")+'</span><div><b>'+(x.action==="TRANSFER_STUDENT"?"نقل الطالب":esc(x.action))+'</b><small>'+esc(JSON.stringify(x.details||{}))+'</small></div><time>'+new Date(x.created_at).toLocaleString("ar-EG")+'</time></div>';}).join(""):'<div class="empty">لا توجد إجراءات بعد.</div>')+'</div></section>';
}
function gradingTab(){
 var manual=new Map(state.pilotGrades.map(function(x){return [x.attempt_id,x];})),ai=new Map(state.pilotAi.map(function(x){return [x.attempt_id,x];}));
 var rows=state.pilotAttempts.slice().sort(function(a,b){var aa=ai.get(a.id),bb=ai.get(b.id),priority=function(x){return !x||x.status==="review_required"?0:1;};return priority(aa)-priority(bb)||new Date(b.created_at)-new Date(a.created_at);});
 return '<section class="pageTitle"><div><span class="overline">AI + supervisor</span><h1>متابعة التصحيح</h1><p>النظام يصحح وفق نص المادة ومعايير السؤال، والمشرف يراجع الحكم ويضيف ملاحظته أو يصححه.</p></div><button class="btn secondary" id="pilotLiveCheck">اختبار تصحيح حي (4 إجابات)</button><button class="btn secondary" id="refresh">تحديث</button></section><div class="panel" id="pilotLiveResults" role="status"><p>الاختبار يحتاج حساب مشرف ونموذج AI مجهز، ولا يمثل شهادة دقة شاملة.</p></div>'+
 (rows.length?rows.map(function(a){
  var student=state.students.find(function(s){return s.id===a.user_id;}),bits=String(a.selected_option||"").split(":"),topic=Number((bits[1]||"").replace("s","")),step=bits[2]||"",context=window.LEX_PILOT&&LEX_PILOT.content[topic]&&LEX_PILOT.content[topic].ar,keys=step==="step4"||step==="day1";
  var prompt=context?(step==="step3"?"قارن العبارتين وصحح غير الدقيقة: "+context.compare.join(" / "):keys?"اكتب القاعدة و"+(step==="step4"&&topic===22?"مفتاحين":"ثلاثة مفاتيح")+" للحفظ، واربط كل مفتاح بعنصر محدد.":step==="step5"?context.transfer:step==="day7"&&LEX_PILOT.isReleased(topic)?LEX_PILOT.heldOut[topic].ar:"استرجع القاعدة من ذاكرتك بعد "+(step==="day7"?"أسبوع":"يوم")):"سؤال التدريب";
  var g=ai.get(a.id),h=manual.get(a.id),evidence=g&&g.criteria||{},achieved=evidence.achieved||[],missing=evidence.missing||[];
  var status=h?"راجعه المشرف"+(h.criteria&&h.criteria.action==="confirmed"?" بلا ملاحظة":" مع تصحيح"):g?g.status==="review_required"?"تحتاج مراجعة المشرف":g.passed?"التصحيح الآلي: صحيح":"التصحيح الآلي: يحتاج تعديلًا":"التصحيح الآلي لم يكتمل";
  var details=g?'<p><b>حكم النظام:</b> '+(g.score==null?"لم يتأكد":Math.round(Number(g.score)*100)+"%")+' · الثقة المعلنة '+(g.model_confidence==null?"—":Math.round(Number(g.model_confidence)*100)+"%")+'</p><p><b>سبب الحكم:</b> '+esc(g.feedback)+'</p><p><b>المعايير المتحققة:</b> '+esc(achieved.map(function(x){return x.id+" «"+x.evidence+"»";}).join("، ")||"لا شيء مؤكد")+'</p><p><b>المعايير الناقصة:</b> '+esc(missing.join("، ")||"لا شيء")+'</p><p><b>المصادر:</b> '+pilotSourceLinks(g.source_ids)+'</p>':'<p class="warn">لا توجد نتيجة آلية مؤكدة؛ يمكن للمشرف متابعة الإجابة.</p>';
  return '<article class="panel"><h3>'+esc(student&&student.name||student&&student.username||"طالب")+' · s'+topic+' · '+esc(step)+'</h3><small>'+esc(new Date(a.created_at).toLocaleString("ar-QA"))+' · '+esc(status)+'</small><p><b>السؤال:</b> '+esc(prompt)+'</p><p><b>القاعدة:</b> '+esc(context&&context.rule||"راجع المادة")+'</p><p style="white-space:pre-wrap"><b>إجابة الطالب:</b> '+esc(a.answer_text)+'</p>'+details+
  (h?'<p><b>تعليق المشرف النهائي:</b> '+esc(h.feedback)+'</p>':'<form class="pilotGradeForm" data-grade="'+esc(a.id)+'"><label><input type="checkbox" name="rule"> القاعدة القانونية صحيحة ومحددة</label><label><input type="checkbox" name="application"> التطبيق أو التمييز صحيح</label>'+(keys?'<label><input type="checkbox" name="cues"> المفاتيح مرتبطة بعناصر محددة ومعانيها، دون اشتراط ألفاظ النموذج</label>':"")+'<label>تصحيح المشرف <select name="decision"><option value="revision"'+(g&&g.passed===false?" selected":"")+'>تحتاج تعديلًا</option><option value="pass"'+(g&&g.passed===true?" selected":"")+'>صحيحة</option></select></label><label>ملاحظة للطالب <textarea name="feedback" class="textarea" required minlength="12" maxlength="2000" placeholder="اشرح موضع الخطأ أو سبب صحة الإجابة"></textarea></label><button class="btn primary" type="submit">أرسل تصحيحي</button>'+(g&&g.status==="scored"?'<button class="btn secondary" type="button" data-confirm="'+esc(a.id)+'">راجعت التصحيح ولا توجد ملاحظة</button>':"")+'<p role="status" class="gradeStatus"></p></form>')+'</article>';
 }).join(""):'<section class="panel"><p>لا توجد إجابات تدريب حتى الآن.</p></section>')+'<p>إجمالي المحاولات المعروضة '+rows.length+'؛ متابعة المشرف '+state.pilotGrades.length+'.</p>';
}
function modal(){
 if(!state.modal)return "";
 if(state.modal==="cohort"){
  var record=state.cohorts.find(function(x){return x.id===state.cohortDraft;})||null;
  var defaults=record?cohortDefaults(record):{university:"",faculty:"كلية الحقوق",year:"السنة الأولى",country:"qa",course:"qa-qu-lawc101-rights",subject:"نظرية الحق"};
  var countries=[["qa","قطر"],["kw","الكويت"],["eg","مصر"],["sa","السعودية"],["ae","الإمارات"]],years=[["السنة الأولى","الفرقة الأولى"],["السنة الثانية","الفرقة الثانية"],["السنة الثالثة","الفرقة الثالثة"],["السنة الرابعة","الفرقة الرابعة"]];
  return '<div class="modalBack"><div class="modal"><button class="close" data-close type="button" aria-label="إغلاق">×</button>'+
   '<h2>'+(record?'تعديل بيانات المجموعة':'مجموعة جديدة')+'</h2>'+
   '<p class="registrationHint">تُستخدم هذه البيانات تلقائيًا عند إضافة أي طالب أو تكليف أستاذ جامعي من المجموعة.</p>'+
   '<form id="cohortForm" class="formGrid"><label>اسم المجموعة<input id="cohortName" maxlength="120" required value="'+esc(record?.name||"")+'"></label>'+
   '<label>الدولة<select id="cohortCountry">'+countries.map(function(x){return '<option value="'+x[0]+'" '+(defaults.country===x[0]?'selected':'')+'>'+x[1]+'</option>';}).join("")+'</select></label>'+
   '<label>الجامعة<input id="cohortUniversity" maxlength="160" required value="'+esc(defaults.university)+'"></label>'+
   '<label>الكلية<input id="cohortFaculty" maxlength="160" required value="'+esc(defaults.faculty)+'"></label>'+
   '<label>الفرقة<select id="cohortYear">'+years.map(function(x){return '<option value="'+x[0]+'" '+(sameAcademicYear(defaults.year,x[0])?'selected':'')+'>'+x[1]+'</option>';}).join("")+'</select></label>'+
   '<label>المادة<input id="cohortSubject" maxlength="160" required value="'+esc(defaults.subject)+'"></label>'+
   '<p class="registrationHint">يُحدد المقرر التدريبي حسب الدولة. لا يؤدي تغيير اسم المادة إلى تغيير المنهج العلمي.</p>'+
   '<div class="modalActions"><button class="btn primary" type="submit">'+(record?'حفظ بيانات المجموعة':'إنشاء المجموعة')+'</button></div></form></div></div>';
 }
 if(state.modal==="add"){var selectedCohort=state.cohorts.find(function(x){return x.id===state.cohortContext;})||null,groupFields=selectedCohort?cohortDefaults(selectedCohort):null;return '<div class="modalBack"><div class="modal"><button class="close" data-close>×</button><span class="overline">حساب مركزي</span><h2>'+(selectedCohort?'إضافة طالب إلى مجموعة '+esc(selectedCohort.name):'تسجيل طالب بمساعدة المشرف')+'</h2><p class="registrationHint">يمكن تسجيل الطالب حتى لو لم يكن تابعًا لمجموعة أو أستاذ. سيُطلب منه تغيير كلمة المرور المؤقتة عند أول دخول. اختر مقررًا معتمدًا للفرقة؛ يؤكد المشرف موافقة الطالب الفعلية على شروط التسجيل مرة واحدة.</p><form id="addForm" class="formGrid"><label>الدولة<select id="country"><option value="qa">قطر</option><option value="kw">🇰🇼 الكويت</option><option value="eg">مصر</option><option value="sa">السعودية</option><option value="ae">الإمارات</option></select></label><p id="staffCourseHint" class="registrationHint" aria-live="polite"></p><label>الجامعة<input id="uni" maxlength="160" value="'+esc(groupFields?.university||"")+'" required></label><label>الكلية<input id="faculty" maxlength="160" value="'+esc(groupFields?.faculty||"كلية الحقوق")+'" required></label><label>الاسم<input id="n" required></label><label>اسم المستخدم (بالإنجليزية فقط)<input id="usr" pattern="[A-Za-z0-9._-]{3,32}" value="'+nextStudentUsername()+'" title="استخدم حروفًا إنجليزية وأرقامًا فقط؛ مثال: student02" placeholder="student02" required></label><label>الشعبة / القسم (اختياري)<input id="academicSection" maxlength="100"></label><label>رقم القيد الجامعي (اختياري)<input id="studentNumber" maxlength="80"></label><label>بريد المجموعة المؤسسي (اختياري)<input id="groupEmail" type="email" maxlength="254"></label><label>الفرقة<select id="yr"><option value="السنة الأولى">الفرقة الأولى</option><option value="السنة الثانية">الفرقة الثانية</option><option value="السنة الثالثة">الفرقة الثالثة</option><option value="السنة الرابعة">الفرقة الرابعة</option></select></label><label>المجموعة (اختيارية)<select id="coh"><option value="">بدون مجموعة</option>'+state.cohorts.map(function(c){return '<option value="'+c.id+'" '+(selectedCohort&&selectedCohort.id===c.id?'selected':'')+'>'+esc(c.name)+'</option>';}).join("")+'</select></label><label class="registrationHint" id="evaluationMode" hidden><input type="checkbox" id="evaluationOnly">حساب تقييم خاص (30 يومًا، بدون مجموعة أو أستاذ، خارج البحث العلمي)</label><label class="registrationHint"><input type="checkbox" id="registrationTerms" required>أؤكد موافقة الطالب عند التسجيل على سياسة الخصوصية وشروط الاستخدام، بما يشمل حفظ بيانات التعلم وإرسال إجاباته إلى OpenAI للتصحيح والتدريب المتكيف دون اسمه أو بيانات اتصاله. <a href="privacy.html" target="_blank" rel="noopener">سياسة الخصوصية</a> · <a href="terms.html" target="_blank" rel="noopener">شروط الاستخدام</a></label><div class="modalActions"><button class="btn primary" type="submit">إنشاء الحساب</button></div></form></div></div>';}
 if(state.modal==="creds")return '<div class="modalBack"><div class="modal"><button class="close" data-close>×</button><span class="overline">بيانات مؤقتة</span><h2>سلمها للطالب مرة واحدة</h2><div class="credentials"><span>اسم المستخدم</span><b>'+esc(state.creds.username)+'</b><span>كلمة المرور المؤقتة</span><b>'+esc(state.creds.password)+'</b></div><div class="modalActions"><button class="btn primary" id="copyCreds">نسخ البيانات</button>'+(state.creds.nextCohort?'<button class="btn secondary" id="addNextGroupStudent">+ تسجيل طالب جديد</button><button class="btn secondary" id="backToCohort">العودة للمجموعة</button>':'<button class="btn secondary" id="finishCreds">إغلاق</button>')+'</div><div class="warn">سيُطلب من الطالب تغيير كلمة المرور. لا نخزن كلمة المرور في لوحة الإدارة.</div></div></div>';
 return "";
}
async function load(){
 state.busy=true;renderLoading();
 try{
  var me=await LEX_CLOUD.profile();
  if(!me||me.active!==true||["owner","admin"].indexOf(me.role)<0){localStorage.removeItem(SKEY);location.replace("admin-login.html");return;}
  state.staffRole=me.role;
  var c=LEX_CLOUD.db(),results=await Promise.all([
    LEX_CLOUD.listStudents(),LEX_CLOUD.listCohorts(),LEX_CLOUD.listAudit(),Promise.all([LEX_CLOUD.listContentItems("qa-qu-lawc213"),LEX_CLOUD.listContentItems("qa-qu-lawc101-rights")]).then(function(groups){return groups[0].concat(groups[1].filter(function(x){return /^rights-v1-s(?:1|22)-(?:recall|understanding|exam)$/.test(x.id);}));}),
    c.from("learner_snapshots").select("user_id,course_id,snapshot_type,state,updated_at"),
    c.from("attempts").select("user_id,course_id,dimension,answer_text,grading_method,score,confidence,error_type,created_at").order("created_at",{ascending:false}).limit(1000),
    c.from("attempts").select("id,user_id,answer_text,selected_option,created_at").eq("course_id","qa-qu-lawc101-rights").eq("grading_method","pilot_human_pending").order("created_at",{ascending:false}).limit(500),
    c.from("pilot_human_grades").select("attempt_id,passed,feedback,criteria,reviewed_at").order("reviewed_at",{ascending:false}).limit(500),
    c.from("pilot_ai_grades").select("attempt_id,status,passed,score,feedback,model_confidence,criteria,source_ids,created_at").order("created_at",{ascending:false}).limit(500),
    c.functions.invoke("admin-export-student",{body:{action:"overview"}}),
     c.functions.invoke("admin-manage-instructors",{body:{action:"list"}}).catch(function(){return {error:true};}),
     c.from("enrollments").select("user_id,course_id").eq("status","active").limit(10000).then(function(x){return x;},function(){return {error:true};})
  ]);
  if(results.slice(4,10).some(function(x){return x.error;}))throw results.slice(4,10).find(function(x){return x.error;}).error;
  if(!results[9].data||results[9].data.ok!==true)throw Error("تعذر تحميل سجل التقدم الحالي");
  state.officialRecords=results[9].data.records||{};state.recordDetail=null;state.recordError="";
  state.students=results[0];state.cohorts=results[1];state.audit=results[2];state.content=results[3];state.snapshots=results[4].data||[];state.attempts=results[5].data||[];state.pilotAttempts=results[6].data||[];state.pilotGrades=results[7].data||[];state.pilotAi=results[8].data||[];
   state.instructorLoadWarning=!!(results[10].error||!results[10].data||!results[10].data.ok||results[11].error);
   state.instructors=results[10].data&&results[10].data.ok?results[10].data.instructors||[]:[];
   state.instructorAssignments=results[10].data&&results[10].data.ok?results[10].data.assignments||[]:[];
   state.enrollments=results[11].error?[]:results[11].data||[];
  state.trials=null;
  try{
   var x=await c.functions.invoke("admin-university-trials",{body:{action:"list"}});
   if(!x.error&&x.data?.ok&&Array.isArray(x.data.courses)&&Array.isArray(x.data.trials)&&Array.isArray(x.data.students))state.trials=x.data;
  }catch(_){ /* Other countries keep their existing routes. */ }
  if(!state.selected&&state.students[0])state.selected=state.students[0].id;
 }catch(e){state.error=e&&e.message||String(e);}
 state.busy=false;render();
}
function syncStaffRegistration(){
 var f=document.getElementById("addForm"),isStudent=!!f;
 f=f||document.getElementById("cohortForm");
 if(!f)return;
 var get=id=>document.getElementById(id);
 var country=get(isStudent?"country":"cohortCountry"),year=get(isStudent?"yr":"cohortYear"),
     uni=get(isStudent?"uni":"cohortUniversity"),faculty=get(isStudent?"faculty":"cohortFaculty"),
     group=get("coh"),evaluation=get("evaluationOnly"),mode=get("evaluationMode"),hint=get("staffCourseHint"),
     subject=get("cohortSubject"),button=f.querySelector('button[type="submit"]');
 var label=document.createElement("label"),select=document.createElement("select");
 label.textContent="المقرر";select.id="kwCourse";label.append(select);year.parentNode.after(label);
 var record=state.cohorts.find(c=>c.id===(isStudent?state.cohortContext:state.cohortDraft));
 function sync(){
  var kw=country.value==="kw";
  label.hidden=!kw;label.style.display=kw?"":"none";
  if(kw){uni.value="جامعة الكويت";faculty.value="كلية الحقوق";}
  uni.readOnly=kw;faculty.readOnly=kw;
  if(kw){
   var old=select.value||record?.course_id;
   var options=kwCourses().filter(c=>Number(c.year_index)===year.selectedIndex+1);
   select.replaceChildren(new Option(options.length?"اختر المقرر":state.trials?"لا يوجد مقرر معتمد لهذه الفرقة":"تعذر تحميل المقررات",""));
   options.forEach(c=>select.add(new Option(c.name,c.id)));
   if(options.some(c=>c.id===old))select.value=old;
   else if(options.length===1&&!record)select.value=options[0].id;
  }
  var course=staffCourse(country.value);
  select.disabled=!kw||(!isStudent&&!!record);year.disabled=kw&&!isStudent&&!!record;
  button.disabled=!course;
  if(!isStudent){
   if(!record)subject.value=kw?(course?select.selectedOptions[0].text:""):course?"نظرية الحق":"";
   return;
  }
  var canEvaluate=kw&&course==="kw-ku-law-104"&&year.selectedIndex===0;
  mode.hidden=!canEvaluate;mode.style.display=canEvaluate?"":"none";
  if(!canEvaluate)evaluation.checked=false;
  Array.from(group.options).forEach(function(o){
   if(!o.value)return;
   var g=state.cohorts.find(x=>x.id===o.value);
   o.disabled=!g||g.country_code!==country.value||g.course_id!==course||g.active===false||
     (kw&&!sameAcademicYear(year.value,g.academic_year));
  });
  if(evaluation.checked||group.selectedOptions[0]?.disabled)group.value="";
  group.disabled=evaluation.checked;
  hint.textContent=kw?"اختر الفرقة والمقرر المعتمد. المجموعة اختيارية.":course?"🇶🇦 قطر — نظرية الحق":"لا يوجد مسار تدريبي مستقل مفعّل لهذه الدولة حاليًا.";
 }
 [country,year,select,group,evaluation].filter(Boolean).forEach(el=>el.addEventListener("change",sync));
 sync();
}
function renderLoading(){APP.innerHTML='<main class="wrap"><section class="panel"><h2>تحميل البيانات المركزية…</h2><p>يتم التحقق من الحسابات والتقدم والسجل.</p></section></main>';}
function render(){if(state.error){APP.innerHTML='<main class="wrap"><section class="panel"><h2>تعذر تحميل لوحة الإدارة</h2><p>'+esc(state.error)+'</p><button class="btn primary" id="retry">إعادة المحاولة</button></section></main>';var r=document.getElementById("retry");if(r)r.onclick=load;return;}shell(state.tab==="dashboard"?dashboard():state.tab==="students"?studentsTab():state.tab==="cohorts"?cohortsTab():state.tab==="grading"?gradingTab():state.tab==="content"?contentTab():auditTab());}
function bind(){
 bindKwTrials();
 document.querySelectorAll("#kwSupervisors [data-kw-group]").forEach(function(group){
  var select=group.querySelector("select"),grant=group.querySelector("[data-grant]");
  if(select)select.onchange=()=>{grant.disabled=!select.value;};
  group.querySelectorAll("button").forEach(function(button){
   button.onclick=async function(){
    var active=button===grant,staff=active?select.value:button.dataset.revoke;
    var name=active?select.selectedOptions[0].text:button.parentElement.firstChild.textContent;
    if(!staff||!confirm(button.textContent+" · "+name+" · "+group.querySelector("legend").textContent+"؟"))return;
    group.disabled=true;
    try{
     var data={staff_id:staff,trial_id:group.dataset.kwGroup,active};
     var r=await LEX_CLOUD.db().functions.invoke("admin-university-trials",{body:{action:"set_kw_supervisor",data}});
     if(r.error||!r.data?.ok)throw r.error||Error("تعذر حفظ الإشراف");
     await load();
     var panel=document.getElementById("kwSupervisors");
     if(panel)panel.open=true;
    }catch(e){group.disabled=false;alert(await adminReadableError(e));}
   };
  });
 });
 var membership=document.getElementById("kwMembership");
 if(membership)membership.querySelectorAll("[data-kw-action]").forEach(function(button){
  button.onclick=async function(){
   if(!confirm(button.parentNode.textContent+"؟"))return;
   var action=button.dataset.kwAction,user=membership.dataset.user,trial=button.dataset.trial;
   var data={course_id:button.dataset.course};
   if(trial){data.trial_id=trial;data.user_ids=[user];}
   else{data.user_id=user;if(action!=="enroll_kw")action+="_individual";}
   button.disabled=true;
   try{
    var r=await LEX_CLOUD.db().functions.invoke("admin-university-trials",{body:{action,data}});
    if(r.error||!r.data?.ok)throw r.error||Error("تعذر حفظ التسجيل");
    await load();
   }catch(e){button.disabled=false;alert(await adminReadableError(e));}
  };
 });
 if(window.LEX_ADMIN_APPEARANCE)window.LEX_ADMIN_APPEARANCE.mount();
 document.querySelectorAll("[data-record-section]").forEach(function(d){d.ontoggle=function(){state.sectionOpen[d.dataset.recordSection]=d.open;};});
 document.querySelectorAll("[data-record]").forEach(function(button){button.onclick=async function(){button.disabled=true;button.textContent="جارٍ تحميل جميع الخطوات…";state.recordError="";try{state.recordDetail=await window.LEX_STUDENT_REPORT.fetch(button.dataset.record);state.recordStudent=button.dataset.record;render();}catch(e){state.recordError="تعذر تحميل سجل الطالب. أعد المحاولة.";render();}};});
 var live=document.getElementById("pilotLiveCheck");
 if(live)live.onclick=async function(){
  var out=document.getElementById("pilotLiveResults");
  var cases=[
   {topic:1,stage:"step5",language:"ar",expected:true,label:"s1 صحيح بالعربية",answer:"المسألة: هل يُؤخر الحساب المفتوح انتهاء الشخصية؟ القاعدة: الشخصية تنتهي بالموت. التطبيق: توفي الشخص بالفعل ولا أثر لإغلاق الحساب في انتهاء شخصيته. النتيجة: انتهت شخصيته بالوفاة."},
   {topic:1,stage:"step3",language:"en",expected:false,label:"s1 خطأ بالإنجليزية",answer:"The first statement is wrong. Legal personality begins at conception alone without any need for live birth. Prenatal rights are the same as legal personality."},
   {topic:22,stage:"step4",language:"en",expected:true,label:"s22 صحيح بالإنجليزية",answer:"An unlawful intended interest and the exclusive purpose of harming another are separate grounds for unlawful exercise. Damage by itself cannot prove a sole harmful purpose. Cue one: forbidden objective points to the independently unlawful intended interest. Cue two: harm only points to exclusive harmful intent."},
   {topic:22,stage:"day7",language:"ar",expected:false,label:"s22 خطأ بالعربية",answer:"مجرد وقوع ضرر للجار يثبت أن الإضرار كان الهدف الوحيد للمالك، ولا ضرورة لبحث أي حالة أخرى من المادة 63."}
  ];
  var rows=[],correct=0,uncertain=0;
  live.disabled=true;out.textContent="جارٍ اختبار النموذج الحقيقي، ولا تُحفظ إجابات تجريبية ضمن محاولات الطلاب.";
  for(var i=0;i<cases.length;i++){
   var t=cases[i],flag="يحتاج تدقيقًا",note="",pct="—";
   try{
    var r=await LEX_CLOUD.gradePilot({preview:true,topic:t.topic,stage:t.stage,answer:t.answer,language:t.language});
    if(r&&r.status==="scored"&&r.passed===t.expected){flag="مطابق للتوقع";correct++;}
    else if(r&&r.passed==null){flag="بانتظار المشرف";uncertain++;}
    else flag="اختلاف يستلزم التحقيق";
    pct=r&&r.score!=null?Math.round(r.score*100)+"%":"—";
    note=r&&r.feedback||"لا توجد تغذية راجعة.";if(r&&r.criteria&&r.criteria.reason)note+=" (سبب الإحالة: "+r.criteria.reason+")";
   }catch(e){flag="التحليل غير متاح";uncertain++;note="تحقق من إعداد النموذج أو جلسة المشرف.";}
   rows.push("<p><b>"+esc(t.label)+"</b> · "+esc(flag)+" · "+esc(pct)+"</p><p>"+esc(note)+"</p>");
   out.innerHTML="<p>"+(i+1)+" / "+cases.length+"</p>"+rows.join("");
  }
  out.innerHTML="<p><b>فحص مبدئي حي:</b> "+correct+" مطابق، "+uncertain+" معلّق، "+(cases.length-correct-uncertain)+" اختلاف. لا يُثبت هذا الاختبار دقة التصحيح عمومًا.</p>"+rows.join("");
  live.disabled=false;
 };
 document.querySelectorAll(".pilotGradeForm").forEach(function(form){form.onsubmit=async function(e){e.preventDefault();var pass=form.elements.decision.value==="pass",rule=form.elements.rule.checked,application=form.elements.application.checked,cues=form.elements.cues?form.elements.cues.checked:null,status=form.querySelector(".gradeStatus"),feedback=form.elements.feedback.value.trim();if(feedback.length<12||pass&&(!rule||!application||cues===false)){status.textContent="لإقرار الإجابة الصحيحة يلزم تحقق جميع المعايير وكتابة ملاحظة محددة.";return;}var button=form.querySelector('[type="submit"]');button.disabled=true;try{var r=await LEX_CLOUD.db().from("pilot_human_grades").insert({attempt_id:form.dataset.grade,passed:pass,feedback:feedback,criteria:{action:"corrected",rule:rule,application:application,cues:cues}}).select("attempt_id").single();if(r.error)throw r.error;await load();state.tab="grading";render();}catch(err){status.textContent="تعذر حفظ التصحيح: "+(err.message||err);button.disabled=false;}};});
 document.querySelectorAll("[data-confirm]").forEach(function(button){button.onclick=async function(){var g=state.pilotAi.find(function(x){return x.attempt_id===button.dataset.confirm;}),form=button.closest(".pilotGradeForm"),status=form.querySelector(".gradeStatus");if(!g||g.status!=="scored")return;button.disabled=true;try{var r=await LEX_CLOUD.db().from("pilot_human_grades").insert({attempt_id:button.dataset.confirm,passed:g.passed,feedback:g.feedback,criteria:{action:"confirmed",ai_score:g.score}}).select("attempt_id").single();if(r.error)throw r.error;await load();state.tab="grading";render();}catch(e){button.disabled=false;status.textContent="تعذر توثيق المراجعة: "+(e.message||e);}};});
 var academicForm=document.getElementById("studentAcademicForm");
 if(academicForm)academicForm.onsubmit=async function(e){
  e.preventDefault();var status=document.getElementById("academicSaveStatus"),button=academicForm.querySelector('[type="submit"]');
  var patch=Object.fromEntries(new FormData(academicForm).entries());
  var currentStudent=state.students.find(function(s){return s.id===academicForm.dataset.student;});
  if(currentStudent)patch=academic.preserveStored(patch,currentStudent);
  if(!patch.university.trim()||!patch.faculty.trim()||!patch.year_label.trim()){
   status.textContent="أكمل الجامعة والكلية والفرقة أولًا.";return;
  }
  button.disabled=true;status.textContent="جارٍ حفظ البيانات…";
  try{
   await LEX_CLOUD.manageStudent({action:"update_profile",user_id:academicForm.dataset.student,patch:patch});
   await load();
  }catch(_){button.disabled=false;status.textContent="تعذر حفظ البيانات. تأكد من المدخلات وحاول مجددًا.";}
 };
 document.querySelectorAll("[data-tree]").forEach(function(d){d.ontoggle=function(){state.treeOpen[d.dataset.tree]=d.open;};});
  document.querySelectorAll("button[data-student]").forEach(function(b){b.onclick=function(){state.selected=b.dataset.student;render();};});
 document.querySelectorAll("[data-open]").forEach(function(b){b.onclick=function(){state.selected=b.dataset.open;state.tab="dashboard";render();};});
 var q=document.getElementById("search")||document.getElementById("ssearch");if(q)q.oninput=function(){var pos=q.selectionStart;state.q=q.value;render();var again=document.getElementById(q.id);if(again){again.focus();try{again.setSelectionRange(pos,pos);}catch(_){}}};
 document.querySelectorAll("#add,#quickAdd,#quickAddHome").forEach(function(add){add.onclick=function(){state.cohortContext=null;state.modal="add";render();};});
 document.querySelectorAll("[data-transfer-student]").forEach(function(button){button.onclick=function(){
  var student=state.students.find(function(s){return s.id===button.dataset.transferStudent;});
  if(student&&window.LEX_ADMIN_TRANSFER)LEX_ADMIN_TRANSFER.open(student,async function(){await load();});
 };});
 document.querySelectorAll("[data-close]").forEach(function(b){b.onclick=function(){state.modal=null;render();};});
 var ref=document.getElementById("refresh");if(ref)ref.onclick=load;
 var chooseCohort=document.getElementById("coh");
 if(chooseCohort)chooseCohort.onchange=function(){
  state.cohortContext=chooseCohort.value||null;
  var group=state.cohorts.find(function(x){return x.id===chooseCohort.value;});
  if(!group)return;
  var d=cohortDefaults(group);
  document.getElementById("uni").value=d.university;
  document.getElementById("faculty").value=d.faculty;
  document.getElementById("yr").value=["السنة الأولى","السنة الثانية","السنة الثالثة","السنة الرابعة"].find(function(y){return sameAcademicYear(y,d.year);})||"السنة الأولى";
  document.getElementById("country").value=d.country;
 };
 var cohortForm=document.getElementById("cohortForm");
 if(cohortForm)cohortForm.onsubmit=async function(e){
   e.preventDefault();var button=cohortForm.querySelector('[type="submit"]');
   button.disabled=true;
   var data={name:document.getElementById("cohortName").value.trim(),
    institution:document.getElementById("cohortUniversity").value.trim(),
    academic_year:document.getElementById("cohortYear").value,
    faculty:document.getElementById("cohortFaculty").value.trim(),
    country_code:document.getElementById("cohortCountry").value,
    course_id:staffCourse(document.getElementById("cohortCountry").value),subject_name:document.getElementById("cohortSubject").value.trim()};
   try{
    var previous=state.cohorts.find(function(x){return x.id===state.cohortDraft;});if(previous&&previous.country_code!==data.country_code)throw Error("لا يمكن نقل مجموعة قائمة إلى دولة أخرى.");if(previous)data.course_id=previous.course_id;if(!data.course_id)throw Error("لا يوجد مسار مستقل مفعّل لهذه الدولة.");if(data.country_code==="kw"&&!kwCourses().some(c=>c.id===data.course_id&&c.university===data.institution&&c.faculty===data.faculty&&Number(c.year_index)===document.getElementById("cohortYear").selectedIndex+1))throw Error("تحقق من اختيار مقرر معتمد مطابق للفرقة.");if(state.cohortDraft&&state.cohortDraft!=="new")await LEX_CLOUD.updateCohortDefaults({id:state.cohortDraft,...data});
    else await LEX_CLOUD.createCohort(data);
    state.modal=null;state.cohortDraft=null;state.tab="cohorts";await load();
   }catch(error){button.disabled=false;alert("تعذر حفظ المجموعة: "+String(error?.message||error));}
 };
 document.querySelectorAll("[data-cohort-add]").forEach(function(button){button.onclick=function(){
  state.cohortContext=button.dataset.cohortAdd;state.modal="add";render();
 };});
 document.querySelectorAll("[data-cohort-bulk]").forEach(function(button){button.onclick=function(){location.href="admin-bulk.html?cohort="+encodeURIComponent(button.dataset.cohortBulk);};});
 document.querySelectorAll("[data-cohort-archive]").forEach(function(button){button.onclick=function(){location.href="admin-archive.html?cohort="+encodeURIComponent(button.dataset.cohortArchive);};});
 document.querySelectorAll("[data-cohort-edit]").forEach(function(button){button.onclick=function(){
  state.cohortDraft=button.dataset.cohortEdit;state.modal="cohort";render();
 };});
 document.querySelectorAll("[data-cohort-professor]").forEach(function(button){button.onclick=function(){
  location.href="admin-instructors.html?cohort="+encodeURIComponent(button.dataset.cohortProfessor);
 };});
 document.querySelectorAll("[data-cohort-student]").forEach(function(button){button.onclick=function(){
  state.selected=button.dataset.cohortStudent;state.tab="dashboard";state.modal=null;render();
 };});
 var f=document.getElementById("addForm");if(f){if(state.cohortContext){var ccGroup=state.cohorts.find(function(x){return x.id===state.cohortContext;});if(ccGroup){var defaults=cohortDefaults(ccGroup);document.getElementById("yr").value=["السنة الأولى","السنة الثانية","السنة الثالثة","السنة الرابعة"].find(function(y){return sameAcademicYear(y,defaults.year);})||"السنة الأولى";document.getElementById("country").value=defaults.country;}}f.onsubmit=async function(e){e.preventDefault();var nameEl=document.getElementById("n"),userEl=document.getElementById("usr"),uniEl=document.getElementById("uni"),yearEl=document.getElementById("yr"),countryEl=document.getElementById("country"),cohortEl=document.getElementById("coh");try{var countryCode=countryEl.value;if(!staffCourse(countryCode))throw Error("لا يوجد مسار مستقل مفعّل لهذه الدولة بعد.");var x=await LEX_CLOUD.createStudent({name:nameEl.value.trim(),username:userEl.value.trim(),university:uniEl.value.trim(),faculty:document.getElementById("faculty").value.trim(),academic_section:document.getElementById("academicSection").value.trim(),student_registration_number:document.getElementById("studentNumber").value.trim(),institutional_group_email:document.getElementById("groupEmail").value.trim(),year:yearEl.value,accepted_registration_terms:document.getElementById("registrationTerms").checked,accepted_terms_version:"2026-10-23-v6",country_code:countryCode,cohort_id:cohortEl.value||null,course_id:staffCourse(countryCode),evaluation_only:document.getElementById("evaluationOnly").checked});if(!x||x.ok!==true||!x.temporary_password)throw Error(x?.error||"student_create_unconfirmed");state.creds={username:x.username,password:x.temporary_password,nextCohort:cohortEl.value||null};state.cohortContext=cohortEl.value||null;await load();state.modal="creds";render();}catch(er){var message=await adminReadableError(er);alert("تعذر إنشاء الحساب: "+message);}};}
 var next=document.getElementById("addNextGroupStudent");if(next)next.onclick=function(){
  if(!state.creds?.nextCohort)return;
  if(!confirm("تأكد من نسخ بيانات الدخول المؤقتة للطالب الحالي قبل الانتقال؛ لن تُعرض مرة أخرى."))return;
  state.cohortContext=state.creds.nextCohort;state.creds=null;state.modal="add";render();
 };
 var back=document.getElementById("backToCohort");if(back)back.onclick=function(){
  state.creds=null;state.modal=null;state.cohortContext=null;state.tab="cohorts";render();
 };
 var done=document.getElementById("finishCreds");if(done)done.onclick=function(){state.creds=null;state.modal=null;render();};
 var cc=document.getElementById("copyCreds");if(cc)cc.onclick=function(){var t="Username: "+state.creds.username+"\nTemporary password: "+state.creds.password;navigator.clipboard&&navigator.clipboard.writeText(t);cc.textContent="تم النسخ";};
 var nc=document.getElementById("newCohort");if(nc)nc.onclick=function(){state.cohortDraft="new";state.modal="cohort";render();};
 document.querySelectorAll("[data-reset]").forEach(function(b){b.onclick=async function(){
  var s=state.students.find(function(x){return x.id===b.dataset.reset;});
  if(!s||!confirm("إصدار كلمة مرور مؤقتة جديدة للطالب "+(s.name||s.username)+"؟ ستتوقف كلمة المرور السابقة، ولن تتغير حالة تفعيل الحساب أو نتائج الطالب."))return;
  b.disabled=true;
  try{
   var r=await LEX_CLOUD.manageStudent({action:"reset_password",user_id:s.id});
   if(!r||!r.ok||!r.temporary_password)throw Error("reset_not_confirmed");
   state.creds={username:s.username,password:r.temporary_password};state.modal="creds";render();
  }catch(e){b.disabled=false;alert("تعذر إصدار كلمة مرور بديلة. تحقق من صلاحية المشرف وحاول مجددًا.");}
 };});
 document.querySelectorAll("[data-set-status]").forEach(function(button){button.onclick=async function(){
   var student=state.students.find(function(x){return x.id===button.dataset.user;});
   if(!student)return;
   var status=button.dataset.setStatus,term={paused:"إيقاف مؤقت",disabled:"تعطيل",active:"إعادة تفعيل"}[status];
   var msg="هل تؤكد "+(status==="active"&&student.accountStatus==="pending"?"تفعيل":term)+" حساب "+(student.name||student.username)+"؟"+(status==="active"?"": "\nستظل كل الاختبارات والدرجات محفوظة.");
   if(!confirm(msg))return;
   var reason="";
   if(status!=="active"){var entered=prompt("سبب الإجراء (اختياري، يظهر في سجل الإدارة):","");if(entered===null)return;reason=entered.trim();}
   // Optional WhatsApp contact is never proof of the student's identity.
   var verifyManually=false;
   button.disabled=true;
   try{
    var response=await LEX_CLOUD.manageStudent({action:"set_status",user_id:student.id,status:status,reason:reason,whatsapp_verified_manually:verifyManually});
    if(!response||response.ok!==true)throw new Error(response&&response.error||"الخادم لم يؤكد التغيير");
    await load();
   }
   catch(e){button.disabled=false;alert("تعذر تغيير حالة الحساب: "+(e&&e.message||e));}
  };});
 document.querySelectorAll("[data-report]").forEach(function(button){button.onclick=function(){
   if(!window.LEX_STUDENT_REPORT){alert("مكون تصدير التقرير لم يتم تحميله، أعد فتح الصفحة.");return;}
   window.LEX_STUDENT_REPORT.open(button.dataset.report);
  };});
 document.querySelectorAll("[data-delete-student]").forEach(function(button){button.onclick=async function(){
   var student=state.students.find(function(x){return x.id===button.dataset.deleteStudent;});
   if(!student)return;
   if(!confirm("تحذير خطير: حذف حساب "+(student.name||student.username)+" حذف نهائي وقد يمسح إجابات الطالب وجلساته وتقييماته ولا يمكن التراجع عنه.\nينصح بتصدير ملف الطالب أولًا.\nهل تريد الاستمرار؟"))return;
   var typed=prompt("لتأكيد الحذف النهائي اكتب اسم المستخدم بالإنجليزية كما يظهر: "+student.username,"");
   if(typed===null||typed.trim().toLowerCase()!==String(student.username).toLowerCase()){alert("لم يتم الحذف: اسم المستخدم غير مطابق.");return;}
   if(!confirm("التأكيد الأخير: سيتم حذف الحساب وبيانات التدريب المرتبطة نهائيًا. هل توافق على فقد البيانات؟"))return;
   button.disabled=true;
   try{
    var resp=await LEX_CLOUD.manageStudent({action:"delete_student",user_id:student.id,confirm_username:typed.trim(),acknowledge_data_loss:true});
    if(!resp||resp.ok!==true||resp.deleted!==true)throw new Error("لم يُؤكد الخادم الحذف");
    state.selected=null;await load();alert("تم حذف حساب الطالب نهائيًا.");
   }catch(e){button.disabled=false;alert("تعذر حذف الحساب: "+(e&&e.message||e));}
  };});
 document.querySelectorAll("[data-unlock]").forEach(function(b){b.onclick=function(){snapshotAction(b.dataset.unlock,"unlock");};});
 document.querySelectorAll("[data-repair]").forEach(function(b){b.onclick=function(){snapshotAction(b.dataset.repair,"repair");};});
 document.querySelectorAll("[data-review]").forEach(function(b){b.onclick=async function(){
   var item=state.content.find(function(x){return x.id===b.dataset.review;});if(!item)return;
   var prompt=item.status==="legal_review"&&/^rights-v1-s(?:1|22)-(?:recall|understanding|exam)$/.test(item.id)?"هل راجعت السؤال ومصادره وتؤكد ملاءمته؟ سيُسجل اعتمادك كمشرف واحد.":item.status==="legal_review"?"أؤكد أن القاعدة القانونية والمصادر صحيحة لهذا السؤال؟":item.status==="learning_review"?"أؤكد أن السؤال يقيس المهارة المقصودة بوضوح وأنه جاهز للنشر؟":"إرسال السؤال للمرحلة التالية؟";
   if(!confirm(prompt))return;
   try{await LEX_CLOUD.reviewContent({action:"advance",item_id:item.id,review_type:item.status==="learning_review"?"learning":"legal"});await load();state.tab="content";render();}catch(e){alert("تعذر تحديث حالة المحتوى: "+(e.message||e));}
   };});
 var ex=document.getElementById("export");if(ex)ex.onclick=exportCsv;
}
async function snapshotAction(id,mode){
 var s=state.students.find(function(x){return x.id===id;}),snap=courseSnap(id,s.country),course=JSON.parse(JSON.stringify(snap&&snap.state||{session:1,completed:[],weekResults:{},adminOverrideWeeks:{},errors:[]}));
 course.weekResults=course.weekResults||{};course.adminOverrideWeeks=course.adminOverrideWeeks||{};
 var w=Math.min(6,Math.max(1,Math.ceil((course.session||1)/5)));
 if(mode==="unlock")course.adminOverrideWeeks[Math.min(6,w+1)]=true;
 else{course.repairRequired=true;course.repairWeek=w;course.weekResults[w]=course.weekResults[w]||{week:w,score:0};course.weekResults[w].status="repair";}
 try{await LEX_CLOUD.manageStudent({action:"save_snapshot",user_id:id,course_id:courseKey(s),snapshot_type:"course",state:course,details:{mode:mode}});await load();}catch(e){alert("تعذر حفظ التدخل");}
}
function exportCsv(){
 var rows=[["name","username","cohort","university","faculty","year","section","student_registration_number_optional","institutional_group_email_optional","country","active"]].concat(state.students.map(function(s){return[s.name,s.username,s.cohort,s.university,s.faculty,s.year,s.section,s.studentRegistrationNumber,s.groupEmail,s.country,s.active!==false];}));
 var csv=rows.map(function(row){return row.map(function(v){return '"'+String(v==null?"":v).replace(/"/g,'""')+'"';}).join(",");}).join("\n");
 var blob=new Blob(["\ufeff"+csv],{type:"text/csv"}),u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download="lexlearn-central-students.csv";a.click();URL.revokeObjectURL(u);
}
// Refresh read-only grading records while a selected student's results are pending.
// Do not discard edits, modal state, or an open detailed record.
var gradeRefreshBusy=false;
setInterval(async function(){
 if(gradeRefreshBusy||state.busy||state.modal||state.recordDetail||
    document.hidden||state.tab!=="dashboard"||!state.selected)return;
 var focus=document.activeElement;
 if(focus&&focus.matches&&focus.matches("input,textarea,select,[contenteditable]"))return;
 var current=window.LEX_STUDENT_RECORDS&&window.LEX_STUDENT_RECORDS.summary(state.officialRecords,state.selected);
 if(!current||current.queued<1)return;
 gradeRefreshBusy=true;
 try{
  var response=await LEX_CLOUD.db().functions.invoke("admin-export-student",{body:{action:"overview"}});
  if(response.error||!response.data||response.data.ok!==true)return;
  if(state.modal||state.busy||document.hidden||state.tab!=="dashboard")return;
  state.officialRecords=response.data.records||{};
  render();
 }catch(_){}finally{gradeRefreshBusy=false;}
},30000);
load();
})();


