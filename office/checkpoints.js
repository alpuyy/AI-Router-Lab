/* Curated historical research checkpoints, not raw gateway traces. */
(function(root){
"use strict";
const records=[
{id:"BP-03",station:"pickle",title:"TaskFlow baseline",route:"OpenCode native · Big Pickle",status:"Archived",tone:"ok",room:"Development",duration:"315.077 s · shell wall time",qa:"36/36 + 6/6 agent self-checks",detail:"Three original files archived. Browser feedback positive, but not itemized.",evidence:"experiments/big-pickle-native.md"},
{id:"OR-01",station:"particle",title:"Frontend candidate",route:"Codex + 9Router · OpenRouter",status:"Archived",tone:"ok",room:"Frontend studio",duration:"309 s · Codex Worked for",qa:"21/21 isolated logic checks",detail:"Operator preferred this UI. Session tokens and actual billing unknown.",evidence:"experiments/particle-1-review.md"},
{id:"OR-02",station:"flint",title:"Compact implementation",route:"Codex + 9Router · OpenRouter",status:"Archived",tone:"ok",room:"Development",duration:"Approx. 660 s · operator estimate",qa:"22/22 simulated DOM/storage checks",detail:"Compact source, simpler visual design. Daily delta attribution conditional.",evidence:"experiments/flint-review.md"},
{id:"OR-03",station:"router",title:"OpenRouter quota interruption",route:"OpenRouter · Nemotron Lightning",status:"Quota limited (historical)",tone:"warn",room:"Cooldown room",duration:"2 s · minimal response only",qa:"Technical screening blocked by HTTP 429",detail:"Daily quota exhausted. This is not a demonstrated coding failure or current availability claim.",evidence:"experiments/nemotron-nv01-review.md"},
{id:"NV-01",station:"nemotron",title:"Generation failure",route:"Codex + 9Router · NVIDIA NIM",status:"Core creation failed",tone:"bad",room:"QA lab",duration:"95 s · Codex Worked for",qa:"5/11 diagnostic VM checks",detail:"Add Task failed despite syntax pass. Search missing. Original source preserved.",evidence:"experiments/nemotron-nv01-review.md"},
{id:"NV-02",station:"nemotron",title:"Partial recovery",route:"Codex + 9Router · NVIDIA NIM",status:"Partial repair",tone:"warn",room:"QA lab",duration:"102 s · Codex Worked for",qa:"7/11 diagnostic VM checks",detail:"Two checks recovered, zero new failures observed in the same harness. Four failures remain; not full acceptance.",evidence:"experiments/nemotron-nv02-review.md"},
{id:"NV-03",station:"nemotron",title:"Guided remediation regression",route:"Codex + 9Router · NVIDIA NIM",status:"Rejected candidate",tone:"bad",room:"QA lab",duration:"163 s · Codex Worked for",qa:"Operator browser: creation and edit fail; 12 pending",detail:"Creation regressed relative to NV-02. Syntax passes; init() missing invocation. No comparable diagnostic score. Archives preserved.",evidence:"experiments/nemotron-nv03-review.md"}
];
const stations=[
{id:"pickle",name:"Big Pickle",initial:"BP",room:"Development",color:"mint"},
{id:"particle",name:"Particle-1",initial:"P1",room:"Frontend studio",color:"violet"},
{id:"flint",name:"Flint",initial:"FL",room:"Development",color:"amber"},
{id:"router",name:"OpenRouter",initial:"OR",room:"Cooldown room",color:"blue"},
{id:"nemotron",name:"Nemotron",initial:"NV",room:"QA lab",color:"lime"}
];
const api={records,stations};
if(typeof module==="object"&&module.exports)module.exports=api;else root.OfficeData=api;
})(typeof globalThis!=="undefined"?globalThis:this);
