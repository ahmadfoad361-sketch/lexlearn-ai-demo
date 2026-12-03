const {chromium}=require("playwright"),assert=require("node:assert/strict");
const base="http://127.0.0.1:8765";
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined,args:["--no-sandbox"]});
 try {
  for(const width of [1280,820,390]){
   const context=await browser.newContext({viewport:{width,height:900},locale:"en-US"});
   const page=await context.newPage();const requests=[],errors=[];let configs=0;
   page.on("pageerror",e=>errors.push(String(e)));
   await page.addInitScript(()=>{
    const widgets=new Map();let n=0;
    window.turnstile={render:(el,o)=>{const id=++n;widgets.set(id,o);setTimeout(()=>o.callback("synthetic-test-token"),10);return id;},reset:id=>{const o=widgets.get(id);if(o)setTimeout(()=>o.callback("synthetic-test-token"),10);}};
    class SpeechTest {start(){setTimeout(()=>{this.onresult?.({results:[[{transcript:"Synthetic voice question"}]]});this.onend?.();},10);}stop(){this.onend?.();}abort(){this.onend?.();}}
    window.SpeechRecognition=SpeechTest;window.webkitSpeechRecognition=SpeechTest;
   });
   await page.route("**/functions/v1/lexlearn-conference-ambassador",async route=>{
    const req=route.request(),headers={"access-control-allow-origin":"*","access-control-allow-headers":"content-type","access-control-allow-methods":"GET, POST, OPTIONS"};
    if(req.method()==="OPTIONS")return route.fulfill({status:200,headers,body:""});
    if(req.method()==="GET"){configs++;return route.fulfill({status:200,headers,json:{enabled:true,siteKey:"synthetic-test-key"}});}
    const b=req.postDataJSON();requests.push(b);
    return route.fulfill({status:b.question==="synthetic limit"?429:200,headers,json:b.question==="synthetic limit"?{error:"limit"}:{answer:b.question.includes("Summarise")?"Synthetic non-binding discussion brief.":b.role+" synthetic reply",briefReady:b.question.includes("Summarise"),negotiation:b.intent==="negotiation"}});
   });
   await page.route("**/functions/v1/conference-lead",route=>route.fulfill({status:200,headers:{"access-control-allow-origin":"*"},json:{enabled:false}}));
   await page.route("**/functions/v1/site-activity",route=>route.fulfill({status:200,headers:{"access-control-allow-origin":"*"},json:{ok:true}}));
   await page.goto(base+"/conference.html?lang=en#paths",{waitUntil:"domcontentloaded"});
   await page.locator("#ambassador-student").waitFor({state:"attached"});
   assert.equal(await page.locator("#paths .path").count(),3);
   assert.equal(await page.locator(".amb-panel").count(),3);
   assert.equal(await page.locator("#paths .amb-panel").count(),0);
   const roles=["student","university","investor"];
   for(let i=0;i<roles.length;i++){
    const role=roles[i],p=page.locator("#ambassador-"+role);
    const section=page.locator("#"+({student:"demo",university:"pilot",investor:"vision"}[role]));const entry=section.locator(".visual-scene .scene-actions .amb-scene-link");assert.equal(await entry.count(),1);assert.equal(await entry.getAttribute("href"),"#ambassador-"+role);assert.match(await entry.innerText(),/AI Ambassador/);assert.equal(await entry.evaluate(el=>!!el.previousElementSibling?.matches("a.button")),true);await entry.click();assert.equal(await page.evaluate(()=>document.activeElement.id),"ambassador-"+role);assert.equal(await p.locator(".amb-approval").isVisible(),false);assert.equal(await p.locator(".amb-privacy").count(),0);assert.ok((await p.locator(".amb-note").innerText()).length<120);assert.equal(await p.locator(".amb-privacy-link").getAttribute("href"),"privacy-en.html#ambassador-privacy");
    await page.locator("#paths .path").nth(i).click();
    await page.locator("#visitorScene[open] .amb-modal-link").waitFor();
    assert.equal(await page.locator("#visitorScene .amb-modal-link").getAttribute("href"),"#ambassador-"+role);
    await page.locator("#visitorScene .amb-modal-link").click();
    assert.equal(await page.locator("#visitorScene[open]").count(),0);
    await p.locator(".amb-question").first().click();
    assert.equal(await p.locator(".amb-reply").count(),1);
    assert.equal(requests.length,i);assert.equal(await p.locator("textarea").isVisible(),false);if(i===0)assert.equal(configs,0);
    await p.getByRole("button",{name:"Continue with the AI Ambassador"}).click();assert.equal(await p.locator("select.amb-role-choice").isVisible(),false);assert.equal(await p.locator("textarea").isVisible(),true);assert.equal(await p.getByRole("button",{name:"Prepare a discussion brief"}).isVisible(),false);
    await p.locator("textarea").fill("Synthetic question "+role);
    await p.locator("button[type=submit]").click({timeout:15000});
    await p.getByText(role+" synthetic reply",{exact:true}).waitFor();
    assert.equal(requests.at(-1).role,role);
    assert.equal(requests.at(-1).lang,"en");assert.equal(requests.at(-1).visitorType,"unknown");assert.equal(requests.at(-1).intent,"inquiry");assert.match(requests.at(-1).conversationId,/^[0-9a-f-]{36}$/);assert.equal(requests.at(-1).conversationId,requests[0].conversationId);assert.equal(requests.at(-1).history.length,2);
    assert.equal(await p.getByRole("link",{name:"Request executive review"}).isVisible(),false);await p.locator("textarea").fill("Preserved draft");await p.getByRole("button",{name:"Close conversation",exact:true}).click();assert.equal(await p.locator("textarea").isVisible(),false);await p.getByRole("button",{name:"Continue with the AI Ambassador"}).click();assert.equal(await p.locator("textarea").inputValue(),"Preserved draft");await p.getByRole("button",{name:"Close conversation",exact:true}).click();await entry.click();assert.equal(await p.locator("textarea").isVisible(),true);assert.equal(await p.locator("textarea").inputValue(),"Preserved draft");await p.locator("textarea").fill("");
   }
   const investor=page.locator("#ambassador-investor");
   await investor.getByRole("button",{name:"Discuss a proposal or negotiate"}).click();assert.equal(await investor.locator("select.amb-role-choice").isVisible(),true);assert.equal(await investor.locator("textarea").isVisible(),false);await investor.getByRole("button",{name:"Continue with the AI Ambassador"}).click();assert.equal(await investor.locator("textarea").isVisible(),true);assert.equal(await investor.locator("select.amb-role-choice").isVisible(),false);await investor.getByRole("button",{name:"Discuss a proposal or negotiate"}).click();await investor.getByRole("button",{name:"Back",exact:true}).click();assert.equal(await investor.locator("textarea").isVisible(),true);await investor.getByRole("button",{name:"Discuss a proposal or negotiate"}).click();await investor.locator("select.amb-role-choice").selectOption("incubator");await investor.getByRole("button",{name:"Continue",exact:true}).click();assert.equal(await investor.locator("select.amb-role-choice").isVisible(),false);assert.equal(await investor.locator(".amb-approval").isVisible(),false);const inquiryButton=investor.getByRole("button",{name:"Continue with the AI Ambassador"}),negotiationButton=investor.getByRole("button",{name:"Discuss a proposal or negotiate"});assert.equal(await inquiryButton.isVisible(),true);assert.equal(await negotiationButton.isVisible(),true);assert.equal(await negotiationButton.getAttribute("aria-pressed"),"true");await inquiryButton.click();assert.equal(await inquiryButton.getAttribute("aria-pressed"),"true");assert.equal(await investor.locator("textarea").isVisible(),true);assert.equal(await investor.getByRole("button",{name:"Prepare a discussion brief"}).isVisible(),false);await investor.locator("textarea").fill("A general follow-up question");await investor.locator("button[type=submit]").click({timeout:15000});await page.waitForFunction(()=>document.querySelectorAll("#ambassador-investor .amb-reply").length>=3);assert.equal(requests.at(-1).intent,"inquiry");assert.equal(requests.at(-1).visitorType,"incubator");await negotiationButton.click();assert.equal(await negotiationButton.getAttribute("aria-pressed"),"true");assert.equal(await investor.locator("select.amb-role-choice").isVisible(),false);await investor.getByRole("link",{name:"Request executive review"}).click();assert.equal(await page.locator("#leadRole").inputValue(),"investor");await investor.getByRole("button",{name:"Prepare a discussion brief"}).click();
   await investor.locator("button[type=submit]").click({timeout:15000});
   await investor.getByText("Synthetic non-binding discussion brief.",{exact:true}).waitFor();
   const share=investor.getByRole("link",{name:"Open email draft for executive approval"});
   assert.equal(await investor.locator(".amb-approval").isVisible(),true);assert.match(await share.getAttribute("href"),/^mailto:info@lexlearnsmart\.com\?/);
   assert.ok((await share.getAttribute("href")).includes("Synthetic%20non-binding"));assert.equal(requests.at(-1).intent,"negotiation");assert.equal(requests.at(-1).visitorType,"incubator");assert.equal(requests.at(-1).conversationId,requests[0].conversationId);
   await investor.getByRole("button",{name:"Dictate",exact:true}).click();
   await page.waitForFunction(()=>document.querySelector("#ambassador-investor textarea").value.includes("Synthetic voice question"));
   await investor.locator("textarea").fill("synthetic limit");
   await investor.locator("button[type=submit]").click({timeout:15000});
   await investor.getByText("Live conversation is temporarily unavailable. Please use quick answers or contact us.",{exact:true}).waitFor();
   assert.ok(!(await investor.locator(".amb-status").innerText()).match(/\d/));
   await investor.getByRole("button",{name:"New conversation"}).click();
   assert.equal(await investor.locator(".amb-message").count(),0);
   assert.equal(await investor.getByRole("link",{name:"Open email draft for executive approval"}).count(),0);
   await page.locator("#langAR").click();
   await investor.getByText("السفير الذكي لـ LexLearn",{exact:true}).waitFor();
   assert.match(await page.locator("#vision .amb-scene-link").innerText(),/السفير الذكي.*استثمار/);assert.equal(await investor.locator(".amb-approval").isVisible(),false);assert.equal(await investor.locator(".amb-privacy").count(),0);assert.ok((await investor.locator(".amb-note").innerText()).length<120);assert.equal(await investor.locator(".amb-privacy-link").getAttribute("href"),"privacy.html#ambassador-privacy");
   await investor.locator(".amb-question").first().click();
   assert.match(await investor.locator(".amb-reply").innerText(),/مهارة/);await investor.getByRole("button",{name:"متابعة الحوار مع السفير الذكي"}).click();assert.equal(await investor.locator("textarea").isVisible(),true);assert.equal(await investor.locator("select.amb-role-choice").isVisible(),false);await investor.locator("textarea").fill("أنا مستثمر وأرغب في الاستثمار");await investor.locator("button[type=submit]").click({timeout:15000});await investor.getByText("investor synthetic reply",{exact:true}).waitFor();assert.equal(requests.at(-1).visitorType,"investor");assert.equal(requests.at(-1).intent,"negotiation");assert.equal(await investor.locator("select.amb-role-choice").isVisible(),false);const arInquiry=investor.getByRole("button",{name:"متابعة الحوار مع السفير الذكي"}),arNegotiation=investor.getByRole("button",{name:"مناقشة عرض أو بدء تفاوض"});assert.equal(await arInquiry.isVisible(),true);assert.equal(await arNegotiation.isVisible(),true);await arInquiry.click();assert.equal(await arInquiry.getAttribute("aria-pressed"),"true");assert.equal(await investor.locator("textarea").isVisible(),true);assert.equal(await investor.locator("select.amb-role-choice").isVisible(),false);await investor.locator("textarea").fill("ما أساس المشروع العلمي؟");await investor.locator("button[type=submit]").click({timeout:15000});await page.waitForFunction(()=>document.querySelectorAll("#ambassador-investor .amb-reply").length>=3);assert.equal(requests.at(-1).intent,"inquiry");await arNegotiation.click();assert.equal(await arNegotiation.getAttribute("aria-pressed"),"true");assert.equal(await investor.locator("select.amb-role-choice").isVisible(),false);await investor.getByRole("button",{name:"إغلاق الحوار"}).click();assert.equal(await investor.locator("textarea").isVisible(),false);await arNegotiation.click();assert.equal(await investor.locator("textarea").isVisible(),true);assert.equal(await investor.locator("select.amb-role-choice").isVisible(),false);await investor.locator("textarea").fill("متابعة العرض");await investor.locator("button[type=submit]").click({timeout:15000});await page.waitForFunction(()=>document.querySelectorAll("#ambassador-investor .amb-reply").length>=4);assert.equal(requests.at(-1).intent,"negotiation");assert.equal(requests.at(-1).visitorType,"investor");
   await page.evaluate(()=>document.documentElement.setAttribute("data-theme","dark"));
   assert.equal(await page.locator("#ambassador-investor").evaluate(el=>el.scrollWidth<=el.clientWidth+2),true);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+3),true);
   assert.deepEqual(errors,[]);
   await context.close();
   console.log("PASS conference cards, Arabic/English, quick answers, contextual chat, handoff, reviewed brief, mocked voice, concealed limit, layout width",width);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});