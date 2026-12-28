// Run only against an isolated test server with its own SQLite database.
// Creates disposable sessions. It never uses an existing session or database.
import assert from "node:assert/strict";
const base = process.env.BASE ?? "http://127.0.0.1:3478";
assert.ok(process.env.ADMIN_PASSWORD && process.env.UX_TEST_ISOLATED === "1", "Use an isolated test server and set UX_TEST_ISOLATED=1 and ADMIN_PASSWORD");
let cookie = "";
async function request(path, options = {}) {
  const response = await fetch(base + path, { ...options, headers: { ...(cookie ? {cookie} : {}), ...(options.headers ?? {}) } });
  if (response.headers.get("set-cookie")) cookie = response.headers.get("set-cookie").split(";")[0];
  return response;
}
async function json(path, method = "GET", data) {
  const response = await request(path, { method, ...(data ? {headers: {"content-type": "application/json"}, body: JSON.stringify(data)} : {}) });
  const result = await response.json();
  assert.equal(response.status, 200, `${path}: ${JSON.stringify(result)}`);
  return result;
}
const home = await request("/");
assert.equal(home.status, 200);
const html = await home.text();
for (const text of ["Deelnemen aan het spel", "Naar de teamlobby", "Voor instructeurs", "documents-entry", "Game Control"]) assert.ok(html.includes(text), text);
assert.equal((await request("/api/sessions")).status, 401);
assert.equal((await request("/api/admin/documenten")).status, 401);
await json("/api/admin/login", "POST", {password: process.env.ADMIN_PASSWORD});
const create = name => json("/api/sessions", "POST", { name, durationMin:60, hintPenalty:true, hintPenaltySec:30, teams:["Noord","Zuid"], mode:"escape" });
const first = await create("UX geïsoleerde proef A"), second = await create("UX geïsoleerde proef B");
assert.notEqual(first.session.id, second.session.id);
const [a,b] = first.teams;
const endpoint = `/api/sessions/${first.session.id}/control`;
const lobby = await json(`/api/play/${a.code}`);
assert.equal(lobby.phase, "lobby");
assert.equal(lobby.session.running,false);
assert.equal((await request(`/play/${a.code}`)).status,200);
await json(endpoint, "POST", {action:"start"});
assert.equal((await json(`/api/play/${a.code}`)).phase, "office");
const support=await json(`/api/play/${a.code}/support`,"POST",{action:"request",task:"office"});
assert.ok(support.support.request.id);
assert.equal((await json(`/api/play/${b.code}`)).support.request,null);
const supportId=support.support.request.id;
assert.equal((await json(`/api/play/${a.code}/support`,"POST",{action:"request",task:"office"})).support.request.id,supportId);
const adminHelp=await json(`/api/sessions/${first.session.id}`);
assert.equal(adminHelp.teams.find(t=>t.id===a.id).support.request.id,supportId);
await json(endpoint,"POST",{action:"support-ack",teamId:a.id,task:"office",supportId});
assert.ok((await json(`/api/play/${a.code}`)).support.request.acknowledgedAt);
assert.equal((await json(`/api/play/${a.code}/support`,"POST",{action:"cancel",task:"office",id:supportId})).support.request,null);
await json(endpoint, "POST", {action:"adjust",teamId:a.id,seconds:300,requestId:"UX-smoke-single-0001"});
let board=(await json(`/api/sessions/${first.session.id}`)).teams;
assert.equal(board.find(t=>t.id===a.id).extraSec,300);
assert.equal(board.find(t=>t.id===b.id).extraSec,0);
await json(endpoint, "POST", {action:"adjust",seconds:120,requestId:"UX-smoke-all-00002"});
board=(await json(`/api/sessions/${first.session.id}`)).teams;
assert.equal(board.find(t=>t.id===a.id).extraSec,420);
assert.equal(board.find(t=>t.id===b.id).extraSec,120);
assert.ok((await json(`/api/sessions/${second.session.id}`)).teams.every(t=>t.extraSec===0));
await json(endpoint,"POST",{action:"pause"});
assert.equal((await json(`/api/sessions/${first.session.id}`)).session.status,"paused");
await json(endpoint,"POST",{action:"resume"});
assert.equal((await json(`/api/sessions/${first.session.id}`)).session.status,"live");
assert.equal((await request("/admin/documenten")).status,200);
await json("/api/admin/logout","POST",{});
assert.equal((await request("/api/admin/documenten")).status,401);
console.log("UX smoke ok — home, lobby, isolated sessions, single/all team extra time, pause, resume, personal help, private documents");
