const assert=require('node:assert/strict');
const {routeDecision}=require('../assets/scoped-student.js');
const gate=require('../assets/demo-country-gate.js');
const {questions,metrics}=require('../assets/kuwait-showcase.js');
const picker=require('../assets/academic-picker.js');
const student={id:'fixture',role:'student',active:true,account_status:'active',country_code:'kw'};
const config={mode:'production',supabaseUrl:'https://emxiuwcuxyljfynnzpnh.supabase.co'};
const route={status:'route_identified_requires_lifecycle',course:{course_id:'kw-ku-law-104',country_code:'kw'}};
assert.equal(routeDecision(student,config,route),'open');
assert.equal(routeDecision(student,{...config,supabaseUrl:'https://unknown.supabase.co'},route),'course_not_released');
assert.equal(routeDecision(student,{...config,mode:'staging'},route),'course_not_released');
assert.equal(routeDecision({...student,country_code:'qa'},config,route),'legacy_qa');
assert.equal(routeDecision(student,config,{...route,course:{...route.course,country_code:'qa'}}),'scope_mismatch');
assert.equal(routeDecision(student,config,{status:'enrollment_required'}),'enrollment_required');
assert.equal(gate.decision('',false,false),'required');
assert.equal(gate.decision('kw',false,false),'allowed');
assert.equal(gate.decision('qa',false,false),'allowed');
assert.equal(gate.decision('unknown',false,false),'unavailable');
assert.equal(gate.validProof('kw',{completed:true},{} ,'ar'),false,'Kuwait cannot use Qatar first-session proof');
assert.equal(questions.length,6);
assert.deepEqual(metrics(questions.map(q=>q.a)),{recall:100,understanding:100});
assert.deepEqual(metrics(questions.map(q=>(q.a+1)%3)),{recall:0,understanding:0});
assert.equal(picker.options('kw','Kuwait')[0].value,'جامعة الكويت');
console.log('PASS: production project, country isolation, enrollment denial and Kuwait choice indicators.');

// Country data cannot reintroduce its own page layout. Both language entries share one renderer.
const fs=require("node:fs");
assert.equal(fs.readFileSync("assets/showcase.js","utf8"),fs.readFileSync("assets/showcase-en.js","utf8"));
assert.ok(!/innerHTML|createElement|onclick|querySelector/.test(fs.readFileSync("assets/kuwait-showcase.js","utf8")),"Kuwait is a content pack, not an independent renderer");
const content=require("../assets/kuwait-showcase.js");
for(const mode of ["recall","understanding","balanced","foundation"]){const tasks=content.plan(mode);assert.equal(tasks.length,4);assert.ok(tasks.some(x=>x.type==="free")&&tasks.some(x=>x.type==="choice"));assert.ok(!JSON.stringify(tasks).match(/Article 39|المادة 39|Qatar|القطري/),"Kuwait practice must not inherit Qatar material");}
