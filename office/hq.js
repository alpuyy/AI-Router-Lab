(function(root){
"use strict";
const AGENTS=[["particle","Particle-1","#b5a1ff",43,25],["flint","Flint","#f9c76b",60,25],["pickle","Big Pickle","#76e1b1",78,25],["nemotron","Nemotron","#b4de75",82,58],["gemini","Gemini","#83c9ff",43,91],["router","OpenRouter","#8db9ed",57,91],["gateway","9Router","#71e4df",73,91]];
const EVENTS={request_started:"Start observed",request_succeeded:"Completion observed",request_failed:"Error observed",rate_limited:"Rate limit observed",fallback_notice:"Fallback notice"};
function agentView(id,dispatch,events){
 const a=AGENTS.find(x=>x[0]===id);if(!a)throw Error("Unknown agent");
 const route=dispatch?.status==="available"?dispatch.routes.find(r=>r.candidate===id):null;
 const e=events?.latest?.[id];
 let state="No policy or console evidence",position=[a[3],a[4]],note="No current availability claim.";
 if(e){state=(EVENTS[e.event_type]||"Console event")+(e.status_code?" · HTTP "+e.status_code:"");note="Console "+events.mode+" · "+e.evidence_kind+" · "+e.correlation+". Not current activity.";}
 if(route){state=route.state.replaceAll("_"," ").toUpperCase();note="Local dispatch policy. Last HTTP: "+(route.last_http??"Unknown")+". Upstream availability unverified.";
  if(route.state==="cooldown"){position=id==="particle"?[12,91]:[23,91];note+=" Cooldown "+route.remaining_seconds+" s.";}
  else if(route.state==="unresolved"||route.state==="review_required")position=id==="particle"?[82,91]:[92,91];}
 return {id,name:a[1],color:a[2],state,position,note,console:e?((EVENTS[e.event_type]||"Event")+" · "+(events.mode||"unknown")):"No observation"};
}
function timeline(plans,history,workflows,dispatch){
 const names=new Map(plans.map(t=>[t.id,t.title])),rows=[];
 for(const h of history)rows.push({at:h.at,title:(names.get(h.id)||h.id)+" · "+h.action,source:"Director · browser record"});
 for(const w of workflows){rows.push({at:w.created,title:(names.get(w.taskId)||w.taskId)+" · workflow prepared",source:"Meeting · browser record"});
  for(const r of w.records)rows.push({at:r.at,title:(names.get(w.taskId)||w.taskId)+" · "+r.stage+" "+r.outcome,source:"Meeting · operator-reported"});}
 if(dispatch?.status==="available")for(const a of dispatch.timeline||[])rows.push({at:a.at,title:(names.get(a.task_id)||a.task_id)+" · "+a.outcome+(a.http_status?" · HTTP "+a.http_status:""),source:"Gateway ledger · "+a.evidence});
 return rows.filter(r=>Number.isFinite(Date.parse(r.at))).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)).slice(0,40);
}
function resources(dispatch){
 if(dispatch?.status!=="available")return {used:null,budget:null,cooldowns:null};
 return {used:Number.isInteger(dispatch.total_attempts)?dispatch.total_attempts:null,budget:Number.isInteger(dispatch.total_budget)?dispatch.total_budget:null,cooldowns:dispatch.routes.filter(r=>r.state==="cooldown").length};
}
const api={AGENTS,agentView,timeline,resources};if(typeof module==="object"&&module.exports){module.exports=api;return;}
const D=root.DirectorData,M=root.MeetingData,P=root.MissionData,$=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);if(cls)n.className=cls;return n;};
let selected="particle",tab="tasks",paused=false,busy=false,dispatch=null,quality=null,events=null,telemetry=null,store=null;
const actorNodes=new Map(),rosterNodes=new Map();
for(const [id,name,color] of AGENTS){
 const actor=el("button",undefined,"hq-actor");actor.type="button";actor.style.setProperty("--agent",color);actor.append(el("span",undefined,"hq-sprite"),el("span",name,"hq-actor-name"));actor.addEventListener("click",()=>{selected=id;renderAgents();});$("hq-actors").append(actor);actorNodes.set(id,actor);
 const button=el("button",name);button.type="button";button.addEventListener("click",()=>{selected=id;renderAgents();});$("hq-agent-roster").append(button);rosterNodes.set(id,button);
}
function read(){const d=localStorage.getItem(D.KEY),m=localStorage.getItem(M.KEY);return {d:D.validate(d===null?D.empty():JSON.parse(d)),m:M.validate(m===null?M.empty():JSON.parse(m))};}
function telemetryNote(id){
 if(telemetry?.status!=="available"){
   return "Usage telemetry unavailable.";
 }

 const station=(telemetry.stations||[])
   .find(s=>s.station===id);

 if(!station){
   return "No collected usage records for this station.";
 }

 const time=station.last_activity
   ?new Date(station.last_activity).toLocaleString()
   :"Unknown";

 return station.records+
   " collected records | Last activity: "+
   time+
   " | Current execution unverified";
}

function renderAgents(){
 for(const [id] of AGENTS){const a=agentView(id,dispatch,events),actor=actorNodes.get(id),button=rosterNodes.get(id);actor.style.setProperty("--x",a.position[0]+"%");actor.style.setProperty("--y",a.position[1]+"%");actor.setAttribute("aria-label",a.name+": "+a.state);actor.setAttribute("aria-pressed",String(selected===id));button.setAttribute("aria-pressed",String(selected===id));}
 const a=agentView(selected,dispatch,events);$("hq-agent-detail").replaceChildren(el("h3",a.name),el("p",a.state,"hq-tone"),el("p",a.note,"map-note"),el("p","Console evidence: "+a.console,"map-note"),el("p",telemetryNote(selected),"map-note"));
}
const val=v=>v===null||v===undefined?"—":String(v);
function renderResources(){
 const r=resources(dispatch);$("hq-attempts").textContent=val(r.used);$("hq-budget").textContent=r.budget===null?"Local ledger unavailable":"of "+r.budget+" planned slots across recorded IDs";$("hq-cooldowns").textContent=val(r.cooldowns);
 const meter=el("div",undefined,"hq-meter"),bar=el("span");meter.setAttribute("aria-label","Recorded attempt utilization");
 if(r.used!==null&&r.budget!==null){bar.style.width=(r.budget>0?Math.min(100,100*r.used/r.budget):0)+"%";if(r.budget>0&&r.used>=r.budget)bar.className="full";meter.append(bar);$("hq-budget-detail").replaceChildren(el("strong",r.used+" / "+r.budget),meter,el("p","Aggregate across ledger-recorded IDs; individual task limits still apply.","map-note"));}
 else $("hq-budget-detail").replaceChildren(el("p","Budget evidence unavailable. No authorization implied."));
 $("room-cooldown").textContent=r.cooldowns===null?"Local policy unknown":r.cooldowns+" active local cooldown(s)";$("room-archive").textContent=r.used===null?"Receipt evidence unavailable":r.used+" recorded attempt slots";
}
function renderTimeline(){
 const target=$("hq-timeline");target.replaceChildren();
 if(tab==="tasks"){$("hq-timeline-note").textContent="Latest 40 dated browser and ledger records. Times converted by browser; not a complete audit trail.";
  for(const r of timeline(store?.d.tasks||[],store?.d.history||[],store?.m.workflows||[],dispatch)){const li=el("li"),body=el("div"),t=el("time",new Date(r.at).toLocaleString());t.dateTime=r.at;body.append(el("strong",r.title),t,el("span",r.source,"map-note"));li.append(el("span",undefined,"dot"),body);target.append(li);}
 }else{$("hq-timeline-note").textContent="Console events in observer order. Time-of-day strings lack reliable task date correlation. Counts are recognized lines, not unique requests.";
  for(const e of [...(events?.events||[])].reverse().slice(0,40)){const li=el("li"),body=el("div");body.append(el("strong",e.route+" · "+(EVENTS[e.event_type]||"Event")+(e.status_code?" · HTTP "+e.status_code:"")),el("span",e.clock+" · "+e.evidence_kind+" · "+e.correlation,"map-note"));li.append(el("span",undefined,"dot"),body);target.append(li);}}
 if(tab==="console" && telemetry?.status==="available"){
   for(const e of (telemetry.events||[]).slice(0,20)){
     const li=el("li"),body=el("div");

     body.append(
       el("strong",
         e.model+" | "+e.status+" | #"+e.id),
       el("span",
         e.timestamp_utc
           ?new Date(e.timestamp_utc).toLocaleString()
           :"Timestamp unknown",
         "map-note"),
       el("span",
         "Input: "+val(e.input_tokens)+
         " | Output: "+val(e.output_tokens),
         "map-note"),
       el("span",
         "Observed usage record | Not live execution",
         "map-note")
     );

     li.append(el("span",undefined,"dot"),body);
     target.append(li);
   }
 }

 if(!target.children.length)
   target.append(el("li","No records available for this source."));
}
function renderTelemetry(){
 const target=$("hq-source");
 if(!target)return;

 if(telemetry?.status!=="available"){
   target.textContent+=" | Usage telemetry unavailable";
   return;
 }

 const s=telemetry.stats||{};
 const fmt=v=>typeof v==="number"
   ?v.toLocaleString()
   :"Unknown";

 target.textContent+=" | Telemetry: "+
   telemetry.connection+
   " | Records: "+fmt(s.records)+
   " | Input: "+fmt(s.input_tokens)+
   " | Output: "+fmt(s.output_tokens)+
   " | Reported cost: "+fmt(s.reported_cost);

 const server=$("room-server");

 if(server){
   server.textContent="Telemetry: "+
     telemetry.connection+
     " | "+fmt(s.records)+" records";
 }
}

function render(){
 const connected=!!(dispatch||quality||events);$("hq-connection").textContent=connected?(paused?"Display paused":"Local response received"):"Local API unavailable";$("hq-dot").className="dot "+(connected?"ok":"warn");
 $("hq-notice").textContent=(paused?"Display paused · last snapshot only. ":"")+(dispatch?.status==="available"?"Local dispatch ledger available. ":"Dispatch evidence unavailable. ")+"No automatic dispatch. Provider availability and billing are not verified.";
 $("hq-source").textContent=events?events.mode+" · "+events.source_status:"Console observer unavailable.";$("room-server").textContent=events?events.mode:"Source unavailable";
 const q=quality?.status==="evaluated"?quality.decision+" · historical only":"Not evaluated";$("hq-quality").textContent="Historical QA: "+q;$("room-qa").textContent=q;
 renderAgents();renderResources();renderTelemetry();
 try{if(!paused)store=read();if(!store)throw Error("No browser snapshot");const view=P.compose(store.d.tasks,store.m.workflows,dispatch);
  $("hq-total").textContent=val(view.counts.total);$("hq-approved").textContent=view.counts.approved+" approved";$("hq-held").textContent=val(view.counts.blocked);$("hq-review").textContent=val(view.counts.review);$("room-director").textContent=view.counts.approved+" approved / "+view.counts.total+" plans";$("room-meeting").textContent=store.m.workflows.length+" recorded workflow(s)";$("room-mission").textContent=view.counts.blocked+" held · "+view.counts.review+" review";
  const target=$("hq-missions");target.replaceChildren();const filter=$("hq-filter").value;
  const ordered=D.list(store.d).map(t=>view.missions.find(m=>m.id===t.id));
  for(const m of ordered.filter(m=>filter==="all"||(filter==="cancelled"?m.approval==="cancelled":m.approval!=="cancelled")).slice(0,12)){const card=el("article",undefined,"hq-mission");card.append(el("h3",m.title),el("p",m.state.replaceAll("_"," "),"hq-tone"),el("small",D.AGENTS[m.agent].name+" · "+m.recorded+"/4 handoffs · "+(m.used===null?"Attempts not recorded":m.used+"/"+m.budget+" attempts")),el("p",m.next,"map-note"));target.append(card);}
  if(!target.children.length)target.append(el("p","No matching missions. Use Director to create a plan.","map-note"));target.append(el("p","Up to 12 shown. Full list in Mission Control.","map-note"));
 }catch{store=null;for(const k of ["total","held","review"])$("hq-"+k).textContent="—";$("hq-approved").textContent="Browser records unavailable";for(const k of ["director","meeting","mission"])$("room-"+k).textContent="Browser records unavailable";$("hq-missions").replaceChildren(el("p","Local plan or handoff store unreadable. No data changed."));}
 renderTimeline();
}
async function get(path){try{const r=await fetch(path,{cache:"no-store"});return r.ok?await r.json():null;}catch{return null;}}
async function refresh(){if(paused||busy)return;busy=true;try{const snapshot=await Promise.all([get("/api/dispatch"),get("/api/quality"),get("/api/events"),get("/api/telemetry")]);if(!paused){[dispatch,quality,events,telemetry]=snapshot;render();}}finally{busy=false;}}
$("hq-filter").addEventListener("change",render);
$("hq-pause").addEventListener("click",()=>{paused=!paused;$("hq-pause").textContent=paused?"Resume updates":"Pause updates";render();if(!paused)refresh();});
for(const [id,value] of [["hq-tasks-tab","tasks"],["hq-console-tab","console"]])$(id).addEventListener("click",()=>{tab=value;$("hq-tasks-tab").setAttribute("aria-pressed",String(tab==="tasks"));$("hq-console-tab").setAttribute("aria-pressed",String(tab==="console"));renderTimeline();});
root.addEventListener("storage",e=>{if(!paused&&(e.key===D.KEY||e.key===M.KEY||e.key===null))render();});render();refresh();setInterval(refresh,3000);
})(typeof globalThis!=="undefined"?globalThis:this);
