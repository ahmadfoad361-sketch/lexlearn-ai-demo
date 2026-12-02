"use strict";
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const BASE=process.env.SHOWCASE_QA_URL||'http://127.0.0.1:8765';
const geometry=['display','position','box-sizing','width','height','min-width','max-width','min-height','max-height','margin-top','margin-right','margin-bottom','margin-left','padding-top','padding-right','padding-bottom','padding-left','border-top-width','border-right-width','border-bottom-width','border-left-width','border-top-style','border-right-style','border-bottom-style','border-left-style','border-top-left-radius','border-top-right-radius','border-bottom-left-radius','border-bottom-right-radius','font-family','font-size','font-weight','font-style','line-height','letter-spacing','word-spacing','text-align','gap','flex-direction','align-items','justify-content','grid-template-columns'];
async function snapshot(page){return page.evaluate(props=>{
 const read=(e,pseudo)=>{const s=getComputedStyle(e,pseudo);return Object.fromEntries(props.map(p=>[p,s.getPropertyValue(p)]));};
 return [...document.querySelectorAll('#showcaseApp *')].filter(e=>e.getClientRects().length).map((e,i)=>{
  const pseudo={};for(const p of ['::before','::after']){const s=getComputedStyle(e,p);if(!['none','normal'].includes(s.content)&&s.display!=='none')pseudo[p]={content:s.content,...read(e,p)};}
  return {element:e.id||e.tagName+'.'+e.className,index:i,layout:read(e),pseudo,value:e.matches('textarea,input,select')?e.value:null};
 });
},geometry);}
const geometryFailures=[];
async function assertQuestionBadge(page,label){
 const question=page.locator('.stageCard:has(.choices)>h2,.stageCard:has(textarea)>h2');
 if(!await question.count())return;
 const colors=await question.evaluate(e=>({question:getComputedStyle(e).backgroundColor,badge:getComputedStyle(e,'::before').backgroundColor}));
 assert.notEqual(colors.badge,'rgba(0, 0, 0, 0)',label+' question label must keep a visible capsule');
 assert.notEqual(colors.badge,colors.question,label+' question label must remain visually separate');
}
async function compare(page,label){
 await page.locator('#learnerThemeToggle').focus();await page.mouse.move(0,0);
 assert.equal(await page.locator('html').getAttribute('data-learner-theme'),'light');
 await assertQuestionBadge(page,label+'/light');
 const light=await snapshot(page),lightColor=await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor);
 await page.locator('#learnerThemeToggle').click();
 assert.equal(await page.locator('html').getAttribute('data-learner-theme'),'dark');
 await assertQuestionBadge(page,label+'/dark');
 const dark=await snapshot(page),darkColor=await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor);
 assert.notEqual(darkColor,lightColor,label+' palette must still switch');
 const differences=[];
 for(let i=0;i<Math.max(light.length,dark.length);i++){
  const l=light[i],d=dark[i];if(!l||!d||l.element!==d.element){differences.push({index:i,structure:[l?.element,d?.element]});continue;}
  for(const p of geometry)if(l.layout[p]!==d.layout[p])differences.push({element:l.element,property:p,light:l.layout[p],dark:d.layout[p]});
  if(JSON.stringify(l.pseudo)!==JSON.stringify(d.pseudo))differences.push({element:l.element,pseudo:[l.pseudo,d.pseudo]});
  assert.equal(l.value,d.value,label+' theme switching must preserve the answer');
 }
 if(differences.length){geometryFailures.push({label,differences});console.log('LAYOUT_DIFF '+label+' '+JSON.stringify(differences.slice(0,12)));}
 await page.locator('#learnerThemeToggle').click();
 if(!differences.length)console.log('PASS '+label+': color changes, all visible component dimensions and answer values stay fixed');
}
function answerParts(country,lang){return country==='qa'?(lang==='ar'?['تبدأ شخصية الإنسان بتمام ولادته حيًا.','تنتهي الشخصية القانونية بموته.','الحمل المستكن أهل لثبوت الحقوق التي لا يحتاج سببها إلى قبول، بشرط تمام ولادته حيًا.']:['Human legal personality begins with complete live birth.','Legal personality ends at death.','The unborn child can acquire rights whose causes require no acceptance, provided complete live birth occurs.']):(lang==='ar'?['قاعدة آمرة لا يجوز الاتفاق على خلافها.','رضا الطرفين لا يكفي لمخالفة القاعدة الآمرة.','لا نحدد نوع الجزاء من المعطيات وحدها؛ يلزم النص المنطبق.']:['A mandatory rule cannot be overridden by agreement.','Mutual consent is insufficient to override a mandatory rule.','The sanction depends on the applicable provision; do not invent a penalty.']);}
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox']});
 let cases=0;
 try{for(const country of ['kw','qa'])for(const lang of ['ar','en'])for(const width of [390,1440]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
  await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(BASE).origin?r.continue():r.abort('blockedbyclient'));
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const label=country+'/'+lang+'/'+width;
  await page.goto(BASE+'/'+(lang==='ar'?'showcase.html':'showcase-en.html'),{waitUntil:'domcontentloaded'});
  await page.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important}'});
  await page.locator('#lexCountrySelect').selectOption(country);await page.locator('#lexCountryForm button').click();await page.locator('#startDemo').waitFor();
  await compare(page,label+'/intro');
  await page.locator('#startDemo').click();await compare(page,label+'/reading');
  await page.locator('#beginLegalQuestions').click();await compare(page,label+'/choice');
  for(const selected of country==='qa'?[0,0,0,0,0,0]:[1,0,2,1,2,0])await page.locator('[data-o="'+selected+'"]').click();
  const parts=answerParts(country,lang);for(let i=0;i<3;i++)await page.locator('#freeText'+(i?'Part'+(i+1):'')).fill(parts[i]);
  await compare(page,label+'/written');
  await page.evaluate(()=>{window.__themeQaCalls=[];window.LEX_CLOUD={isConfigured:()=>true,db:()=>({auth:{getSession:async()=>({data:{session:{user:{id:'isolated-theme-fixture'}}}})},functions:{invoke:async(name)=>{window.__themeQaCalls.push(name);return {data:{received:true,submission_id:'synthetic-no-write',choice_indicators:{understanding:100}}};}}})};});
  await page.locator('#seeResult').click();await page.locator('.resultInfographic').waitFor();await compare(page,label+'/results');
  await page.locator('#editFreeAnswer').click();await compare(page,label+'/revision');await page.locator('#cancelRevisedFree').click();
  await page.locator('#previewDemo').click();await compare(page,label+'/practice-intro');await page.locator('#cycleStart').click();
  for(let i=0;i<4;i++){
   if(i===0)await compare(page,label+'/practice-free');
   if(i===1)await compare(page,label+'/practice-choice');
   if(await page.locator('#cycleAnswer').count()){await page.locator('#cycleAnswer').fill(parts.join(' '));await page.locator('#cycleCompare').click();}
   else await page.locator('[data-cycle-choice="0"]').click();
   if(i===0)await compare(page,label+'/practice-feedback');
   await page.locator('#cycleNext').click();
  }
  await compare(page,label+'/completed');await page.locator('#cycleBack').click();await compare(page,label+'/completed-results');
  assert.deepEqual(errors,[]);assert.equal(await page.evaluate(()=>window.__themeQaCalls.length),country==='kw'?0:1);
  cases++;await context.close();
 }
 assert.equal(geometryFailures.length,0,'Light/dark geometry mismatch; inspect LAYOUT_DIFF records');
 console.log('PASS light/dark geometry and typography parity: '+cases+' journeys, 12 states each, zero external requests or student writes.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
