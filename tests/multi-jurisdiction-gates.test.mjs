import {readFileSync} from "node:fs";
const gate=readFileSync(new URL("../assets/student-course-entry.mjs",import.meta.url),"utf8"),level=readFileSync(new URL("../assets/demo-level1-entry.mjs",import.meta.url),"utf8");
async function gateTests(gate,level){
class Elem{constructor(tag){this.tag=tag;this.children=[];this.style={};this.textContent="";}append(...nodes){this.children.push(...nodes)}replaceChildren(...nodes){this.children=nodes}setAttribute(n,v){this[n]=v}}
const checks=[];function check(name,f){try{checks.push({name,pass:f()===true})}catch(e){checks.push({name,pass:false,error:String(e)})}}
const runGate=new Function("document","window","location",gate.replace(/boot\(\);\s*$/,"return boot();"));
for(const [n,p,error] of [["qa",{country_code:"qa"},null],["kw",{country_code:"kw"},null],["missing",{country_code:null},null],["network",null,new Error("network")],["unauth",null,new Error("student_session_missing")]]){
 const mount=new Elem("root"),body=new Elem("body");let redirected=null;
 const doc={documentElement:{lang:"ar"},getElementById:id=>id==="lexCourseEntry"?{dataset:{legacy:"assets/student.js?v=20261109.glossary-lock1",mount:"root"}}:mount,createElement:tag=>new Elem(tag),body};
 await runGate(doc,{LEX_CLOUD:{requireStudent:async()=>{if(error)throw error;return p},sessionFailure:e=>e.message==="student_session_missing"}},{replace(x){redirected=x}});
 check("student gate "+n,()=>n==="qa"?body.children.length===1:n==="unauth"?!!redirected:body.children.length===0&&mount.children.length===1);
}
const runLevel=new Function("document","sessionStorage",level);
const good={choice:"qa",draft:{requestId:"r1",answers:Array(6).fill({}),free:"test"},completed:{completed:true,attemptId:"r1",lang:"ar",at:1}};
for(const [n,x] of [["valid",good],["wrong country",{...good,choice:"kw"}],["no diagnostic",{...good,draft:null}],["wrong attempt",{...good,completed:{...good.completed,attemptId:"r2"}}],["incomplete practice",{...good,completed:{...good.completed,completed:false}}]]){
 const mount=new Elem("root"),body=new Elem("body"),values={"lexlearn-demo-country-v1":x.choice,"lexlearn-demo-v3-ar":JSON.stringify(x.draft),"lexlearn-showcase-first-session-v1":JSON.stringify(x.completed)};runLevel({documentElement:{lang:"ar"},getElementById:()=>mount,createElement:t=>new Elem(t),body},{getItem:k=>values[k]});check("level gate "+n,()=>n==="valid"?body.children.length===1:body.children.length===0&&mount.children.length===1);
}
return checks;
}
const results=await gateTests(gate,level);for(const r of results)console.log(r.pass?"PASS":"FAIL",r.name,r.error||"");if(results.some(r=>!r.pass))throw Error("Gate tests failed");
