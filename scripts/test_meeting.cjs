"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const M=require("../office/meeting.js"),D=require("../office/director.js");
const at="2026-11-30T12:00:00.000Z";
const brief={title:"Dashboard",description:"Review scope and tests.",agent:"particle",priority:"normal",requests:5,minutes:5};
const queued=D.add(D.empty(),brief,"task-1",at);
const approved=D.change(queued,"task-1","approve",at),task=approved.tasks[0];
assert.throws(()=>M.prepare(M.empty(),queued.tasks[0],at));
let s=M.prepare(M.empty(),task,at);
assert.throws(()=>M.prepare(s,task,at));
assert.throws(()=>M.record(s,task,"developer","handoff","x",at));
assert.throws(()=>M.record(s,task,"planner","handoff"," ",at));
const blocked=M.record(s,task,"planner","blocked","Missing criteria",at);
assert.equal(M.phase(blocked.workflows[0]),"blocked");
assert.throws(()=>M.record(blocked,task,"developer","handoff","x",at));
assert.throws(()=>M.record(s,{...task,status:"cancelled"},"planner","handoff","x",at));
for(const stage of M.STAGES.slice(0,4))s=M.record(s,task,stage.id,"handoff","Operator evidence",at);
assert.equal(M.phase(s.workflows[0]),"human_review");
assert.equal(s.workflows[0].records.length,4);
assert.ok(s.workflows[0].records.every(x=>x.evidence==="operator_reported"));
assert.throws(()=>M.record(s,task,"director","handoff","x",at));
assert.equal(M.demo(4).length,4);assert.ok(M.demo(4).every(x=>x.evidence==="simulated"));
assert.throws(()=>M.demo(5));
const html=fs.readFileSync(path.join(__dirname,"../office/meeting.html"),"utf8");
const js=fs.readFileSync(path.join(__dirname,"../office/meeting.js"),"utf8");
assert.ok(!/\bfetch\s*\(|WebSocket|XMLHttpRequest|\.innerHTML\s*=/.test(js));
class Node{
 constructor(){this.children=[];this.handlers={};this.value="";this.textContent="";}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;}
 addEventListener(k,v){this.handlers[k]=v;}
 setAttribute(){}
}
const storage=new Map([[D.KEY,JSON.stringify(approved)]]);let tick=null,storageHandler;
function boot(){
 const nodes=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Node()]));
 vm.runInNewContext(js,{DirectorData:D,document:{getElementById:k=>nodes[k],createElement:()=>new Node()},
 localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},setInterval:fn=>{tick=fn;return 1;},clearInterval:()=>{tick=null;},
 addEventListener:(k,fn)=>{if(k==="storage")storageHandler=fn;}});
 return nodes;
}
let n=boot();assert.equal(n["role-cards"].children.length,5);
n["demo-play"].handlers.click();for(let i=0;i<4;i++)tick();
assert.equal(n["meeting-status"].textContent,"HUMAN REVIEW REQUIRED");
assert.equal(tick,null);assert.equal(storage.has(M.KEY),false);
n["plan-mode"].handlers.click();n.prepare.handlers.click();
assert.equal(n["stage-title"].textContent,"Planner");
n["handoff-note"].value="Scope reviewed by operator";n["record-pass"].handlers.click();
assert.equal(n["stage-title"].textContent,"Developer");
n=boot();n["plan-mode"].handlers.click();
assert.equal(n["stage-title"].textContent,"Developer");
storage.set(D.KEY,JSON.stringify(D.change(approved,"task-1","cancel",at)));
storageHandler({key:D.KEY});
assert.equal(n["meeting-status"].textContent,"PLAN INACTIVE");
assert.equal(n["record-pass"].disabled,true);
assert.equal(JSON.parse(storage.get(M.KEY)).workflows[0].records.length,1);
console.log("PASS: Meeting Room synthetic replay, approved-plan eligibility, ordered handoffs, blocking, persistence and cancellation (DOM double).");
