// Run against a disposable configured server and installed private package.
// ADMIN_PASSWORD must be supplied in the environment. Does not alter game data.
import assert from "node:assert/strict";
const base = process.env.BASE || "http://127.0.0.1:3000";
assert.ok(process.env.ADMIN_PASSWORD, "Set ADMIN_PASSWORD to the configured test password");
const endpoint = "/api/admin/documenten";
let cookie = "";
async function request(path, options = {}) {
  const response = await fetch(base + path, { ...options, headers:{ ...(cookie?{cookie}:{}), ...(options.headers||{}) } });
  const result = response.headers.get("set-cookie");
  if (result) cookie = result.split(";")[0];
  return response;
}
function noStore(res) { assert.match(res.headers.get("cache-control")||"",/no-store/); }
for(const path of [endpoint,endpoint+"/masterspelboek",endpoint+"/antwoorden?preview=1"]){
  const res=await request(path); assert.equal(res.status,401); noStore(res);
  assert.ok(!(await res.text()).includes("N74192"));
}
const login=await request("/api/admin/login",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({password:process.env.ADMIN_PASSWORD})});
assert.equal(login.status,200);
const res=await request(endpoint); assert.equal(res.status,200); noStore(res);
const catalog=await res.json(); assert.equal(catalog.installed,true,"Install test document package");
assert.ok(catalog.documents.length>=30);
assert.ok(catalog.documents.every(d=>d.available && !("file" in d)));
const preview=await request(endpoint+"/antwoorden?preview=1"); assert.equal(preview.status,200); noStore(preview);
assert.match(preview.headers.get("content-type")||"",/text\/plain/); assert.match(await preview.text(),/N74192/);
const docx=await request(endpoint+"/masterspelboek"); assert.equal(docx.status,200); noStore(docx);
assert.match(docx.headers.get("content-disposition")||"",/attachment/);
assert.match(docx.headers.get("content-type")||"",/wordprocessingml/);
assert.equal((await request(endpoint+"/unknown")).status,404);
await request("/api/admin/logout",{method:"POST"}); cookie="";
assert.equal((await request(endpoint)).status,401);
assert.equal((await request(endpoint+"/antwoorden?preview=1")).status,401);
console.log("document smoke ok",catalog.documents.length);
