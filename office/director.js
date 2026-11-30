(function(root){
"use strict";
const KEY="ai-router-lab.director.v1";
const AGENTS={
 auto:{name:"Automatic selection",note:"Route unresolved. No automatic router is connected."},
 particle:{name:"Particle-1",note:"Frontend candidate; OpenRouter free quota and availability are unverified."},
 pickle:{name:"Big Pickle",note:"Native OpenCode candidate, not an accepted Codex fallback."},
 flint:{name:"Flint",note:"Compact implementation candidate; OpenRouter availability unverified."},
 nemotron:{name:"Nemotron",note:"Experimental candidate. Regression observed; not production-approved."},
 gemini:{name:"Gemini",note:"Candidate route; no availability or billing guarantee."}
};
const PRIORITIES=["high","normal","low"],STATES=["queued","approved","cancelled"];
const validText=(s,n)=>typeof s==="string"&&s.trim().length>0&&s.length<=n;
const budget=n=>Number.isInteger(n)&&n>=1&&n<=30;
function clean(input){
 if(!input||!validText(input.title,100)||!validText(input.description,4000))throw Error("Enter a title and acceptance criteria within the length limits.");
 if(!Object.hasOwn(AGENTS,input.agent)||!PRIORITIES.includes(input.priority))throw Error("Select a valid candidate and priority.");
 if(!budget(input.requests)||!budget(input.minutes))throw Error("Planned budgets must be whole numbers from 1 to 30.");
 return {title:input.title.trim(),description:input.description.trim(),agent:input.agent,priority:input.priority,requests:input.requests,minutes:input.minutes};
}
function empty(){return {version:1,tasks:[],history:[]};}
const isDate=s=>typeof s==="string"&&s.length<=30&&!Number.isNaN(Date.parse(s));
const isId=s=>typeof s==="string"&&/^[a-zA-Z0-9-]{1,64}$/.test(s);
function validate(state){
 if(!state||state.version!==1||!Array.isArray(state.tasks)||!Array.isArray(state.history)||state.tasks.length>200||state.history.length>600)throw Error("Invalid or unsupported local task store.");
 const ids=new Set();
 for(const t of state.tasks){
  if(!t||!isId(t.id)||ids.has(t.id)||!STATES.includes(t.status)||!isDate(t.created)||!isDate(t.updated))throw Error("Invalid saved task.");
  clean(t);ids.add(t.id);
 }
 for(const e of state.history){
  if(!e||!ids.has(e.id)||!["created","approved","cancelled"].includes(e.action)||!isDate(e.at))throw Error("Invalid saved history.");
 }
 return state;
}
function add(state,input,id,at){
 validate(state);const fields=clean(input);
 if(state.tasks.length>=200)throw Error("Local board is full (200 plans).");
 if(!isId(id)||state.tasks.some(t=>t.id===id)||!isDate(at))throw Error("Invalid task identifier or time.");
 return validate({version:1,tasks:[...state.tasks,{...fields,id,status:"queued",created:at,updated:at}],history:[...state.history,{id,action:"created",at}]});
}
function change(state,id,action,at){
 validate(state);const task=state.tasks.find(t=>t.id===id);
 if(!task||!isDate(at))throw Error("Task not found or invalid time.");
 if(action==="approve"&&task.status!=="queued")throw Error("Only queued plans can be approved.");
 if(action==="cancel"&&task.status==="cancelled")throw Error("Plan already cancelled.");
 if(!["approve","cancel"].includes(action))throw Error("Unknown transition.");
 const status=action==="approve"?"approved":"cancelled";
 return validate({version:1,tasks:state.tasks.map(t=>t.id===id?{...t,status,updated:at}:t),history:[...state.history,{id,action:status,at}]});
}
function counts(state){return {total:state.tasks.length,...Object.fromEntries(STATES.map(s=>[s,state.tasks.filter(t=>t.status===s).length]))};}
function list(state,filter="all"){return state.tasks.filter(t=>filter==="all"||t.status===filter).sort((a,b)=>PRIORITIES.indexOf(a.priority)-PRIORITIES.indexOf(b.priority)||b.created.localeCompare(a.created));}
const api={KEY,AGENTS,empty,clean,validate,add,change,counts,list};
if(typeof module==="object"&&module.exports){module.exports=api;return;}
root.DirectorData=api;
if(!document.getElementById("task-form"))return;
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
let state=empty(),blocked=false;
function message(text){$("director-message").textContent=text;}
function load(){const raw=localStorage.getItem(KEY);return raw===null?empty():validate(JSON.parse(raw));}
function commit(transform){
 if(blocked)return;
 try{
  // Read latest state before mutation. Single-tab use is recommended; no cross-tab locking.
  const updated=transform(load());
  localStorage.setItem(KEY,JSON.stringify(updated));
  state=updated;render();return true;
 }catch(error){message("Plan not saved: "+error.message);return false;}
}
const statuses={queued:"Awaiting approval",approved:"Approved · not dispatched",cancelled:"Cancelled"};
function render(){
 const c=counts(state);
 for(const [key,value] of Object.entries(c))$("count-"+key).textContent=String(value);
 $("task-list").replaceChildren();
 const visible=list(state,$("task-filter").value);
 if(!visible.length)$("task-list").append(el("p","director-empty","No plans in this view."));
 for(const t of visible){
  const card=el("article","director-task "+t.status);
  const meta=el("div","director-meta");meta.append(el("span","eyebrow",t.priority.toUpperCase()+" PRIORITY"),el("span","plan-status",statuses[t.status]));
  card.append(meta,el("h3","",t.title),el("p","task-scope",t.description));
  const candidate=el("p","candidate",AGENTS[t.agent].name+" · "+AGENTS[t.agent].note);
  card.append(candidate,el("p","map-note","Planned limits: "+t.requests+" requests · "+t.minutes+" min"));
  const actions=el("div","buttons");
  if(t.status==="queued"){
   const approve=el("button","primary","Approve plan");approve.type="button";approve.disabled=blocked;
   approve.addEventListener("click",()=>{
    if(!root.confirm("Approve this plan for future review? This does not dispatch a model or spend money."))return;
    if(commit(s=>change(s,t.id,"approve",new Date().toISOString())))message("Plan approved. Execution remains locked.");
   });actions.append(approve);
  }
  if(t.status!=="cancelled"){
   const cancel=el("button","","Cancel plan");cancel.type="button";cancel.disabled=blocked;
   cancel.addEventListener("click",()=>{
    if(!root.confirm("Cancel this plan? The assignment history will be retained."))return;
    if(commit(s=>change(s,t.id,"cancel",new Date().toISOString())))message("Plan cancelled. History retained.");
   });actions.append(cancel);
  }
  card.append(actions);$("task-list").append(card);
 }
 $("task-history").replaceChildren();
 for(const e of [...state.history].reverse().slice(0,100)){
  const task=state.tasks.find(t=>t.id===e.id),line=el("li");
  line.append(el("strong","",e.action.toUpperCase()),el("span","",task.title),el("span","",e.at));$("task-history").append(line);
 }
 if(!state.history.length)$("task-history").append(el("li","","No local assignments yet."));
}
function agentNote(){$("agent-note").textContent=AGENTS[$("task-agent").value].note;}
try{state=load();}catch{blocked=true;$("create-task").disabled=true;message("Saved task data is unreadable or storage is unavailable. No existing data was overwritten. Use a fresh browser profile or inspect local site data before resetting.");}
$("task-agent").addEventListener("change",agentNote);
$("task-filter").addEventListener("change",render);
$("task-form").addEventListener("submit",event=>{
 event.preventDefault();
 const input={title:$("task-title").value,description:$("task-description").value,agent:$("task-agent").value,priority:$("task-priority").value,requests:Number($("task-requests").value),minutes:Number($("task-minutes").value)};
 if(commit(s=>add(s,input,root.crypto.randomUUID(),new Date().toISOString()))){
  $("task-form").reset();agentNote();$("task-filter").value="all";render();message("Assignment saved locally. Awaiting approval; no model request sent.");
 }
});
root.addEventListener("storage",event=>{if(event.key===KEY||event.key===null){try{state=load();render();}catch{blocked=true;$("create-task").disabled=true;render();message("Local task data changed and could not be read.");}}});
agentNote();render();
})(typeof globalThis!=="undefined"?globalThis:this);
