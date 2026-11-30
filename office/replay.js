(function(root){
"use strict";
function snapshot(records,index){
 if(!Number.isInteger(index)||index<0||index>=records.length)throw new RangeError("Invalid checkpoint");
 const latest={}; for(let i=0;i<=index;i++)latest[records[i].station]=records[i];
 return {index,active:records[index],latest};
}
function next(index,length,delta){return Math.min(length-1,Math.max(0,index+delta));}
function validate(data){
 const ids=new Set(data.stations.map(s=>s.id)),events=new Set();
 if(ids.size!==data.stations.length||!data.records.length)throw Error("Invalid stations or empty replay");
 for(const r of data.records){
  if(events.has(r.id)||!ids.has(r.station)||!["ok","warn","bad"].includes(r.tone)||!r.evidence.startsWith("experiments/"))throw Error("Invalid checkpoint "+r.id);
  events.add(r.id);
 }
 return true;
}
const homes={pickle:[100,204],particle:[270,204],flint:[440,204],router:[490,520],nemotron:[653,204]};
function position(station,record){
 const home=homes[station];if(!home)throw Error("Unknown station");
 if(station==="router"&&record?.id==="OR-03")return [420,393];
 if(station==="nemotron"&&["NV-01","NV-03"].includes(record?.id))return [803,196];
 if(station==="nemotron"&&record?.id==="NV-02")return [653,204];
 if(!record&&["pickle","particle","flint","nemotron"].includes(station))return {pickle:[330,565],particle:[385,565],flint:[440,565],nemotron:[495,565]}[station];
 return home;
}
const api={snapshot,next,validate,position};
if(typeof module==="object"&&module.exports){module.exports=api;return;}
const data=root.OfficeData;validate(data);
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
let cursor=data.records.length-1, selected=null, timer=null;
const slider=$("cursor");slider.max=String(data.records.length-1);
const actors=new Map();
for(const s of data.stations){
 const btn=el("button","actor "+s.color);btn.type="button";btn.setAttribute("aria-label","Inspect "+s.name);
 const sprite=el("span","sprite");sprite.setAttribute("aria-hidden","true");sprite.append(el("span","sprite-eyes"),el("span","sprite-body"),el("span","sprite-feet"));
 const label=el("span","actor-name");const dot=el("span","dot idle");label.append(dot,el("span","",s.name));btn.append(sprite,label);
 btn.addEventListener("click",()=>{stop();selected=s.id;render();});$("stations").append(btn);actors.set(s.id,{btn,dot});
}
function stop(){if(timer!==null){clearInterval(timer);timer=null;}$("play").textContent="Play replay";}
function render(){
 const snap=snapshot(data.records,cursor), current=snap.active;
 slider.value=String(cursor);$("position").textContent=(cursor+1)+" / "+data.records.length;
 $("event-title").textContent=current.id+" · "+current.title;
 $("prev").disabled=cursor===0;$("next").disabled=cursor===data.records.length-1;
 $("reached").textContent=String(Object.keys(snap.latest).length);
 $("attention").textContent=String(Object.values(snap.latest).filter(r=>r.tone!=="ok").length);
 for(const s of data.stations){
  const r=snap.latest[s.id],actor=actors.get(s.id),p=position(s.id,r);
  actor.btn.className="actor "+s.color+(s.id===current.station?" current":"")+(!r?" unreached":"");
  actor.btn.style.setProperty("--x",(p[0]/900*100)+"%");actor.btn.style.setProperty("--y",(p[1]/600*100)+"%");
  actor.btn.setAttribute("aria-pressed",String((selected||current.station)===s.id));
  actor.btn.setAttribute("aria-label",s.name+": "+(r?r.status:"Not reached in replay"));
  actor.dot.className="dot "+(r?r.tone:"idle");
 }
 $("feed").replaceChildren();
 for(const event of data.records.slice(0,cursor+1).reverse()){
  const line=el("li");line.append(el("span","dot "+event.tone),el("strong","",event.id),el("span","",event.title),el("span","",event.status));$("feed").append(line);
 }
 const target=selected||current.station, station=data.stations.find(s=>s.id===target), r=snap.latest[target];
 $("detail-name").textContent=station.name;$("detail-status").textContent=r?r.status:"Not reached in replay";
 $("detail-route").textContent=r?r.route:"Unknown";$("detail-duration").textContent=r?r.duration:"Unknown";
 $("detail-qa").textContent=r?r.qa:"Unknown";$("detail-note").textContent=r?r.detail:"No checkpoint for this station at the selected position.";
 const evidence=$("evidence");evidence.hidden=!r;if(r)evidence.href="https://github.com/alpuyy/AI-Router-Lab/blob/main/"+r.evidence;
 $("timeline").replaceChildren();
 data.records.forEach((event,i)=>{
  const btn=el("button","event "+(i===cursor?"chosen":""));btn.type="button";
  btn.setAttribute("aria-current",i===cursor?"step":"false");
  btn.append(el("span","event-id",event.id),el("span","event-label",event.title),el("span","dot "+event.tone));
  btn.addEventListener("click",()=>{stop();cursor=i;selected=null;render();});$("timeline").append(btn);
 });
}
function move(delta){cursor=next(cursor,data.records.length,delta);selected=null;render();}
$("prev").addEventListener("click",()=>{stop();move(-1);});
$("next").addEventListener("click",()=>{stop();move(1);});
slider.addEventListener("input",()=>{stop();cursor=Number(slider.value);selected=null;render();});
$("reset").addEventListener("click",()=>{stop();cursor=0;selected=null;render();});
$("speed").addEventListener("change",()=>{if(timer!==null){stop();start();}});
function start(){
 $("play").textContent="Pause";
 const speed=Number($("speed").value);timer=setInterval(()=>{move(1);if(cursor===data.records.length-1)stop();},1800/([0.5,1,2].includes(speed)?speed:1));
}
$("play").addEventListener("click",()=>{
 if(timer!==null){stop();return;}
 if(cursor===data.records.length-1){cursor=0;selected=null;render();}
 start();
});
render();
})(typeof globalThis!=="undefined"?globalThis:this);
