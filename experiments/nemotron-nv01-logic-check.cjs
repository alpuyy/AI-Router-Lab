// Diagnostic tests on the original source, using DOM/storage stubs, not browser E2E.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const source = fs.readFileSync(process.argv[2] || 'benchmarks/multi-file/nemotron-lightning-nvidia/script.js', 'utf8');
function boot(seed = []) {
  const elements = new Map(), storage = new Map([['task-dashboard-v1',JSON.stringify({tasks:seed,theme:'light'})]]);
  function make() {
    const listeners = {}, sub = new Map();
    return {value:'',textContent:'',innerHTML:'',style:{setProperty(){}},dataset:{},children:[],listeners,
      classList:{toggle(){}},setAttribute(){},appendChild(n){this.children.push(n)},remove(){},focus(){},reset(){},scrollIntoView(){},contains(){return false},
      querySelector(k){if(k==='.validation-error')return null;if(!sub.has(k))sub.set(k,make());return sub.get(k)},
      addEventListener(k,f){listeners[k]=f}};
  }
  const get = id => {if(!elements.has(id))elements.set(id,make());return elements.get(id)};
  const doc={getElementById:get,querySelectorAll:()=>[],querySelector:()=>null,createElement:make,body:make(),documentElement:make(),addEventListener(){}};
  get('taskTitle').parentElement=make();get('taskPriority').value='medium';get('taskStatus').value='todo';
  const context=vm.createContext({document:doc,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},console,confirm:()=>true,setTimeout(){},getComputedStyle:()=>({getPropertyValue:()=>''})});
  let initError;try{vm.runInContext(source,context)}catch(e){initError=e}
  return {get,context,initError,storage,eval:s=>vm.runInContext(s,context)};
}
let pass=0,fail=0;
function check(name,fn){try{fn();pass++;console.log('PASS',name)}catch(e){fail++;console.log('FAIL',name,'—',e.message)}}
const a=boot();
check('initialization without exception',()=>{if(a.initError)throw a.initError});
check('submit handler registered',()=>assert.equal(typeof a.get('taskForm').listeners.submit,'function'));
check('create task via form submit',()=>{a.get('taskTitle').value='Test task';a.get('taskForm').listeners.submit({preventDefault(){}});assert.equal(a.eval('state.tasks.length'),1)});
const b=boot();
check('createTask with explicit task object',()=>{b.eval("createTask({title:'Test',priority:'medium',status:'todo'})");assert.equal(b.eval('state.tasks.length'),1)});
const seed=[{id:'a',title:'Alpha',priority:'low',status:'todo'},{id:'b',title:'Beta',priority:'high',status:'in-progress'}];const c=boot(seed);
check('status-only filter includes matching task',()=>assert.equal(c.eval("state.tasks.filter(createTaskFilter('todo',undefined)).length"),1));
check('priority-only filter includes matching task',()=>assert.equal(c.eval("state.tasks.filter(createTaskFilter(undefined,'high')).length"),1));
check('explicit combined filter predicate',()=>assert.equal(c.eval("state.tasks.filter(createTaskFilter('in-progress','high')).length"),1));
check('global statistics preserved after filtering',()=>{c.eval("updateFilters('todo','all')");assert.equal(c.get('totalTasks').textContent,2)});
check('seeded task update',()=>{c.eval("updateTask('a',{title:'Edited'})");assert.equal(c.eval("state.tasks.find(t=>t.id==='a').title"),'Edited')});
check('seeded task deletion',()=>{c.eval("deleteTask('a')");assert.equal(c.eval('state.tasks.length'),1)});
check('theme toggles and persists',()=>{c.eval('toggleTheme()');assert.equal(JSON.parse(c.storage.get('task-dashboard-v1')).theme,'dark')});
console.log(`${pass}/${pass+fail} checks passed; ${fail} failed. Diagnostic VM stubs, not browser E2E.`);
process.exitCode=fail?1:0;
