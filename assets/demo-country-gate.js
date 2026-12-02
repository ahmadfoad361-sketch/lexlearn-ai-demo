(function(root){
"use strict";
const KEY="lexlearn-demo-country-v1", GUIDE="lexlearn-showcase-first-session-v1";
const packs=Object.freeze({qa:Object.freeze({ar:"قطر",en:"Qatar",released:true}),kw:Object.freeze({ar:"الكويت",en:"Kuwait",released:true})});
function decision(country,preview,proof){
 if(!country)return "required";
 if(!Object.prototype.hasOwnProperty.call(packs,country)||!packs[country].released)return "unavailable";
 if(preview&&!proof)return "diagnostic_required";
 return "allowed";
}
function validProof(country,guide,draft,lang){
 return country==="qa"&&!!guide&&!!draft&&guide.completed===true&&typeof guide.attemptId==="string"&&guide.attemptId===draft.requestId&&guide.lang===lang&&Number.isFinite(guide.at)&&Array.isArray(draft.answers)&&draft.answers.length===6&&typeof draft.free==="string"&&!!draft.free.trim();
}
const api={decision,validProof,packs};
if(typeof module==="object"&&module.exports)module.exports=api;
if(!root||!root.document)return;
const doc=root.document, script=doc.currentScript;
const lang=doc.documentElement.lang==="ar"?"ar":"en", ar=lang==="ar";
const tr=(a,b)=>ar?a:b, preview=script.dataset.preview==="1", app=doc.getElementById(preview?"programApp":"showcaseApp");
const dest=script.dataset.entry;
const allowedEntries=["assets/showcase.js","assets/showcase-en.js","assets/program.js","assets/program-en.js"];
function get(key){try{return sessionStorage.getItem(key);}catch(_){return null;}}
function parse(key){try{return JSON.parse(get(key)||"null");}catch(_){return null;}}
function store(key,value){try{sessionStorage.setItem(key,value);return true;}catch(_){return false;}}
function clear(){try{[KEY,GUIDE,"lexlearn-demo-v3-ar","lexlearn-demo-v3-en","lexlearn-kuwait-demo-v1-ar","lexlearn-kuwait-demo-v1-en","lexlearn-kuwait-demo-v2-ar","lexlearn-kuwait-demo-v2-en","lexlearn-showcase-first-session-kw-v2"].forEach(k=>sessionStorage.removeItem(k));}catch(_){}}
function load(){
 const country=get(KEY);
 if(!allowedEntries.includes(dest)||!packs[country]?.released)return;
 if(preview&&country!=="qa")return;
 const version=new URL(script.src,location.href).search||"?v=20261202.shared1";
 const fail=()=>{app.textContent=tr("تعذر تحميل الديمو. أعد تحميل الصفحة.","The demo could not load. Reload the page.");};
 const show=()=>{const tag=doc.createElement("script");tag.src=dest+version;tag.onerror=fail;doc.body.appendChild(tag);};
 root.LEX_SHOWCASE_CONTENT=null;
 if(country==="kw"){
  const data=doc.createElement("script");data.src="assets/kuwait-showcase.js"+version;data.onerror=fail;
  data.onload=()=>{if(root.LEX_SHOWCASE_CONTENT?.country!=="kw"){fail();return;}show();};doc.body.appendChild(data);
 }else show();
}
function changeControl(){
 const nav=doc.createElement("div");nav.style.cssText="max-width:900px;margin:12px auto;padding:0 16px;text-align:center";
 const button=doc.createElement("button");button.id="lexChangeCountry";button.type="button";button.className="btn secondary";button.textContent=tr("الدولة: "+packs[get(KEY)].ar+" — تغيير الدولة","Country: "+packs[get(KEY)].en+" — change country");button.onclick=()=>{clear();location.assign(ar?"showcase.html":"showcase-en.html");};nav.appendChild(button);app.before(nav);
}
function choose(message){
 app.innerHTML='<main style="max-width:480px;margin:8vh auto;padding:24px"><section class="stageCard" style="padding:24px;border-radius:18px"><img src="assets/lexlearn-logo.svg" alt="LexLearn" width="60" height="60"><h1>'+tr("اختر الدولة","Choose your country")+'</h1><p>'+tr("رجاء اختيار الدولة لتجربة الديمو الخاص بها","Please select a country to try its demo.")+'</p><form id="lexCountryForm" novalidate><label for="lexCountrySelect">'+tr("الدولة","Country")+'</label><select id="lexCountrySelect" required style="display:block;width:100%;padding:12px;margin:10px 0;font:inherit;color:inherit;background:var(--card,transparent);border:1px solid currentColor;border-radius:10px"><option value="">'+tr("اختر الدولة","Select a country")+'</option><option value="qa">'+packs.qa[lang]+'</option><option value="kw">'+packs.kw[lang]+'</option></select><p id="lexCountryMessage" role="alert" aria-live="polite" style="min-height:1.5em"></p><button type="submit" class="btn primary" style="width:100%">'+tr("ابدأ الديمو","Start demo")+'</button></form><p><a href="'+(ar?"index.html":"index-en.html")+'">'+tr("العودة للرئيسية","Back to home")+'</a></p></section></main>';
 const msg=doc.getElementById("lexCountryMessage"),select=doc.getElementById("lexCountrySelect");
 msg.textContent=message||"";
 const requested=new URLSearchParams(location.search).get("country");
 if(requested&&decision(requested,false,false)==="allowed")select.value=requested;
 select.addEventListener("change",()=>{msg.textContent="";});
 doc.getElementById("lexCountryForm").addEventListener("submit",e=>{
  e.preventDefault();const country=select.value;const state=decision(country,false,false);
  if(state==="required"){msg.textContent=tr("رجاء اختيار الدولة لتجربة الديمو الخاص بها","Please select a country to try its demo.");select.focus();return;}
  if(state!=="allowed"){if(get(KEY)!==country)clear();msg.textContent=tr("الديمو الخاص بهذه الدولة قيد المراجعة ولم يُتح بعد.","This country's demo is under review and is not available yet.");return;}
  if(get(KEY)!==country)clear();
  if(!store(KEY,country)){msg.textContent=tr("تعذر حفظ اختيار الدولة. اسمح بالتخزين المؤقت وأعد المحاولة.","Country selection could not be saved. Enable session storage and retry.");return;}
  select.disabled=true;doc.querySelector("#lexCountryForm button").disabled=true;changeControl();load();
 });
}
if(!app)return;
if(preview){
 const country=get(KEY);
 const proof=validProof(country,parse(GUIDE),parse("lexlearn-demo-v3-"+lang),lang);
 const requested=new URLSearchParams(location.search).get("country");
 if(decision(country,true,proof)==="allowed"&&(!requested||requested===country)){changeControl();load();}
 else {try{sessionStorage.setItem("lexlearn-demo-gate-notice-v1",country? "diagnostic_required":"required");}catch(_){} location.replace(ar?"showcase.html":"showcase-en.html");}
}else{
 const n=get("lexlearn-demo-gate-notice-v1");try{sessionStorage.removeItem("lexlearn-demo-gate-notice-v1");}catch(_){}
 choose(n==="diagnostic_required"?tr("اختر الدولة وأكمل التشخيص والتدريب المخصص أولًا.","Select a country and complete diagnosis and guided practice first."):n==="required"?tr("رجاء اختيار الدولة لتجربة الديمو الخاص بها","Please select a country to try its demo."):"");
}
})(typeof window!=="undefined"?window:null);
