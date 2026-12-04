(function(){
"use strict";
var D=window.LEX_V9_CONTENT;
var APP=document.getElementById("lawApp");
var BOOT_QS=new URLSearchParams(location.search);
var BOOT_COUNTRY=(BOOT_QS.get("country")||"").toLowerCase()||null;
var BOOT_SUBJECT=BOOT_QS.get("subject");
var BOOT_AUTODIAG=BOOT_QS.get("autodiag")==="1";
var STUDENT_SESSION=(function(){try{return JSON.parse(localStorage.getItem("lexlearn_student_session"))||null;}catch(e){return null;}})();
var STUDENT_SCOPE=STUDENT_SESSION&&STUDENT_SESSION.studentId?("_"+STUDENT_SESSION.studentId):"";
var KEY="lexlearn_v9_profile"+STUDENT_SCOPE;
var STOP=["في","من","على","إلى","الى","عن","أن","ان","ما","هو","هي","أو","او","مع","إذا","اذا","كان","كانت","هذا","هذه","الذي","التي","ثم","كل","وفق","وفقا","طبقًا","طبقا"];
var state={
  view:"country",countryId:null,subjectId:null,
  diagnostic:null, timer:null, timerStartedAt:null,
  distractorAnswers:[], profile:loadProfile()
};
function loadProfile(){try{return JSON.parse(localStorage.getItem(KEY))||{results:{},retention:{}};}catch(e){return {results:{},retention:{}};}}
function saveProfile(){
  localStorage.setItem(KEY,JSON.stringify(state.profile));
  if(window.LEX_CLOUD&&LEX_CLOUD.isConfigured&&LEX_CLOUD.isConfigured()&&STUDENT_SESSION&&STUDENT_SESSION.cloud&&state.countryId&&state.subjectId){
    LEX_CLOUD.saveSnapshot({courseId:state.countryId+"-"+state.subjectId,snapshotType:"profile",state:state.profile}).catch(function(){});
  }
}
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"})[c];});}
function norm(v){return String(v||"").toLowerCase().replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/[ًٌٍَُِّْـ]/g,"").replace(/[^\u0600-\u06FFa-z0-9 ]/gi," ").replace(/\s+/g," ").trim();}
function clamp(n,a,b){return Math.max(a,Math.min(b,n));}
function shuffled(arr){var a=arr.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}
function qualitativeIndicator(v){
  if(v==null)return "لم يُقَس بعد";
  if(v>=80)return "ظهرت إجابات صحيحة في أغلب المهام";
  if(v>=45)return "ظهرت نتائج متباينة";
  return "ظهرت صعوبة متكررة";
}
function country(){return D.countries.find(function(c){return c.id===state.countryId;})||null;}
function subject(){var c=country();return c?(c.subjects||[]).find(function(s){return s.id===state.subjectId;})||null:null;}
function resultKey(){return state.countryId+"-"+state.subjectId;}
function currentResult(){return state.profile.results[resultKey()]||null;}
function icon(name){
  var paths={
    rights:'<circle cx="32" cy="32" r="25"/><path d="M32 14v34M20 22h24M16 22l-7 13h14L16 22Zm32 0-7 13h14L48 22ZM20 49h24"/>',
    sources:'<path d="M15 12h25l9 9v31H15z"/><path d="M40 12v10h9M22 30h20M22 37h20M22 44h14"/>',
    effects:'<circle cx="22" cy="32" r="10"/><circle cx="44" cy="32" r="10"/><path d="M32 32h2M12 48h40M32 14v9"/>',
    test:'<path d="M18 10h28v44H18z"/><path d="M25 23h14M25 31h14M25 39h8"/><path d="m40 43 4 4 8-10"/>',
    plan:'<circle cx="19" cy="18" r="5"/><circle cx="45" cy="18" r="5"/><circle cx="32" cy="47" r="5"/><path d="M24 20l16 0M22 23l8 19M42 23l-8 19"/>',
    learn:'<path d="M10 18c8-5 15-5 22 0v32c-7-5-14-5-22 0zM54 18c-8-5-15-5-22 0v32c7-5 14-5 22 0z"/>',
    train:'<path d="M12 47h40M18 41l8-9 8 5 12-15"/><circle cx="46" cy="22" r="4"/>',
    exam:'<path d="M15 12h34v40H15z"/><path d="M23 22h18M23 30h18M23 38h10"/><path d="M42 41l4 4 7-9"/>',
    archive:'<path d="M11 17h42v35H11zM8 11h48v8H8z"/><path d="M25 28h14"/>',
    home:'<path d="M11 31 32 13l21 18v22H39V39H25v14H11z"/>'
  };
  return '<svg viewBox="0 0 64 64" aria-hidden="true">'+(paths[name]||paths.home)+'</svg>';
}
function clearTimer(){if(state.timer){clearInterval(state.timer);state.timer=null;}}
function chrome(inner){
  var res=currentResult();
  var metrics=res?res.metrics:{recall:null,understanding:null,application:null,retention:null,exam:null};
  var labels=[["recall","حفظ"],["understanding","فهم"],["application","تطبيق على الوقائع"],["legal_precision","دقة قانونية"],["retention","احتفاظ"],["exam","أداء امتحاني"]];
  APP.innerHTML='<div class="v9-shell"><header class="v9-top"><div class="v9-topin">'+
    '<div class="v9-brand"><div class="v9-mark"><img src="assets/lexlearn-x-transparent.svg" alt="LexLearn"></div><div><b>Lex<span class="brandLearn">Learn</span></b><small>نفهم طريقة تفكيرك، ونبني طريقك.</small></div></div>'+
    '<div class="v9-topactions">'+
      (state.countryId?'<button class="v9-topbtn" id="changeCountry">🌍 <span>'+esc(country().short)+'</span></button>':'')+
      (state.subjectId?'<button class="v9-topbtn" id="changeSubject">§ <span>'+esc(subject().title)+'</span></button>':'')+
      ''+
    '</div>'+
    '<nav class="lexHomeLang" aria-label="اختر اللغة"><span class="lexHomeLangCurrent" lang="ar" aria-current="page" title="العربية">ع</span><a href="index-en.html" lang="en" hreflang="en" title="English" aria-label="Switch to English">E</a></nav></div></header>'+
    '<main class="v9-app">'+
    ((state.countryId&&state.subjectId)?'<div class="stat-strip">'+labels.map(function(x){var v=metrics[x[0]];return '<div class="stat-pill"><b>'+x[1]+'</b><span>'+qualitativeIndicator(v)+'</span></div>';}).join("")+'</div>':'')+
    inner+'</main><footer class="footer">LexLearn • نفهم طريقة تفكيرك، ونبني طريقك.</footer></div>';
  bindChrome();
}
function bindChrome(){
  var a=document.getElementById("changeCountry");if(a)a.onclick=function(){clearTimer();state.view="country";state.countryId=null;state.subjectId=null;render();};
  var b=document.getElementById("changeSubject");if(b)b.onclick=function(){clearTimer();state.view="subjects";state.subjectId=null;render();};

}
function render(){clearTimer();
  if(state.view==="country")return renderCountry();
  if(state.view==="subjects")return renderSubjects();
  if(state.view==="hub")return renderHub();
  if(state.view==="diagnostic")return renderDiagnostic();
  if(state.view==="results")return renderResults();
  if(state.view==="plan")return renderPlan();
  if(state.view==="learn")return renderLearn();
  if(state.view==="train")return renderTrain();
  if(state.view==="exam")return renderExam();
  if(state.view==="archive")return renderArchive();
}
function renderCountry(){
  chrome('<section class="qualityHero"><div><div class="qualityTitleGroup"><span class="section-overline">LEXLEARN · مسارات التعلم القانوني</span><h1 class="qualityHeroTitle"><span>برنامج لتقييم مهارات</span><span>طالب القانون وتطويرها</span></h1><p class="qualityHeroSubtitle">بمساعدة الذكاء الاصطناعي</p></div><p class="qualityLead">نقيّم الحفظ والفهم والتطبيق والدقة القانونية وبناء الإجابة الامتحانية، ونستخدم نقاط قوتك لتحسين المهارات التي تحتاج إلى تطوير.</p><div class="qualityActions"><div class="qualityDemoAction"><a class="btn primary" href="showcase.html">جرّب الديمو</a><small>تجربة قصيرة للتقييم والتدريب</small></div><a class="btn soft-outline" href="student-login.html">دخول الطالب</a><a class="btn soft-outline" href="student-register.html">تسجيل طالب جديد</a><a class="btn soft-outline" href="instructor-login.html">دخول أستاذ الجامعة</a></div><p class="qualityCaption">ابدأ بتجربة قصيرة للحفظ والفهم. النتائج تدريبية ومبدئية، ويمكن للمشرف مراجعتها.</p></div><div class="qualityExample qualityCarousel" data-training-carousel data-direction="left" role="region" aria-label="كيف يتغير التدريب؟"><div class="qualityCarouselViewport"><article class="qualitySlide isActive" aria-hidden="false"><span class="section-overline">كيف يتغير التدريب؟</span><h2>تفهم القاعدة، لكن يصعب تذكّرها؟</h2><p>نحوّل فهمك إلى مفاتيح للحفظ، ثم نختبر قدرتك على التذكّر والتطبيق.</p><small>مثال على التدريب التكيفي</small></article><article class="qualitySlide" aria-hidden="true"><span class="section-overline">كيف يتغير التدريب؟</span><h2>تحفظ القاعدة، لكن يصعب شرحها وتطبيقها؟</h2><p>نبدأ بما تحفظه، ونشرح معنى كل عنصر وسبب الحكم، ثم نغيّر الوقائع لتتدرّب على التطبيق.</p><small>مثال على التدريب التكيفي</small></article></div><div class="qualityCarouselControls"><div class="qualityCarouselDots"><button type="button" data-slide-index="0" aria-label="تفهم القاعدة، لكن يصعب تذكّرها؟" aria-pressed="true">1</button><button type="button" data-slide-index="1" aria-label="تحفظ القاعدة، لكن يصعب شرحها وتطبيقها؟" aria-pressed="false">2</button></div><button type="button" class="qualityCarouselPause" data-carousel-pause aria-pressed="false">إيقاف الحركة</button></div><p class="carouselStatus" data-carousel-status aria-live="polite" aria-atomic="true"></p></div></section><section class="learnerJourney" aria-label="رحلتك مع LexLearn"><div><b>01</b><strong>اعرف نقطة بدايتك</strong><p>اختبار قصير يوضح ما تتذكره وما تفهمه.</p></div><div><b>02</b><strong>تدرّب بطريقتك</strong><p>أسئلة بسيطة وتصحيح يوضح لك السبب.</p></div><div><b>03</b><strong>شاهد تقدمك</strong><p>نتيجة واضحة وخطوة تالية تناسب أداءك.</p></div></section><section class="qualityJurisdictions"><div><h2>اختر النظام القانوني</h2><p>المسار القطري (نظرية الحق) والمسار الكويتي (أصول القانون) متاحان للتجربة. الدول الأخرى قيد التجهيز.</p></div><div class="entry-options country-launch-grid"><a class="entry-option country-live" href="showcase.html?country=qa&amp;subject=rights" data-country="qa" style="text-decoration:none"><span class="entry-flag">🇶🇦</span><span class="entry-copy"><b>قطر</b><small>نظرية الحق · 6 أسابيع · 30 جلسة</small></span><span class="entry-arrow">جرّب المسار</span></a><a class="entry-option country-live" href="showcase.html?country=kw" data-country="kw" style="text-decoration:none"><span class="entry-flag">🇰🇼</span><span class="entry-copy"><b>الكويت</b><small>أصول القانون (104) · 6 أسابيع · 30 جلسة</small></span><span class="entry-arrow">جرّب المسار</span></a><button class="entry-option country-muted" disabled>🇪🇬 مصر · قريبًا</button><button class="entry-option country-muted" disabled>🇸🇦 السعودية · قريبًا</button><button class="entry-option country-muted" disabled>🇦🇪 الإمارات · قريبًا</button></div><button type="button" class="btn soft-outline" id="qatarProgramOverview">عرض تفاصيل برنامج قطر</button></section><section class="qualityMethod"><h2>الطالب يؤدي، والتدريب يتكيف، والمشرف يتابع.</h2><p>الحفظ · الفهم · التطبيق على الوقائع · الدقة القانونية · بناء الإجابة الامتحانية. نقيّم كل مهارة بمهمة تناسبها، ونوضح المهارات التي لم تُقَس بعد.</p><p>نموذج أولي قابل للتجربة الأكاديمية. إثبات التحسن يحتاج قياسًا قبل التدريب وبعده على أسئلة جديدة ومراجعة أستاذ المادة.</p><a class="btn soft-outline" href="admin-login.html">دخول المشرف</a></section>');
  if(window.LEX_CAROUSEL)LEX_CAROUSEL.init();
  document.getElementById('qatarProgramOverview').onclick=function(){state.countryId="qa";state.view="subjects";render();};
}

function renderSubjects(){
  state.countryId="qa";
  var html='<section class="subject-hero pilot-subject-hero"><div><span class="section-overline">🇶🇦 قطر • البرنامج الحالي</span><h1>نظرية الحق</h1><p>برنامج قانوني تكيفي لمدة 6 أسابيع و30 جلسة، مبني على المواد 39–63 من القانون المدني القطري وموجه لتدريب الحفظ والفهم والتطبيق على الوقائع والدقة القانونية وبناء الإجابة الامتحانية.</p></div><button class="btn soft-outline" id="backCountry">تغيير الدولة</button></section>'+
  '<section class="pilot-course-card">'+
    '<div class="pilot-course-icon">'+icon("rights")+'</div>'+
    '<div class="pilot-course-copy"><span class="section-overline">LAWC 101 • THEORY OF RIGHT</span><h2>ابدأ من التقييم ثم يتحول البرنامج حسب طريقة تعلمك</h2><p>التقييم التشخيصي يحدد نقطة القوة والأولوية، ثم يفتح برنامج الأسابيع الستة. في المستويات الأصعب تدخل الأسئلة المقالية وتحليل أسلوب الإجابة.</p>'+
    '<div class="pilot-course-weeks"><span>1 الشخصية والموطن</span><span>2 القرابة والأهلية</span><span>3 الشخص المعنوي</span><span>4 الأموال</span><span>5 استعمال الحق</span><span>6 التكامل</span></div></div>'+
    '<div class="pilot-course-actions"><a class="quick-live-btn primary-live" href="showcase.html?country=qa&subject=rights">جرّب الديمو</a><a class="quick-live-btn training-live" href="student-login.html?country=qa">دخول الطالب</a><a class="quick-live-btn admin-live" href="instructor-login.html">دخول أستاذ الجامعة</a><a class="quick-live-btn admin-live" href="admin-login.html">دخول المشرف</a></div>'+
  '</section>';
  chrome(html);
  document.getElementById("backCountry").onclick=function(){state.view="country";state.countryId=null;render();};
}
function dueRetention(){
  var q=state.profile.retention[resultKey()];return q&&q.dueAt&&Date.now()>=q.dueAt&&!q.completed?q:null;
}
function renderHub(){
  var s=subject(),res=currentResult(),due=dueRetention(),trainingReady=s.id==="sources";
  var html='<section class="workspace-head"><div><span class="section-overline">'+esc(country().name)+' / '+esc(s.title)+'</span><h1>'+esc(s.title)+'</h1><p>'+esc(s.subtitle)+'</p></div></section>'+
  (due?'<div class="premium-alert"><div><b>مراجعة تثبيت مستحقة</b><span>يمكنك إكمالها ضمن التقييم أو البرنامج.</span></div><button class="btn premium-primary" id="retentionNow">ابدأ المراجعة</button></div>':'')+
  '<section class="path-choice-grid">'+
    '<button class="path-choice-card" id="assessmentOnly"><span class="path-choice-index">01</span><span class="path-choice-icon">'+icon("test")+'</span><span class="path-choice-copy"><b>قيّم مستواي</b><small>اختبار قصير لهذه المادة.</small></span><span class="path-choice-arrow">←</span></button>'+
    (trainingReady?
      '<button class="path-choice-card training" id="trainingProgram"><span class="path-choice-index">02</span><span class="path-choice-icon">'+icon("plan")+'</span><span class="path-choice-copy"><b>برنامج التدريب</b><small>'+(res?'ابدأ تدريبًا مبنيًا على نتيجتك الحالية.':'أكمل التقييم أولًا لبدء التدريب.')+'</small></span><span class="path-choice-arrow">←</span></button>':
      '<div class="path-choice-card disabled"><span class="path-choice-index">02</span><span class="path-choice-icon">'+icon("plan")+'</span><span class="path-choice-copy"><b>برنامج التدريب</b><small>متاح حاليًا في مادة مصادر الالتزام.</small></span></div>')+
  '</section>'+
  (res?'<div class="path-result-note"><b>لديك تقييم سابق لهذه المادة.</b><span>يمكنك إعادة التقييم، أو استخدام النتيجة الحالية لبدء التدريب.</span></div>':'');
  chrome(html);
  document.getElementById("assessmentOnly").onclick=startDiagnostic;
  var tr=document.getElementById("trainingProgram");
  if(tr)tr.onclick=function(){
    if(res){window.location.href="program.html?country="+encodeURIComponent(state.countryId)+"&subject="+encodeURIComponent(state.subjectId);}
    else{startDiagnostic();}
  };
  var rt=document.getElementById("retentionNow");if(rt)rt.onclick=startRetention;
}
function words(text){return norm(text).split(" ").filter(Boolean).length;}
function readingSeconds(text){return clamp(Math.round((words(text)/145)*60*1.35),18,75);}
function startDiagnostic(){
  var a=subject().diagnostic.anchor;
  state.diagnostic={stage:"anchorRead",memoryIndex:0,delayedIndex:0,recallMCQ:null,recallFree:"",understanding:null,application:null,examAnswer:"",examScore:null,memoryReadTimes:[],delayedCorrect:0,distractorIndex:0,startedAt:Date.now(),anchorReadSeconds:null,retentionMode:false};
  state.view="diagnostic";render();
}
function startRetention(){
  state.diagnostic={stage:"delayedRecall",memoryIndex:0,delayedIndex:0,recallMCQ:null,recallFree:"",understanding:null,application:null,memoryReadTimes:[],delayedCorrect:0,distractorIndex:0,startedAt:Date.now(),anchorReadSeconds:null,retentionMode:true};
  state.view="diagnostic";render();
}
function diagnosticProgress(d){
  var order={anchorRead:7,recallMCQ:14,recallFree:21,understand:30,apply:39,memoryRead:49,distractor:63,delayedRecall:76,exam:92,finish:100};
  if(d.stage==="memoryRead")return 45+Math.round((d.memoryIndex/5)*18);
  if(d.stage==="distractor")return 64+Math.round((d.distractorIndex/3)*10);
  if(d.stage==="delayedRecall")return 75+Math.round((d.delayedIndex/5)*22);
  return order[d.stage]||5;
}
function renderDiagnostic(){
  var d=state.diagnostic;if(!d){state.view="hub";return render();}
  var pct=diagnosticProgress(d);
  var html='<div class="stage"><div class="stage-head"><div class="meta">'+esc(country().name)+' • '+esc(subject().title)+(d.retentionMode?' • مراجعة':' • التقييم')+'</div><button class="btn ghost" id="quitTest">خروج</button></div>'+
    '<div class="stage-progress"><i style="width:'+pct+'%"></i></div><div id="stageBody"></div></div>';
  chrome(html);
  document.getElementById("quitTest").onclick=function(){clearTimer();state.view="hub";render();};
  renderDiagnosticStage();
}
function setStageBody(x){document.getElementById("stageBody").innerHTML=x;}
function renderDiagnosticStage(){
  var d=state.diagnostic,a=subject().diagnostic.anchor;
  if(d.stage==="anchorRead")return renderReading(a.text,a.title,a.sourceLabel,function(sec){d.anchorReadSeconds=sec;d.stage="recallMCQ";renderDiagnostic();});
  if(d.stage==="recallMCQ")return renderQuestion("من غير ما ترجع للنص",a.recallQuestion,a.recallOptions,function(score){d.recallMCQ=score;d.stage="recallFree";renderDiagnostic();});
  if(d.stage==="recallFree")return renderFreeRecall();
  if(d.stage==="understand")return renderQuestion("هل فهمت الفكرة؟",a.understandQuestion,a.understandOptions,function(score){d.understanding=score;d.stage="apply";renderDiagnostic();});
  if(d.stage==="apply")return renderQuestion("غيّر الواقعة",a.applyQuestion,a.applyOptions,function(score){d.application=score;d.stage="memoryRead";d.memoryIndex=0;renderDiagnostic();});
  if(d.stage==="memoryRead")return renderMemoryRead();
  if(d.stage==="distractor")return renderDistractor();
  if(d.stage==="delayedRecall")return renderDelayedRecall();
  if(d.stage==="exam")return renderExamDiagnostic();
}
function renderReading(text,title,source,done){
  var seconds=readingSeconds(text),left=seconds,start=Date.now();
  setStageBody('<section class="focus-panel" style="margin-top:18px"><span class="eyebrow">اقرأ النص جيدًا</span><h2>'+esc(title)+'</h2>'+
  '<div class="reading-box"><div class="source">'+esc(source||"نص تدريبي")+'</div><div class="legal-text">'+esc(text)+'</div></div>'+
  '<div class="timer-row"><button class="btn primary" id="doneReading">انتهيت من القراءة</button><div class="timer-ring" id="timerRing"><b id="timerNum">'+seconds+'</b></div></div></section>');
  function tick(){
    left=Math.max(0,seconds-Math.floor((Date.now()-start)/1000));
    var num=document.getElementById("timerNum"),ring=document.getElementById("timerRing");
    if(num)num.textContent=left;
    if(ring)ring.style.setProperty("--angle",((seconds-left)/seconds*360)+"deg");
    if(left<=0){clearTimer();done(seconds);}
  }
  state.timer=setInterval(tick,250);tick();
  document.getElementById("doneReading").onclick=function(){var used=Math.max(1,Math.round((Date.now()-start)/1000));clearTimer();done(used);};
}
function renderQuestion(kicker,q,opts,done){
  var mixed=shuffled(opts);
  setStageBody('<section class="focus-panel" style="margin-top:18px"><span class="eyebrow">'+esc(kicker)+'</span><h2>'+esc(q)+'</h2><div class="choices">'+mixed.map(function(o,i){return '<button class="choice" data-q="'+i+'">'+esc(o.t)+'</button>';}).join("")+'</div></section>');
  document.querySelectorAll("[data-q]").forEach(function(b){b.onclick=function(){var i=Number(b.dataset.q),picked=mixed[i];document.querySelectorAll("[data-q]").forEach(function(x){x.disabled=true;});b.classList.add("selected");setTimeout(function(){done(picked.s?100:0);},140);};});
}
function keyTermsFromCorrect(){
  var a=subject().diagnostic.anchor,o=a.recallOptions.find(function(x){return x.s;});
  var list=norm(o?o.t:a.text).split(" ").filter(function(w){return w.length>3&&STOP.indexOf(w)<0;});
  return Array.from(new Set(list)).slice(0,8);
}
function renderFreeRecall(){
  var d=state.diagnostic;
  setStageBody('<section class="focus-panel" style="margin-top:18px"><span class="eyebrow">اختبار الحفظ</span><h2>اكتب من ذاكرتك أهم الكلمات أو العبارات القانونية التي تتذكرها من النص.</h2><textarea id="freeRecall" dir="rtl" style="width:100%;min-height:130px;border:1px solid var(--line);border-radius:16px;padding:14px;font:inherit;text-align:right"></textarea><div class="timer-row"><button class="btn primary" id="freeNext">سجل وكمل</button><button class="btn ghost" id="dontRemember">مش فاكر</button></div></section>');
  document.getElementById("freeNext").onclick=function(){d.recallFree=document.getElementById("freeRecall").value.trim();d.stage="understand";renderDiagnostic();};
  document.getElementById("dontRemember").onclick=function(){d.recallFree="";d.stage="understand";renderDiagnostic();};
}
function renderMemoryRead(){
  var d=state.diagnostic,set=subject().diagnostic.memorySet;
  if(d.memoryIndex>=set.length){d.stage="distractor";d.distractorIndex=0;return renderDiagnostic();}
  var item=set[d.memoryIndex];
  renderReading(item.text,(d.memoryIndex+1)+" / "+set.length+" — "+item.label,item.source||"مادة/تعريف تدريبي",function(sec){d.memoryReadTimes.push(sec);d.memoryIndex++;renderDiagnostic();});
}
var distractors=[
  {q:"أكمل النمط: ◆ ● ◆ ● ؟",opts:["◆","●","■"],answer:0},
  {q:"اختر المجموعة المطابقة تمامًا: △ ○ □",opts:["△ ○ □","△ □ ○","○ △ □"],answer:0},
  {q:"أي رمز مختلف عن الباقي؟",opts:["◇","◇","◆"],answer:2}
];
function renderDistractor(){
  var d=state.diagnostic;
  if(d.distractorIndex>=distractors.length){d.stage="delayedRecall";d.delayedIndex=0;return renderDiagnostic();}
  var x=distractors[d.distractorIndex],packed=shuffled(x.opts.map(function(o,i){return {t:o,correct:i===x.answer};}));
  setStageBody('<section class="focus-panel" style="margin-top:18px"><span class="eyebrow">سؤال سريع</span><h2>'+esc(x.q)+'</h2><div class="choices">'+packed.map(function(o,i){return '<button class="choice" data-d="'+i+'" style="text-align:center;font-size:24px;direction:ltr">'+esc(o.t)+'</button>';}).join("")+'</div></section>');
  document.querySelectorAll("[data-d]").forEach(function(b){b.onclick=function(){state.distractorAnswers.push(packed[Number(b.dataset.d)].correct);d.distractorIndex++;renderDiagnostic();};});
}
function delayedOptions(index){
  var set=subject().diagnostic.memorySet,correct=set[index].key;
  return [correct,set[(index+1)%set.length].key,set[(index+2)%set.length].key].map(function(t,i){return {t:t,s:i===0?1:0};});
}
function renderDelayedRecall(){
  var d=state.diagnostic,set=subject().diagnostic.memorySet;
  if(d.delayedIndex>=set.length){if(d.retentionMode)return finishDiagnostic();d.stage="exam";return renderDiagnostic();}
  var item=set[d.delayedIndex];
  var q='أي عبارة مفتاحية كانت مرتبطة بـ «'+item.label+'»؟';
  renderQuestion(d.retentionMode?"مراجعة لاحقة":"السؤال التالي",q,delayedOptions(d.delayedIndex),function(score){if(score)d.delayedCorrect++;d.delayedIndex++;renderDiagnostic();});
}
function examAnswerScore(text){
  text=String(text||"").trim();if(!text)return 0;
  var n=norm(text),tokens=[];
  (subject().diagnostic.memorySet||[]).forEach(function(x){
    norm((x.label||"")+" "+(x.key||"")).split(" ").forEach(function(w){if(w.length>3&&STOP.indexOf(w)<0&&tokens.indexOf(w)<0)tokens.push(w);});
  });
  var hits=tokens.filter(function(t){return n.indexOf(t)>=0;}).length;
  var structure=["لان","لأن","وفقا","وفق","بما ان","لذلك","وبالتالي","ومن ثم","القاعده","النتيجه"].some(function(k){return n.indexOf(norm(k))>=0;});
  var wc=words(text),score=Math.min(50,hits*12)+(structure?25:0)+(wc>=22?25:wc>=12?15:wc>=6?8:0);
  return clamp(Math.round(score),0,100);
}
function renderExamDiagnostic(){
  var d=state.diagnostic,qs=(subject().exam&&subject().exam.questions)||[],q=qs.length?qs[0].q:"اكتب إجابة قانونية قصيرة: حدّد المسألة والقاعدة ثم طبّقها واكتب النتيجة.";
  setStageBody('<section class="focus-panel" style="margin-top:18px"><span class="eyebrow">أداء امتحاني قصير</span><h2>'+esc(q)+'</h2><p class="small">اكتب إجابة قصيرة بطريقتك. المطلوب قياس البناء والتعبير القانوني، وليس حفظ نموذج حرفي.</p><textarea id="examDiagnosticAnswer" dir="rtl" style="width:100%;min-height:150px;border:1px solid var(--line);border-radius:16px;padding:14px;font:inherit;text-align:right"></textarea><div class="timer-row"><button class="btn primary" id="finishExamDiagnostic">حلّل وأظهر النتيجة</button></div></section>');
  document.getElementById("finishExamDiagnostic").onclick=function(){
    d.examAnswer=document.getElementById("examDiagnosticAnswer").value.trim();
    d.examScore=examAnswerScore(d.examAnswer);
    finishDiagnostic();
  };
}
function freeRecallScore(text){
  if(!text)return 0;var n=norm(text),terms=keyTermsFromCorrect(),hits=terms.filter(function(t){return n.indexOf(t)>=0;}).length;
  if(hits>=3)return 100;if(hits===2)return 75;if(hits===1)return 45;return text.length>18?25:0;
}
function finishDiagnostic(){
  var d=state.diagnostic,key=resultKey();
  if(d.retentionMode){
    var old=state.profile.results[key];if(old){old.metrics.retention=Math.round(d.delayedCorrect/5*100);old.lastRetentionAt=Date.now();if(window.LEX_ENGINE){old.adaptiveModel=LEX_ENGINE.learnerModel({metrics:old.metrics,events:[{dimension:"retention",score:old.metrics.retention/100,difficulty:3,delayed:true,ts:Date.now()}]});}}
    if(state.profile.retention[key])state.profile.retention[key].completed=true;
    saveProfile();state.view="results";return render();
  }
  var precision=freeRecallScore(d.recallFree);
  var recall=Math.round(((d.recallMCQ||0)+precision)/2);
  var retention=Math.round(d.delayedCorrect/5*100);
  var metrics={recall:recall,understanding:d.understanding||0,application:d.application||0,legal_precision:precision,retention:retention,exam:d.examScore==null?0:d.examScore};
  var adaptiveModel=window.LEX_ENGINE?LEX_ENGINE.learnerModel({metrics:metrics,events:[
    {dimension:"recall",score:recall/100,difficulty:2,ts:Date.now()},
    {dimension:"understanding",score:(d.understanding||0)/100,difficulty:2,ts:Date.now()},
    {dimension:"application",score:(d.application||0)/100,difficulty:3,ts:Date.now()},
    {dimension:"legal_precision",score:precision/100,difficulty:2,ts:Date.now()},
    {dimension:"retention",score:retention/100,difficulty:2,delayed:true,ts:Date.now()},
    {dimension:"exam",score:metrics.exam/100,difficulty:3,ts:Date.now()}
  ]}):null;
  var res={countryId:state.countryId,subjectId:state.subjectId,metrics:metrics,anchorReadSeconds:d.anchorReadSeconds,memoryReadTimes:d.memoryReadTimes,createdAt:Date.now(),profileType:profileType(metrics),adaptiveModel:adaptiveModel,analysisVersion:"adaptive-v9"};
  state.profile.results[key]=res;
  state.profile.retention[key]={dueAt:Date.now()+24*60*60*1000,completed:false};
  if(window.LEX_CLOUD&&LEX_CLOUD.isConfigured&&LEX_CLOUD.isConfigured()&&STUDENT_SESSION&&STUDENT_SESSION.cloud){
    [["recall",recall,2],["understanding",metrics.understanding,2],["application",metrics.application,3],["legal_precision",precision,2],["retention",retention,2],["exam",metrics.exam,3]].forEach(function(x){
      LEX_CLOUD.recordAttempt({course_id:state.countryId==="qa"?"qa-qu-lawc213":"eg-civil-sources",item_id:null,dimension:x[0],score:x[1]/100,difficulty:x[2],grading_method:"diagnostic",answer_text:x[0]==="exam"?d.examAnswer:null}).catch(function(){});
    });
  }
  saveProfile();state.view="results";render();
}
function profileType(m){
  if(m.understanding>=m.recall+15)return "understanding-led";
  if(m.recall>=m.understanding+15)return "recall-led";
  return "balanced";
}
function profileSentence(res){
  var m=res.metrics;
  if(res.adaptiveModel&&res.adaptiveModel.bridge)return res.adaptiveModel.bridge.label;
  if(res.profileType==="understanding-led")return "كان الفهم أقوى من الحفظ. ابدأ بخريطة منطقية للنص، ثم ثبّت الكلمات القانونية الأساسية باختبارات تذكّر متباعدة.";
  if(res.profileType==="recall-led")return "كان الحفظ أقوى من التطبيق على الوقائع. ابدأ من النص الذي تتذكره، ثم فككه وغيّر الوقائع حتى تتحول القاعدة إلى فهم قابل للاستخدام.";
  if(m.retention+20<m.recall)return "كان الأداء الفوري أقوى من الاحتفاظ. ابدأ بمراجعات قصيرة متباعدة واختبارات تذكّر من الذاكرة.";
  return "أداؤك متقارب بين الحفظ والفهم. انتقل إلى تطبيق القاعدة على الوقائع ثم بناء إجابة امتحانية منظمة.";
}
function resultStatus(v){
  if(v==null)return {label:"لم يُقَس بعد",cls:"unknown"};
  if(v>=80)return {label:"قوي",cls:"strong"};
  if(v>=60)return {label:"جيد",cls:"good"};
  if(v>=40)return {label:"يحتاج تركيز",cls:"focus"};
  return {label:"أولوية تدريب",cls:"priority"};
}
function resultSkillInfo(key){
  var map={
    recall:["🧠","الذاكرة القانونية","تسترجع القاعدة والمصطلحات من غير فتح النص."],
    understanding:["💡","فهم القاعدة","تعرف لماذا تعمل القاعدة وما وظيفة كل عنصر."],
    application:["⚖️","التطبيق على الوقائع","تستخدم القاعدة القانونية في واقعة جديدة وتحدد أثرها على النتيجة."],
    legal_precision:["§","الدقة القانونية","تلتقط اللفظ أو العنصر الذي يغيّر التكييف والنتيجة."],
    retention:["🔁","ثبات المعلومة","تظل المعلومة متاحة بعد مرور وقت."],
    exam:["✍️","الإجابة الامتحانية","تنظم القاعدة والتطبيق والنتيجة في إجابة واضحة."]
  };
  return map[key];
}
function resultProfileTitle(res){
  var m=res.metrics,items=[["recall",m.recall],["understanding",m.understanding],["application",m.application],["legal_precision",m.legal_precision],["retention",m.retention],["exam",m.exam]].filter(function(x){return x[1]!=null;}).sort(function(a,b){return a[1]-b[1];});
  if(res.adaptiveModel&&res.adaptiveModel.weakest&&res.adaptiveModel.strongest){var wi=resultSkillInfo(res.adaptiveModel.weakest),si=resultSkillInfo(res.adaptiveModel.strongest);return si[1]+" نقطة قوة مثبتة، و"+wi[1]+" هي الأولوية الحالية";}
  var weak=resultSkillInfo(items[0][0])[1],strong=resultSkillInfo(items[items.length-1][0])[1];
  if(res.profileType==="recall-led")return "ذاكرتك أقوى من الفهم — هنحوّل الحفظ إلى استخدام";
  if(res.profileType==="understanding-led")return "فهمك أقوى من الحفظ — هنحوّل المعنى إلى تذكّر أسرع";
  return strong+" نقطة قوة، و"+weak+" هي الأولوية الحالية";
}
function resultSkillCard(key,v){
  var i=resultSkillInfo(key),st=resultStatus(v),w=v==null?8:clamp(v,8,100);
  return '<div class="result-skill '+st.cls+'"><div class="result-skill-head"><span class="result-icon">'+i[0]+'</span><div><b>'+i[1]+'</b><small>'+st.label+'</small></div></div><div class="skill-bar"><i style="width:'+w+'%"></i></div><p>'+i[2]+'</p></div>';
}
function renderResults(){
  var res=currentResult();if(!res){state.view="hub";return render();}
  var m=res.metrics;
  var html='<div class="section-title"><div><h1>نتيجتك ببساطة</h1><p>دي خريطة سريعة لطريقة تعلمك في هذه المحاولة، وليست درجة جامعية.</p></div><button class="btn ghost" id="backHub">رجوع</button></div>'+
  '<section class="result-hero-simple"><span class="section-overline">نمط التعلم الحالي</span><h2>'+esc(resultProfileTitle(res))+'</h2><p>'+esc(profileSentence(res))+'</p></section>'+
  '<div class="result-infographic">'+
    resultSkillCard("recall",m.recall)+
    resultSkillCard("understanding",m.understanding)+
    resultSkillCard("application",m.application)+
    resultSkillCard("legal_precision",m.legal_precision)+
    resultSkillCard("retention",m.retention)+
    resultSkillCard("exam",m.exam)+
  '</div>'+
  '<section class="student-next"><div><span class="section-overline">إيه اللي يحصل بعد كده؟</span><h2>ابدأ التدريب بدل ما تقرأ خطة فقط</h2><p>البرنامج مدته 6 أسابيع / 30 جلسة. كل جلسة فيها اختبار للحفظ، مهمة من موضوع الأسبوع، تدريب على نقطة ضعفك، تطبيق على واقعة قانونية جديدة، وتغذية راجعة.</p></div><div class="student-next-actions"><a class="btn primary" style="text-decoration:none" href="program.html?country='+encodeURIComponent(state.countryId)+'&subject='+encodeURIComponent(state.subjectId)+'">ابدأ أول جلسة تدريب</a><button class="btn secondary" id="openPlan">شوف خطة الـ6 أسابيع</button></div></section>'+
  '<div class="result-note-simple"><b>مهم:</b> لو أعدت التقييم أو أكملت تقييم التثبيت، البرنامج يتغير تلقائيًا حسب أدائك الجديد.</div>';
  chrome(html);
  document.getElementById("backHub").onclick=function(){state.view="hub";render();};
  document.getElementById("openPlan").onclick=function(){state.view="plan";render();};
}
function metric(name,v){var st=resultStatus(v);return '<div class="metric"><span>'+name+'</span><b>'+st.label+'</b></div>';}
function planSteps(res){
  var m=res.metrics,out=[];
  if(res.profileType==="understanding-led"){out.push(["ابدأ بالخريطة","حوّل كل موضوع إلى: قاعدة → شروط → أثر → استثناء."]);out.push(["ثبّت الألفاظ","اختبر نفسك في الكلمات القانونية بدل إعادة قراءة الصفحة."]);}
  else if(res.profileType==="recall-led"){out.push(["استخدم النص كبداية","استرجع المادة أو التعريف ثم اشرحها بكلماتك."]);out.push(["غيّر واقعة واحدة","اختبر هل الحكم يتغير لما تتغير واقعة حاسمة."]);}
  else{out.push(["اختبار حفظ سريع","اقرأ ثم أغلق النص واكتب فكرته الأساسية من ذاكرتك."]);out.push(["تطبيق مباشر","بعد كل قاعدة حل واقعة قصيرة."]);}
  if(m.retention<65)out.push(["راجع على مسافات","مراجعة قصيرة بعد يوم، ثم بعد عدة أيام، بدل جلسة طويلة واحدة."]);else out.push(["حافظ على التثبيت","مراجعات أقصر لأن الاحتفاظ الحالي جيد نسبيًا."]);
  if(m.application<70)out.push(["زد الوقائع","الأولوية لأسئلة التطبيق وغيّر واقعة واحدة."]);else out.push(["حوّلها لإجابة","ابدأ تدريب البناء الامتحاني والخلاصة."]);
  return out.slice(0,4);
}
function renderPlan(){
  var res=currentResult();
  if(!res)return noResultView("خطتي");
  var steps=planSteps(res);
  chrome('<div class="section-title"><div><h1>خطة المذاكرة</h1><p>'+profileSentence(res)+'</p></div><button class="btn ghost" id="backHub">رجوع</button></div><section class="focus-panel"><div class="plan-flow">'+steps.map(function(x,i){return '<div class="plan-step" style="background:'+(i%2?"#f7edd8":"#f1e7eb")+';border-color:var(--line);color:var(--ink)"><b style="color:var(--navy)">'+(i+1)+'. '+x[0]+'</b><span style="color:var(--muted)">'+x[1]+'</span></div>';}).join("")+'</div><div class="archive-note">الخطة تتغير لما تعمل مراجعة التثبيت بعد 24 ساعة أو تعيد الاختبار في موضوع آخر.</div></section>');
  document.getElementById("backHub").onclick=function(){state.view="hub";render();};
}
function noResultView(title){
  chrome('<div class="section-title"><div><h1>'+title+'</h1><p>البرنامج ده يحتاج نتيجة تشخيص أولًا.</p></div></div><div class="empty-note">ابدأ «اختباري» أولًا عشان نبني البرنامج على أدائك الفعلي.<br><button class="btn primary" id="nrTest" style="margin-top:12px">ابدأ الاختبار</button></div>');
  document.getElementById("nrTest").onclick=startDiagnostic;
}
function renderLearn(){
  var set=subject().diagnostic.memorySet;
  chrome('<div class="section-title"><div><h1>أتعلم</h1><p>النصوص هنا لا تُعرض كصفحة للحفظ. كل وحدة صغيرة تنتهي باختبار للحفظ أو شرح بكلماتك.</p></div><button class="btn ghost" id="backHub">رجوع</button></div><section class="focus-panel">'+set.map(function(x,i){return '<div class="exam-question"><small>'+esc(x.source||"تعريف تدريبي")+'</small><h3 style="color:var(--navy)">'+(i+1)+'. '+esc(x.label)+'</h3><p>'+esc(x.text)+'</p><span class="memory-chip">الكلمة المفتاحية: '+esc(x.key)+'</span></div>';}).join("")+'</section>');
  document.getElementById("backHub").onclick=function(){state.view="hub";render();};
}
function renderTrain(){
  var a=subject().diagnostic.anchor;
  chrome('<div class="section-title"><div><h1>أتدرب</h1><p>التطبيق يبدأ بتغيير واقعة واحدة بدل إعادة سؤال الحفظ بصياغة أخرى.</p></div><button class="btn ghost" id="backHub">رجوع</button></div><section class="focus-panel"><span class="eyebrow">غيّر واقعة واحدة</span><h2>'+esc(a.applyQuestion)+'</h2><div class="choices">'+a.applyOptions.map(function(o,i){return '<button class="choice" data-train="'+i+'">'+esc(o.t)+'</button>';}).join("")+'</div><div id="trainFeed"></div></section>');
  document.getElementById("backHub").onclick=function(){state.view="hub";render();};
  document.querySelectorAll("[data-train]").forEach(function(b){b.onclick=function(){var o=a.applyOptions[Number(b.dataset.train)];document.querySelectorAll("[data-train]").forEach(function(x){x.disabled=true;});b.classList.add(o.s?"good":"bad");document.getElementById("trainFeed").innerHTML='<div class="archive-note">'+(o.s?"التكييف أقرب للصواب. الآن اشرح لنفسك: ما الواقعة التي غيرت البرنامج؟":"ارجع للواقعة الحاسمة في السؤال، مش للكلمات العامة.")+'</div>';};});
}
function renderExam(){
  var e=subject().exam,res=currentResult();
  var q=e.questions[0];
  chrome('<div class="section-title"><div><h1>إجابة امتحانية</h1><p>ابدأ بالخلاصة التي لا يجوز أن تسقط من الإجابة، ثم وسّع كل عنصر حسب السؤال.</p></div><button class="btn ghost" id="backHub">رجوع</button></div>'+
  '<div class="exam-layout"><section class="focus-panel"><span class="eyebrow">هيكل الخلاصة</span><div class="answer-spine">'+e.summary.map(function(x,i){return '<div class="spine-item"><span class="spine-num">'+(i+1)+'</span><b>'+esc(x)+'</b></div>';}).join("")+'</div></section>'+
  '<section class="focus-panel"><span class="eyebrow">'+esc(q.type)+'</span><h2>'+esc(q.q)+'</h2><textarea id="examAnswer" style="width:100%;min-height:220px;border:1px solid var(--line);border-radius:16px;padding:15px;font:inherit" placeholder="اكتب إجابتك في شكل: قاعدة → عناصر → تطبيق/مثال → نتيجة"></textarea><div class="timer-row"><button class="btn primary" id="examCheck">حلّل البناء</button><span class="memory-chip">'+(res?profileSentence(res):"اعمل التشخيص أولًا للحصول على توجيه شخصي")+'</span></div><div id="examFeedback"></div></section></div>');
  document.getElementById("backHub").onclick=function(){state.view="hub";render();};
  document.getElementById("examCheck").onclick=function(){var txt=document.getElementById("examAnswer").value.trim();var score=examHeuristic(txt);document.getElementById("examFeedback").innerHTML='<div class="archive-note"><b>تقدير بنائي تدريبي: '+score+'%</b><br>'+examFeedback(score)+'</div>';var r=currentResult();if(r){r.metrics.exam=score;saveProfile();}};
}
function examHeuristic(t){var n=norm(t);if(!n)return 0;var len=n.split(" ").length,score=0;if(len>=35)score+=25;if(len>=70)score+=15;["قاعد","شرط","اثر","استثناء","نتيج","مثال","تطبيق"].forEach(function(k){if(n.indexOf(k)>=0)score+=10;});return clamp(score,0,100);}
function examFeedback(s){if(s>=75)return "البناء واضح نسبيًا. راجع الآن الدقة القانونية والمصطلحات الخاصة بالسؤال.";if(s>=45)return "الإجابة بدأت تتكون، لكن حاول فصل القاعدة عن العناصر ثم اختم بنتيجة واضحة.";return "ابدأ بالخلاصة الخماسية على اليسار بدل كتابة فقرة طويلة من الذاكرة.";}
function renderArchive(){
  var qs=subject().exam.questions.filter(function(q){return q.type.indexOf("رسمي")>=0;});
  chrome('<div class="section-title"><div><h1>الامتحانات والمصادر</h1><p>هذه الصفحة لا تعرض التجاري أو مواد خارج نطاقنا الحالي. فقط نظرية الحق، مصادر الالتزام، وأحكام الالتزام.</p></div><button class="btn ghost" id="backHub">رجوع</button></div><section class="focus-panel">'+
  (qs.length?qs.map(function(q){return '<div class="exam-question"><span class="eyebrow">'+esc(q.type)+'</span><h3 style="margin-top:12px;color:var(--navy)">'+esc(q.q)+'</h3>'+(q.sourceUrl?'<a class="source-link" href="'+esc(q.sourceUrl)+'" target="_blank" rel="noopener">فتح المصدر ↗</a>':'')+'</div>';}).join(""):'<div class="empty-note">لا يوجد في المصادر الموثقة الحالية امتحان سابق منشور لهذه المادة بدرجة ثقة كافية. لذلك لن نملأ القسم بأسئلة منسوبة للجامعة بلا مصدر.</div>')+
  '<div class="archive-note">أي سؤال رسمي مرتبط بمحور المقرر سيُوسم بوضوح إذا لم يكن امتحانًا فعليًا للمادة.</div></section>');
  document.getElementById("backHub").onclick=function(){state.view="hub";render();};
}
async function boot(){
  if(BOOT_COUNTRY==="qa"&&BOOT_SUBJECT==="rights"){
    state.countryId="qa";state.subjectId=null;state.view="subjects";render();return;
  }
  if(BOOT_COUNTRY&&BOOT_SUBJECT){
    state.countryId=BOOT_COUNTRY;state.subjectId=BOOT_SUBJECT;
    if(window.LEX_CLOUD&&LEX_CLOUD.isConfigured&&LEX_CLOUD.isConfigured()&&STUDENT_SESSION&&STUDENT_SESSION.cloud){
      try{
        var snap=await LEX_CLOUD.loadSnapshot({courseId:BOOT_COUNTRY+"-"+BOOT_SUBJECT,snapshotType:"profile"});
        if(snap&&snap.state){state.profile=snap.state;localStorage.setItem(KEY,JSON.stringify(state.profile));}
      }catch(e){}
    }
    state.view="hub";render();if(BOOT_AUTODIAG)startDiagnostic();
  }else{state.view="country";render();}
}
boot();
})();
