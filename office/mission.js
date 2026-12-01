(function(root){
"use strict";
const ROUTES={particle:"openrouter/particle-ai/particle-1:free",flint:"openrouter/recursive/flint-v1.0:free"};
const HELD=new Set(["WORKFLOW_BLOCKED","ROUTE_COOLDOWN","ROUTE_UNRESOLVED","BUDGET_EXHAUSTED","RECEIPT_HELD","EVIDENCE_UNAVAILABLE","EVIDENCE_CONFLICT"]);
function mission(task,workflow,ledger,route){
 const handoffs=workflow?.records||[];
 const handoffBlocked=handoffs.some(r=>r.outcome==="blocked");
 const observed=ledger?.last_outcome??null;
 let state,next;
 if(task.status==="cancelled"){state="CANCELLED";next="No dispatch or handoff. Prior evidence is retained.";}
 else if(task.status!=="approved"){state="AWAITING_APPROVAL";next="Review and approve in Director.";}
 else if(handoffBlocked){state="WORKFLOW_BLOCKED";next="Review the recorded handoff blocker in Meeting Room.";}
 else if(!ROUTES[task.agent]){state="ROUTE_INELIGIBLE";next="Current model worker does not support this candidate.";}
 else if(!route){state="EVIDENCE_UNAVAILABLE";next="Read Dispatch Control before considering a request.";}
 else if(ledger&&(ledger.route!==ROUTES[task.agent]||ledger.budget!==task.requests)){state="EVIDENCE_CONFLICT";next="The ledger and current plan disagree. Review original export; do not dispatch.";}
 else if(observed==="reserved"||route.state==="unresolved"){state="ROUTE_UNRESOLVED";next="An unresolved reservation needs local review. No retry.";}
 else if(observed==="DRAFT_RECEIVED"){state="DRAFT_REVIEW_REQUIRED";next="Review the local draft, then obtain independent task-specific checks.";}
 else if(ledger&&ledger.used>=ledger.budget){state="BUDGET_EXHAUSTED";next="No further attempts on this task ID. Review its receipt; do not reset the budget.";}
 else if(route.state==="cooldown"){state="ROUTE_COOLDOWN";next="Wait for local cooldown, then verify actual availability; no automatic retry.";}
 else if(observed==="HOLD"||observed==="REJECT"){state="RECEIPT_HELD";next="Review prior receipt and gateway policy before any new authorization.";}
 else if(handoffs.length===4){state="HUMAN_REVIEW_REQUIRED";next="Operator handoffs recorded; independent acceptance still unknown.";}
 else if(workflow){state="HANDOFF_PENDING";next="Continue human-recorded workflow in Meeting Room.";}
 else {state="APPROVED_UNDISPATCHED";next="Prepare handoff or export approved job; verify route and policy before authorization.";}
 return {id:task.id,title:task.title,agent:task.agent,approval:task.status,state,next,recorded:handoffs.filter(r=>r.outcome==="handoff").length,
  workflowEvidence:workflow?"operator_reported":"none",receipt:observed,used:ledger?.used??null,budget:task.requests,
  routeState:route?.state??"unknown",acceptance:"unknown"};
}
function compose(plans,workflows,dispatch){
 const available=dispatch?.status==="available";
 const jobs=available&&Array.isArray(dispatch.jobs)?dispatch.jobs:[];
 const routes=available&&Array.isArray(dispatch.routes)?dispatch.routes:[];
 const truncated=available&&dispatch.total_jobs>jobs.length;
 const mapped=plans.map(t=>{
  const j=jobs.find(j=>j.task_id===t.id);
  return mission(t,workflows.find(w=>w.taskId===t.id),j,truncated&&!j?null:routes.find(r=>r.route===ROUTES[t.agent]));
 });
 return {missions:mapped,routes,unlinked:jobs.filter(j=>!plans.some(t=>t.id===j.task_id)),available,
  counts:{total:plans.length,approved:plans.filter(t=>t.status==="approved").length,blocked:mapped.filter(m=>HELD.has(m.state)).length,
  review:mapped.filter(m=>["DRAFT_REVIEW_REQUIRED","HUMAN_REVIEW_REQUIRED"].includes(m.state)).length}};
}
const api={mission,compose};
if(typeof module==="object"&&module.exports){module.exports=api;return;}
root.MissionData=api;
if(!document.getElementById("mission-notice"))return;
const D=root.DirectorData,M=root.MeetingData,$=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);n.textContent=text||"";if(cls)n.className=cls;return n;};
let dispatch=null,quality=null,busy=false;
function read(){
 const d=localStorage.getItem(D.KEY),m=localStorage.getItem(M.KEY);
 return {plans:D.validate(d===null?D.empty():JSON.parse(d)).tasks,workflows:M.validate(m===null?M.empty():JSON.parse(m)).workflows};
}
function render(){
 try{
  const {plans,workflows}=read(),view=compose(plans,workflows,dispatch);
  $("mission-notice").textContent=view.available?"Local plans and handoffs joined with dispatch ledger by task ID. Not live provider availability or autonomous execution.":"Dispatch ledger unavailable; execution evidence is incomplete.";
  for(const [key,value] of Object.entries(view.counts))$("mission-"+key).textContent=String(value);
  $("mission-jobs").replaceChildren();
  const filter=$("mission-filter").value;
  for(const m of view.missions.filter(m=>filter==="all"||m.approval===filter)){
   const card=el("article","","director-task");
   card.append(el("h3",m.title),el("strong",m.state.replaceAll("_"," "),HELD.has(m.state)?"check-unknown":""),el("p",D.AGENTS[m.agent].name+" · "+m.approval,"map-note"));
   const stages=el("div","","mission-stages");
   for(const [label,detail] of [["Approval",m.approval],["Handoffs",m.recorded+"/4 · "+m.workflowEvidence],["Dispatch",m.used===null?"Not recorded":m.used+"/"+m.budget],["Receipt",m.receipt??"Unknown"],["Acceptance","Unknown"]]){
    const s=el("div","","mission-stage");s.append(el("small",label),el("strong",detail));stages.append(s);
   }
   card.append(stages,el("p",m.next,"map-note"));$("mission-jobs").append(card);
  }
  if(!$("mission-jobs").children.length)$("mission-jobs").append(el("p","No matching plans. Create a real task in Director, or review unlinked evidence."));
  $("mission-routes").replaceChildren();$("mission-unlinked").replaceChildren();
  for(const r of view.routes){const c=el("article","","director-task");c.append(el("h3",D.AGENTS[r.candidate]?.name||r.candidate),el("strong",r.state.replaceAll("_"," ").toUpperCase()),el("p",r.remaining_seconds>0?r.remaining_seconds+" s local cooldown":"Availability unverified","map-note"));$("mission-routes").append(c);}
  if(!view.routes.length)$("mission-routes").append(el("p","No route evidence available."));
  for(const j of view.unlinked){$("mission-unlinked").append(el("p",j.task_id+" · "+j.used+"/"+j.budget+" attempts · "+(j.last_outcome??"Unknown"),"map-note"));}
  if(!view.unlinked.length)$("mission-unlinked").append(el("p","No unlinked evidence in current snapshot."));
  $("mission-quality").textContent=quality?.status==="evaluated"?(quality.decision+" · historical archive checks only"):"Historical evaluation not available. Start with --quality if needed.";
 }catch{
  $("mission-notice").textContent="Local plan or handoff store unreadable. No data changed.";
  for(const k of ["total","approved","blocked","review"])$("mission-"+k).textContent="—";
  for(const k of ["jobs","routes","unlinked"])$("mission-"+k).replaceChildren();
  $("mission-quality").textContent="Unavailable";
 }
}
async function get(path){try{const r=await fetch(path,{cache:"no-store"});return r.ok?await r.json():null;}catch{return null;}}
async function refresh(){if(busy)return;busy=true;try{[dispatch,quality]=await Promise.all([get("/api/dispatch"),get("/api/quality")]);render();}finally{busy=false;}}
$("mission-filter").addEventListener("change",render);
root.addEventListener("storage",e=>{if(e.key===D.KEY||e.key===M.KEY||e.key===null)render();});
refresh();setInterval(refresh,3000);
})(typeof globalThis!=="undefined"?globalThis:this);
