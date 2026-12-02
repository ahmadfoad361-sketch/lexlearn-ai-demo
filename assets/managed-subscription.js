/* Managed subscriptions are deliberately staging-only until release approval. */
(function(root){"use strict";
function enabled(config){return config?.mode==="staging"&&config?.supabaseUrl==="https://htctvnznmimylwvtwtnv.supabase.co";}
function validateCatalog(r,country){if(r?.ok!==true||typeof r.managed_account!=="boolean"||!Array.isArray(r.items))throw Error("catalog_unverified");const items=r.items.filter(c=>c&&c.country_code===country&&typeof c.course_id==="string"&&Number.isInteger(c.course_version));if(items.length!==r.items.length)throw Error("scope_mismatch");return {...r,items};}
async function call(cloud,name,body){if(!enabled(root.LEX_CONFIG))throw Error("subscription_not_enabled");const r=await cloud.db().functions.invoke(name,{body});if(r.error||r.data?.ok!==true)throw Error("subscription_request_unconfirmed");return r.data;}
async function catalog(cloud,profile){return validateCatalog(await call(cloud,"lexlearn-subscriptions-admin-v1",{action:"student_courses"}),profile.country_code);}
function scopeKey(d){return JSON.stringify([d.cohort_id,d.country_code,d.university,d.faculty,d.year]);}
function validBulk(plan,d,selected){return !!plan&&plan.key===scopeKey(d)&&Array.isArray(plan.items)&&plan.items.length>0&&plan.items.every(x=>selected.includes(x.offering_id))&&new Set(selected).size===plan.items.length;}
const api=Object.freeze({enabled,validateCatalog,catalog,call,scopeKey,validBulk});if(typeof module==="object"&&module.exports)module.exports=api;else root.LEX_MANAGED_SUBSCRIPTION=api;
})(typeof window!=="undefined"?window:globalThis);
