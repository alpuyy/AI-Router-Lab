(function(root){
"use strict";
const KEY="ai-router-lab.meeting.v1";
const STAGES=[
 {id:"planner",name:"Planner",color:"blue",input:"Director-approved brief",output:"Implementation plan, scope, acceptance criteria and proposed limits"},
 {id:"developer",name:"Developer",color:"mint",input:"Reviewed implementation plan",output:"Candidate artifact and change summary; preserve baseline"},
 {id:"reviewer",name:"Reviewer",color:"violet",input:"Candidate artifact and change summary",output:"Independent review findings and unresolved risks"},
 {id:"tester",name:"Tester",color:"amber",input:"Reviewed candidate and independent test criteria",output:"Per-check evidence, regression results and unknown checks"},
 {id:"director",name:"Director",color:"lime",input:"Recorded handoffs from all four roles",output:"Human review required; no automatic acceptance or merge"}
];
const DEMO_NOTES=[
 "SIMULATED: planner drafts a scoped implementation brief.",
 "SIMULATED: developer hands off an example change summary.",
 "SIMULATED: reviewer records an example review.",
 "SIMULATED: tester records example evidence; no actual tests ran."
];
const empty=()=>({version:1,workflows:[]});
const date=s=>typeof s==="string"&&s.length<=30&&!Number.isNaN(Date.parse(s));
const id=s=>typeof s==="string"&&/^[a-zA-Z0-9-]{1,64}$/.test(s);
function validate(store){
 if(!store||store.version!==1||!Array.isArray(store.workflows)||store.workflows.length>200)throw Error("Invalid workflow store.");
 const seen=new Set();
 for(const w of store.workflows){
  if(!w||!id(w.taskId)||seen.has(w.taskId)||!date(w.created)||!Array.isArray(w.records)||w.records.length>4)throw Error("Invalid saved workflow.");
  seen.add(w.taskId);
  for(let i=0;i<w.records.length;i++){
   const r=w.records[i];
   if(!r||r.stage!==STAGES[i].id||!["handoff","blocked"].includes(r.outcome)||!date(r.at)||typeof r.note!=="string"||!r.note.trim()||r.note.length>1000||r.evidence!=="operator_reported"||(r.outcome==="blocked"&&i!==w.records.length-1))throw Error("Invalid saved handoff.");
  }
 }
 return store;
}
function phase(w){
 if(w.records.at(-1)?.outcome==="blocked")return "blocked";
 return w.records.length===4?"human_review":"awaiting_handoff";
}
function requireApproved(task){
 if(!task||!id(task.id)||task.status!=="approved")throw Error("An active director-approved plan is required.");
}
function prepare(store,task,at){
 validate(store);requireApproved(task);
 if(store.workflows.some(w=>w.taskId===task.id))throw Error("Workflow already prepared.");
 if(!date(at)||store.workflows.length>=200)throw Error("Invalid time or workflow limit reached.");
 return validate({version:1,workflows:[...store.workflows,{taskId:task.id,created:at,records:[]}]});
}
function record(store,task,expectedStage,outcome,note,at){
 validate(store);requireApproved(task);
 const w=store.workflows.find(x=>x.taskId===task.id);
 if(!w||phase(w)!=="awaiting_handoff")throw Error("Workflow is not accepting handoffs.");
 if(STAGES[w.records.length].id!==expectedStage)throw Error("Workflow stage changed. Refresh and review.");
 if(!["handoff","blocked"].includes(outcome)||typeof note!=="string"||!note.trim()||note.length>1000||!date(at))throw Error("Provide a valid evidence note (1–1000 characters).");
 const updated={...w,records:[...w.records,{stage:expectedStage,outcome,note:note.trim(),at,evidence:"operator_reported"}]};
 return validate({version:1,workflows:store.workflows.map(x=>x.taskId===task.id?updated:x)});
}
function demo(index){
 if(!Number.isInteger(index)||index<0||index>4)throw Error("Invalid demo position");
 return DEMO_NOTES.slice(0,index).map((note,i)=>({stage:STAGES[i].id,outcome:"handoff",note,evidence:"simulated"}));
}
const api={KEY,STAGES,empty,validate,phase,prepare,record,demo};
if(typeof module==="object"&&module.exports){module.exports=api;return;}
root.MeetingData=api;
if(!document.getElementById("meeting-notice"))return;
const D=root.DirectorData;
const $=x=>document.getElementById(x);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
let mode="demo",step=0,timer=null,selected="",state=empty(),plans=[],storageError=false;
function read(){
 const d=localStorage.getItem(D.KEY),w=localStorage.getItem(KEY);
 return {plans:D.validate(d===null?D.empty():JSON.parse(d)).tasks,state:validate(w===null?empty():JSON.parse(w))};
}
function updateSources(){
 try{const fresh=read();plans=fresh.plans;state=fresh.state;storageError=false;}
 catch{storageError=true;plans=[];state=empty();}
}
function stop(){if(timer!==null){clearInterval(timer);timer=null;}$("demo-play").textContent="Play demo";}
function selectOptions(){
 const choices=plans.filter(t=>t.status==="approved"||state.workflows.some(w=>w.taskId===t.id));
 if(!choices.some(t=>t.id===selected))selected=choices[0]?.id||"";
 $("plan-select").replaceChildren();
 if(!choices.length){const opt=el("option","","No approved plans");opt.value="";$("plan-select").append(opt);}
 for(const t of choices){const opt=el("option","",t.title+(t.status==="approved"?"":" · "+t.status));opt.value=t.id;$("plan-select").append(opt);}
 $("plan-select").value=selected;
}
function render(){
 const synthetic=mode==="demo",task=plans.find(t=>t.id===selected),w=state.workflows.find(x=>x.taskId===selected);
 const records=synthetic?demo(step):w?.records||[];
 const cancelled=!synthetic&&task?.status!=="approved";
 const status=synthetic?(step===4?"human_review":"awaiting_handoff"):w?cancelled?"inactive":phase(w):"not_prepared";
 const active=records.at(-1)?.outcome==="blocked"?records.length-1:records.length;
 const stage=STAGES[Math.min(active,4)];
 $("demo-controls").hidden=!synthetic;$("plan-controls").hidden=synthetic;
 $("demo-next").disabled=step===4;$("demo-reset").disabled=false;
 $("meeting-mode").textContent=synthetic?"SIMULATED DEMO · NO MODEL REQUESTS":"LOCAL HANDOFF RECORDS · EXECUTION LOCKED";
 $("meeting-notice").textContent=synthetic?"Synthetic example only. No agents, model requests or tests are running.":storageError?"Local data unavailable or unreadable. Nothing overwritten.":"Only director-approved plans can accept handoffs. Records are operator-reported, not model outputs.";
 $("meeting-title").textContent=synthetic?"Example dashboard project":task?.title||"Choose a director-approved plan";
 $("meeting-status").textContent=({awaiting_handoff:"AWAITING HANDOFF",human_review:"HUMAN REVIEW REQUIRED",blocked:"BLOCKED",inactive:"PLAN INACTIVE",not_prepared:"NOT PREPARED"})[status];
 $("plan-detail").textContent=task?task.description+" · Planned limits: "+task.requests+" requests / "+task.minutes+" min (not enforced).":"No approved assignment available.";
 $("prepare").disabled=storageError||!task||cancelled||!!w;
 $("role-cards").replaceChildren();$("stage-track").replaceChildren();
 for(let i=0;i<STAGES.length;i++){
  const s=STAGES[i],r=records[i],current=i===active&&(synthetic||!!w)&&!cancelled;
  const card=el("div","meeting-role "+s.color+(current?" role-current":""));
  const bot=el("span","sprite");bot.setAttribute("aria-hidden","true");bot.append(el("span","sprite-eyes"),el("span","sprite-body"),el("span","sprite-feet"));
  card.append(bot,el("strong","",s.name),el("small","",r?r.outcome==="blocked"?"Blocked":"Handoff recorded":current?i===4?"Human review":"Awaiting handoff":"Pending"));
  $("role-cards").append(card);
  const chip=el("span","stage-chip "+(r?r.outcome==="blocked"?"check-fail":"check-pass":current?"check-unknown":""),String(i+1).padStart(2,"0")+" "+s.name);$("stage-track").append(chip);
 }
 $("stage-title").textContent=stage.name;
 $("stage-state").textContent=$("meeting-status").textContent;
 $("stage-input").textContent=stage.input;$("stage-output").textContent=stage.output;
 $("stage-agent").textContent=stage.id==="developer"?(synthetic?"Example frontend candidate":task?D.AGENTS[task.agent].name:"Unassigned"):"Role not bound to a model";
 $("stage-note").textContent=synthetic?"Demo stage transitions are scripted, not actual collaboration.":status==="human_review"?"Handoffs recorded. Independent validation and director review remain required.":status==="blocked"?"Work halted. No automated retry or recovery is available.":"No execution or independent quality result is implied.";
 $("record-controls").hidden=synthetic||storageError||!w||cancelled||status!=="awaiting_handoff";
 $("record-pass").disabled=$("record-controls").hidden;$("record-block").disabled=$("record-controls").hidden;
 $("handoff-feed").replaceChildren();
 for(const r of [...records].reverse()){
  const li=el("li");li.append(el("strong","",r.stage.toUpperCase()),el("span","",r.note),el("span","",r.evidence+(r.at?" · "+r.at:"")));$("handoff-feed").append(li);
 }
 if(!records.length)$("handoff-feed").append(el("li","","No handoffs recorded."));
}
function mutate(action){
 try{
  const fresh=read(),task=fresh.plans.find(t=>t.id===selected);
  const updated=action(fresh.state,task);
  localStorage.setItem(KEY,JSON.stringify(updated));state=updated;plans=fresh.plans;storageError=false;render();
  return true;
 }catch(e){updateSources();selectOptions();render();$("meeting-notice").textContent="Not saved: "+e.message;return false;}
}
function advance(){if(step<4)step++;render();if(step===4)stop();}
$("demo-mode").addEventListener("click",()=>{stop();mode="demo";render();});
$("plan-mode").addEventListener("click",()=>{stop();mode="plan";updateSources();selectOptions();render();});
$("demo-reset").addEventListener("click",()=>{stop();step=0;render();});
$("demo-next").addEventListener("click",()=>{stop();advance();});
$("demo-play").addEventListener("click",()=>{if(timer!==null){stop();return;}if(step===4){step=0;render();}$("demo-play").textContent="Pause demo";timer=setInterval(advance,1600);});
$("plan-select").addEventListener("change",()=>{selected=$("plan-select").value;$("handoff-note").value="";render();});
$("prepare").addEventListener("click",()=>mutate((s,t)=>prepare(s,t,new Date().toISOString())));
function save(outcome){
 const w=state.workflows.find(x=>x.taskId===selected);
 if(!w||phase(w)!=="awaiting_handoff")return;
 const stage=STAGES[w.records.length].id,note=$("handoff-note").value;
 if(mutate((s,t)=>record(s,t,stage,outcome,note,new Date().toISOString())))$("handoff-note").value="";
}
$("record-pass").addEventListener("click",()=>save("handoff"));
$("record-block").addEventListener("click",()=>save("blocked"));
root.addEventListener("storage",e=>{if(e.key===D.KEY||e.key===KEY||e.key===null){$("handoff-note").value="";updateSources();selectOptions();render();}});
updateSources();selectOptions();render();
})(typeof globalThis!=="undefined"?globalThis:this);
