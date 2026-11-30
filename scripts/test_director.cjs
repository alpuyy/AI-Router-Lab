"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const D=require("../office/director.js");
const at="2026-11-30T11:00:00.000Z";
const brief={title:"Build dashboard",description:"No backend. Verify all buttons.",agent:"particle",priority:"normal",requests:5,minutes:5};
const s=D.add(D.empty(),brief,"a",at);
assert.equal(s.tasks[0].status,"queued");
assert.equal(s.history[0].action,"created");
const approved=D.change(s,"a","approve",at);
assert.equal(approved.tasks[0].status,"approved");
assert.equal(s.tasks[0].status,"queued");
assert.throws(()=>D.change(approved,"a","approve",at));
const cancelled=D.change(approved,"a","cancel",at);
assert.equal(cancelled.tasks[0].status,"cancelled");
assert.equal(cancelled.history.length,3);
assert.throws(()=>D.change(cancelled,"a","approve",at));
assert.throws(()=>D.change(cancelled,"a","cancel",at));
assert.throws(()=>D.add(s,brief,"a",at));
assert.throws(()=>D.clean({...brief,title:"   "}));
assert.throws(()=>D.clean({...brief,agent:"__proto__"}));
assert.throws(()=>D.clean({...brief,requests:0}));
assert.throws(()=>D.clean({...brief,minutes:31}));
assert.throws(()=>D.validate({version:2,tasks:[],history:[]}));
const high=D.add(s,{...brief,priority:"high"},"b",at);
assert.equal(D.list(high)[0].id,"b");
assert.deepEqual(D.counts(cancelled),{total:1,queued:0,approved:0,cancelled:1});
assert.equal(D.list(cancelled,"queued").length,0);
const html=fs.readFileSync(path.join(__dirname,"../office/director.html"),"utf8");
const js=fs.readFileSync(path.join(__dirname,"../office/director.js"),"utf8");
assert.ok(!/\bfetch\s*\(|WebSocket|XMLHttpRequest|\.innerHTML\s*=/.test(js));
class Node{
 constructor(){this.children=[];this.handlers={};this.value="";this.textContent="";}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;}
 addEventListener(k,v){this.handlers[k]=v;}
 reset(){}
}
const storage=new Map();
let confirmed=true,uid=0;
function boot(){
 const ids=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Node()]));
 Object.assign(ids["task-agent"],{value:"particle"});ids["task-filter"].value="all";
 ids["task-title"].value=brief.title;ids["task-description"].value=brief.description;
 ids["task-priority"].value="normal";ids["task-requests"].value="5";ids["task-minutes"].value="5";
 vm.runInNewContext(js,{document:{getElementById:id=>ids[id],createElement:()=>new Node()},
  localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},
  crypto:{randomUUID:()=>"test-"+(++uid)},confirm:()=>confirmed,addEventListener:()=>{}});
 return ids;
}
let ids=boot();ids["task-form"].handlers.submit({preventDefault(){}});
assert.equal(ids["count-queued"].textContent,"1");
assert.equal(JSON.parse(storage.get(D.KEY)).tasks.length,1);
ids=boot();assert.equal(ids["count-total"].textContent,"1");
let actions=ids["task-list"].children[0].children.at(-1);
confirmed=false;actions.children[0].handlers.click();
assert.equal(ids["count-queued"].textContent,"1");
confirmed=true;actions.children[0].handlers.click();
assert.equal(ids["count-approved"].textContent,"1");
actions=ids["task-list"].children[0].children.at(-1);
actions.children[0].handlers.click();
assert.equal(ids["count-cancelled"].textContent,"1");
ids["task-filter"].value="queued";ids["task-filter"].handlers.change();
assert.equal(ids["task-list"].children[0].textContent,"No plans in this view.");
assert.equal(JSON.parse(storage.get(D.KEY)).history.length,3);
storage.set(D.KEY,"invalid json");ids=boot();assert.equal(ids["create-task"].disabled,true);
assert.equal(storage.get(D.KEY),"invalid json");
console.log("PASS: Director validation, approval/cancellation transitions, local persistence, filters, confirmation and corrupt-store protection (DOM double).");
