// Independent simulated DOM checks; not real browser/E2E acceptance.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const source = fs.readFileSync(process.argv[2] || 'benchmarks/multi-file/flint/script.js', 'utf8');
const storage = new Map();
function boot(initial = storage) {
  const elements = new Map();
  const make = () => {
    const classes = new Set(); const listeners = {};
    const el = { value:'', textContent:'', dataset:{}, children:[], listeners, attrs:{},
      classList:{add:(x)=>classes.add(x),remove:(x)=>classes.delete(x),contains:(x)=>classes.has(x),toggle:(x,v)=>v?classes.add(x):classes.delete(x)},
      append(...nodes){this.children.push(...nodes)},setAttribute(k,v){this.attrs[k]=v},focus(){this.focused=true},
      addEventListener(k,fn){(listeners[k] ||= []).push(fn)},emit(k,event={}){for(const fn of listeners[k]||[])fn({target:this,preventDefault(){},...event})},
      reset(){this.emit('reset')},querySelector(){return this.label ||= make()},
      set innerHTML(v){this.html=v;this.children=[]},get innerHTML(){return this.html||''}
    };return el;
  };
  const get = id => {if(!elements.has(id)) elements.set(id,make());return elements.get(id)};
  get('statusFilter').value=get('priorityFilter').value='all';get('taskModal').classList.add('hidden');get('deleteModal').classList.add('hidden');
  const document={getElementById:get,createElement:make,documentElement:make()};
  const context={document,window:{matchMedia:()=>({matches:false})},localStorage:{getItem:k=>initial.get(k)??null,setItem:(k,v)=>initial.set(k,v)}};
  vm.createContext(context);vm.runInContext(source,context);
  return {get,document,eval:expr=>vm.runInContext(expr,context),list:()=>JSON.parse(vm.runInContext('JSON.stringify(tasks)',context))};
}
let a=boot(), count=0;const check=(name,fn)=>{fn();console.log('PASS',name);count++};
const g=id=>a.get(id);const emit=(id,event='click',args)=>g(id).emit(event,args);
const form=(title,description,priority,status)=>{g('taskTitle').value=title;g('taskDescription').value=description;g('taskPriority').value=priority;g('taskStatus').value=status;emit('taskForm','submit')};
const select=(id,value)=>{g(id).value=value;emit(id,'change')};
const shown=()=>g('taskList').children.map(card=>card.children[0].children[0].textContent);
const action=(id,danger=false)=>emit('taskList','click',{target:{closest:()=>({dataset:{id},classList:{contains:()=>danger}})}});
check('empty initial state',()=>assert.match(g('taskList').innerHTML,/No tasks yet/));
check('open add form',()=>{emit('openTaskForm');assert(!g('taskModal').classList.contains('hidden'))});
check('reject blank title',()=>{form('  ','','Medium','To Do');assert.equal(a.list().length,0);assert.equal(g('taskTitle').attrs['aria-invalid'],'true')});
check('create task and trim fields',()=>{form(' Alpha ',' Find Me ','Medium','To Do');assert.equal(a.list()[0].title,'Alpha');assert.equal(a.list()[0].description,'Find Me')});
check('render created task',()=>assert.deepEqual(shown(),['Alpha']));
check('save and restore from storage',()=>assert.deepEqual(boot().list(),a.list()));
check('edit existing task',()=>{action(a.list()[0].id);assert.equal(g('taskTitle').value,'Alpha');form('Alpha edited','Find Me','High','In Progress');assert.equal(a.list().length,1);assert.equal(a.list()[0].title,'Alpha edited')});
check('update priority and status',()=>{assert.equal(a.list()[0].priority,'High');assert.equal(a.list()[0].status,'In Progress')});
check('create second task',()=>{emit('openTaskForm');form('Beta','Other','Low','Done');assert.equal(a.list().length,2)});
check('case-insensitive title search',()=>{g('taskSearch').value='ALPHA';emit('taskSearch','input');assert.deepEqual(shown(),['Alpha edited'])});
check('description search',()=>{g('taskSearch').value='find me';emit('taskSearch','input');assert.deepEqual(shown(),['Alpha edited'])});
check('combined search and filters',()=>{select('statusFilter','In Progress');select('priorityFilter','High');assert.deepEqual(shown(),['Alpha edited'])});
check('no-match empty state',()=>{select('priorityFilter','Low');assert.match(g('taskList').innerHTML,/No tasks match/)});
check('clear filters shows both',()=>{g('taskSearch').value='';emit('taskSearch','input');select('statusFilter','all');select('priorityFilter','all');assert.deepEqual(shown(),['Alpha edited','Beta'])});
check('statistics reflect all statuses',()=>{const html=g('statsGrid').innerHTML;assert.match(html,/To Do<\/p>\s*<p class="stat-value">0/);assert.match(html,/In Progress<\/p>\s*<p class="stat-value">1/);assert.match(html,/Done<\/p>\s*<p class="stat-value">1/)});
check('delete opens confirmation',()=>{action(a.list()[0].id,true);assert(!g('deleteModal').classList.contains('hidden'));assert.equal(a.list().length,2)});
check('cancel delete retains task',()=>{emit('cancelDelete');assert(g('deleteModal').classList.contains('hidden'));assert.equal(a.list().length,2)});
check('confirm deletion removes task',()=>{action(a.list()[0].id,true);emit('confirmDelete');assert.deepEqual(shown(),['Beta']);assert.equal(a.list().length,1)});
check('delete persisted on reload',()=>assert.deepEqual(boot().list(),a.list()));
check('toggle dark and persist',()=>{emit('themeToggle');assert.equal(a.document.documentElement.dataset.theme,'dark');assert.equal(boot().document.documentElement.dataset.theme,'dark')});
check('toggle back to light',()=>{emit('themeToggle');assert.equal(a.document.documentElement.dataset.theme,'light');assert.equal(storage.get('taskflow.theme'),'light')});
check('invalid JSON fallback',()=>assert.equal(boot(new Map([['taskflow.tasks','{']])).list().length,0));
console.log(`${count}/${count} simulated DOM/storage checks passed; not browser E2E.`);
