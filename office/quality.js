(function(){
"use strict";
const $=id=>document.getElementById(id);
const cell=(value,cls)=>{const n=document.createElement("td");n.textContent=value;if(cls)n.className=cls;return n;};
function transition(a,b){
 if(a==="pass"&&b==="fail")return "REGRESSION";
 if(a==="pass"&&b==="unknown")return "UNVERIFIED";
 if(a==="fail"&&b==="pass")return "RECOVERED";
 return a===b?"Unchanged":"Changed";
}
async function load(){
 try{
  const response=await fetch("/api/quality",{cache:"no-store"});
  if(!response.ok)throw Error("Report unavailable");
  const r=await response.json();
  if(r.status!=="evaluated"){
   $("gate").textContent="Not evaluated";$("quality-notice").textContent=r.message;return;
  }
  $("gate").textContent=r.decision+" · archived candidate";
  $("gate").className="mode gate-"+r.decision.toLowerCase();
  $("quality-notice").textContent=r.limitations;
  $("base").textContent=r.baseline_passed+"/"+r.diagnostic_total;
  $("candidate").textContent=r.candidate_passed+"/"+r.diagnostic_total;
  $("regressions").textContent=String(r.regressions.length);
  $("recovered").textContent=String(r.recovered.length);
  $("comparison").textContent=r.baseline+" → "+r.candidate;
  $("quality-notes").textContent=r.baseline_note+" "+r.candidate_note;
  $("quality-rows").replaceChildren();
  for(const item of r.rows){
   const row=document.createElement("tr");row.append(cell(item.name),cell(item.baseline.toUpperCase(),"check-"+item.baseline),cell(item.candidate.toUpperCase(),"check-"+item.candidate),cell(transition(item.baseline,item.candidate)));$("quality-rows").append(row);
  }
 }catch{$("gate").textContent="Unavailable";$("quality-notice").textContent="Start the local observer with --quality, then reload.";}
}
load();
})();
