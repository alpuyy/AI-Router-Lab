(function(){
"use strict";
const $=id=>document.getElementById(id),el=(tag,text,cls)=>{const n=document.createElement(tag);n.textContent=text||"";if(cls)n.className=cls;return n;};
async function refresh(){
 try{
  const response=await fetch("/api/dispatch",{cache:"no-store"});if(!response.ok)throw Error("Unavailable");
  const data=await response.json();$("dispatch-notice").textContent=data.message;
  $("dispatch-routes").replaceChildren();$("dispatch-jobs").replaceChildren();
  if(data.status!=="available")return;
  for(const r of data.routes){
   const card=el("article","","director-task");
   card.append(el("h3",r.candidate==="particle"?"Particle-1":"Flint"),el("p",r.route,"map-note"),el("strong",r.state.toUpperCase(),"check-unknown"),el("p",r.remaining_seconds>0?"Local cooldown: "+r.remaining_seconds+" s":"No active timer; availability unverified"),el("p","Last HTTP: "+(r.last_http??"Unknown"),"map-note"));
   $("dispatch-routes").append(card);
  }
  for(const j of data.jobs){
   const card=el("article","","director-task");
   card.append(el("h3","Task "+j.task_id),el("p",j.route,"map-note"),el("strong",j.used+" / "+j.budget+" attempts · "+j.state.toUpperCase()),el("p","Last outcome: "+(j.last_outcome??"Unknown"),"map-note"));
   $("dispatch-jobs").append(card);
  }
  if(!data.jobs.length)$("dispatch-jobs").append(el("p","No recorded tasks yet."));
  if(data.total_jobs>data.jobs.length)$("dispatch-jobs").append(el("p","Showing latest "+data.jobs.length+" of "+data.total_jobs+" tasks."));
 }catch{$("dispatch-notice").textContent="Ledger unavailable. No route availability claim.";$("dispatch-routes").replaceChildren();$("dispatch-jobs").replaceChildren();}
}
refresh();setInterval(refresh,3000);
})();
