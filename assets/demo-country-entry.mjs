import {bank,asQuestions,demoScore,demoPlan,countryRoute} from "./demo-country-core.mjs";
const app=document.getElementById("showcaseApp");
const ar=document.documentElement.lang==="ar",lang=ar?"ar":"en",t=(a,b)=>ar?a:b;
const el=(tag,text,cls)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x;};
const btn=(label,fn,secondary=false)=>{const b=el("button",label,"btn "+(secondary?"secondary":"primary"));b.type="button";b.addEventListener("click",fn);return b;};
let country="",answers=[],questionIndex=0,trainingIndex=0,training=[],result=null,locked=false;
function card(title,subtitle){
 app.replaceChildren();
 const shell=el("div",undefined,"demoShell"),wrap=el("main",undefined,"demoWrap"),stage=el("section",undefined,"demoStage"),body=el("div",undefined,"stageCard");
 const brand=el("h1","LexLearn");brand.style.fontSize="1.5rem";
 body.append(brand,el("h2",title));if(subtitle)body.append(el("p",subtitle));
 stage.append(body);wrap.append(stage);shell.append(wrap);app.append(shell);return body;
}
function resetLocal(){answers=[];questionIndex=0;trainingIndex=0;training=[];result=null;}
function resetCountry(){
 // Only explicit switch discards visitor demo drafts. No student storage is touched.
 for(const key of ["lexlearn-demo-v3-ar","lexlearn-demo-v3-en","lexlearn-showcase-first-session-v1","lexlearn-demo-country-v1"]){try{sessionStorage.removeItem(key);}catch(_){}}
 location.reload();
}
function addSwitch(){
 const host=el("div",undefined,"demoCountrySwitch");
 host.style.cssText="max-width:58rem;margin:.75rem auto;padding:0 1rem;display:flex;justify-content:flex-end";
 host.append(btn(t("تغيير الدولة — اختبار جديد","Change country — new test"),resetCountry,true));
 app.before(host);
}
function selection(){
 const c=card(t("اختر الدولة","Choose your country"),t("يبدأ الديمو باختبار خاص بالدولة، ثم تعرض لك أنشطة تدريبية مناسبة.","Start with a country-specific diagnostic, then try targeted practice."));
 const label=el("label",t("الدولة","Country"));label.htmlFor="demoCountrySelect";
 const select=el("select");select.id="demoCountrySelect";select.style.cssText="display:block;width:100%;max-width:32rem;padding:.8rem;margin:.6rem 0 1rem;border:1px solid currentColor;border-radius:10px;font:inherit;color:inherit;background:transparent;";
 for(const [v,l] of [["",t("اختر الدولة","Select country")],["qa",t("قطر","Qatar")],["kw",t("الكويت — معاينة قيد المراجعة","Kuwait — review preview")]]){const o=el("option",l);o.value=v;select.append(o);}
 const go=btn(t("ابدأ الاختبار التجريبي","Begin diagnostic"),()=>start(select.value));go.disabled=true;
 select.addEventListener("change",()=>{go.disabled=!select.value;});
 const privacy=el("p",t("الديمو للزوار، ولا يحتسب درجات جامعية. معاينة الكويت محلية وليست مسارًا أكاديميًا معتمدًا أو اختبارًا للذكاء الاصطناعي.","Visitor demo, not academic marks. The Kuwait preview is local and is not an approved course or AI grading test."));
 privacy.className="demoPrivacy";c.append(label,select,go,privacy);
}
function start(selected){
 if(locked)return;let route;try{route=countryRoute(selected);}catch(_){return;}
 locked=true;country=selected;resetLocal();try{sessionStorage.setItem('lexlearn-demo-country-v1',selected);}catch(_){}addSwitch();
 if(route==="legacy_qatar"){
  const s=document.createElement("script");s.src=ar?"assets/showcase.js?v=20261125.paired1":"assets/showcase-en.js?v=20261125.paired1";
  s.onerror=()=>{const c=card(t("تعذر تحميل اختبار قطر","Qatar diagnostic could not load"));c.append(btn(t("إعادة المحاولة","Retry"),()=>location.reload()));};
  document.body.append(s);return;
 }
 kuwaitStudy();
}
const diagnostic=asQuestions(bank.diagnostic,lang),practice=asQuestions(bank.practice,lang);
function kuwaitStudy(){
 const c=card(t("الكويت · أصول القانون","Kuwait · Introduction to Law"),t("معاينة تجريبية غير معتمدة — اقرأ الفقرة ثم أجب من ذاكرتك. أسئلة أصلية وليست امتحانات الجامعة.","Unapproved preview — read the passage, then answer from memory. Original tasks, not university exam questions."));
 const passage=el("p",bank.study[lang],"legalPaper");passage.style.whiteSpace="pre-wrap";c.append(passage,btn(t("ابدأ الأسئلة الستة","Start six questions"),()=>{resetLocal();renderDiagnostic();}));
}
function renderDiagnostic(){
 const q=diagnostic[questionIndex];
 const c=card(t("الكويت · الاختبار التشخيصي","Kuwait · Diagnostic"),t("السؤال ","Question ")+(questionIndex+1)+"/6");
 c.append(el("h3",q.prompt));
 const choices=el("div",undefined,"choices");let answered=false;
 q.options.forEach((o,i)=>{const b=el("button",o,"choice");b.type="button";b.addEventListener("click",()=>{if(answered)return;answered=true;answers.push(i);questionIndex++;if(questionIndex<diagnostic.length)renderDiagnostic();else renderResult();});choices.append(b);});
 c.append(choices);
}
function renderResult(){
 result=demoScore(diagnostic,answers);
 const c=card(t("نتيجة المحاولة التجريبية","Preview results"),t("مؤشرات أولية من ثلاثة أسئلة لكل مهارة؛ لا تمثل قياسًا معتمدًا لقدرات الطالب.","Preliminary indicators from three questions per skill, not validated ability scores."));
 const metrics=el("div",undefined,"metrics");for(const [k,l] of [["recall",t("الحفظ — تعرف اختياري","Recall — recognition")],["understanding",t("الفهم","Understanding")]]){const m=el("div",undefined,"metric");m.append(el("span",l),el("b",result.scores[k]+"%"));metrics.append(m);}
 const desc=result.weak==="recall"?t("نبدأ بالفهم لدعم الاسترجاع.","Start with understanding to support recall."):result.weak==="understanding"?t("نبدأ بالاسترجاع لدعم الفهم.","Start with recall to support understanding."):t("نتيجتك متقاربة؛ جرّب تدريبًا متوازنًا.","Your indicators are close; try balanced practice.");
 c.append(metrics,el("p",desc),btn(t("جرّب أربع مهام تدريبية","Try four practice tasks"),()=>{training=demoPlan(result.weak,practice);trainingIndex=0;renderTraining();}));
}
function renderTraining(){
 const q=training[trainingIndex],c=card(t("الكويت · التدريب الموجّه","Kuwait · Targeted practice"),t("المهمة ","Task ")+(trainingIndex+1)+"/4");
 c.append(el("h3",q.prompt));const choices=el("div",undefined,"choices");let answered=false;
 q.options.forEach((o,i)=>{const b=el("button",o,"choice");b.type="button";b.addEventListener("click",()=>{if(answered)return;answered=true;for(const x of choices.children)x.disabled=true;const fb=el("p",(i===q.correct?t("صحيح. ","Correct. "):t("راجع الإجابة: ","Review: ")+q.options[q.correct]+". ")+q.feedback);fb.setAttribute("role","status");c.append(fb,btn(t("متابعة","Continue"),()=>{trainingIndex++;if(trainingIndex<training.length)renderTraining();else finish();}));});choices.append(b);});c.append(choices);
}
function finish(){
 const c=card(t("اكتملت المعاينة","Preview complete"),t("هذه أنشطة تجريبية محلية فقط؛ لم تحفظ إجابات أو درجات على الخادم، ولم تُختبر خدمة التصحيح الذكي في هذه المعاينة.","Local sample activities only. No answers or grades were saved to the server, and AI grading was not tested in this preview."));
 c.append(btn(t("اختبار جديد للكويت","New Kuwait diagnostic"),()=>{resetLocal();kuwaitStudy();}),btn(t("تغيير الدولة","Change country"),resetCountry,true));
}
selection();
