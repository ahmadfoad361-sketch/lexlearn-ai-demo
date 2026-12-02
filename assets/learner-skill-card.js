/* Shared visual component; it never computes scores or changes learning records. */
(function(root){"use strict";
function escape(value){return String(value==null?"":value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function render(item){
 const en=item.lang==="en",recall=item.key==="recall";
 if(!["recall","understanding"].includes(item.key))throw Error("unknown_skill");
 const tr=(a,b)=>en?b:a,label=tr(recall?"الحفظ":"الفهم",recall?"Recall":"Understanding");
 const value=typeof item.value==="number"&&Number.isFinite(item.value)&&item.value>=0&&item.value<=100?Math.round(item.value):null,known=value!==null;
 const period=item.period==="final"?tr("القياس النهائي","Final assessment"):item.period==="current"?tr("التقدير الحالي","Current estimate"):tr("نقطة بدايتك","Your starting point");
 const pending=tr("لم يُقَس بعد","Not measured yet"),estimate=tr("تقدير أولي","Preliminary estimate");
 const cue=recall?tr("تذكّر القاعدة","Remember the rule"):tr("اشرح المعنى","Explain the meaning");
 const practice=recall?tr("حاول تذكّر القاعدة قبل فتح النص.","Recall the rule before opening the text."):tr("اشرح سبب القاعدة بمثال من عندك.","Explain why the rule applies, using your own example.");
 return "<article class='simpleSkill "+item.key+(known?"":" unmeasured")+"'>"+
 "<div class='skillCardHeading'><span class='skillSymbol' aria-hidden='true'>"+(recall?"◉":"◇")+"</span><div><b>"+escape(label)+"</b><span class='skillCue'>"+escape(cue)+"</span></div><span class='skillEstimate'>"+escape(estimate)+"</span></div>"+
 "<div class='skillMeter' role='img' aria-label='"+escape(label+": "+(known?value+"%":pending)+" · "+estimate)+"'>"+
 "<svg viewBox='0 0 120 120' aria-hidden='true' focusable='false'><circle class='skillRingTrack' cx='60' cy='60' r='51'/><circle class='skillRingValue' cx='60' cy='60' r='51' pathLength='100' stroke-dasharray='100' stroke-dashoffset='"+(known?100-value:100)+"'/></svg>"+
 "<div class='skillMeterValue' aria-hidden='true'><strong dir='ltr'>"+(known?value+"<small>%</small>":"—")+"</strong><span>"+escape(known?period:pending)+"</span></div></div>"+
 "<p class='skillPractice'>"+escape(practice)+"</p></article>";
}
const api=Object.freeze({render});if(typeof module==="object"&&module.exports)module.exports=api;else root.LEX_SKILL_CARD=api;
})(typeof window!=="undefined"?window:globalThis);
