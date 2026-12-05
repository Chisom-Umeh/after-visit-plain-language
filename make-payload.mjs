// Builds deploy-payload.js: code for the Cloudflare API "execute" tool that
// uploads the Worker modules (equivalent to `wrangler deploy`).
import { readFileSync, writeFileSync } from "node:fs";
const files = ["index.js", "page.js", "samples.js", "safety.js"].map((f) => [f, readFileSync("src/" + f, "utf8")]);
const code = `async () => {
  const files = ${JSON.stringify(files)};
  const fd = new FormData();
  fd.append("metadata", new Blob([JSON.stringify({main_module:"index.js", compatibility_date:"2026-11-01", bindings:[{type:"ai", name:"AI"}], observability:{enabled:false}})], {type:"application/json"}));
  for (const [n,c] of files) fd.append(n, new Blob([c], {type:"application/javascript+module"}), n);
  const up = await cloudflare.request({method:"PUT", path:\`/accounts/\${accountId}/workers/scripts/after-visit\`, body: fd});
  return {ok: up.success, etag: up.result && up.result.etag};
}`;
writeFileSync("deploy-payload.js", code);
console.log("payload bytes", code.length);
