"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const H=require("../office/hq.js"),D=require("../office/director.js"),M=require("../office/meeting.js"),P=require("../office/mission.js");
const route="openrouter/particle-ai/particle-1:free",at="2026-12-01T02:34:14.000Z";
const plan={id:"test-1",title:"Actual plan",description:"Review proposal",agent:"particle",priority:"high",requests:1,minutes:3,status:"approved",created:at,updated:at};
const dispatch={status:"available",total_jobs:1,total_budget:1,total_attempts:1,routes:[{candidate:"particle",route,state:"review_required",remaining_seconds:0,last_http:503}],jobs:[{task_id:plan.id,route,budget:1,used:1,last_outcome:"HOLD"}],timeline:[{task_id:plan.id,at,outcome:"HOLD",http_status:503,evidence:"operator_imported_receipt"}]};
const d={version:1,tasks:[plan],history:[{id:plan.id,action:"approved",at}]};
assert.equal(H.agentView("particle",dispatch,null).state,"REVIEW REQUIRED");
assert.deepEqual(H.agentView("particle",dispatch,null).position,[82,91]);
assert.equal(H.agentView("particle",{...dispatch,routes:[{...dispatch.routes[0],state:"cooldown",remaining_seconds:10}]},null).state,"COOLDOWN");
assert.equal(H.resources(dispatch).used,1);
assert.equal(H.resources(null).used,null);
assert.equal(H.sourceView(null).state,"Unknown");
assert.equal(H.sourceView({health:{state:"file_growth_observed",recognized_lines:2,last_read_age_seconds:0}}).state,"File growth observed");
assert.equal(H.timeline(d.tasks,d.history,[],dispatch).length,2);
assert.ok(H.timeline(d.tasks,d.history,[],dispatch).some(r=>r.title.includes("HTTP 503")));
assert.equal(P.compose(d.tasks,[],dispatch).missions[0].state,"BUDGET_EXHAUSTED");
const read=n=>fs.readFileSync(path.join(__dirname,"../office/",n),"utf8");
const html=read("hq.html"),js=read("hq.js"),nodes={};
class Node {constructor(){this.children=[];this.attrs={};this.handlers={};this.style={setProperty:(k,v)=>{this.style[k]=v}};this.value="active";}
 append(...n){this.children.push(...n)} replaceChildren(...n){this.children=n} setAttribute(k,v){this.attrs[k]=v} addEventListener(k,v){this.handlers[k]=v}}
for(const m of html.matchAll(/id="([^"]+)"/g))nodes[m[1]]=new Node();
for(const m of js.matchAll(/\$\("([^"]+)"\)/g))assert.ok(nodes[m[1]],m[1]);
for(const url of ["/director","/meeting","/mission","/quality","/dispatch","/runner","/operations"])assert.ok(html.includes('href="'+url+'"'));
assert.ok(!/localStorage\.setItem|\.innerHTML\s*=|method\s*:\s*["']POST/.test(js));
const calls=[],store={[D.KEY]:JSON.stringify(d),[M.KEY]:JSON.stringify(M.empty())};
const ctx={document:{getElementById:id=>nodes[id]||null,createElement:()=>new Node()},localStorage:{getItem:k=>store[k]??null},fetch:async url=>{calls.push(url);return {ok:true,json:async()=>url==="/api/dispatch"?dispatch:url==="/api/quality"?{status:"evaluated",decision:"REJECT"}:{mode:"disconnected",source_status:"No log",events:[],latest:{}}}},setInterval:()=>1,addEventListener:()=>{},console};
vm.createContext(ctx);
for(const n of ["director.js","meeting.js","mission.js","hq.js"])vm.runInContext(read(n),ctx);
setImmediate(()=>{
 assert.equal(nodes["hq-total"].textContent,"1");assert.equal(nodes["hq-attempts"].textContent,"1");assert.equal(nodes["hq-held"].textContent,"1");assert.equal(nodes["hq-actors"].children.length,7);assert.equal(nodes["hq-quality"].textContent,"Historical QA: REJECT · historical only");
 nodes["hq-agent-roster"].children[1].handlers.click();assert.equal(nodes["hq-agent-detail"].children[0].textContent,"Flint");
 nodes["hq-console-tab"].handlers.click();assert.equal(nodes["hq-console-tab"].attrs["aria-pressed"],"true");
 nodes["hq-pause"].handlers.click();assert.equal(nodes["hq-pause"].textContent,"Resume updates");assert.equal(calls.length,3);
 assert.ok(calls.every(p=>["/api/dispatch","/api/events","/api/quality"].includes(p)));
 console.log("PASS: HQ evidence projection, navigation, local API boundaries, DOM rendering, agent selection, timeline tabs and pause (DOM double).");
});
