"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
const BASE=process.env.SHOWCASE_QA_URL||"http://127.0.0.1:8765";
const pages=["showcase.html","showcase-en.html","showcase-level1.html","showcase-level1-en.html","program.html","program-en.html","student.html","student-en.html","student-path.html","student-practice.html","diagnostic.html","scoped-student.html"];
async function snapshot(page,selector){
 return page.evaluate(sel=>Array.from(document.querySelectorAll(sel)).filter(e=>e.getClientRects().length).map(e=>{
  const s=getComputedStyle(e),p=getComputedStyle(e,"::before");
  const props=["fontFamily","fontSize","fontWeight","fontStyle","lineHeight","letterSpacing","wordSpacing"];
  return {tag:e.tagName,cls:typeof e.className==="string"?e.className:"",type:props.map(k=>s[k]),before:p.content!=="none"&&p.content!=="normal"?props.map(k=>p[k]):null};
 }),selector);
}
async function compare(page,label,selector){
 const before=await snapshot(page,selector);assert.ok(before.length,label+" no visible elements");
 const a=await page.locator("html").getAttribute("data-learner-theme");
 await page.locator("#learnerThemeToggle").click();
 assert.notEqual(await page.locator("html").getAttribute("data-learner-theme"),a,label+" theme not switched");
 const after=await snapshot(page,selector);
 assert.deepEqual(after,before,label+" typography changed");
 await page.locator("#learnerThemeToggle").click();
}
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:["--no-sandbox"]});
 try{
  for(const [lang,country] of [["ar","kw"],["ar","qa"],["en","kw"],["en","qa"]]){
   const context=await browser.newContext({viewport:{width:390,height:844},locale:lang==="ar"?"ar-EG":"en-US"});
   await context.route("**/*",route=>new URL(route.request().url()).origin===new URL(BASE).origin?route.continue():route.abort("blockedbyclient"));
   const page=await context.newPage(),label=lang+"/"+country;
   await page.goto(BASE+(lang==="ar"?"/showcase.html":"/showcase-en.html"),{waitUntil:"domcontentloaded"});
   const font=lang==="ar"?"IBM Plex Sans Arabic":"Inter";
   assert.ok((await page.locator("body").evaluate(e=>getComputedStyle(e).fontFamily)).includes(font),label+" base font");
   assert.ok(await page.locator('link[href*="IBM+Plex+Sans+Arabic"]').count(),label+" explicit font request");
   await page.locator("#lexCountrySelect").selectOption(country);
   await page.locator("#lexCountryForm button").click();
   await page.locator("#startDemo").waitFor({timeout:15000});
   await page.locator("#startDemo").click();
   await compare(page,label+" legal reading",".stageCard :is(h1,h2,h3,p,blockquote,figcaption,strong,a,button,textarea,label)");
   await page.locator("#beginLegalQuestions").click();
   await compare(page,label+" question",".stageCard :is(h1,h2,h3,p,button,textarea,label)");
   for(let i=0;i<6;i++)await page.locator('[data-o="1"]').first().click();
   await page.locator("#freeText").waitFor();
   await compare(page,label+" free response",".stageCard :is(h1,h2,h3,p,button,textarea,label)");
   console.log("PASS "+label+" mobile: reading, choice, free-answer typography identical light/dark");
   await context.close();
  }
  for(const p of pages){
   const fs=require("node:fs"),html=fs.readFileSync("dist-site/"+p,"utf8");
   assert.ok(html.includes("learner-typography.css")&&html.includes("IBM+Plex+Sans+Arabic")&&html.includes("family=Inter"),p+" typography contract");
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
