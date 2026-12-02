"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const card=require("../assets/learner-skill-card.js");
for(const lang of ["ar","en"])for(const key of ["recall","understanding"]){
 for(const value of [0,75,100,null,NaN,-1,101,"80"]){
 const html=card.render({lang,key,value,period:"current"});assert.ok(html.includes("skillCardHeading")&&html.includes("skillMeter")&&html.includes("skillRingValue"));
 const known=typeof value==="number"&&Number.isFinite(value)&&value>=0&&value<=100;
 assert.equal(html.includes(" unmeasured"),!known);
 if(known)assert.ok(html.includes("stroke-dashoffset='"+(100-value)+"'"));
 else assert.ok(html.includes("—")&&!html.includes("NaN"));
 }
}
for(const p of ["student.html","student-en.html","scoped-student.html","student-path.html","student-practice.html","diagnostic.html"]){
 const html=fs.readFileSync(p,"utf8");assert.ok(html.includes("learner-student-ui.css")&&html.includes("IBM+Plex+Sans+Arabic")&&html.includes("family=Inter")&&html.includes("learnerStudentUI"),p);
 if(["student.html","student-en.html","scoped-student.html"].includes(p))assert.ok(html.includes("learner-skill-card.js"),p);
}
for(const p of ["student.js","student-en.js","scoped-student.js"])assert.ok(fs.readFileSync("assets/"+p,"utf8").includes("LEX_SKILL_CARD.render"),p);
const scoped=require("../assets/scoped-student.js");
const p={role:"student",active:true,account_status:"active",country_code:"kw"};
const staging={mode:"staging",supabaseUrl:"https://htctvnznmimylwvtwtnv.supabase.co"};
assert.equal(scoped.routeDecision(p,{mode:"production"}),"course_not_released");
assert.equal(scoped.routeDecision({...p,country_code:"qa"},staging),"legacy_qa");
assert.equal(scoped.routeDecision(p,staging,{status:"route_identified_requires_lifecycle",course:{country_code:"qa",course_id:"fixture"}}),"scope_mismatch");
assert.equal(scoped.routeDecision(p,staging,{status:"course_not_released"}),"course_not_released");
assert.equal(scoped.routeDecision(p,staging,{status:"route_identified_requires_lifecycle",course:{country_code:"kw",course_id:"fixture"}}),"open");
const gate=require("../assets/demo-country-gate.js");assert.equal(gate.decision("kw",false,false),"unavailable");
console.log("PASS: shared bilingual typography, common skill cards, zero versus unmeasured, country and release gates unchanged.");
