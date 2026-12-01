"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const data=require("../office/checkpoints.js");
const replay=require("../office/replay.js");
assert.equal(replay.validate(data),true);
assert.equal(data.records.length,7);
assert.equal(replay.snapshot(data.records,6).latest.nemotron.id,"NV-03");
assert.equal(replay.snapshot(data.records,0).active.id,"BP-03");
assert.equal(Object.keys(replay.snapshot(data.records,0).latest).length,1);
assert.equal(replay.snapshot(data.records,4).latest.nemotron.id,"NV-01");
assert.equal(replay.snapshot(data.records,5).latest.nemotron.id,"NV-02");
assert.equal(replay.snapshot(data.records,5).latest.router.id,"OR-03");
assert.equal(replay.next(0,6,-1),0);
assert.equal(replay.next(6,7,1),6);
assert.throws(()=>replay.snapshot(data.records,7),RangeError);
assert.throws(()=>replay.validate({...data,records:[data.records[0],data.records[0]]}));
for(const r of data.records)assert.ok(fs.existsSync(path.join(__dirname,"..",r.evidence)),r.evidence);
const html=fs.readFileSync(path.join(__dirname,"../office/index.html"),"utf8");
const js=fs.readFileSync(path.join(__dirname,"../office/replay.js"),"utf8");
for(const match of js.matchAll(/\$\("([^"]+)"\)/g))assert.ok(html.includes('id="'+match[1]+'"'),match[1]);
assert.ok(!/\bfetch\s*\(|WebSocket|XMLHttpRequest/.test(js));
assert.ok(html.includes("Not live"));
console.log("PASS: Office checkpoint validation, replay boundaries, historical state, evidence references and static DOM IDs (not browser E2E).");

assert.deepEqual(replay.position("router",data.records[3]),[420,393]);
assert.deepEqual(replay.position("nemotron",data.records[4]),[803,196]);
assert.deepEqual(replay.position("nemotron",data.records[5]),[653,204]);
assert.notDeepEqual(replay.position("particle",null),replay.position("particle",data.records[1]));
const vm=require("node:vm");
class Node {
 constructor(){this.children=[];this.handlers={};this.attrs={};this.style={setProperty:(k,v)=>{this.style[k]=v;}};this.value="1";}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;}
 setAttribute(k,v){this.attrs[k]=v;}
 addEventListener(k,v){this.handlers[k]=v;}
}
const nodes=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Node()]));
let tick=null,delay=null;
vm.runInNewContext(js,{OfficeData:data,document:{getElementById:id=>nodes[id],createElement:()=>new Node()},setInterval:(fn,ms)=>{tick=fn;delay=ms;return 1;},clearInterval:()=>{tick=null;}});
assert.equal(nodes.stations.children.length,5);
assert.equal(nodes["detail-name"].textContent,"Nemotron");
assert.equal(nodes.feed.children.length,7);
assert.equal(nodes.reached.textContent,"5");assert.equal(nodes.attention.textContent,"2");
const actor=nodes.stations.children[3];
nodes.reset.handlers.click();assert.equal(nodes.feed.children.length,1);
assert.equal(nodes.reached.textContent,"1");assert.equal(nodes.attention.textContent,"0");
assert.equal(nodes.stations.children[3],actor);
nodes.timeline.children[3].handlers.click();assert.equal(nodes["detail-name"].textContent,"OpenRouter");
assert.equal(nodes.attention.textContent,"1");
actor.handlers.click();assert.equal(actor.attrs["aria-pressed"],"true");
nodes.speed.value="2";nodes.play.handlers.click();assert.equal(delay,900);
tick();assert.equal(nodes["detail-name"].textContent,"Nemotron");
tick();assert.equal(nodes.position.textContent,"6 / 7");
tick();assert.equal(nodes.position.textContent,"7 / 7");assert.equal(tick,null);
assert.equal(nodes.play.textContent,"Play replay");
console.log("PASS: Pixel campus coordinates, persistent avatar nodes, director counts, reset, inspector selection, replay speed and stop (DOM double).");

require("node:child_process").execFileSync("python3",[path.join(__dirname,"test_office_live.py")],{stdio:"inherit"});
require("node:child_process").execFileSync(process.execPath,["--check",path.join(__dirname,"../office/local.js")],{stdio:"inherit"});

require("./test_director.cjs");

require("node:child_process").execFileSync("python3",[path.join(__dirname,"test_quality_gate.py")],{stdio:"inherit"});
require("node:child_process").execFileSync(process.execPath,["--check",path.join(__dirname,"../office/quality.js")],{stdio:"inherit"});

require("./test_meeting.cjs");

require("node:child_process").execFileSync("python3",[path.join(__dirname,"test_office_runner.py")],{stdio:"inherit"});
const runner=require("../office/runner.js");
assert.throws(()=>runner.envelope({status:"queued"}));
assert.equal(runner.envelope({status:"approved",id:"a",title:"x",description:"y",agent:"auto",priority:"normal",requests:5,minutes:5}).recipe,"offline_job_package");
require("node:child_process").execFileSync(process.execPath,["--check",path.join(__dirname,"../office/runner.js")],{stdio:"inherit"});

require("node:child_process").execFileSync("python3",[path.join(__dirname,"test_provider_worker.py")],{stdio:"inherit"});

require("node:child_process").execFileSync("python3",[path.join(__dirname,"test_dispatch_ledger.py")],{stdio:"inherit"});
require("node:child_process").execFileSync(process.execPath,["--check",path.join(__dirname,"../office/dispatch.js")],{stdio:"inherit"});

require("./test_mission.cjs");
require("node:child_process").execFileSync(process.execPath,["--check",path.join(__dirname,"../office/mission.js")],{stdio:"inherit"});

require("./test_hq.cjs");
require("node:child_process").execFileSync(process.execPath,["--check",path.join(__dirname,"../office/hq.js")],{stdio:"inherit"});
