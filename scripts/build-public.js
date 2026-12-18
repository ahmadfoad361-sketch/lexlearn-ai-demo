const fs=require("fs"),path=require("path");
const out=path.join(process.cwd(),"dist-site");
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(path.join(out,"assets"),{recursive:true});

const pages=[
  "index.html","conference.html","go/index.html","showcase.html","showcase-level1.html","program.html","diagnostic.html","student-practice.html","student-path.html","student-research-pilot.html","scoped-student.html","student-profile.html","student-glossary.html","student-future.html","admin-glossaries.html",
  "index-en.html","showcase-en.html","showcase-level1-en.html","program-en.html",
  "student-login.html","student-register.html","student.html","student-login-en.html","student-register-en.html","student-en.html",
  "admin-login.html","admin.html","admin-career-audio.html","admin-bulk.html","admin-archive.html","admin-instructors.html","admin-analytics.html","admin-progress.html","admin-research.html","instructor-login.html","instructor.html","references.html","lexlearn-grading-console.html","demo-supervisor.html","pilot-review.html","pilot-qa.html",
  "privacy.html","privacy-en.html","terms.html","terms-en.html","reset-password.html",".nojekyll"
];
const assets=["learning-experience-admin.js","learning-rounds.js","learning-rounds.css","career-role-cases.js","career-audio.js","admin-career-audio.js",
"study-coach.js","study-coach.css","study-coach/hero.jpg","study-coach/activity-1.jpg","study-coach/activity-2.jpg","study-coach/activity-3.jpg","study-coach/activity-4.jpg","study-coach/activity-5.jpg",
  "academic-picker.js","academic-picker.css",
  "university-brands.js","university-picker-decor.js","card-branding.js","student-identity.js","student-identity.css","student-profile.js","student-card-pdf.js","student-research-entry.js","student-research-pilot.js","qrcode-generator.js","qrcode-generator-LICENSE.txt",
  "session-moments.js","session-moments.css","learner-extensions.js","learner-extensions.css","personal-glossary.js","personal-glossary.css","glossary-access.js","glossary-access.css","research-pilot-inline.css","research-pilot-theme.css","admin-glossaries.js","admin-glossaries.css","grading-wait.js","grading-wait.css","learning-keys.js","learning-keys.css",
  "brand-wordmark.js","brand-wordmark.css","learner-theme.js","learner-experience.css","learner-typography.css","student-visual.css","showcase-theme-layout.css","staff-entry.css","learner-brand.js","legal-emphasis.js",
  "lexlearn-logo.svg","lexlearn-x-transparent.svg","lexlearn-og.jpg","lexlearn-public-pitch-en.pdf","lexlearn-go-qr.svg","conference.css","conference.js","conference-ambassador.js","conference-ambassador.css","conference-experience.css","conference-experience.js","conference-theme.css","conference-theme.js","conference-citations.js","conference-media/lexlearn-logo-hq.webp","conference-media/investor-men-v3.webp","conference-media/law-lecture-v3.webp","conference-media/student-law.webp","conference-media/logo-intro-navy.mp4","conference-pdf.js","lexlearn-navigation.css","lexlearn-navigation.js","lexlearn-learning-lines.js","lexlearn-investor-quotes.js","conference-promo.css","web-summit-qatar-2027-impact.webp","brand-intro.js","training-carousel.js",
  "v9-law.css","v9-law-content.js","v9-law.js",
  "adaptive-engine.js","learning-quality.js","pilot-learning.js","pilot-review.js","pilot-qa.js","quality.css",
  "showcase-film.css","demo/lexlearn-demo-en-20261125-v2.mp4","demo/lexlearn-demo-en-20261125-v2.vtt","demo/lexlearn-demo-en-20261125-v2-poster.jpg",
  "analysis-faces.svg","kuwait-showcase.js","demo-country-gate.js","scoped-student.js","student-demo-guard.js","showcase-recall.js","showcase.css","showcase-learning-cycle.css","showcase-learning-cycle.js","showcase.js","showcase-en.js",
  "program.css","program.js","program-en.js","diagnostic.css","legal-study.js","legal-study.css","learning-moments.js","learning-moments.css","beginner-prompts.js","question-style.js","comparison-cards.js","comparison-cards.css","question-clarity.css","official-diagnostic.js","server-diagnostic.js","official-level-one.js","student-practice.js","student-path.js","legal-case-guide.js","legal-case-guide.css",
  "portal.css","register.css","auth-controls.js","student-register.js","student-login.js","student-login-en.js","admin-login-v2.js",
  "student.css","student.js","student-en.js",
  "english.css",
  "site-analytics.js","lexlearn-observability.js","admin-analytics.js","admin-analytics.css","admin-cognitive-fingerprint.js","admin-cognitive-fingerprint.css","academic-display.js","flags/qa.svg","flags/eg.svg","flags/sa.svg","flags/ae.svg","flags/LICENSE","admin.css","admin-experience.css","admin-appearance.js","admin-entry.js","admin-cloud.js","admin-transfer.js","admin-bulk-core.js","admin-bulk.js","admin-bulk.css","admin-archive.js","instructor.css","instructor-card.js","instructor-card.css","instructor-login.js","instructor-dashboard.js","admin-instructors.js","admin-progress.js","admin-research.js","admin-research-shadow.js","admin-research-pilot.js","lex-references.js","student-records.js","student-report.js","admin.js",
  "lexlearn-config.js","cloud-data.js","lexlearn-grading-console.js","reset-password.js",
  "legal-pages.css"
];
function cp(src,dst){
  if(!fs.existsSync(src))throw new Error("Missing public artifact: "+src);
  fs.mkdirSync(path.dirname(dst),{recursive:true});
  fs.copyFileSync(src,dst);
}
for(const p of pages)cp(p,path.join(out,p));
for(const p of assets)cp(path.join("assets",p),path.join(out,"assets",p));

// Include the university logo registry wherever academic search or identity cards are displayed.
// A plain <select> cannot render images in native dropdown options on all mobile browsers;
// keep it accessible and add the country flags + pictured searchable university list.
for(const page of pages){
 if(!page.endsWith(".html"))continue;
 const full=path.join(out,page);let html=fs.readFileSync(full,"utf8");
 if(html.includes('assets/academic-picker.js')){
  const match=html.match(/<script src="assets\/academic-picker\.js"[^>]*><\/script>/);
  if(!match)throw new Error("Academic picker entry missing on "+page);
  html=html.replace(match[0],'<script src="assets/university-brands.js"></script>'+match[0]+'<script src="assets/university-picker-decor.js" defer></script>');
 }
 if(html.includes('assets/card-branding.js')){
  const match=html.match(/<script src="assets\/card-branding\.js"[^>]*><\/script>/);
  if(!match)throw new Error("Card branding entry missing on "+page);
  html=html.replace(match[0],'<script src="assets/university-brands.js"></script>'+match[0]);
  if(page==="instructor.html")html=html.replace("</head>",'<link rel="stylesheet" href="assets/academic-picker.css"></head>');
 }
 fs.writeFileSync(full,html);
}

// Visible build identification is generated from the exact reviewed commit.
const {execFileSync}=require("child_process");
let sha=(process.env.GITHUB_SHA||"").match(/^[a-f0-9]{40}$/)?.[0];
if(!sha){
 try{sha=execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim();}
 catch(_){sha="unknown";}
}
const buildId=(sha||"unknown").slice(0,12);
for(const page of pages){
 if(!page.endsWith(".html"))continue;
 const full=path.join(out,page);let html=fs.readFileSync(full,"utf8");
 const stamp='<footer id="lexBuild" hidden aria-hidden="true">LexLearn build '+buildId+'</footer>';
 html=html.replace("</body>",stamp+"</body>");
 html=html.replace(/(?<!data-entry=["'])(assets\/[a-z0-9-]+\.(?:js|css))(?:\?v=[^"']*)?/g,"$1?v="+buildId);
 fs.writeFileSync(full,html);
}

// Keep a consistent back arrow across every public subpage (including login,
// student, university and supervisor views), without injecting it on home or /go.
for(const page of pages){
  // Diagnostic has its own prominent student-account back link; do not duplicate it with a floating button.
  if(!page.endsWith(".html") || ["index.html","index-en.html","go/index.html","diagnostic.html","scoped-student.html"].includes(page))continue;
  const full=path.join(out,page);
  let html=fs.readFileSync(full,"utf8");
  if(!html.includes("lexlearn-navigation.css")){
    if(!html.includes("</head>"))throw new Error("Cannot inject back navigation styles into "+page);
    html=html.replace("</head>",'<link rel="stylesheet" href="assets/lexlearn-navigation.css?v=20261015.3"></head>');
  }
  if(!html.includes("lexlearn-navigation.js")){
    if(!html.includes("</body>"))throw new Error("Cannot inject back navigation control into "+page);
    html=html.replace("</body>",'<script src="assets/lexlearn-navigation.js?v=20261015.3" defer></script></body>');
  }
  // Refresh versions for older local page templates as well as conference.html.

  html=html.replace(/(assets\/lexlearn-x-transparent\.svg)(?:\?v=[^"']+)?/g,"$1?v=20261019-hq");
  fs.writeFileSync(full,html);
}


// First-party measurements on public/student pages and authenticated faculty dashboard.
// Never collect supervisor activity as learner attendance.
const measuredPages=pages.filter(p=>p.endsWith('.html')&&(!/^(admin|instructor|reset-password|references|lexlearn-grading|demo-supervisor|pilot-|go\/)/.test(p)||p==='instructor.html'));
for(const page of measuredPages){
 const full=path.join(out,page);let html=fs.readFileSync(full,'utf8');
 if(!html.includes('assets/lexlearn-config.js'))html=html.replace('</body>','<script src="assets/lexlearn-config.js"></script></body>');
 html=html.replace('</body>','<script src="assets/site-analytics.js" defer></script></body>');fs.writeFileSync(full,html);
}

// Privacy-first optional external analytics/error monitoring. GitHub Actions variables
// are public browser configuration (never put API secrets in either variable).
let posthogKey=process.env.LEX_POSTHOG_PROJECT_KEY||"";
let sentryDsn=process.env.LEX_SENTRY_DSN||"";
// Never let an invalid optional analytics setting fail the LexLearn release.
if(posthogKey&&!/^phc_[A-Za-z0-9_]+$/.test(posthogKey)){
 console.warn("Monitoring: invalid PostHog project key ignored (value not logged).");
 posthogKey="";
}
if(sentryDsn){
 try{
  const parsed=new URL(sentryDsn);
  if(parsed.protocol!=="https:"||!/(^|\.)sentry\.io$/i.test(parsed.hostname)||
      !/^\d+$/.test(parsed.pathname.slice(1))||!parsed.username)
   throw new Error("Unapproved DSN shape");
 }catch(_){
  console.warn("Monitoring: invalid Sentry DSN ignored (value not logged).");
  sentryDsn="";
 }
}
// Zero instrumentation overhead and zero extra network requests in an unconfigured release.
if(process.env.LEX_OBSERVABILITY_ENABLED==="1" && (posthogKey||sentryDsn)){
 const monitorConfig={posthogKey,posthogHost:"https://eu.i.posthog.com",sentryDsn};
 fs.writeFileSync(path.join(out,"assets/lexlearn-observability-config.js"),
  "window.LEX_OBSERVABILITY_CONFIG="+JSON.stringify(monitorConfig)+";\n");
 for(const page of pages){
  if(!page.endsWith(".html")||page==="go/index.html")continue;
  const full=path.join(out,page);
  let html=fs.readFileSync(full,"utf8");
  html=html.replace("</head>",
   '<script src="assets/lexlearn-observability-config.js" defer></script>'+
   '<script src="assets/lexlearn-observability.js" defer></script></head>');
  fs.writeFileSync(full,html);
 }
}

// Attendance should never be visible to students or professors outside the staff report.
for(const required of ["student.html","student-path.html","student-practice.html","instructor.html"]){
 if(!fs.readFileSync(path.join(out,required),"utf8").includes('assets/site-analytics.js'))
  throw new Error("Account presence tracker missing from "+required);
}
if(!fs.readFileSync(path.join(out,"assets/admin-analytics.js"),"utf8").includes('accountSessions'))
 throw new Error("Supervisor attendance detail link missing");
if(fs.readFileSync(path.join(out,"assets/instructor-dashboard.js"),"utf8").includes("الساعات المكتبية"))
 throw new Error("Unused instructor office hours still exposed");

// Identity cards must use the shared university badge and two-colour LexLearn wordmark.
for(const page of ["student-profile.html","instructor.html"]){
 const content=fs.readFileSync(path.join(out,page),"utf8");
 if(!content.includes("assets/card-branding.js"))throw new Error("Identity branding missing from "+page);
}
for(const pathName of ["assets/instructor-card.js","assets/student-identity.js"]){
 const content=fs.readFileSync(path.join(out,pathName),"utf8");
 if(content.includes("ليكس ليرن")||content.includes("ليسك ليرن"))throw new Error("Arabic LexLearn brand in card "+pathName);
}
// A shared brand wordmark also covers dashboards whose headers render after login.
for(const page of pages){
 if(!page.endsWith('.html')||page==='go/index.html')continue;
 const full=path.join(out,page);let html=fs.readFileSync(full,'utf8');
 html=html.replace('</head>','<link rel="stylesheet" href="assets/brand-wordmark.css"></head>');
 html=html.replace('</body>','<script src="assets/brand-wordmark.js" defer></script></body>');fs.writeFileSync(full,html);
}

// Version all local JS/CSS references after every HTML transformation.
const crypto=require("crypto");
for(const page of pages){
 if(!page.endsWith(".html"))continue;
 const full=path.join(out,page);
 let html=fs.readFileSync(full,"utf8");
 html=html.replace(/(?<!data-entry=["'])(assets\/[a-z0-9-]+\.(?:js|css))(?:\?v=[^"']*)?/g,"$1?v="+buildId);
 fs.writeFileSync(full,html);
}
// Copy integrity is checked against source, not timestamps. A stale dist-site cannot pass.
const manifest={commit:sha,build:buildId,assets:{}};
for(const asset of assets){
 const source=fs.readFileSync(path.join("assets",asset)),built=fs.readFileSync(path.join(out,"assets",asset));
 if(!source.equals(built))throw new Error("Stale public asset: "+asset);
 manifest.assets["assets/"+asset]=crypto.createHash("sha256").update(built).digest("hex");
}
// Use content-addressed ambassador assets: a CDN cannot serve older code under a new path.
const conferencePath=path.join(out,"conference.html");
let conferenceHtml=fs.readFileSync(conferencePath,"utf8");
for(const ext of ["js","css"]){
 const original="assets/conference-ambassador."+ext;
 const digest=manifest.assets[original];
 const fingerprinted="assets/conference-ambassador-"+digest.slice(0,20)+"."+ext;
 fs.copyFileSync(path.join(out,original),path.join(out,fingerprinted));
 manifest.assets[fingerprinted]=digest;
 const previous=original+"?v="+buildId;
 if(conferenceHtml.split(previous).length!==2)throw Error("Unexpected ambassador asset reference: "+original);
 conferenceHtml=conferenceHtml.replace(previous,fingerprinted);
}
conferenceHtml=conferenceHtml.replace("</head>",'<meta name="lexlearn-ambassador-release" content="'+buildId+'"></head>');
fs.writeFileSync(conferencePath,conferenceHtml);
manifest.pages={"conference.html":crypto.createHash("sha256").update(fs.readFileSync(conferencePath)).digest("hex")};
fs.writeFileSync(path.join(out,"build-manifest.json"),JSON.stringify(manifest,null,2)+"\n");

// Release-gate: the student self-registration route and both languages must be present.
// Silent omissions caused valid GitHub source changes to be absent from the live site.
for(const required of [
  "conference.html","go/index.html","assets/conference.js","assets/conference-pdf.js","assets/conference.css","assets/academic-display.js","assets/admin-entry.js","assets/admin-cloud.js","assets/admin-experience.css","assets/lexlearn-navigation.js","assets/lexlearn-navigation.css","assets/lexlearn-learning-lines.js","assets/lexlearn-investor-quotes.js","assets/lexlearn-go-qr.svg","assets/lexlearn-public-pitch-en.pdf",
  "student-register.html","student-register-en.html","diagnostic.html","assets/diagnostic.css","student-practice.html","student-path.html","student-research-pilot.html","assets/student-research-entry.js","assets/student-research-pilot.js","assets/student-practice.js","assets/student-path.js","assets/grading-wait.js","assets/grading-wait.css","assets/legal-case-guide.js","assets/legal-case-guide.css","assets/official-diagnostic.js","assets/server-diagnostic.js","assets/official-level-one.js","showcase-level1.html","showcase-level1-en.html",
  "privacy-en.html","terms-en.html",
  "references.html","assets/lex-references.js","admin-research.html","assets/admin-research.js","assets/admin-research-shadow.js","assets/admin-research-pilot.js",
  "assets/student-register.js","assets/register.css","assets/auth-controls.js","assets/student-report.js",
  "assets/showcase-learning-cycle.js","assets/showcase-learning-cycle.css"
]) {
  if(!fs.existsSync(path.join(out,required)))
    throw new Error("Missing live registration or report asset: "+required);
}
for(const login of ["student-login.html","student-login-en.html"]) {
  if(!fs.readFileSync(path.join(out,login),"utf8").includes("student-register"))
    throw new Error("Student login page has no registration link: "+login);
}

// Supervisor reference library must be present in the public artifact; access is still gated by backend staff auth.
const refsPage=fs.readFileSync(path.join(out,"references.html"),"utf8");
if(!refsPage.includes("assets/lex-references.js"))throw new Error("Supervisor reference library has no script");
for(const requiredControl of ['id="jurisdictionSelect"','id="universitySelect"','id="facultySelect"','id="countryForm"','id="universityForm"','id="facultyForm"']){
  if(!refsPage.includes(requiredControl))throw new Error("Academic reference directory UI missing: "+requiredControl);
}
const refJs=fs.readFileSync(path.join(out,"assets/lex-references.js"),"utf8");
for(const handler of ["renderDirectory","updateUniversities","updateFaculties","add_country","add_university","add_faculty"]){
  if(!refJs.includes(handler))throw new Error("Academic reference directory logic missing: "+handler);
}
const adminPage=fs.readFileSync(path.join(out,"admin.html"),"utf8");
const cloudAdmin=fs.readFileSync(path.join(out,"assets/admin-cloud.js"),"utf8");
if(!cloudAdmin.includes('href="references.html"'))throw new Error("Supervisor has no link to reference library");


// Supervisor release checks: guard the country flags, academic-year wording and expanded state styles.
const supervisorTree=fs.readFileSync(path.join(out,"assets/admin-cloud.js"),"utf8");
const supervisorCss=fs.readFileSync(path.join(out,"assets/admin-experience.css"),"utf8");
if(!supervisorTree.includes("countryFlag")||!supervisorTree.includes("displayYear")||!fs.readFileSync(path.join(out,"assets/academic-display.js"),"utf8").includes("الفرقة"))
 throw new Error("Supervisor country/year navigation missing from published artifact");
if(!supervisorCss.includes(".level-year[open]")||!supervisorCss.includes(".level-country.country-qa"))
 throw new Error("Supervisor expanded-year or country card styling missing");

// Prevent regressions where the interface references a waiting-screen asset excluded from the published bundle.
const studentPath=fs.readFileSync(path.join(out,"student-path.html"),"utf8");
for(const required of ["assets/grading-wait.js","assets/grading-wait.css"]){
 if(!studentPath.includes(required))throw new Error("Student grading wait dependency not referenced: "+required);
 if(!fs.existsSync(path.join(out,required)))throw new Error("Student grading wait asset not published: "+required);
}
const studentLogic=fs.readFileSync(path.join(out,"assets/student-path.js"),"utf8");
if(!studentLogic.includes("startGradingWait")||!studentLogic.includes("wait.finish()"))
 throw new Error("Student assessment wait lifecycle missing from production build");

// Production artifact must not publish repository internals or abandoned prototypes.
for(const forbidden of [
  "supabase","tests",".github","AUTH_BACKEND_ARCHITECTURE.md",
  "AI_GRADING_BACKEND.md","CONTENT_REVIEW.md","legacy.html",
  "lexlearn-prototype.html","pilot.html","pilot0.html"
]){
  if(fs.existsSync(path.join(out,forbidden)))throw new Error("Forbidden production artifact: "+forbidden);
}
console.log("LexLearn public build ready:",pages.length,"pages,",assets.length,"assets");






// Multi-country release integrity: direct demo entries must never bypass the selection gate.
for(const required of ["scoped-student.html","assets/demo-country-gate.js","assets/scoped-student.js"]){
 if(!fs.existsSync(path.join(out,required)))throw new Error("Missing scoped demo artifact: "+required);
}
for(const [page,entry] of [["showcase.html","showcase.js"],["showcase-en.html","showcase-en.js"],["showcase-level1.html","program.js"],["showcase-level1-en.html","program-en.js"]]){
 const html=fs.readFileSync(path.join(out,page),"utf8");
 const scripts=Array.from(html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi),m=>m[1].split("?")[0]);
 if(!scripts.includes("assets/demo-country-gate.js")||!html.includes('data-entry="assets/'+entry+'"')||scripts.includes("assets/"+entry))throw new Error("Demo gate integrity failed: "+page);
}
