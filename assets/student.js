(function(){
"use strict";

var APP=document.getElementById("studentApp");
var SESSION_KEY="lexlearn_student_session";
var STUDENTS_KEY="lexlearn_students_v2";
var COUNTRIES={kw:"الكويت",qa:"قطر",eg:"مصر",sa:"السعودية",ae:"الإمارات",other:"دولة أخرى"};
function countryLabel(code){return COUNTRIES[code]||"الدولة غير محددة";}
function countryOptions(selected){
  return Object.keys(COUNTRIES).map(function(code){
    return "<option value='"+code+"' "+(code===selected?"selected":"")+">"+COUNTRIES[code]+"</option>";
  }).join("");
}

function read(key,fallback){
  try {
    var value=JSON.parse(localStorage.getItem(key)||"null");
    return value==null?fallback:value;
  } catch(e) {
    return fallback;
  }
}
function write(key,value){localStorage.setItem(key,JSON.stringify(value));}
function esc(value){
  return String(value==null?"":value).replace(/[&<>"']/g,function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
  });
}
function icon(name){
  var symbols={lock:"▣",check:"✓",play:"▶",test:"◎",brain:"◉",bulb:"◇",scale:"§",repeat:"↻",pen:"✎",trophy:"◆",compass:"⌖",target:"◎",book:"▤",chart:"▥"};
  return symbols[name]||"•";
}
// Production student accounts must be real authenticated users. No local demo identities.
var students=read(STUDENTS_KEY,[]);
var params=new URLSearchParams(location.search);
var session=read(SESSION_KEY,null);
var CONSENT_VERSION="2026-10-06-v1",consentOk=true;
var glossaryAllowed=false;

if(params.get("demo")==="1"){
  location.replace("showcase.html");return;
}

// Initialize placeholders only; boot replaces them with the verified Auth identity.
session=session&&session.cloud?session:{cloud:true};

var student=students.find(function(x){return x.id===session.studentId;});
if(!student){
 student={id:session.studentId,name:session.name||session.username,username:session.username,
   cohort:"",university:"",year:"",subject:"rights",country:session.country||"qa",
   active:true,cloud:true,createdAt:Date.now()};
}

var country=student.country||session.country||null;
var COUNTRY_SETUP_KEY="lexlearn_country_setup_v2_rights_"+student.id;
var countrySetupDone=read(COUNTRY_SETUP_KEY,false)===true;
var PROFILE_KEY="lexlearn_v9_profile_"+student.id;
var COURSE_KEY=country?"lexlearn_course_v2_"+country+"_"+(country==="qa"?"rights":"sources")+"_"+student.id:null;
var profile=read(PROFILE_KEY,{results:{}});
var profileCourseKey=country+"-"+(country==="qa"?"rights":"sources");
var result=country&&profile.results&&profile.results[profileCourseKey]?profile.results[profileCourseKey]:null;
var course=COURSE_KEY?read(COURSE_KEY,{
  session:1,
  completed:[],
  weekResults:{},
  achievements:[],
  repairRequired:false,
  adminOverrideWeeks:{}
}):{
  session:1,completed:[],weekResults:{},achievements:[],repairRequired:false,adminOverrideWeeks:{}
};
course.completed=Array.isArray(course.completed)?course.completed:[];
course.weekResults=course.weekResults||{};
course.achievements=Array.isArray(course.achievements)?course.achievements:[];
course.adminOverrideWeeks=course.adminOverrideWeeks||{};

var weekTitles=[
  "الشخصية القانونية والموطن",
  "القرابة والأهلية",
  "الشخص المعنوي",
  "الأشياء والأموال كمحل للحق",
  "استعمال الحق والتعسف فيه",
  "التكامل في نظرية الحق"
];

function currentWeek(){
  return Math.min(6,Math.max(1,Math.ceil((Number(course.session)||1)/5)));
}
function passedWeek(n){
  var r=course.weekResults[n];
  return !!(r&&(r.status==="mastered"||r.status==="completed"||r.status==="completed_with_support"));
}
function weekStatus(n){
  if(session.cloud){
    if(!result||!student.trainingUnlocked)return ["locked","يبدأ بعد التشخيص","lock"];
    var current=Math.ceil(student.trainingUnlocked/5);
    if(n<current)return ["done","اكتمل التدريب","check"];
    if(n===current)return ["current","متاح في المسار التكيفي","play"];
    return ["locked","أكمل الجلسات السابقة","lock"];
  }
  var r=course.weekResults[n];
  if(!result)return ["locked",n===1?"يتاح بعد التقييم التشخيصي":"مغلق حتى اجتياز المرحلة السابقة","lock"];
  if(r&&r.status==="repair")return ["need","يحتاج تثبيت","repeat"];
  if(r)return ["done",r.status==="mastered"?"مكتمل التدريب":"مكتمل","check"];
  if(course.adminOverrideWeeks[n])return ["current","مفتوح بواسطة المشرف","play"];
  if(n===1||passedWeek(n-1))return ["current","متاح الآن","play"];
  return ["locked","مغلق حتى اجتياز المرحلة السابقة","lock"];
}
function adaptiveValue(key){
  var model=course&&course.adaptiveModel,axis=model&&model.axes&&model.axes[key];
  if(axis&&axis.evidence>0)return axis.value;
  return result&&result.metrics?result.metrics[key]:null;
}
function status(value){
  if(value==null)return "لم يُقَس";
  if(value>=80)return "قوي";
  if(value>=60)return "جيد";
  if(value>=40)return "يحتاج تركيز";
  return "أولوية تدريب";
}
function profileTitle(){
  if(result)return "القياس أولي؛ نراجع المهارات مع استمرار التدريب المتوازن";
  if(result&&result.trainingPlan)return result.trainingPlan.reason_ar;
  var model=course&&course.adaptiveModel;
  if(model&&model.bridge&&model.bridge.label)return model.bridge.label;
  if(!result)return "ابدأ بالتقييم التشخيصي";
  if(result.profileType==="recall-led")return "التعرّف على القاعدة أقوى من التفسير مبدئيًا — الحفظ الحر لم يُقَس";
  if(result.profileType==="understanding-led")return "الفهم أقوى من التعرّف الموضوعي مبدئيًا — الحفظ الحر ينتظر المراجعة";
  return result.profileType==="insufficient_evidence"?"أدلة غير كافية — نبدأ تأسيسيًا":"مؤشرات أولية متقاربة — سنعيد القياس";
}
function studentInsight(){
 // A diagnostic with one or two objective questions per skill is not enough to
 // identify a validated strongest/weakest trait.
 return {best:null,focus:null,tip:"ابدأ بالتدريبات المتوازنة، وسنراجع مؤشرات المهارات بعد تكرار القياس."};
}
function diagnosticSkillPercent(key){
 if(!result||!result.measurements)return null;
 function valid(x){return typeof x==="number"&&Number.isFinite(x)&&x>=0&&x<=100?Math.round(x):null;}
 if(key==="understanding")return valid(result.metrics&&result.metrics.understanding);
 if(key!=="recall")return null;
 var rec=result.measurements.recall||{},ai=rec.ai_grade||{},fix=rec.corrected_internal_grade||{},internal=rec.internal_grade||{};
 if(ai.status==="preliminary_ai"&&valid(ai.provisional_percent)!==null)return valid(ai.provisional_percent);
 if(fix.status==="preliminary_internal"&&valid(fix.provisional_percent)!==null)return valid(fix.provisional_percent);
 var criteria=(Array.isArray(internal.criteria_met)?internal.criteria_met:[]).concat(Array.isArray(internal.criteria_missing)?internal.criteria_missing:[]);
 if(internal.status==="preliminary_internal"&&["live_birth","death_end","prenatal_conditional_rights"].every(function(x){return criteria.includes(x);}))
  return valid(internal.provisional_percent);
 return null;
}
function simpleSkillCard(item){
 var value=diagnosticSkillPercent(item.key),known=value!==null;
 var valueText=known?value+"%":"لم يُقَس بعد";
 var recall=item.key==="recall";
 var cue=recall?"تذكّر القاعدة":"اشرح المعنى";
 var practice=recall?"حاول تذكّر القاعدة قبل فتح النص.":"اشرح سبب القاعدة بمثال من عندك.";
 return "<article class='simpleSkill "+item.key+(known?"":" unmeasured")+"'>"+
 "<div class='skillCardHeading'><span class='skillSymbol' aria-hidden='true'>"+icon(item.icon)+"</span><div><b>"+esc(item.label)+"</b><span class='skillCue'>"+cue+"</span></div><span class='skillEstimate'>تقدير أولي</span></div>"+
 "<div class='skillMeter' role='img' aria-label='"+esc(item.label+": "+valueText+" · تقدير أولي")+"'>"+
 "<svg viewBox='0 0 120 120' aria-hidden='true' focusable='false'><circle class='skillRingTrack' cx='60' cy='60' r='51'/><circle class='skillRingValue' cx='60' cy='60' r='51' pathLength='100' stroke-dasharray='100' stroke-dashoffset='"+(known?100-value:100)+"'/></svg>"+
 "<div class='skillMeterValue' aria-hidden='true'><strong dir='ltr'>"+(known?value+"<small>%</small>":"—")+"</strong><span>"+(known?"نقطة بدايتك":"لم يُقَس بعد")+"</span></div></div>"+
 "<p class='skillPractice'>"+practice+"</p></article>";
}
function skillCard(title,key,ic){
 return "<div class='skill'><div class='skillHead'><span class='skillIcon'>"+icon(ic)+"</span>"+
 "<div><b>"+esc(title)+"</b><small>مؤشر أولي — قيد التحقق</small></div></div>"+
 "<div class='bar'><i style='width:6%'></i></div></div>";
}

function achievementName(a){
  if(a.status==="program-complete")return "إتمام برنامج LexLearn";
  if(a.status==="mastered")return "إتمام تدريب المرحلة";
  if(a.status==="completed_with_support")return "تقدم بعد الدعم";
  return "إنهاء المرحلة";
}
function saveStudentPatch(patch){
  var list=read(STUDENTS_KEY,[]);
  var x=list.find(function(z){return z.id===student.id;});
  if(!x)return false;
  Object.keys(patch).forEach(function(k){x[k]=patch[k];});
  write(STUDENTS_KEY,list);
  student=x;
  var ss=read(SESSION_KEY,{});
  ss.studentId=x.id;ss.name=x.name;ss.username=x.username;ss.country=x.country||null;ss.at=Date.now();
  write(SESSION_KEY,ss);
  session=ss;
  return true;
}
function changePasswordView(force){
  APP.innerHTML=
    "<main class='passwordGate'><section>"+
      "<div class='mark'><img src='assets/lexlearn-logo.svg' alt='LexLearn'></div>"+
      "<span class='eyebrow'>"+(force?"أول تسجيل دخول":"أمان الحساب")+"</span>"+
      "<h1>"+(force?"اختر كلمة مرور جديدة":"تغيير كلمة المرور")+"</h1>"+
      "<p>"+(force?"غيّر كلمة المرور المؤقتة قبل بدء التدريب.":"اكتب كلمة المرور الحالية ثم اختر كلمة مرور جديدة.")+"</p>"+
      (force?"":"<input id='oldPass' type='password' placeholder='كلمة المرور الحالية'>")+
      "<input id='newPass' type='password' placeholder='كلمة المرور الجديدة — 10 أحرف على الأقل'>"+
      "<input id='newPass2' type='password' placeholder='أعد كتابة كلمة المرور الجديدة'>"+
      "<div id='passError'></div>"+
      "<button class='btn primary' id='savePass'>حفظ كلمة المرور</button>"+
      (force?"":"<button class='btn secondary' id='cancelPass'>إلغاء</button>")+
    "</section></main>";
  document.getElementById("savePass").onclick=async function(){
    var a=document.getElementById("newPass").value;
    var b=document.getElementById("newPass2").value;
    var e=document.getElementById("passError");
    if(a.length<10||a!==b){e.textContent="اكتب كلمة مرور من 10 أحرف على الأقل وتأكد من التطابق.";return;}
    if(session.cloud&&window.LEX_CLOUD&&LEX_CLOUD.isConfigured&&LEX_CLOUD.isConfigured()){
      try{
        if(!force){
          var old=document.getElementById("oldPass").value;
          await LEX_CLOUD.signInStudent(student.username,old);
        }
        await LEX_CLOUD.setOwnPassword(a);
        student.mustChangePassword=false;
        saveStudentPatch({mustChangePassword:false});
        render();return;
      }catch(err){e.textContent="تعذر تغيير كلمة المرور. تأكد من كلمة المرور الحالية وحاول مرة أخرى.";return;}
    }
    if(!force){
      var oldLocal=document.getElementById("oldPass").value;
      if(oldLocal!==student.password){e.textContent="كلمة المرور الحالية غير صحيحة.";return;}
    }
    saveStudentPatch({password:a,mustChangePassword:false});
    render();
  };
  var c=document.getElementById("cancelPass");if(c)c.onclick=render;
}
function countryGateView(){
  APP.innerHTML=
    "<main class='countryGate'><section class='countryGateCard'>"+
      "<div class='countryBrand'><div class='mark'><img src='assets/lexlearn-logo.svg' alt='LexLearn'></div><div><span class='eyebrow'>ابدأ من هنا</span><h1>اختر دولتك</h1><p>سنضبط المحتوى القانوني والتدريب على البرنامج المناسب.</p></div></div>"+
      "<div class='countryCards' role='list' aria-label='اختيار الدولة'>"+
        "<button class='countryCard live selected' type='button' data-country-choice='qa'><span class='countryFlag'>🇶🇦</span><b>قطر</b><small>البرنامج المتاح الآن</small><em>ابدأ</em></button>"+
        "<button class='countryCard muted' type='button' disabled aria-disabled='true'><span class='countryFlag'>🇪🇬</span><b>مصر</b><small>قريبًا</small><em>قيد التجهيز</em></button>"+
        "<button class='countryCard muted' type='button' disabled aria-disabled='true'><span class='countryFlag'>🇸🇦</span><b>السعودية</b><small>قريبًا</small><em>قيد التجهيز</em></button>"+
        "<button class='countryCard muted' type='button' disabled aria-disabled='true'><span class='countryFlag'>🇦🇪</span><b>الإمارات</b><small>قريبًا</small><em>قيد التجهيز</em></button>"+
      "</div>"+
      "<div class='countryMessage'><span>"+icon("compass")+"</span><p><b>قطر أولًا</b><br>نسخة LexLearn الحالية مهيأة لبرنامج قطر، وباقي الدول ستُفتح تباعًا.</p></div>"+
      "<div id='passError'></div>"+
      "<button class='btn primary countryStart' id='saveCountry'>ابدأ برنامج قطر</button>"+
    "</section></main>";
  document.getElementById("saveCountry").onclick=async function(){
    var code="qa";
    var err=document.getElementById("passError");
    if(session.cloud&&window.LEX_CLOUD&&LEX_CLOUD.isConfigured&&LEX_CLOUD.isConfigured()){
      try{await LEX_CLOUD.updateOwnProfile({country_code:code});}catch(e){err.textContent="تعذر حفظ الدولة الآن. حاول مرة أخرى.";return;}
    }
    saveStudentPatch({country:code});
    write(COUNTRY_SETUP_KEY,true);
    countrySetupDone=true;
    location.reload();
  };
}
function consentGateView(){
  // The agreement belongs to initial registration; never collect it during training.
  APP.innerHTML="<main class='passwordGate'><section><div class='mark'><img src='assets/lexlearn-logo.svg' alt='LexLearn'></div>"+
    "<h1>تعذر التحقق من موافقة التسجيل</h1>"+
    "<p>لا تتوفر لهذا الحساب موافقة محفوظة على معالجة بيانات التعلم. لن يبدأ التدريب قبل مراجعة المشرف لسجل التسجيل الأصلي، ولن نطلب موافقة جديدة أثناء التدريب.</p>"+
    "<p><a href='privacy.html'>سياسة الخصوصية</a> • <a href='terms.html'>شروط الاستخدام</a></p></section></main>";
}
function render(){
  if(!countrySetupDone||!student.country){
    countryGateView();
    return;
  }
  if(student.mustChangePassword){
    changePasswordView(true);
    return;
  }
  if(session.cloud&&!consentOk){consentGateView();return;}
  country=student.country;
  var w=currentWeek();
  var demoPrefix="";
  var weeks=weekTitles.map(function(title,i){
    var n=i+1;
    var st=weekStatus(n);
    var open=st[0]==="current"||st[0]==="need";
    var tag=open?"a":"div";
    var href=open?" href='student-path.html?lang=ar&session="+Math.max(1,(n-1)*5+1)+"'":"";
    return "<"+tag+href+" class='week "+st[0]+"'>"+
      "<span class='weekIcon'>"+icon(st[2])+"</span>"+
      "<b>الأسبوع "+n+"</b>"+
      "<small>"+esc(title)+"</small>"+
      "<em>"+st[1]+"</em>"+
    "</"+tag+">";
  }).join("");

  var actionPrimary=course.completedProgram
    ? "<a class='actionCard primary completeAction' href='student-path.html?lang=ar'><span class='actionIcon'>🏆</span><span class='actionCopy'><b>عرض إنجازك النهائي</b><small>لقد أنهيت البرنامج بالكامل — افتح شاشة الفوز والإنهاء.</small></span></a>"
    : !result
      ? "<a class='actionCard primary' href='"+"diagnostic.html?lang=ar" + "'><span class='actionIcon'>"+icon("test")+"</span><span class='actionCopy'><b>بدء التشخيص أو استكماله</b><small>يفتح الاختبار مباشرة بدل الرجوع للصفحة الرئيسية.</small></span></a>"
      : "<a class='actionCard primary' href='student-path.html?lang=ar'><span class='actionIcon'>"+icon("play")+"</span><span class='actionCopy'><b>أكمل جلسة اليوم</b><small>يفتح التدريب الفعلي مباشرة.</small></span></a>";

  var insight=studentInsight();
  var learningProfile=result
    ? "<section class='simpleProfile' aria-labelledby='skillProfileTitle'>"+
        "<div class='simpleIntro'><div><span class='eyebrow'>مؤشرات رحلتك</span><h3 id='skillProfileTitle'>خطوة بخطوة، ابنِ مهاراتك</h3><p class='skillProfileLead'>دي نقطة بداية لتدريبك. نراجع المؤشرات مع كل قياس جديد محفوظ.</p></div><span class='skillJourneyMark' aria-hidden='true'>✦</span></div>"+
        "<div class='simpleSkillGrid'>"+
          simpleSkillCard({key:"recall",label:"الحفظ",icon:"brain"})+
          simpleSkillCard({key:"understanding",label:"الفهم",icon:"bulb"})+
        "</div>"+
        "<div class='skillNextStep'><span class='skillNextIcon' aria-hidden='true'>↗</span><div><b>كمّل رحلتك، خطوة واحدة في كل مرة</b><p>تدرّب على تذكّر القاعدة، ثم شرحها بأسلوبك.</p></div><a class='btn primary' href='student-path.html?lang=ar'>أكمل التدريب <span aria-hidden='true'>←</span></a></div>"+
        "<p class='skillEstimateNote'>النسب تقديرات أولية من التقييم، وليست درجة نجاح أو حكمًا نهائيًا على إتقانك.</p>"+
      "</section>"
    : "<div class='empty studentEmpty'>ابدأ التقييم القصير، وبعده سترى تقديرين مبدئيين للحفظ والفهم.</div>";

  var achievements=course.achievements.length
    ? course.achievements.map(function(a){
        var sub=a.status==="program-complete"?"6 مراحل • 30 جلسة • مكتمل":("الأسبوع "+a.week+" • "+(a.status==="mastered"?"مكتمل التدريب":"مكتمل"));
        return "<div class='badge "+(a.status==="program-complete"?"finalBadge":"")+"'><span class='badgeIcon'>"+icon("trophy")+"</span><div><b>"+achievementName(a)+"</b><small>"+sub+"</small></div></div>";
      }).join("")
    : "<div class='empty'>أول Badge يظهر بعد إنهاء تقييم الأسبوع الأول.</div>";

  APP.innerHTML=
    "<header class='top'><div class='topin'>"+
      "<div class='brand'><div class='mark'><img src='assets/lexlearn-logo.svg' alt='LexLearn'></div><div><b>LexLearn</b><small>حساب الطالب • نفهم طريقة تفكيرك، ونبني طريقك.</small></div></div>"+
      "<div class='topactions'><span class='topbtn countryTop staticCountry'>🇶🇦 قطر</span><a class='topbtn' href='student-en.html'>English</a><button class='topbtn' id='changePass'>تغيير كلمة المرور</button><span class='topbtn' aria-disabled='true' title='الديمو مخصص للزوار ولا يؤثر على درجات الطلاب' style='opacity:.42;cursor:not-allowed;filter:grayscale(1);pointer-events:none' tabindex='-1'>◈ الديمو · للزوار فقط</span><a class='topbtn' href='index.html'>الموقع</a><button class='topbtn' id='logout'>خروج</button></div>"+
    "</div></header>"+
    "<main class='wrap'>"+
      "<section class='learnerWelcome'><div><h2>خطوتك التالية</h2><p>تقدمك محفوظ. أكمل من النقطة التي وصلت إليها.</p></div>"+actionPrimary+"</section>"+
      "<section class='hero "+(course.completedProgram?"heroComplete":"")+"'>"+
        "<div class='heroMain'><span class='eyebrow'>"+esc(student.cohort||"برنامج التدريب")+"</span><h1>"+(course.completedProgram?"مبروك "+esc(student.name)+"!":"أهلًا "+esc(student.name))+"</h1><p>"+countryLabel(country)+" • نظرية الحق • 6 أسابيع • 30 جلسة عملية</p>"+
        "<div class='heroMeta'><span>"+(course.completedProgram?"6 / 6 مراحل مكتملة":"الأسبوع "+w+" من 6")+"</span><span>"+(course.completedProgram?"30 / 30 جلسة":"الجلسة "+(course.session||1)+" من 30")+"</span><span>"+(course.completedProgram?"تم إنهاء التدريب":course.completed.length+" جلسة مكتملة")+"</span></div></div>"+
        "<div class='heroSide studentHeroSide'><div class='heroVisual'>"+icon(course.completedProgram?"trophy":"compass")+"</div><h3>"+(course.completedProgram?"أحسنت! أنهيت البرنامج":"جاهز للجلسة التالية؟")+"</h3><p>"+(course.completedProgram?"يمكنك عرض إنجازك النهائي في أي وقت.":(result?"جلسة واحدة قصيرة، ومحتواها يتغير حسب مستواك.":"ابدأ التقييم القصير لنحدد أفضل بداية لك."))+"</p></div>"+
      "</section>"+
      
      (result?"<p style='margin-top:1rem'><a class='topbtn' href='student-path.html?lang=ar'>افتح الـ30 جلسة التكيفية</a> · <a class='topbtn' href='diagnostic.html?lang=ar'>عرض نسبتي الحفظ والفهم</a></p>":"")+
      "<div class='sectionHead'><div><h2>رحلتك</h2><p>كلما أنهيت مرحلة، تفتح التالية تلقائيًا.</p></div><span class='progressTag'>"+course.completed.length+" / 30</span></div>"+
      "<section class='weekGrid'>"+weeks+"</section>"+
      "<div class='sectionHead'><div><h2>مستواك ببساطة</h2><p>الحفظ: تذكّر القاعدة دون النص • الفهم: معرفة لماذا تعمل • التطبيق على الوقائع: استخدام القاعدة في واقعة قانونية جديدة.</p></div></div>"+
      learningProfile+
      (window.LEX_CONFIG?.learningExtensionsV1===true?"<section class='learnerWelcome'><div><h2>⚖️ اختار مهنتك القادمة</h2><p>"+(course.completed.length>=2?"تحدي اختياري بعد كل جلستين: قاضي أو محامي أو أستاذ جامعي.":"يكبر مشوارك خطوة خطوة. أول تحدٍ مهني يفتح بعد الجلسة الثانية.")+"</p></div>"+(course.completed.length>=2?"<a class='actionCard primary' href='student-future.html?lang=ar&milestone="+(course.completed.length>=6?6:course.completed.length>=4?4:2)+"'>جرّب المهنة</a>":"<span class='actionCard' aria-disabled='true'>يفتح بعد جلستين</span>")+"</section>":"")+
      "<section class='learnerWelcome'><div><h2>📖 قاموسي القانوني</h2><p>اختر المصطلحات التي تلفت انتباهك، واحفظها في قاموسك لتراجعها لاحقًا.</p></div>"+(glossaryAllowed?"<a class='actionCard primary' data-lex-glossary-link='1' href='student-glossary.html?lang=ar'>افتح قاموسك</a>":"<span class='lexGlossaryLocked' aria-disabled='true' role='status'>🔒 يتفعّل دخول القاموس بعد انتهاء الجلسة.</span>")+"</section>"+
      "<div class='sectionHead'><div><h2>إنجازاتك</h2><p>كل مرحلة تنهيها تضيف إنجازًا جديدًا.</p></div></div>"+
      "<section class='achievementStrip'>"+achievements+"</section>"+
    "</main>";

  var cp=document.getElementById("changePass");
  if(cp)cp.onclick=function(){changePasswordView(false);};
  var logout=document.getElementById("logout");
  if(logout)logout.onclick=async function(){
    if(session.cloud&&window.LEX_CLOUD&&LEX_CLOUD.isConfigured&&LEX_CLOUD.isConfigured())await LEX_CLOUD.signOut().catch(function(){});
    localStorage.removeItem(SESSION_KEY);
    location.replace("student-login.html");
  };
}

async function boot(){
  if(session.cloud&&(!window.LEX_CLOUD||!LEX_CLOUD.isConfigured||!LEX_CLOUD.isConfigured())){APP.textContent="تعذر التحقق من الحساب السحابي؛ لن يُعرض تقدّم محلي باعتباره معتمدًا.";return;}
  if(session.cloud&&window.LEX_CLOUD&&LEX_CLOUD.isConfigured&&LEX_CLOUD.isConfigured()){
    try{
      var cloudProfile=await LEX_CLOUD.requireStudent();
      if(window.LEX_MANAGED_SUBSCRIPTION?.enabled(window.LEX_CONFIG)){try{var managedCatalog=await window.LEX_MANAGED_SUBSCRIPTION.catalog(LEX_CLOUD,cloudProfile);if(managedCatalog.managed_account&&!(new URLSearchParams(location.search).get("legacy")==="1"&&managedCatalog.legacy_available)){location.replace("scoped-student.html?lang=ar&managed=1");return;}}catch(_){}}

      if(cloudProfile.country_code!=="qa"){location.replace("scoped-student.html?lang=ar");return;}
      // Qatar account country was verified by Auth; no profile-country rewrite.
      // Never compare Auth to a stale locally cached account or reuse another student's state.
      student={id:cloudProfile.id,cloud:true,active:true};
      session={studentId:cloudProfile.id,name:cloudProfile.display_name,username:cloudProfile.username,country:cloudProfile.country_code,cloud:true,at:Date.now()};
      write(SESSION_KEY,session);
      COUNTRY_SETUP_KEY="lexlearn_country_setup_v2_rights_"+student.id;
      countrySetupDone=true;
      var consent=await LEX_CLOUD.getConsent(CONSENT_VERSION,"learning_data");
      consentOk=!!consent;
      if(cloudProfile){
        student.name=cloudProfile.display_name||student.name;
        student.username=cloudProfile.username||student.username;
        student.university=cloudProfile.university||student.university;
        student.year=cloudProfile.year_label||student.year;
        student.country=cloudProfile.country_code||student.country||"qa";
        student.mustChangePassword=!!cloudProfile.must_change_password;
        saveStudentPatch({name:student.name,username:student.username,university:student.university,year:student.year,country:student.country,mustChangePassword:student.mustChangePassword});
      }
      country=student.country||session.country||"qa";
      PROFILE_KEY="lexlearn_v9_profile_"+student.id;
      COURSE_KEY="lexlearn_course_v2_"+country+"_"+(country==="qa"?"rights":"sources")+"_"+student.id;
      // Authoritative state comes ONLY from the server lifecycle RPC.
      if(!consentOk){consentGateView();return;}
      var status=await LEX_CLOUD.studentLifecycleRpc("status",{courseId:"qa-qu-lawc101-rights"});
      result=status.status==="completed"&&status.result&&status.result.source==="server_finalized_diagnostic"&&status.result.student_id===student.id?status.result:null;
      if(result)result.trainingPlan=status.training_plan;
      course={session:1,completed:[],weekResults:{},achievements:[],adminOverrideWeeks:{},completedProgram:false,repairRequired:false};
      var level=await LEX_CLOUD.studentLifecycleRpc("level",{courseId:"qa-qu-lawc101-rights",level:1});
      student.academicLevelOneAllowed=false;
      student.levelOneSavedCount=0;
      if(result&&level.allowed){
        var officialLevel=await LEX_CLOUD.studentLifecycleRpc("firstLevel",{courseId:"qa-qu-lawc101-rights"});
        student.academicLevelOneAllowed=!!(officialLevel&&officialLevel.allowed&&officialLevel.tasks&&officialLevel.tasks.length===3);
        if(student.academicLevelOneAllowed&&officialLevel.saved)student.levelOneSavedCount=officialLevel.saved.length;
      }
      student.diagnosticStatus=status.status;
       student.trainingUnlocked=0;
       student.trainingCompleted=0;
       if(result){
         var training=await LEX_CLOUD.studentLifecycleRpc("trainingOverview",{courseId:"qa-qu-lawc101-rights"});
         if(training&&training.allowed){
           student.trainingUnlocked=training.unlocked;
           student.trainingCompleted=training.completed_count;
           course.session=Math.max(1,training.unlocked);
           course.completed=Array.from({length:training.completed_count},function(_,i){return i+1;});
           course.completedProgram=!!training.program_completed;
         }
       }

    }catch(e){
      var reason=String(e&&e.message||"");
      if(LEX_CLOUD.sessionFailure(e)||reason==='student_account_not_active'){
        await LEX_CLOUD.clearStudentSession().catch(function(){});
        location.replace('student-login.html?reason=session');return;
      }

      APP.innerHTML=/not_enrolled|enrollment|course_not_assigned/i.test(reason)
        ?"<section role='alert' class='empty studentEmpty'><h2>حسابك نشط لكنك غير مسجّل في مقرر نظرية الحق</h2><p>تواصل مع مشرف LexLearn لإضافتك إلى مجموعة الاختبار. تسجيل الدخول مرة أخرى لن يحل مشكلة إسناد المقرر.</p><a href='student-login.html'>العودة لتسجيل الدخول</a></section>"
        : /learning_data_consent_required|consent_required/i.test(reason)
        ?"<section role='alert' class='empty studentEmpty'><h2>يلزم قبول إشعار خصوصية بيانات التدريب</h2><p>راجع الموافقة المطلوبة في حسابك قبل بدء الاختبار.</p><a href='privacy.html'>سياسة الخصوصية</a></section>"
        : /student_approval_required/i.test(reason)
        ?"<section role='alert' class='empty studentEmpty'><h2>حسابك نشط، لكن التدريب غير متاح لحسابك بعد</h2><p>تواصل مع مشرف LexLearn لمراجعة إتاحة المقرر ومدة التجربة الجامعية. تسجيل الدخول مجددًا لن يغيّر صلاحية التدريب.</p><a href='student-profile.html'>ملفي الشخصي</a></section>"
        :"<section role='alert' class='empty studentEmpty'><h2>تعذر تحميل حسابك</h2><p>تحقق من الاتصال ثم حاول مجددًا. تقدمك المحفوظ لم يتغير.</p><button class='btn primary' onclick='location.reload()'>إعادة المحاولة</button><a href='student-login.html'>تسجيل الدخول</a></section>";
      return;
    }
  }
  if(session.cloud&&!result){course={session:1,completed:[],weekResults:{},achievements:[],adminOverrideWeeks:{},repairRequired:false,completedProgram:false};}
  glossaryAllowed=false;
  try{if(window.LEX_GLOSSARY_ACCESS)glossaryAllowed=await LEX_GLOSSARY_ACCESS.check(LEX_CLOUD);}catch(_){glossaryAllowed=false;}
  if(window.LEX_GLOSSARY_ACCESS)LEX_GLOSSARY_ACCESS.installLinkGuard(LEX_CLOUD);
  render();
}
if(window.LEX_CLOUD&&LEX_CLOUD.db())LEX_CLOUD.db().auth.onAuthStateChange(function(event){
  if(event==='SIGNED_OUT'){localStorage.removeItem(SESSION_KEY);location.replace('student-login.html?reason=session');}
});
boot();
window.addEventListener("pageshow",function(e){
  if(e.persisted){location.reload();}
});
})();
