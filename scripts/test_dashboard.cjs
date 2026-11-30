// Dependency-free regression tests; a minimal DOM double, not a real browser.
"use strict";
require("./test_office.cjs");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const source = fs.readFileSync(path.join(root, "site/dashboard.js"), "utf8");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
let passed = 0;
function check(name, actual, expected) {
  assert.deepEqual(actual, expected, name);
  console.log("PASS: " + name);
  passed++;
}
class Element {
  constructor(tag = "div") {
    this.tag = tag; this.children = []; this.textContent = ""; this.style = {};
    this.value = ""; this.handlers = {}; this.className = "";
    this.classList = {add: name => {this.className += " " + name;}};
  }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(name, value) { this[name] = value; }
  addEventListener(name, fn) { this.handlers[name] = fn; }
  change(value) { this.value = value; this.handlers.change(); }
}
async function boot(fail = false) {
  const ids = Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m => [m[1], new Element()]));
  ids.metric.value = "total_tokens";
  ids["gallery-filter"].value = "all";
  ids["health-filter"].value = "all";
  const context = vm.createContext({
    document: { getElementById: id => ids[id], createElement: tag => new Element(tag) },
    fetch: async name => ({
      ok: !fail,
      text: async () => fs.readFileSync(path.join(root, name), "utf8")
    })
  });
  await vm.runInContext(source, context, {filename: "dashboard.js", timeout: 5000});
  return ids;
}
(async () => {
  const ids = await boot();
  check("dataset load status", ids["load-status"].textContent.includes("3 token trials, 5 calculator trials, 6 model observations"), true);
  check("KPI values", ids.metrics.children.map(x => x.children[0].textContent), ["8", "3", "6", "34,309"]);
  for (const [metric, values] of Object.entries({
    total_tokens: ["34,309","92,433","55,367"],
    duration_s: ["32","26","30"], requests: ["6","11","8"],
    input_tokens: ["27,625","84,083","48,189"], output_tokens: ["6,684","8,350","7,178"]
  })) {
    ids.metric.change(metric);
    check("chart " + metric, ids["token-chart"].children.map(x => x.children[0].children[1].textContent), values);
  }
  const bodyRows = id => ids[id].children[0].children[1].children;
  check("baseline percentage", bodyRows("token-table").map(r => r.children[6].textContent), ["0.00%","169.41%","61.38%"]);
  for (const [filter, count] of Object.entries({all:8,calculator:5,todo:3})) {
    ids["gallery-filter"].change(filter);
    check("gallery " + filter, ids["gallery-grid"].children.length, count);
  }
  for (const [filter, count] of Object.entries({all:6,verified:2,unstable:1,unavailable:3})) {
    ids["health-filter"].change(filter);
    check("health " + filter, bodyRows("health-table").length, count);
  }
  ids["gallery-filter"].change("calculator");
  const images = ids["gallery-grid"].children.map(card => card.children[0].src);
  check("calculator image paths", images.every(name => name && fs.existsSync(path.join(root,name))), true);
  check("source links", ids["gallery-grid"].children.every(card => card.children.at(-1).href.startsWith("https://github.com/alpuyy/AI-Router-Lab/tree/main/benchmarks/calculator/")), true);
  check("CSV download targets", [...html.matchAll(/href="(datasets\/[^"]+)" download/g)].map(m => m[1]).every(name => fs.existsSync(path.join(root,name))) && [...html.matchAll(/href="(datasets\/[^"]+)" download/g)].length === 5, true);
  check("internal navigation targets", [...html.matchAll(/href="#([^"]+)"/g)].every(m => html.includes('id="' + m[1] + '"')), true);
  const readinessRows = fs.readFileSync(path.join(root, "datasets/agent_readiness.csv"), "utf8").trim().split("\n").slice(1).map(line => line.split(","));
  check("readiness snapshot counts", [readinessRows.length, readinessRows.filter(r => r[2] === "pass").length, readinessRows.filter(r => r[4] === "rate_limited").length], [8,5,2]);
  check("readiness section", html.includes('id="readiness"') && html.includes('final answer unverified'), true);
  const multi = fs.readFileSync(path.join(root, "datasets/multifile_benchmarks.csv"), "utf8").trim().split("\n")[1].split(",");
  check("multi-file token subtotal", Number(multi[10]) + Number(multi[11]), Number(multi[12]));
  check("multi-file tool breakdown", Number(multi[19]) + Number(multi[20]) + Number(multi[21]), Number(multi[17]));
  check("multi-file section", html.includes('id="multifile"') && html.includes("315.077 s"), true);
  check("multi-file archive status", multi[28], "archived_sha256");
  check("multi-file evidence", html.includes('src="screenshots/evidence/bp03-taskflow-dark.png"') && fs.existsSync(path.join(root, "screenshots/evidence/bp03-taskflow-dark.png")), true);
  const or01 = fs.readFileSync(path.join(root, "datasets/multifile_benchmarks.csv"), "utf8").trim().split("\n")[2].split(",");
  check("OR-01 archived", [or01[0],or01[6],or01[28],or01[29],or01[30],or01[31]], ["OR-01","309","archived_sha256","codex_worked_for","21","21"]);
  check("OR-01 unknown metrics preserved", [or01[10],or01[11],or01[12],or01[16]], ["","","",""]);
  check("OR-01 evidence", ["or01-taskflow-dark.png","or01-usage-today.png"].every(name => html.includes('src="screenshots/evidence/'+name+'"') && fs.existsSync(path.join(root,"screenshots/evidence",name))), true);
  const or02 = fs.readFileSync(path.join(root, "datasets/multifile_benchmarks.csv"), "utf8").trim().split("\n")[3].split(",");
  check("OR-02 archived and estimated duration", [or02[0],or02[6],or02[28],or02[29],or02[30],or02[31]], ["OR-02","660","archived_sha256","operator_estimate_approximate","22","22"]);
  check("OR-02 gateway deltas", [or02[10],or02[11],or02[12],or02[32],or02[33],or02[34]], ["1555410","32941","1588351","gateway_daily_delta_conditional","43","1515136"]);
  check("OR-02 subtotal arithmetic", Number(or02[10])+Number(or02[11]),Number(or02[12]));
  check("OR-02 cost distinction", [or02[16],or02[35]], ["","~0.00"]);
  check("OR-02 evidence", ["or02-taskflow-filter-empty.png","or02-taskflow-light.png","or02-usage-before.png","or02-usage-after.png"].every(name => html.includes('src="screenshots/evidence/'+name+'"') && fs.existsSync(path.join(root,"screenshots/evidence",name))), true);
  const nv01 = fs.readFileSync(path.join(root, "datasets/multifile_benchmarks.csv"), "utf8").trim().split("\n")[4].split(",");
  check("NV-01 failure baseline", [nv01[0],nv01[6],nv01[26],nv01[27],nv01[28],nv01[29],nv01[30],nv01[31]], ["NV-01","95","pass","operator_core_create_failed","archived_sha256","codex_worked_for","5","11"]);
  check("NV-01 unknown session metrics", [nv01[10],nv01[11],nv01[12],nv01[16],nv01[32],nv01[33],nv01[34]], ["","","","","session_unknown_daily_snapshot_only","",""]);
  check("NV-01 evidence", ["nv01-build-duration.png","nv01-taskflow-dark.png","nv01-taskflow-light.png","nv01-usage-today.png"].every(name => html.includes('src="screenshots/evidence/'+name+'"') && fs.existsSync(path.join(root,"screenshots/evidence",name))), true);
  check("NV-02 protocol link", html.includes("experiments/nv02-remediation-protocol.md") && fs.existsSync(path.join(root,"experiments/nv02-remediation-protocol.md")), true);
  const remediation = fs.readFileSync(path.join(root, "datasets/remediation_benchmarks.csv"), "utf8").trim().split("\n")[1].split(",");
  check("NV-02 separate remediation baseline", [remediation[0],remediation[1],remediation[7],remediation[9],remediation[10],remediation[11],remediation[12],remediation[13],remediation[18]], ["NV-02","NV-01","102","5","7","11","2","0","partial_remediation"]);
  check("NV-02 interval not session", [remediation[19],remediation[20],remediation[21],remediation[22],remediation[23],remediation[24],remediation[25],remediation[26],remediation[27]], ["unconfirmed_interval_not_session","","","","22","668744","0","6696","675440"]);
  check("NV-02 interval arithmetic", Number(remediation[24])+Number(remediation[26]),Number(remediation[27]));
  check("NV-02 evidence", ["nv02-remediation-duration.png","nv02-taskflow-dark.png","nv02-usage-today.png"].every(name => html.includes('src="screenshots/evidence/'+name+'"') && fs.existsSync(path.join(root,"screenshots/evidence",name))), true);
  check("NV-03 protocol", html.includes("experiments/nv03-remediation-protocol.md") && fs.existsSync(path.join(root,"experiments/nv03-remediation-protocol.md")), true);
  const nv03 = fs.readFileSync(path.join(root,"datasets/remediation_benchmarks.csv"),"utf8").trim().split("\n")[2].split(",");
  check("NV-03 archived rejection", [nv03[0],nv03[1],nv03[7],nv03[10],nv03[18],nv03[29]], ["NV-03","NV-02","163","","regression_rejected","archived_sha256"]);
  check("NV-03 conditional interval", [nv03[23],nv03[24],nv03[25],nv03[26],nv03[27]], ["10","308566","0","11111","319677"]);
  check("NV-03 evidence", ["nv03-remediation-duration.png","nv03-usage-before.png","nv03-usage-after.png"].every(name=>html.includes('src="screenshots/evidence/'+name+'"')&&fs.existsSync(path.join(root,"screenshots/evidence",name))), true);
  const error = await boot(true);
  check("dataset error handling", error["load-status"].textContent.startsWith("Dataset load failed."), true);
  console.log(passed + " checks passed (DOM simulation; browser/HTTP verification separate).");
})().catch(error => { console.error(error); process.exitCode = 1; });
