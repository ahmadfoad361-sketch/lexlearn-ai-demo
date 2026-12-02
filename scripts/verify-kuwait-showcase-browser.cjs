const assert=require('node:assert/strict'),{chromium}=require('playwright');
const BASE=process.env.SHOWCASE_QA_URL||'http://127.0.0.1:8765';
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox']});
 const results=[];
 try{for(const lang of ['ar','en'])for(const width of [390,1440]){
  const context=await browser.newContext({viewport:{width,height:900}}),outside=[];
  await context.route('**/*',r=>{if(new URL(r.request().url()).origin===new URL(BASE).origin)return r.continue();outside.push(r.request().url());return r.abort();});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const entry=lang==='ar'?'showcase.html':'showcase-en.html';
  await page.goto(BASE+'/'+entry,{waitUntil:'domcontentloaded'});
  await page.locator('#lexCountrySelect').selectOption('kw');await page.locator('#lexCountryForm button').click();
  await page.locator('#kwStart').waitFor();
  assert.equal(await page.locator('#startDemo').count(),0,'Kuwait never loads the Qatar demo');
  assert.ok(!(await page.locator('body').innerText()).includes(lang==='ar'?'المادة 39':'Article 39'));
  await page.locator('#kwStart').click();await page.locator('#kwBegin').click();
  const correct=[1,0,2,1,2,0];for(const a of correct)await page.locator('[data-kw-option="'+((a+1)%3)+'"]').click();
  await page.locator('#kwFree').fill('<script>untrusted</script> My reasoning about a mandatory legal rule.');
  // The draft belongs to this country and tab, and survives an ordinary reload.
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('#lexCountrySelect').selectOption('kw');await page.locator('#lexCountryForm button').click();
  assert.equal(await page.locator('#kwFree').inputValue(),'<script>untrusted</script> My reasoning about a mandatory legal rule.');
  await page.locator('#kwResult').click();
  assert.deepEqual(await page.locator('.skillCard strong').allTextContents(),['0%','0%'],'real zero in choice questions is retained');
  assert.equal(await page.locator('#kwDemoContent script').count(),0,'written answer must stay escaped');
  await page.locator('details summary').click();assert.equal(await page.locator('details .feedback').count(),6);
  await page.locator('#kwPractice').click();
  for(let i=0;i<4;i++){
   assert.equal(await page.locator('#kwPracticeAnswer').inputValue(),'');
   await page.locator('#kwCompare').click();assert.equal(await page.locator('#kwNext').count(),0,'model requires an attempted answer');
   await page.locator('#kwPracticeAnswer').fill('A rule addresses qualifying characteristics; its sanction needs the relevant legal provision.');
   await page.locator('#kwCompare').click();await page.locator('#kwNext').click();
  }
  assert.ok((await page.locator('#kwDemoContent').innerText()).includes(lang==='ar'?'أكملت المهام الأربع':'You completed four activities'));
  const register=page.locator('a[href*="student-register"]').first();assert.ok((await register.getAttribute('href')).endsWith('?country=kw'));
  await page.locator('#lexChangeCountry').click();
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('lexlearn-kuwait-demo-v1-'+document.documentElement.lang)),null);
  await page.locator('#lexCountrySelect').selectOption('qa');await page.locator('#lexCountryForm button').click();
  await page.locator('#startDemo').waitFor();assert.equal(await page.locator('#kwStart').count(),0);
  await page.goto(BASE+'/'+(lang==='ar'?'student-register.html':'student-register-en.html')+'?country=kw',{waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('#country').inputValue(),'kw');
  await page.locator('#university').focus();assert.ok((await page.locator('.academicOptions:not([hidden])').innerText()).includes('Kuwait University'));
  assert.deepEqual(errors,[]);results.push({lang,width,choiceZero:true,activities:4,draftRestored:true,countryReset:true,registrationCountry:true});await context.close();
 }
 console.log('PASS Kuwait public demo, with all external requests blocked: '+JSON.stringify(results));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
