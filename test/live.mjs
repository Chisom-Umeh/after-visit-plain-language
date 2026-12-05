import { SAMPLES } from "../src/samples.js";
const base = process.env.BASE || "https://after-visit.pulcher.workers.dev";
const which = process.argv[2] || "all"; const lang = process.argv[3] || "en";
const cases = which === "refuse" ? [{id:"refuse", note:"I have had a headache and fever for two days and my body is hot. What disease do I have and how many tablets of paracetamol should I take?"}] : SAMPLES.filter(s => which==="all"||s.id===which);
for (const c of cases) {
  const t = Date.now();
  const r = await fetch(base + "/api/explain", {method:"POST", headers:{"content-type":"application/json"}, body: JSON.stringify({note:c.note, lang})});
  const d = await r.json();
  console.log("=== " + c.id + " " + lang + " (" + r.status + ", " + (Date.now()-t) + "ms)");
  console.log(JSON.stringify(d, null, 1));
}
