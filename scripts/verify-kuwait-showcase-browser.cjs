const assert=require('node:assert/strict'),{chromium}=require('playwright');
const BASE=process.env.SHOWCASE_QA_URL||'http://127.0.0.1:8765';
// Compare the real rendered components. Content, answer keys and legal references may differ;
// both countries must use the same controller, hierarchy, navigation and visual rules.
async function appearance(page,selectors){
 return page.evaluate(list=>Object.fromEntries(list.map(selector=>{
  const e=document.querySelector(selector);if(!e)throw Error('Missing shared component '+selector);
  const s=getComputedStyle(e);return [selector,{tag:e.tagName,classes:e.className,font:s.fontFamily,size:s.fontSize,weight:s.fontWeight,color:s.color,background:s.backgroundColor,border:s.borderColor,radius:s.borderRadius,padding:s.padding,display:s.display,direction:s.direction,width:Math.round(e.getBoundingClientRect().width)}];
 })),selectors);
}
function answerParts(country,lang){return country==='qa'?(lang==='ar'?['تبدأ شخصية الإنسان بتمام ولادته حيًا.','تنتهي الشخصية القانونية بموته.','الحمل المستكن أهل لثبوت الحقوق التي لا يحتاج سببها إلى قبول، بشرط تمام ولادته حيًا.']:['Human legal personality begins with complete live birth.','Legal personality ends at death.','The unborn child can acquire rights whose causes require no acceptance, provided complete live birth occurs.']):(lang==='ar'?['قاعدة آمرة لا يجوز الاتفاق على خلافها.','رضا الطرفين لا يكفي لمخالفة القاعدة الآمرة.','لا نحدد نوع الجزاء من المعطيات وحدها؛ يلزم النص المنطبق.']:['A mandatory rule cannot be overridden by agreement.','Mutual consent is insufficient to override a mandatory rule.','The type of sanction needs the applicable provision; do not invent a penalty.']);}
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox']});
 const checks=[];
 try{for(const lang of ['ar','en'])for(const width of [390,1440])for(const theme of ['light','dark']){
  const comparable={};
  for(const country of ['qa','kw']){
   const ctx=await browser.newContext({viewport:{width,height:900}}),external=[];
   await ctx.route('**/*',r=>{if(new URL(r.request().url()).origin===new URL(BASE).origin)return r.continue();external.push(r.request().url());return r.abort();});
   const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   const entry=lang==='ar'?'showcase.html':'showcase-en.html';
   await page.goto(BASE+'/'+entry,{waitUntil:'domcontentloaded'});
   await page.locator('#lexCountrySelect').selectOption(country);await page.locator('#lexCountryForm button').click();
   await page.locator('#startDemo').waitFor();
   if(await page.locator('html').getAttribute('data-learner-theme')!==theme)await page.locator('#learnerThemeToggle').click();
   const shots={intro:await appearance(page,['.demoShell','.demoTopIn','.demoBrand','.demoLangGroup','.demoBack','.demoIntro .stageCard','#startDemo','#demoFilm'])};
   assert.equal(await page.locator('.demoLang').count(),2,'both country demos have the language control');
   assert.equal(await page.locator('#kwStart').count(),0,'no independent Kuwait renderer');
   await page.locator('#startDemo').click();
   shots.study=await appearance(page,['.stageProgressText','.progress','.stageCard','.legalStudy','.legalStudyArticle','#beginLegalQuestions']);
   assert.ok((await page.locator('.legalStudy').innerText()).includes(country==='qa'?(lang==='ar'?'القطري':'Qatar'):(lang==='ar'?'أصول القانون 104':'Introduction to Law 104')));
   await page.locator('#beginLegalQuestions').click();
   shots.question=await appearance(page,['.demoTopIn','.demoLangGroup','.stageProgressText','.progress','.stageCard','.choices','.choice']);
   assert.equal(await page.locator('.choice').count(),3);assert.equal(await page.locator('.stageProgressText').count(),1);
   const correct=country==='qa'?[0,0,0,0,0,0]:[1,0,2,1,2,0];
   for(const a of correct)await page.locator('[data-o="'+a+'"]').click();
   shots.written=await appearance(page,['.stageCard','.stageProgressText','#freeText','#freeTextPart2','#freeTextPart3','#seeResult']);
   const parts=answerParts(country,lang);
   for(let i=0;i<3;i++)await page.locator('#freeText'+(i?'Part'+(i+1):'')).fill(parts[i]);
   if(country==='kw'){
    await page.reload({waitUntil:'domcontentloaded'});await page.locator('#lexCountrySelect').selectOption('kw');await page.locator('#lexCountryForm button').click();
    await page.getByRole('button',{name:lang==='ar'?'استكمال المحاولة المحفوظة في هذا التبويب':'Resume the attempt saved in this tab',exact:true}).click();
    for(let i=0;i<3;i++)assert.equal(await page.locator('#freeText'+(i?'Part'+(i+1):'')).inputValue(),parts[i]);
   }
   await page.evaluate(()=>{window.__demoCalls=[];window.LEX_CLOUD={isConfigured:()=>true,db:()=>({auth:{getSession:async()=>({data:{session:{user:{id:'synthetic-browser-only'}}}})},functions:{invoke:async(name,request)=>{window.__demoCalls.push({name,body:request.body});return {data:{received:true,submission_id:'synthetic-no-server-write',choice_indicators:{understanding:100}}};}}})};});
   await page.locator('#seeResult').click();await page.locator('.resultInfographic').waitFor();
   shots.result=await appearance(page,['.demoTopIn','.stageProgressText','.stageCard','.resultInfographic','.skillCard','.skillTrack','.resultExplanation','.deliveryState','.demoActions','#previewDemo']);
   assert.equal(await page.locator('.skillCard').count(),2);
   if(country==='kw'){
    assert.equal(await page.evaluate(()=>window.__demoCalls.length),0,'Kuwait never calls the Qatar grading endpoint');
    assert.ok(!(await page.locator('body').innerText()).match(/المادة\s*39|Article\s*39/));
    assert.ok((await page.locator('.deliveryState').innerText()).includes(lang==='ar'?'التبويب':'tab'));
   }
   await page.locator('#previewDemo').click();
   shots.practiceIntro=await appearance(page,['.stageCard','.learningCycle','.cyclePath','#cycleStart']);
   await page.locator('#cycleStart').click();
   assert.equal(await page.locator('#cycleAnswer').count(),1,'balanced practice begins with the same free-response component');
   shots.practice=await appearance(page,['.stageCard','.cycleProgress','.cycleMeter','.cycleLead','#cycleAnswer','#cycleCompare']);
   for(let i=0;i<4;i++){
    if(await page.locator('#cycleAnswer').count()){
     assert.equal(await page.locator('#cycleAnswer').inputValue(),'');
     await page.locator('#cycleCompare').click();assert.equal(await page.locator('#cycleNext').count(),0,'try before viewing the reference');
     await page.locator('#cycleAnswer').fill(parts.join(' '));await page.locator('#cycleCompare').click();
    }else await page.locator('[data-cycle-choice="0"]').click();
    await page.locator('#cycleNext').click();
   }
   shots.completed=await appearance(page,['.stageCard','.learningCycle','.cycleSummary','#cycleFirstStage','#cycleAgain','#cycleBack']);
   assert.equal(await page.locator('.cycleSummary b').first().innerText(),'4');
   if(country==='kw')assert.ok((await page.locator('#cycleFirstStage').getAttribute('href')).endsWith('?country=kw'));
   assert.equal(await page.locator('#programLogout').count(),0,'visitor rendering never inherits a student account');
   await page.locator('#lexChangeCountry').click();
   if(country==='kw')assert.equal(await page.evaluate(()=>sessionStorage.getItem('lexlearn-kuwait-demo-v2-'+document.documentElement.lang)),null);
   assert.deepEqual(errors,[]);
   comparable[country]=shots;await ctx.close();
  }
  for(const stage of Object.keys(comparable.qa))assert.deepEqual(comparable.kw[stage],comparable.qa[stage],lang+' '+width+' '+theme+' '+stage+' must share visual rules');
  checks.push({lang,width,theme,identicalStages:Object.keys(comparable.qa),separateScientificContent:true});
 }
 console.log('PASS shared Qatar/Kuwait demo appearance and complete journeys: '+JSON.stringify(checks));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
