"use strict";
function parseCSV(text) {
  const rows=[]; let row=[],field="",quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(c==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++;}else quoted=!quoted;}
    else if(c===","&&!quoted){row.push(field);field="";}
    else if((c==="\n"||c==="\r")&&!quoted){if(c==="\r"&&text[i+1]==="\n")i++;row.push(field);if(row.some(Boolean))rows.push(row);row=[];field="";}
    else field+=c;
  }
  if(quoted)throw Error("Unclosed CSV quote");
  if(field||row.length){row.push(field);rows.push(row);}
  const headers=rows.shift()||[];if(!headers.length)throw Error("Empty CSV");
  return rows.map(r=>{if(r.length!==headers.length)throw Error("CSV column mismatch");return Object.fromEntries(headers.map((h,i)=>[h,r[i]]));});
}
function summarizeTokens(rows){
  const baseline=rows.find(r=>r.experiment==="A");
  if(!baseline||!(Number(baseline.total_tokens)>0))throw Error("Missing baseline");
  return rows.map(r=>{
    const total=Number(r.total_tokens);
    if(!Number.isFinite(total)||Number(r.input_tokens)+Number(r.output_tokens)!==total)throw Error("Token total mismatch");
    return {...r,total,change:(total/Number(baseline.total_tokens)-1)*100};
  });
}
const $=id=>document.getElementById(id);
const fmt=n=>Number(n).toLocaleString("en-US");
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const github="https://github.com/alpuyy/AI-Router-Lab/tree/main/";
const sourceMap={"Gemini|Gemini 3.5 Flash-Lite":"gemini-flash-lite","OpenCode|Big Pickle":"opencode-big-pickle","OpenRouter|Nemotron 3.5 Lightning Free":"openrouter-nemotron","NVIDIA|Nemotron 3.5 Lightning":"nvidia-nemotron","OpenCode|Nemotron 3.5 Lightning Free":"opencode-nemotron"};
const tokenNames={A:"A — RTK only",B:"B — Headroom 3 s",C:"C — Headroom 10 s"};
function table(target,headers,rows){
 const t=el("table"),head=el("thead"),hr=el("tr");
 for(const label of headers){const h=el("th",label);h.scope="col";hr.append(h);}head.append(hr);t.append(head);
 const body=el("tbody");for(const row of rows){const tr=el("tr");for(const item of row)tr.append(el("td",item));body.append(tr);}t.append(body);target.replaceChildren(t);
}
async function load(name){const response=await fetch("datasets/"+name+".csv");if(!response.ok)throw Error(name+" could not be loaded");return parseCSV(await response.text());}
function renderTokens(rows){
 const key=$("metric").value,max=Math.max(1,...rows.map(r=>Number(r[key]))),chart=$("token-chart");chart.replaceChildren();
 for(const r of rows){const wrap=el("div"),label=el("div",undefined,"bar-label");label.append(el("span",tokenNames[r.experiment]||r.experiment),el("strong",fmt(r[key])));const track=el("div",undefined,"track"),bar=el("div",undefined,"bar "+r.experiment.toLowerCase());bar.style.width=(Number(r[key])/max*100)+"%";track.setAttribute("aria-hidden","true");track.append(bar);wrap.append(label,track);chart.append(wrap);}
 table($("token-table"),["Run","Requests","Input","Cached input","Output","Total","Δ vs A","Seconds"],rows.map(r=>[r.experiment,r.requests,fmt(r.input_tokens),fmt(r.cached_tokens),fmt(r.output_tokens),fmt(r.total),r.change.toFixed(2)+"%",r.duration_s]));
}
function renderGallery(calcs,tokens){
 const target=$("gallery-grid"),filter=$("gallery-filter").value;target.replaceChildren();
 const entries=calcs.map(r=>{const slug=sourceMap[r.provider+"|"+r.model];return {type:"calculator",title:r.provider+" · "+r.model,description:"Calculator · "+(r.duration_s?r.duration_s+" s":"Duration not recorded")+" · "+r.function_observation+" · "+r.ui_observation,folder:slug?"calculator/"+slug:null,image:slug?"calculator-"+slug+".png":null};});
 for(const r of tokens)entries.push({type:"todo",title:tokenNames[r.experiment]||r.experiment,description:"To-Do List · "+r.duration_s+" s · "+fmt(r.total)+" tokens · acceptance reported "+r.reported_acceptance,folder:"todo-list/experiment-"+r.experiment.toLowerCase()});
 for(const r of entries.filter(r=>filter==="all"||filter===r.type)){
  const card=el("article",undefined,"panel");
  if(r.image){const img=el("img",undefined,"preview");img.src="screenshots/evidence/"+r.image;img.alt=r.title+" original calculator screenshot";img.loading="lazy";card.append(img);}else card.append(el("div","Original source archived · screenshot pending","placeholder"));
  const a=el("a","Browse original source ↗","card-link");a.href=github+"benchmarks/"+(r.folder||"");
  card.append(el("h3",r.title),el("p",r.description),a);target.append(card);
 }
}
function renderHealth(rows){const filter=$("health-filter").value;table($("health-table"),["Provider","Model","Status at test","Evidence"],rows.filter(r=>filter==="all"||r.status===filter).map(r=>[r.provider,r.model,r.status,r.evidence]));}
(async()=>{
 try{
  const [raw,calcs,health]=await Promise.all([load("token_benchmarks"),load("calculator_benchmarks"),load("model_health")]);const tokens=summarizeTokens(raw);
  const metrics=$("metrics");for(const [value,label] of [[calcs.length+tokens.length,"Archived applications"],[tokens.length,"Token experiments"],[health.length,"Endpoint observations"],[fmt(Math.min(...tokens.map(r=>r.total))),"Lowest observed total tokens"]]){const card=el("div",undefined,"metric-card");card.append(el("strong",String(value)),el("span",label));metrics.append(card);}
  renderTokens(tokens);renderGallery(calcs,tokens);renderHealth(health);
  $("metric").addEventListener("change",()=>renderTokens(tokens));$("gallery-filter").addEventListener("change",()=>renderGallery(calcs,tokens));$("health-filter").addEventListener("change",()=>renderHealth(health));
  $("load-status").textContent="Archived CSV datasets loaded · "+tokens.length+" token trials, "+calcs.length+" calculator trials, "+health.length+" model observations.";
 }catch(error){$("load-status").textContent="Dataset load failed. Open using a local HTTP server or GitHub Pages. "+error.message;$("load-status").classList.add("error");}
})();
