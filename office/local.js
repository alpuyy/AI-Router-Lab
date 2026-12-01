(function(){
"use strict";
const $=id=>document.getElementById(id);
const stations=[
 ["pickle","Big Pickle","mint",100,204],["particle","Particle-1","violet",270,204],
 ["flint","Flint","amber",440,204],["nemotron","Nemotron","lime",653,204],
 ["router","OpenRouter","blue",420,393],["gemini","Gemini","amber",116,400],
 ["gateway","9Router","blue",489,520]
];
const labels={request_started:"Request started",request_succeeded:"Completion observed",request_failed:"Request error",rate_limited:"Rate limit observed",fallback_notice:"Fallback notice"};
const tones={request_started:"idle",request_succeeded:"ok",request_failed:"bad",rate_limited:"warn",fallback_notice:"warn"};
const actors=new Map();let selected="gateway",snapshot=null,paused=false,busy=false,connected=false;
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
for(const [id,name,color,x,y] of stations){
 const btn=el("button","actor "+color+" unreached");btn.type="button";
 const sprite=el("span","sprite");sprite.setAttribute("aria-hidden","true");sprite.append(el("span","sprite-eyes"),el("span","sprite-body"),el("span","sprite-feet"));
 const label=el("span","actor-name");const dot=el("span","dot idle");label.append(dot,el("span","",name));btn.append(sprite,label);
 btn.style.setProperty("--x",x/900*100+"%");btn.style.setProperty("--y",y/600*100+"%");
 btn.addEventListener("click",()=>{selected=id;render();});$("stations").append(btn);actors.set(id,{btn,dot,name,x,y});
}
const val=(v,unit="")=>v===null||v===undefined?"Unknown":String(v)+unit;
function render(){
 if(!snapshot)return;
 const {latest,counts,events,mode,source_status,last_read}=snapshot;
 $("mode").textContent=mode==="sample"?"SIMULATED EXAMPLE":mode==="file"?"LOCAL FILE MONITOR":mode==="imported"?"IMPORTED SNAPSHOT · NOT LIVE":mode==="stream"?"OPERATOR STDIN STREAM":"DISCONNECTED";
 $("source").textContent=(connected?"":"Connection lost · last snapshot only · ")+(paused?"Display paused · ":"")+source_status+(snapshot.health?" · "+snapshot.health.state.replaceAll("_"," ").toUpperCase():"");
 $("read-time").textContent="Last successful source read: "+(last_read||"Not available");
 for(const [id,a] of actors){
  const event=latest[id],kind=event?.event_type;
  const tone=tones[kind]||"idle";
  const tentative=event?.correlation==="tentative_marker";
  const label=event?(labels[kind]||"Event")+(tentative?" · tentative":""):"No observation";
  a.btn.className="actor "+stations.find(s=>s[0]===id)[2]+(!event?" unreached":"");
  a.btn.setAttribute("aria-label",a.name+": "+label);a.btn.setAttribute("aria-pressed",String(selected===id));
  a.dot.className="dot "+tone;
  // Movement is illustrative, never an assertion that the model is currently busy.
  const p=kind==="rate_limited"?[475,397]:kind==="request_failed"?[803,196]:[a.x,a.y];
  a.btn.style.setProperty("--x",p[0]/900*100+"%");a.btn.style.setProperty("--y",p[1]/600*100+"%");
 }
 const a=actors.get(selected),event=latest[selected];
 $("detail-name").textContent=a.name;
 $("detail-status").textContent=event?labels[event.event_type]+(event.status_code?" · HTTP "+event.status_code:""):"No observation";
 $("detail-route").textContent=event?.route||"Unknown";
 $("detail-duration").textContent=val(event?.latency_ms," ms")+" / "+val(event?.ttft_ms," ms");
 $("detail-tokens").textContent=val(event?.input_tokens)+" / "+val(event?.output_tokens);
 $("detail-correlation").textContent=event?event.evidence_kind+" · "+event.correlation:"Unknown";
 $("started").textContent=counts.request_started||0;$("done").textContent=counts.request_succeeded||0;
 $("errors").textContent=(counts.request_failed||0)+(counts.rate_limited||0);$("fallback").textContent=counts.fallback_notice||0;
 $("feed").replaceChildren();
 for(const e of [...events].reverse()){
  const li=el("li");li.append(el("span","dot "+(tones[e.event_type]||"idle")),el("strong","",e.clock),
   el("span","",e.route+" · "+(labels[e.event_type]||"Event")+(e.status_code?" · "+e.status_code:"")),
   el("span","",e.correlation==="tentative_marker"?"Tentative association":e.correlation==="unattributed"?"Unattributed":e.latency_ms!=null?e.latency_ms+" ms":e.correlation));$("feed").append(li);
 }
}
async function refresh(){
 if(busy)return;
 busy=true;
 try{
  const response=await fetch("/api/events",{cache:"no-store"});
  if(!response.ok)throw Error("Unavailable");
  snapshot=await response.json();connected=true;render();
 }catch{connected=false;if(snapshot)render();else $("source").textContent="Local observer unavailable. Start the local Python server.";}
 finally{busy=false;}
}
$("pause").addEventListener("click",()=>{paused=!paused;$("pause").textContent=paused?"Resume display":"Pause display";if(!paused)refresh();else render();});
$("refresh").addEventListener("click",refresh);
setInterval(()=>{if(!paused)refresh();},1500);
refresh();
})();
