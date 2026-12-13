"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const {chromium}=require("playwright");
const BASE=process.env.SHOWCASE_QA_URL||"http://127.0.0.1:8765";
const pages=["student-login.html","student-login-en.html","student-register.html","student-register-en.html"];
const expected=["student.html","student-en.html","student-future.html","student-glossary.html","student-path.html","student-practice.html","student-profile.html","student-research-pilot.html","diagnostic.html","scoped-student.html",...pages];
(async()=>{
 const files=fs.readdirSync("dist-site").filter(f=>f.endsWith(".html"));
 for(const f of files)assert.equal(fs.readFileSync("dist-site/"+f,"utf8").includes("student-visual.css"),expected.includes(f),f+" student-only scope");
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:["--no-sandbox"]});
 try {
  for(const width of [390,1280]){
   for(const file of pages){
    const ctx=await browser.newContext({viewport:{width,height:844},colorScheme:"light"});
    await ctx.route("**/*",r=>new URL(r.request().url()).origin===new URL(BASE).origin && ["GET","HEAD"].includes(r.request().method())?r.continue():r.abort());
    const p=await ctx.newPage();await p.goto(BASE+"/"+file,{waitUntil:"domcontentloaded"});
    await p.locator("#learnerThemeToggle").waitFor();
    const reg=file.includes("register"),en=file.includes("-en");
    const primary=p.locator(reg?"#registerBtn":".btn.primary");
    assert.equal(await primary.count(),1,file);
    assert.equal(await primary.evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(138, 31, 57)",file+" primary color");
    const input=p.locator(reg?"#fullName":"#studentPassword");
    await input.fill("synthetic visual fixture");
    if(reg){await p.locator("#country").selectOption("kw");assert.equal(await p.locator("#country").inputValue(),"kw");}
    for(const theme of ["light","dark"]){
     assert.equal(await p.locator("html").getAttribute("data-learner-theme"),theme);
     assert.equal(await p.locator("body").evaluate(el=>getComputedStyle(el).backgroundColor),theme==="dark"?"rgb(17, 29, 49)":"rgb(249, 244, 239)",file+" body palette");
     const font=await p.locator("body").evaluate(el=>getComputedStyle(el).fontFamily);
     assert.ok(font.includes(en?"Inter":"IBM Plex Sans Arabic"),file+" font "+font);
     assert.equal(await input.inputValue(),"synthetic visual fixture");
     if(reg) assert.equal(await p.locator("#country").inputValue(),"kw");
     const scroll=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
     assert.ok(scroll<=1,file+" "+theme+" width="+width+" overflow "+scroll);
     if(process.env.VISUAL_SHOTS)await p.screenshot({path:process.env.VISUAL_SHOTS+"/"+file+"-"+width+"-"+theme+".png"});
     await p.locator("#learnerThemeToggle").click();
    }
    console.log("PASS",file,width,"light/dark, form input persistence, no overflow");
    await ctx.close();
   }
  }

  // Actual Kuwait client code with in-memory synthetic course/answer fixtures;
  // no Auth service, real student record, grading call or database mutation.
  const fakeCloud=`
  window.__fixtureCalls=[];
  const courses=[{course_id:"kw-ku-law-104",country_code:"kw",university:"جامعة الكويت",faculty:"كلية الحقوق",title_ar:"أصول القانون",title_en:"Principles of Law",course_code:"104",academic_year_index:1},{course_id:"kw-fixture-second",country_code:"kw",university:"جامعة الكويت",faculty:"كلية الحقوق",title_ar:"مقرر مستقل",title_en:"Independent course",academic_year_index:2}];
  const profile={id:"synthetic-visual",role:"student",active:true,account_status:"active",country_code:"kw"};
  const q={select:()=>q,eq:()=>q,order:()=>q,limit:()=>q,maybeSingle:async()=>({data:{accepted:true,notice_version:"lexlearn-ai-grading-v1"}})};
  window.LEX_CONFIG={mode:"staging",supabaseUrl:"https://htctvnznmimylwvtwtnv.supabase.co"};
  window.LEX_CLOUD={isConfigured:()=>true,requireStudent:async()=>profile,sessionFailure:()=>false,db:()=>({from:()=>q,rpc:async()=>({data:{status:"completed"}}),functions:{invoke:async(name,{body})=>{
    window.__fixtureCalls.push({name,body});
    if(name==="lexlearn-course-route-preview-v1"){if(!body.course_id)return {data:{status:"course_selection_required",courses}};return {data:{status:"route_identified_requires_lifecycle",courses,course:courses.find(c=>c.course_id===body.course_id)}}}
    if(body.action==="open")return {data:{course:{id:body.course_id,country_code:"kw"},phase:"training",session:2,run_id:"fixture-run-"+body.course_id,tasks:[{slot:1,prompt_ar:"Synthetic question — الكويت",status:"unanswered"}]}};
    throw Error("No fixture writes allowed");
  }}})};
  `;
  for(const width of [390,1280]) for(const lang of ["ar","en"]){
    const ctx=await browser.newContext({viewport:{width,height:844}});
    await ctx.route("**/*",async r=>{const u=new URL(r.request().url());if(u.origin!==new URL(BASE).origin||r.request().method()!=="GET")return r.abort();if(u.pathname==="/assets/cloud-data.js")return r.fulfill({contentType:"application/javascript",body:fakeCloud});return r.continue()});
    const p=await ctx.newPage();
    await p.goto(BASE+"/scoped-student.html?lang="+lang,{waitUntil:"domcontentloaded"});
    const first=p.getByRole("button",{name:lang==="ar"?/أصول القانون/:/Principles of Law/});
    await first.waitFor({timeout:10000});await first.click();
    const input=p.locator("#officialDiagnostic textarea");await input.waitFor({timeout:10000});await input.fill("Synthetic unsent answer");
    const heading=await p.locator("#officialDiagnostic h1").innerText();
    for(const theme of ["light","dark"]){
      assert.equal(await p.locator("html").getAttribute("data-learner-theme"),theme);
      assert.equal(await input.inputValue(),"Synthetic unsent answer");
      assert.equal(await p.locator(".task button").evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(138, 31, 57)");
      assert.equal(await p.locator("#officialDiagnostic h1").innerText(),heading);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"Kuwait no horizontal overflow");
      if(process.env.VISUAL_SHOTS)await p.screenshot({path:process.env.VISUAL_SHOTS+"/kuwait-"+lang+"-"+width+"-"+theme+".png"});
      await p.locator("#learnerThemeToggle").click();
    }
    assert.equal(await p.evaluate(()=>__fixtureCalls.filter(c=>c.body.action==="submit").length),0);
    console.log("PASS Kuwait synthetic course picker and training draft",lang,width);
    await ctx.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
