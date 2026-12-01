// Staging-only navigation boundary. This is NOT a server authorization control.
const scriptTag=document.getElementById("lexCourseEntry");
const ar=(document.documentElement.lang||"ar")==="ar";
const t=(a,b)=>ar?a:b;
const legacy=scriptTag?.dataset.legacy;
const mount=document.getElementById(scriptTag?.dataset.mount||"");
function message(title,body,link,label){
 if(!mount)return;
 const box=document.createElement("section");box.className="stageCard studentEmpty";box.setAttribute("role","status");box.style.cssText="max-width:48rem;margin:2rem auto;padding:1.5rem";
 const h=document.createElement("h2");h.textContent=title;const p=document.createElement("p");p.textContent=body;box.append(h,p);
 if(link){const a=document.createElement("a");a.href=link;a.className="btn secondary";a.textContent=label;box.append(a);}
 mount.replaceChildren(box);
}
function loadLegacy(){
 const allowed=["assets/student.js?v=20261109.glossary-lock1","assets/student-en.js?v=20261109.glossary-lock1","assets/student-path.js?v=20261129.scorecard1","assets/server-diagnostic.js?v=20261125.paired1"];
 if(!allowed.includes(legacy))throw Error("unknown_entry");
 const s=document.createElement("script");s.src=legacy;s.onerror=()=>message(t("تعذر تحميل المسار","Could not load the track"),t("حاول مرة أخرى.","Please retry."));document.body.append(s);
}
async function boot(){
 const cloud=window.LEX_CLOUD;
 if(!cloud?.requireStudent){message(t("تعذر التحقق من الحساب","Account verification unavailable"),t("لم يتم فتح أي مقرر.","No course has been opened."));return;}
 try{
  const p=await cloud.requireStudent();
  // Preserve the existing Qatar release and its existing server enrollment/consent checks.
  if(p.country_code==="qa"){loadLegacy();return;}
  if(!p.country_code){message(t("حدد بيانات الكلية أولًا","Complete faculty details first"),t("لا يمكن اختيار مقرر دون تحديد الدولة والجامعة والكلية والفرقة.","A course cannot be selected without the country, university, faculty and year."),"student-profile.html",t("الملف الشخصي","Profile"));return;}
  // Do not load Qatar-only graders or curriculum for a different country.
  // A reviewed, server-authorized per-faculty course resolver is still needed.
  message(t("مسارك الدراسي قيد التجهيز","Your course is not released yet"),t("سيبدأ التدريب بعد اعتماد المقرر الخاص بكليتك وفرقتك. لن يُستبدل بمقرر دولة أخرى.","Training begins after your faculty/year course is approved. Another country's course will not be substituted."),"student-profile.html",t("الملف الشخصي","Profile"));
 }catch(e){
  if(cloud.sessionFailure?.(e)||String(e?.message||"")==="student_account_not_active"){location.replace(ar?"student-login.html":"student-login-en.html");return;}
  message(t("تعذر التحقق من المسار الدراسي","Could not verify the academic track"),t("لم يتم فتح مقرر بديل. تحقق من الاتصال وأعد المحاولة.","No fallback course was opened. Check your connection and retry."));
 }
}
boot();
