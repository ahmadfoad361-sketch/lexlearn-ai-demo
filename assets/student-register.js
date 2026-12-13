(function(){
"use strict";
var ar=document.documentElement.lang==="ar",
 form=document.getElementById("registerForm"),
 status=document.getElementById("status"),
 button=document.getElementById("registerBtn"),
 receipt=document.getElementById("conferenceAccount"),
 usernameLabel=document.getElementById("createdUsername"),
 studentNameLabel=document.getElementById("createdStudentName"),
 copyButton=document.getElementById("copyUsername"),
 startButton=document.getElementById("startTraining");
function say(a,b){return ar?a:b;}
function show(message,error){status.textContent=message;status.className=error?"error":"ok";}
// A private invitation is carried in the fragment, never in request URLs or telemetry.
var fragment=window.location&&new URLSearchParams(window.location.hash.slice(1));
var invitationPresent=!!fragment&&fragment.has("invite");
var invitationToken=invitationPresent?fragment.get("invite"):"";
var invitationValid=false,invitationScope=null,invitedYear="";
if(invitationPresent){
 // The picker can set a country from the query. An invite must always use its own scope.
 var registrationUrl=new URL(location.href);
 registrationUrl.searchParams.delete("country");
 history.replaceState(history.state,"",registrationUrl.pathname+registrationUrl.search);
 button.disabled=true;
 // Keep the one-time token out of the DOM, local storage and URL query.
 var languageLink=document.querySelector('.langs a[href^="student-register"]');
 if(languageLink)languageLink.addEventListener("click",function(event){
  if(!invitationValid)return;
  event.preventDefault();
  location.replace((ar?"student-register-en.html":"student-register.html")+"#invite="+invitationToken);
 });
 var setupInvitation=async function(){
  try{
   if(fragment.getAll("invite").length!==1||!/^[a-f0-9]{64}$/.test(invitationToken))throw Error("invalid");
   var response=await LEX_CLOUD.db().functions.invoke("student-register-whatsapp",{
    body:{action:"invitation_scope",invitation_token:invitationToken}
   });
   var info=response.data&&response.data.scope;
   if(response.error||!response.data?.ok||!info||!["kw","qa"].includes(info.country_code)||
     !info.university||!info.faculty||!/^[1-4]$/.test(info.year_index)||typeof info.evaluation_only!=="boolean")
    throw Error("invalid");
   var yearIndex=Number(info.year_index);
   invitedYear=["السنة الأولى","السنة الثانية","السنة الثالثة","السنة الرابعة"][yearIndex-1];
   [["country",info.country_code],["university",info.university],["faculty",info.faculty],
     ["year",ar?invitedYear:"Year "+yearIndex]].forEach(function(pair){
    var field=document.getElementById(pair[0]);
    field.value=pair[1];
    if(field.value!==pair[1])throw Error("invalid");
    field.disabled=true;
   });
   var intro=document.querySelector(".intro"),scope=document.querySelector(".pilotScope");
   if(intro)intro.remove();
   if(scope)scope.textContent=info.evaluation_only
    ?say("دعوة تقييم خاصة لمسار الكويت في مدخل القانون. اختر كلمة مرورك بنفسك.","Private evaluation invitation for Kuwait Introduction to Law. Choose your own password.")
    :say("دعوة لتجربة جماعية. يمكنك تسجيل الدخول بعد إنشاء الحساب. يبدأ التدريب عند اعتماد التسجيل في المقرر.","Group trial invitation. You can sign in after registration. Training starts once your course enrollment is approved.");
   button.textContent=info.evaluation_only?say("تفعيل حساب التقييم الخاص","Activate private evaluation"):say("قبول دعوة المجموعة","Accept group invitation");
   invitationScope=info;invitationValid=true;button.disabled=false;
  }catch(_){
   show(say("تعذّر التحقق من الدعوة. أعد فتح الرابط الأصلي أو اطلب دعوة جديدة.","Unable to verify this invitation. Reopen the original link or request a new invitation."),true);
  }
 };
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",setupInvitation,{once:true});
 else setupInvitation();
}
function normalizePhone(value){
 var phone=String(value||"").trim().replace(/[\s().-]/g,"");
 if(phone.startsWith("00"))phone="+"+phone.slice(2);
 return phone;
}
copyButton.addEventListener("click",async function(){
 var value=usernameLabel.textContent;
 if(!value)return;
 try{await navigator.clipboard.writeText(value);copyButton.textContent=say("تم النسخ","Copied");}
 catch(_){
  var selection=window.getSelection(),range=document.createRange();
  range.selectNodeContents(usernameLabel);selection.removeAllRanges();selection.addRange(range);
  copyButton.textContent=say("حدد الاسم وانسخه","Select and copy username");
 }
});
form.addEventListener("submit",async function(ev){
 ev.preventDefault();
 if(invitationPresent&&!invitationValid)return;
 var name=document.getElementById("fullName").value.trim(),
  email=document.getElementById("email").value.trim().toLowerCase(),
  phoneInput=document.getElementById("whatsapp").value,
  whatsapp=normalizePhone(phoneInput),
  password=document.getElementById("password").value,
  university=document.getElementById("university").value.trim(),
  year=invitedYear||document.getElementById("year").value,
  country=document.getElementById("country").value,
  faculty=document.getElementById("faculty").value.trim(),
  academicSection=document.getElementById("academicSection").value.trim(),
  studentNumber=document.getElementById("studentNumber").value.trim(),
  groupEmail=document.getElementById("groupEmail").value.trim().toLowerCase();
 if(!invitationPresent&&country==="kw"){
  show(say("التسجيل في مسار الكويت متاح بدعوة فقط.","A valid invitation is required to register for Kuwait."),true);return;
 }
 if(!name||!university||!faculty||!year||!country||password.length<10||password.length>72){
  show(say("أكمل البيانات الأساسية، وكلمة مرور من 10 إلى 72 حرفًا.","Complete your basic details and enter a password of 10–72 characters."),true);return;
 }
 if(whatsapp&&!/^\+[1-9][0-9]{7,14}$/.test(whatsapp)){
  show(say("إذا كتبت الواتساب فأدخله مع مفتاح الدولة مثل +974 أو +20، أو اتركه فارغًا.","If you add WhatsApp, include the country code such as +974 or +20, or leave it blank."),true);return;
 }
 if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
  show(say("أدخل بريدًا صحيحًا أو اترك الحقل فارغًا.","Enter a valid email or leave the field blank."),true);return;
 }
 if(groupEmail&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(groupEmail)){
  show(say("أدخل بريد المجموعة صحيحًا أو اتركه فارغًا.","Enter a valid cohort email or leave it blank."),true);return;
 }
 if(faculty.length>160||academicSection.length>100||studentNumber.length>80){
  show(say("راجع طول حقول الكلية والقسم ورقم القيد.","Check the faculty, section and registration number fields."),true);return;
 }
 if(!document.getElementById("consent").checked){
  show(say("راجع سياسة الخصوصية وشروط الاستخدام ووافق عليهما.","Review and accept the privacy policy and terms."),true);return;
 }
 if(!window.LEX_CLOUD||!LEX_CLOUD.isConfigured()){
  show(say("خدمة التسجيل غير متاحة حاليًا.","Registration is currently unavailable."),true);return;
 }
 button.disabled=true;
 receipt.hidden=true;
 show(say("جارٍ إنشاء حسابك...","Creating your account..."),false);
 try{
  var db=LEX_CLOUD.db();
  var response=await db.functions.invoke("student-register-whatsapp",{body:{
   name:name,email:email||null,whatsapp_e164:whatsapp||null,
   password:password,university:university,faculty:faculty,academic_section:academicSection||null,student_registration_number:studentNumber||null,institutional_group_email:groupEmail||null,year_label:year,
   country_code:country,accepted_privacy:true,accepted_external_ai:true,accepted_terms_version:"2026-10-23-v6",website:"",invitation_token:invitationValid?invitationToken:undefined
  }});
  var code=response.data&&response.data.error;
  if(!code&&response.error&&response.error.context&&typeof response.error.context.json==="function"){
   try{code=(await response.error.context.json()).error;}catch(_){}
  }
  if(response.error||!response.data||response.data.ok!==true||!response.data.username){
   if(code==="too_many_registrations")throw new Error("rate_limit");
   if(code==="invitation_invalid")throw new Error("invitation_invalid");
   throw new Error("registration_failed");
  }
  var username=String(response.data.username);
  try{localStorage.setItem("lexlearn_last_student_username",username);}catch(_){}
  usernameLabel.textContent=username;
  studentNameLabel.textContent=name;
  receipt.hidden=false;
  form.hidden=true;
  if(typeof receipt.scrollIntoView==="function")receipt.scrollIntoView({block:"center",behavior:"smooth"});
  copyButton.textContent=say("نسخ اسم المستخدم","Copy username");
  // Supabase Auth is based on the generated username, not unverified contact data.
  try{
   var signed=await LEX_CLOUD.signInStudent(username,password);
   var profile=signed.profile;
   localStorage.setItem("lexlearn_student_session",JSON.stringify({
    studentId:profile.id,name:profile.display_name,username:profile.username,
    country:profile.country_code||country,cloud:true,at:Date.now()
   }));
   if(country==="qa")localStorage.setItem("lexlearn_country_setup_v2_rights_"+profile.id,"true");
   startButton.href=country==="kw"?"scoped-student.html?lang="+(ar?"ar":"en"):(ar?"student.html":"student-en.html");
   show(say("حسابك جاهز! احتفظ باسم المستخدم، ثم اضغط «ابدأ التدريب».","Your account is ready! Save your username and select Start training."),false);
  }catch(_){
   startButton.href=ar?"student-login.html":"student-login-en.html";
   startButton.textContent=say("اذهب لصفحة الدخول","Go to sign-in");
   show(say("تم إنشاء حسابك بنجاح. احفظ اسم المستخدم، ثم سجّل الدخول بنفس كلمة المرور.","Account created. Save your username and sign in using the same password."),false);
  }
  if(invitationScope&&!invitationScope.evaluation_only){
   startButton.remove();
   show(say("احتفظ باسم المستخدم. يبدأ التدريب بعد اعتماد تسجيلك في المقرر.","Save your username. Training starts once your course enrollment is approved."),false);
  }
  form.reset();
  invitationToken="";invitationValid=false;
 }catch(e){
  show(e.message==="invitation_invalid"?say("الدعوة غير متاحة أو استُخدمت من قبل. تواصل مع LexLearn.","This invitation is unavailable or has already been used. Contact LexLearn."):e.message==="rate_limit"?
   say("طلبات التسجيل من هذه الشبكة كثيرة الآن. حاول لاحقًا أو استخدم شبكة أخرى.","Too many registrations on this network. Try later or use another connection."):
   say("تعذر إنشاء الحساب الآن. حاول مجددًا أو اطلب مساعدة المشرف.","Unable to create an account right now. Please try again or ask a supervisor for help."),true);
 }finally{button.disabled=false;}
});
})();

