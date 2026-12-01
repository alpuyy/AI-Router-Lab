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

const telemetryFixture={
  schema_version:"1.1",
  source:"9router_usage_history",
  status:"available",
  connection:"fresh",
  cursor:719,
  sync_age_seconds:0.2,
  stats:{
    records:20,
    input_tokens:680678,
    output_tokens:12899,
    reported_cost:0
  },
  stations:[{
    station:"nemotron",
    records:20,
    last_activity:at
  }],
  outcomes:{success:20},
  events:[{
    id:719,
    timestamp_utc:at,
    provider:"nvidia",
    model:"nvidia/nemotron-3.5-lightning-30b-a3b",
    station:"nemotron",
    status:"success",
    input_tokens:46328,
    output_tokens:132,
    reported_cost:0
  }]
};

let telemetryResponse=telemetryFixture;
let tick=null;


let clockOffset=0;

class TestClock extends Date {
  constructor(...args){
    super(...(args.length
      ?args:[Date.now()+clockOffset]));
  }

  static now(){
    return Date.now()+clockOffset;
  }
}

dispatch.routes.push({
  candidate:"nemotron",
  route:"synthetic-test-route",
  state:"unknown",
  remaining_seconds:0,
  last_http:null
});

const responses={
  "/api/dispatch":dispatch,
  "/api/quality":{
    status:"evaluated",
    decision:"REJECT"
  },
  "/api/events":{
    mode:"disconnected",
    source_status:"No log",
    events:[],
    latest:{}
  }
};

const ctx={
  Date:TestClock,
  document:{
    getElementById:id=>nodes[id]||null,
    createElement:()=>new Node()
  },
  localStorage:{
    getItem:k=>store[k]??null
  },
  fetch:async url=>{
    calls.push(url);

    if(url==="/api/telemetry"){
      return {
        ok:telemetryResponse!==null,
        json:async()=>telemetryResponse
      };
    }

    assert.ok(
      Object.hasOwn(responses,url),
      "Unexpected API: "+url
    );

    return {
      ok:true,
      json:async()=>responses[url]
    };
  },
  setInterval:fn=>{
    tick=fn;
    return 1;
  },
  addEventListener:()=>{},
  console
};

vm.createContext(ctx);
for(const n of ["director.js","meeting.js","mission.js","hq.js"])vm.runInContext(read(n),ctx);

const settle=()=>new Promise(resolve=>setImmediate(resolve));

(async()=>{
  await settle();

  // Preserve foundation assertions.
  assert.equal(nodes["hq-total"].textContent,"1");
  assert.equal(nodes["hq-attempts"].textContent,"1");
  assert.equal(nodes["hq-held"].textContent,"1");
  assert.equal(nodes["hq-actors"].children.length,7);
  assert.equal(
    nodes["hq-quality"].textContent,
    "Historical QA: REJECT · historical only"
  );

  // Validate exact local API boundary.
  assert.deepEqual(calls,[
    "/api/dispatch",
    "/api/quality",
    "/api/events",
    "/api/telemetry"
  ]);

  console.log("PASS: Four local API endpoints");

  // Fresh telemetry.
  assert.ok(
    nodes["hq-source"].textContent.includes("Telemetry: fresh")
  );

  assert.ok(
    nodes["room-server"].textContent.includes("20 records")
  );

  console.log("PASS: Fresh telemetry projection");

  // Agent selection.
  nodes["hq-agent-roster"].children[1].handlers.click();

  assert.equal(
    nodes["hq-agent-detail"].children[0].textContent,
    "Flint"
  );

  nodes["hq-agent-roster"].children[3].handlers.click();

  assert.equal(
    nodes["hq-agent-detail"].children[0].textContent,
    "Nemotron"
  );

  assert.ok(
    nodes["hq-agent-detail"].children.some(
      n=>String(n.textContent).includes("20 collected records")
    )
  );

  assert.ok(
    nodes["hq-agent-detail"].children.some(
      n=>String(n.textContent).includes(
        "Current execution unverified"
      )
    )
  );

  console.log("PASS: Historical agent evidence");

  // Console timeline.
  nodes["hq-console-tab"].handlers.click();

  assert.equal(
    nodes["hq-console-tab"].attrs["aria-pressed"],
    "true"
  );

  assert.ok(
    nodes["hq-timeline"].children.length>0
  );

  assert.ok(
    nodes["hq-timeline"].children.some(
      li=>li.children.some(
        body=>body.children.some(
          n=>String(n.textContent).includes("#719")
        )
      )
    )
  );

  console.log("PASS: Usage timeline");

  // Pause must prevent polling.
  nodes["hq-pause"].handlers.click();

  assert.equal(
    nodes["hq-pause"].textContent,
    "Resume updates"
  );

  const beforePause=calls.length;
  tick();
  await settle();

  assert.equal(calls.length,beforePause);

  console.log("PASS: Pause blocks polling");

  // Resume with stale telemetry.
  telemetryResponse={
    ...telemetryFixture,
    connection:"stale",
    sync_age_seconds:90
  };

  nodes["hq-pause"].handlers.click();
  await settle();

  assert.equal(
    nodes["hq-pause"].textContent,
    "Pause updates"
  );

  assert.equal(calls.length,beforePause+4);

  assert.ok(
    nodes["hq-source"].textContent.includes(
      "Telemetry: stale"
    )
  );

  console.log("PASS: Resume and stale telemetry");

  // Fresh recovery.
  telemetryResponse=telemetryFixture;
  tick();
  await settle();

  assert.ok(
    nodes["hq-source"].textContent.includes(
      "Telemetry: fresh"
    )
  );

  console.log("PASS: Stale-to-fresh recovery");

  // Unavailable telemetry response.
  telemetryResponse={
    status:"unavailable",
    connection:"unknown",
    events:[]
  };

  tick();
  await settle();

  assert.ok(
    nodes["hq-source"].textContent.includes(
      "Usage telemetry unavailable"
    )
  );

  console.log("PASS: Unavailable telemetry");

  // HTTP failure must not break HQ.
  telemetryResponse=null;
  tick();
  await settle();

  assert.equal(
    nodes["hq-actors"].children.length,
    7
  );

  assert.ok(
    nodes["hq-source"].textContent.includes(
      "Usage telemetry unavailable"
    )
  );

  assert.ok(
    calls.every(p=>[
      "/api/dispatch",
      "/api/events",
      "/api/quality",
      "/api/telemetry"
    ].includes(p))
  );

  console.log("PASS: Telemetry HTTP failure");

  // Restore fresh telemetry after the HTTP failure test.
  telemetryResponse=telemetryFixture;
  tick();
  await settle();

  const avatar=nodes["hq-actors"].children[3];

  assert.equal(avatar.attrs["data-activity"],"none");

  console.log("PASS: Avatar startup baseline");

  // New synthetic completion event.
  const completion={
    ...telemetryFixture.events[0],
    id:720,
    timestamp_utc:new Date().toISOString(),
    status:"success"
  };

  telemetryResponse={
    ...telemetryFixture,
    cursor:720,
    events:[completion,...telemetryFixture.events]
  };

  tick();
  await settle();

  assert.equal(avatar.attrs["data-activity"],"success");
  assert.equal(avatar.style["--x"],"85%");
  assert.equal(avatar.style["--y"],"86%");

  console.log("PASS: Avatar completion projection");

  // Repeated polling must not extend a completion signal.
  clockOffset=3000;
  tick();
  await settle();

  assert.equal(
    avatar.attrs["data-activity"],
    "success"
  );

  clockOffset=7000;
  tick();
  await settle();

  assert.equal(
    avatar.attrs["data-activity"],
    "none"
  );

  assert.ok(
    avatar.attrs["aria-label"].includes(
      "Historical usage observed"
    )
  );

  clockOffset=0;

  console.log("PASS: Avatar completion signal expires");
  console.log("PASS: Unknown policy preserves telemetry");


  // New synthetic error event.
  const failure={
    ...completion,
    id:721,
    timestamp_utc:new Date().toISOString(),
    status:"error"
  };

  telemetryResponse={
    ...telemetryFixture,
    cursor:721,
    events:[failure,completion]
  };

  tick();
  await settle();

  assert.equal(avatar.attrs["data-activity"],"error");
  assert.equal(avatar.style["--x"],"87%");
  assert.equal(avatar.style["--y"],"52%");

  console.log("PASS: Avatar error projection");

  clockOffset=11000;
  tick();
  await settle();

  assert.equal(
    avatar.attrs["data-activity"],
    "none"
  );

  clockOffset=0;

  console.log("PASS: Avatar error signal expires");


  // Rate limit is an observation, not policy cooldown.
  const limited={
    ...completion,
    id:722,
    timestamp_utc:new Date().toISOString(),
    status:"rate_limited"
  };

  telemetryResponse={
    ...telemetryFixture,
    cursor:722,
    events:[limited,failure]
  };

  tick();
  await settle();

  assert.equal(
    avatar.attrs["data-activity"],
    "rate_limited"
  );

  assert.ok(
    avatar.attrs["aria-label"].includes("rate limit")
  );

  console.log("PASS: Avatar rate limit projection");

  // A stale source must clear the activity signal.
  telemetryResponse={
    ...telemetryResponse,
    connection:"stale",
    sync_age_seconds:90
  };

  tick();
  await settle();

  assert.equal(avatar.attrs["data-activity"],"none");

  console.log("PASS: Stale source clears activity");

  // Recovery establishes a new baseline.
  telemetryResponse={
    ...telemetryResponse,
    connection:"fresh"
  };

  tick();
  await settle();

  assert.equal(avatar.attrs["data-activity"],"none");

  console.log("PASS: Recovery does not replay events");

  // A recently collected but old usage record
  // must not produce a new activity animation.
  telemetryResponse={
    ...telemetryResponse,
    cursor:723,
    events:[{
      ...completion,
      id:723,
      timestamp_utc:new Date(
        Date.now()-3600000
      ).toISOString()
    }]
  };

  tick();
  await settle();

  assert.equal(avatar.attrs["data-activity"],"none");

  console.log("PASS: Historical import does not animate");

  // Existing dispatch-policy position stays intact.
  const particle=nodes["hq-actors"].children[0];

  assert.ok(
    particle.attrs["aria-label"].includes(
      "REVIEW REQUIRED"
    )
  );

  assert.equal(particle.style["--x"],"82%");
  assert.equal(particle.style["--y"],"91%");

  console.log("PASS: Dispatch policy preserved");

  console.log("PASS: HQ V1.1 regression suite");

})().catch(error=>{
  console.error(error);
  process.exitCode=1;
});
