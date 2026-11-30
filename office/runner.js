(function(root){
"use strict";
function envelope(task){
 if(!task||task.status!=="approved")throw Error("Choose an approved plan.");
 const {id,title,description,agent,priority,requests,minutes,status}=task;
 return {schema_version:1,recipe:"offline_job_package",evidence_kind:"operator_exported",task:{id,title,description,agent,priority,requests,minutes,status}};
}
if(typeof module==="object"&&module.exports){module.exports={envelope};return;}
const D=root.DirectorData,$=id=>document.getElementById(id);
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
function plans(){const raw=localStorage.getItem(D.KEY);return D.validate(raw===null?D.empty():JSON.parse(raw)).tasks.filter(t=>t.status==="approved");}
function options(){
 const prior=$("runner-plan").value;$("runner-plan").replaceChildren();
 try{
  const tasks=plans();
  for(const task of tasks){const option=el("option",task.title);option.value=task.id;$("runner-plan").append(option);}
  if(!tasks.length){const option=el("option","No approved plans");option.value="";$("runner-plan").append(option);}
  else $("runner-plan").value=tasks.some(t=>t.id===prior)?prior:tasks[0].id;
  $("runner-export").disabled=!tasks.length;
  $("runner-detail").textContent=tasks.length?"Export only the selected approved plan.":"Approve a plan in Director first, or use the offline demo.";
 }catch{$("runner-export").disabled=true;$("runner-detail").textContent="Task store unreadable. No data changed.";}
}
$("runner-export").addEventListener("click",()=>{
 try{
  const job=envelope(plans().find(t=>t.id===$("runner-plan").value));
  if(!root.confirm("Download the selected brief to a local JSON file? Do not share sensitive task content."))return;
  const url=URL.createObjectURL(new Blob([JSON.stringify(job,null,2)+"\n"],{type:"application/json"}));
  const a=el("a");a.href=url;a.download="office-job-"+job.task.id+".json";document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  $("export-note").textContent="Job download requested. No execution performed.";
 }catch(e){$("export-note").textContent=e.message;}
});
root.addEventListener("storage",e=>{if(e.key===D.KEY||e.key===null)options();});
async function load(){
 try{
  const r=await fetch("/api/runner",{cache:"no-store"});if(!r.ok)throw Error("Unavailable");
  const report=await r.json();
  $("run-message").textContent=report.message;
  $("run-decision").textContent=report.status==="evaluated"?report.decision:"No evaluated run";
  if(report.status!=="evaluated")return;
  const gateway=report.executor==="single_gateway_text_worker";
  $("request-label").textContent=gateway?"Gateway attempts (upstream unknown)":"Provider requests";
  $("run-requests").textContent=String(gateway?report.gateway_attempts:report.provider_requests??"Unknown");
  $("run-route").textContent=gateway?(report.requested_route+" / "+(report.http_status??"Unknown")):"Not applicable";
  $("run-usage").textContent=gateway?((report.usage?.input_tokens??"Unknown")+" / "+(report.usage?.output_tokens??"Unknown")):"Not applicable";
  $("run-billing").textContent=gateway?"Unknown":"No provider calls";
  $("run-duration").textContent=String(report.elapsed_ms);
  $("run-id").textContent=report.run_id;
  $("run-kind").textContent=report.evidence_kind+" · "+report.executor;
  $("run-acceptance").textContent=report.task_acceptance;
  for(const c of report.checks){const li=el("li");li.append(el("span",c.name),el("strong",c.status.toUpperCase()));$("run-checks").append(li);}
  for(const name of [...report.artifacts,"report.json"]){$("run-files").append(el("li",name));}
 }catch{$("run-decision").textContent="Unavailable";$("run-message").textContent="Start with --runner-demo, --run-plan or an explicitly authorized --provider-plan.";}
}
options();load();
})(typeof globalThis!=="undefined"?globalThis:this);
