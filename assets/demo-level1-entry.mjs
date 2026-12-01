// Public demonstration navigation only; never authorizes academic training.
const ar=document.documentElement.lang==="ar",lang=ar?"ar":"en";
let allowed=false;
try{
 const choice=sessionStorage.getItem("lexlearn-demo-country-v1");
 const draft=JSON.parse(sessionStorage.getItem("lexlearn-demo-v3-"+lang)||"null");
 const completed=JSON.parse(sessionStorage.getItem("lexlearn-showcase-first-session-v1")||"null");
 allowed=choice==="qa"&&!!draft?.requestId&&Array.isArray(draft.answers)&&draft.answers.length===6&&typeof draft.free==="string"&&!!draft.free.trim()&&completed?.completed===true&&completed.attemptId===draft.requestId&&completed.lang===lang&&Number.isFinite(completed.at);
}catch(_){}
if(allowed){
 const s=document.createElement("script");s.src=ar?"assets/program.js?v=20261125.paired1":"assets/program-en.js?v=20261125.paired1";document.body.append(s);
}else{
 const host=document.getElementById("programApp"),section=document.createElement("section");section.className="courseWrap";
 const h=document.createElement("h1");h.textContent=ar?"ابدأ باختيار الدولة والاختبار التجريبي":"Choose a country and complete the demo first";
 const a=document.createElement("a");a.className="primary";a.href=ar?"showcase.html":"showcase-en.html";a.textContent=ar?"العودة إلى الديمو":"Back to demo";section.append(h,a);host?.replaceChildren(section);
}