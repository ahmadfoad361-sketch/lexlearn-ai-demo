/* No network, secrets or real accounts: verify identity cards and QR payloads. */
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const source=path=>fs.readFileSync(path,"utf8");
const ctx={console,window:{},document:{documentElement:{lang:"ar"}}};ctx.window.window=ctx.window;
ctx.window.qrcode=function(){return{addData(){},make(){},createSvgTag(){return "<svg></svg>";}};};
ctx.window.qrcode.stringToBytesFuncs={"UTF-8":()=>[]};
ctx.window.LEX_ACADEMIC={university:x=>x,faculty:x=>x};
ctx.window.LEX_CONFIG={supabaseUrl:"https://example.supabase.co"};
vm.runInNewContext(source("assets/university-brands.js"),ctx);
vm.runInNewContext(source("assets/card-branding.js"),ctx);
vm.runInNewContext(source("assets/student-identity.js"),ctx);
vm.runInNewContext(source("assets/instructor-card.js"),ctx);
const student={lexlearn_number:52,display_name:"أحمد فؤاد",username:"student052",university:"جامعة عجمان",faculty:"كلية القانون",year_label:"الفرقة الأولى"};
const sp=JSON.parse(ctx.window.LEX_IDENTITY.payload(student));
assert.equal(sp.project,"LexLearn");assert.equal(sp.card_type,"student");
assert.equal(sp.username,"student052");assert.equal(sp.university,"جامعة عجمان");
assert.ok(!Object.keys(sp).some(k=>/password|secret|access_token/i.test(k)));
const studentCard=ctx.window.LEX_IDENTITY.card(student);
assert.match(studentCard,/cardWordmark/);assert.match(studentCard,/student052/);
assert.doesNotMatch(studentCard,/ليكس ليرن|ليسك ليرن/);
const roster={profile:{academic_title:"دكتور",name:"أحمد الفقي",official_email:"faculty@example.edu",specialization:"القانون المدني"},
 assignments:[{university:"جامعة طنطا",faculty:"كلية الحقوق"},{university:"Qatar University",faculty:"College of Law"}]};
const professor=ctx.window.LEX_INSTRUCTOR_CARD.details(roster,1);
assert.equal(professor.university,"Qatar University");
assert.equal(professor.username,"faculty@example.edu");
assert.doesNotMatch(professor.university,/طنطا/);
const fp=JSON.parse(ctx.window.LEX_INSTRUCTOR_CARD.payload(professor));
assert.equal(fp.username,"faculty@example.edu");
assert.equal(fp.card_type,"faculty");
assert.ok(!Object.keys(fp).some(k=>/password|secret|access_token/i.test(k)));
const facultyCard=ctx.window.LEX_INSTRUCTOR_CARD.card(professor);
assert.match(facultyCard,/faculty@example.edu/);assert.match(facultyCard,/Qatar University/);
assert.doesNotMatch(facultyCard,/جامعة طنطا|ليكس ليرن|ليسك ليرن/);
const alreadyTitled=ctx.window.LEX_INSTRUCTOR_CARD.details({profile:{academic_title:"دكتور",name:"دكتور أحمد الفقي",official_email:"faculty@example.edu"},assignments:[]});
assert.equal(alreadyTitled.display_name,"دكتور أحمد الفقي");
const pdfSource=source("assets/student-card-pdf.js");
assert.match(pdfSource,/api\.payload\(p\)/);assert.match(pdfSource,/p\.username/);
assert.doesNotMatch(pdfSource,/ليكس ليرن|ليسك ليرن/);
assert.match(source("assets/instructor-dashboard.js"),/\.split\(\/\\s\+\/\)/);
assert.match(source("assets/admin-instructors.js"),/validDoctorName/);
assert.equal(ctx.window.LEX_UNIVERSITY_BRANDS.find("جامعة عجمان","ae").id,"ae-ajman");
assert.match(ctx.window.LEX_UNIVERSITY_BRANDS.url("جامعة عجمان","ae"),/university-brand\?id=ae-ajman/);
assert.equal(ctx.window.LEX_UNIVERSITY_BRANDS.find("جامعة لوسيل","qa").id,"qa-lusail");
assert.equal(ctx.window.LEX_UNIVERSITY_BRANDS.find("جامعة طنطا","eg").id,"eg-tanta");
assert.ok(ctx.window.LEX_CARD_BRAND.logo("جامعة قطر").includes("qa-qu"));
assert.ok(ctx.window.LEX_CARD_BRAND.logo("جامعة عجمان").includes("ae-ajman"));
assert.equal(ctx.window.LEX_CARD_BRAND.logo("غير محددة"),"");
assert.match(source("assets/university-picker-decor.js"),/academicOptions/);
assert.match(source("assets/student-card-pdf.js"),/crossOrigin/);
assert.match(studentCard,/cardAffiliationCrestOnly/);
assert.doesNotMatch(studentCard,/<strong class="cardUniversityName"/);
assert.match(facultyCard,/cardAffiliationCrestOnly/);
assert.doesNotMatch(facultyCard,/<strong class="cardUniversityName"/);
assert.match(ctx.window.LEX_CARD_BRAND.universityBlock("جامعة طنطا","كلية الحقوق"),/cardFacultyStandalone/);
assert.match(ctx.window.LEX_CARD_BRAND.logo("جامعة طنطا"),/eg-tanta.*crest-20261030/);
assert.doesNotMatch(pdfSource,/fillText\(String\(p\.university/);
assert.match(pdfSource,/standalone university crest/i);

assert.equal(ctx.window.LEX_UNIVERSITY_BRANDS.find("جامعة الكويت","kw").id,"kw-ku");
assert.equal(ctx.window.LEX_UNIVERSITY_BRANDS.find("Kuwait University").id,"kw-ku");
assert.equal(ctx.window.LEX_UNIVERSITY_BRANDS.initials("جامعه الكويت"),"KU");
assert.equal(ctx.window.LEX_CARD_BRAND.logo("جامعة الكويت"),"");
for(const name of ["جامعة الكويت","جامعه الكويت","Kuwait University"]){
 const mark=ctx.window.LEX_CARD_BRAND.universityBlock(name,"كلية الحقوق");
 assert.match(mark,/cardAffiliationKU/);assert.match(mark,/cardUniversityInitials[^>]*>KU<\/span>/);assert.match(mark,/aria-label="جامعة الكويت — Kuwait University"/);assert.doesNotMatch(mark,/universityOfficialLogo|cardUniversityTextOnly/);
 const sc=ctx.window.LEX_IDENTITY.card({...student,university:name,country_code:"kw"});
 assert.match(sc,/cardUniversityKU/);
}
assert.match(ctx.window.LEX_INSTRUCTOR_CARD.card({...professor,university:"Kuwait University"}),/cardUniversityKU/);
assert.match(pdfSource,/fillText\('KU',525,panelTop\+89,105\)/);assert.doesNotMatch(pdfSource,/strokeText\(lex/);assert.match(pdfSource,/shadowColor='rgba\(255,255,255,0\.60\)'/);assert.doesNotMatch(pdfSource,/roundRect\(lockupLeft-34/);
ctx.window.LEX_UNIVERSITY_LOGOS={ku:"https://untrusted.example/logo.png"};
assert.equal(ctx.window.LEX_CARD_BRAND.logo("جامعة الكويت"),"");
ctx.window.LEX_UNIVERSITY_LOGOS={ku:"assets/university-logos/kuwait-university.png"};
assert.equal(ctx.window.LEX_CARD_BRAND.logo("جامعة الكويت"),"assets/university-logos/kuwait-university.png");
assert.match(ctx.window.LEX_CARD_BRAND.universityBlock("جامعة الكويت","كلية الحقوق"),/universityOfficialLogo/);
delete ctx.window.LEX_UNIVERSITY_LOGOS;
console.log("PASS branded student/faculty identity, selected university, QR username, no password, PDF payload");

assert.match(source("assets/card-branding.js"),/width="2048" height="1788"/);
assert.match(source("assets/learner-brand.js"),/learnerLogoOrbit,\.identityCard/);
assert.match(source("assets/student-identity.css"),/max-width:440px/);
assert.match(source("assets/student-identity.css"),/aspect-ratio:2048\/1788/);
assert.match(source("assets/student-identity.css"),/print-color-adjust:exact!important/);
assert.match(pdfSource,/canvas.width=2100;canvas.height=2960/);
assert.match(pdfSource,/Math.min\(130\/naturalLogoW,110\/naturalLogoH\)/);
assert.match(pdfSource,/return pdf\(bytes,canvas.width,canvas.height\)/);
assert.doesNotMatch(source("assets/student-identity.js"),/style.zoom/);
assert.doesNotMatch(source("assets/instructor-card.js"),/style.zoom/);

/* Simulate canvas drawing to verify the printed card's geometry without real student data. */
async function verifyPrintGeometry(){
 const operations=[];
 const drawing={font:"",measureText(v){return {width:String(v).length*(parseInt(this.font.match(/\d+px/)?.[0]||"20")*.53)}},
 fillText(t,x,y){operations.push({type:"text",t,x,y})},strokeText(){},
 drawImage(img,x,y,width,height){operations.push({type:"image",src:img.src,x,y,width,height})},
 fillRect(x,y,width,height){if(width>=200&&width===height&&y>800)operations.push({type:"qr",x,y,width,height})},
 createLinearGradient(){return {addColorStop(){}}},scale(){},beginPath(){},roundRect(){},fill(){},stroke(){},strokeRect(){},save(){},restore(){},arc(){},clip(){}};
 const canvas={width:0,height:0,getContext(){return drawing},toDataURL(){return "data:image/jpeg;base64,AA=="}};
 class FixtureImage{async decode(){this.naturalWidth=2048;this.naturalHeight=1788;}}
 const root={LEX_CARD_BRAND:ctx.window.LEX_CARD_BRAND,qrcode:()=>({addData(){},make(){},getModuleCount(){return 85},isDark(){return false}})};
 root.qrcode.stringToBytesFuncs={"UTF-8":()=>[]};
 vm.runInNewContext(pdfSource,{window:root,document:{fonts:{ready:Promise.resolve()},createElement(){return canvas}},Image:FixtureImage,TextEncoder,Blob,atob});
 const api={number:()=>"LL-000001",payload:()=>JSON.stringify({fixture:true})};
 for(const name of ["طالب تجريبي","اسم طالب تجريبي طويل لاختبار البطاقة عند طباعة بيانات أكاديمية متعددة الاسم الأخير"]){
  operations.length=0;
  const out=await root.LEX_CARD_PDF.create({display_name:name,username:"qa-fixture",university:"جامعة الكويت",faculty:"كلية الحقوق",academic_section:"القانون الخاص",year_label:"السنة الأولى"},api);
  const logo=operations.find(x=>x.type==="image"&&x.src.includes("lexlearn-x"));
  const qr=operations.find(x=>x.type==="qr"),login=operations.find(x=>x.type==="text"&&x.t==="qa-fixture");
  assert.ok(Math.abs(logo.width/logo.height-2048/1788)<0.000001);
  assert.ok(qr&&login&&login.y>qr.y+qr.height&&login.y<1410);
  assert.ok(operations.some(x=>x.t==="KU"));
  assert.equal(canvas.width,2100);assert.equal(canvas.height,2960);assert.equal(out.type,"application/pdf");
 }
 console.log("PASS simulated high-resolution A6 geometry, logo ratio, QR clearance and Kuwait affiliation");
}
verifyPrintGeometry().catch(error=>{console.error(error);process.exitCode=1;});

assert.match(source("assets/student-identity.css"),/width:86px;height:86px/);
assert.match(source("assets/student-identity.css"),/cardQr\{width:175px/);
assert.match(source("assets/student-identity.css"),/text-stroke:0!important/);assert.match(source("assets/student-identity.css"),/h2\.cardName\{display:block;overflow:visible;-webkit-line-clamp:unset/);assert.match(source("assets/student-identity.css"),/drop-shadow\(0 0 1\.5px rgba\(255,255,255,\.60\)\)/);
assert.match(pdfSource,/arc\(525,323,126/);
assert.match(pdfSource,/Math.min\(368,1410-top-80\)/);
assert.match(pdfSource,/ليست إثباتًا رسميًا من الجامعة/);
