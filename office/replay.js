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
const api={snapshot,next,validate};
if(typeof module==="object"&&module.exports){module.exports=api;return;}
const data=root.OfficeData;validate(data);
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
let cursor=data.records.length-1, selected=null, timer=null;
const slider=$("cursor");slider.max=String(data.records.length-1);
function stop(){if(timer!==null){clearInterval(timer);timer=null;}$("play").textContent="Play replay";}
function render(){
 const snap=snapshot(data.records,cursor), current=snap.active;
 slider.value=String(cursor);$("position").textContent=(cursor+1)+" / "+data.records.length;
 $("event-title").textContent=current.id+" · "+current.title;
 $("prev").disabled=cursor===0;$("next").disabled=cursor===data.records.length-1;
 $("stations").replaceChildren();
 for(const s of data.stations){
  const r=snap.latest[s.id],active=s.id===current.station;
  const desk=el("button","desk "+s.color+(active?" active":""));desk.type="button";
  desk.setAttribute("aria-pressed",String((selected||current.station)===s.id));
  const head=el("div","desk-head");head.append(el("span","room",s.room),el("span","dot "+(r?r.tone:"idle")));
  const bot=el("div","avatar");bot.setAttribute("aria-hidden","true");bot.append(el("div","antenna"),el("div","face"),el("div","base"));
  desk.append(head,bot,el("strong","",s.name),el("span","model-state",r?r.status:"Not reached in replay"));
  desk.addEventListener("click",()=>{selected=s.id;render();});$("stations").append(desk);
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
$("play").addEventListener("click",()=>{
 if(timer!==null){stop();return;}
 if(cursor===data.records.length-1){cursor=0;selected=null;render();}
 $("play").textContent="Pause";
 timer=setInterval(()=>{move(1);if(cursor===data.records.length-1)stop();},1800);
});
render();
})(typeof globalThis!=="undefined"?globalThis:this);
