import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { addMilestone, addTaskSignal, durations, parseFeedback, parseTiming, pilotCsv, pilotReport, pilotTasksCsv } from "../lib/game/pilot";
import { chapters } from "../lib/game/content";
import { emptyAwareness } from "../lib/game/awareness";
import { emptyStory } from "../lib/game/story";
import type { Session, Team } from "../lib/types";

const dir = mkdtempSync(path.join(os.tmpdir(), "eth-pilot-"));
process.env.SQLITE_PATH = path.join(dir, "legacy.sqlite");
process.env.DATABASE_URL = "";
// Make a pre-existing SQLite table without the new column, as in an older deployment.
const old = new DatabaseSync(process.env.SQLITE_PATH);
old.exec(`CREATE TABLE teams (
  id TEXT PRIMARY KEY, session_id TEXT NOT NULL, name TEXT NOT NULL, code TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL, solved_json TEXT NOT NULL, hints_json TEXT NOT NULL,
  instructor_hints_json TEXT NOT NULL, inventory_json TEXT NOT NULL, events_seen_json TEXT NOT NULL,
  penalty_sec INTEGER NOT NULL DEFAULT 0, fails INTEGER NOT NULL DEFAULT 0, finished_at BIGINT,
  updated_at BIGINT NOT NULL, last_progress_at BIGINT NOT NULL, last_seen_at BIGINT,
  breach_offset_sec INTEGER, phish_reported INTEGER NOT NULL DEFAULT 0, story_json TEXT NOT NULL DEFAULT '{}',
  awareness_json TEXT NOT NULL DEFAULT '{}', time_adjust_sec INTEGER NOT NULL DEFAULT 0, coach_json TEXT NOT NULL DEFAULT '[]'
)`);
old.close();

const feedback = { enjoyment: 8, clarity: 9, blockedMission: 2, barrier: "reading", note: "Meer overzicht" };

test("Oude, onvolledige of ongeldige metingen worden niet als nul geteld", () => {
  assert.deepEqual(durations(null), Array(6).fill(null));
  assert.equal(parseTiming({ milestones: [5, 3], advances: 0 }), null);
  assert.equal(parseTiming({ milestones: [1], advances: -1 }), null);
  assert.equal(addMilestone(null, 0, 1, 21), null);
  const started = { milestones: [], advances: 0 };
  const first = addMilestone(started, 0, 1, 120)!;
  assert.deepEqual(first, { milestones: [120], advances: 0 });
  assert.deepEqual(addMilestone(first, 1, 1, 190), first);
  const second = addMilestone(first, 1, 2, 300, true)!;
  assert.deepEqual(durations(second), [120, 180, null, null, null, null]);
  assert.equal(second.advances, 1);
  assert.equal(addMilestone(first, 2, 3, 500), null);
});

test("Feedback vereist beide geldige cijfers en begrenst vrije tekst", () => {
  assert.deepEqual(parseFeedback(feedback), feedback);
  assert.equal(parseFeedback({ ...feedback, enjoyment: 0 }), null);
  assert.equal(parseFeedback({ ...feedback, clarity: 10.1 }), null);
  assert.equal(parseFeedback({ ...feedback, blockedMission: 7 }), null);
  assert.equal(parseFeedback({ ...feedback, barrier: "onbekend" }), null);
  assert.equal(parseFeedback({ ...feedback, note: "x".repeat(251) }), null);
});

const session: Session = { id:"s", name:"Proef", status:"ended", mode:"eenvoudig", sector:"general", clientName:"", eventDate:"", durationSec:3600, hintPenalty:false, hintPenaltySec:30, startedAt:1, pauseStartedAt:null, pausedMs:0, timeAdjustSec:0, createdAt:1, endedAt:100 };
function team(id: string, patch: Partial<Team>): Team {
  return { id, sessionId:"s", name:"Team " + id, code:id, status:"failed", solved:[], hints:{}, instructorHints:{}, inventory:[], eventsSeen:[], penaltySec:0, fails:0, finishedAt:100, updatedAt:100, lastProgressAt:100, lastSeenAt:null, breachOffsetSec:0, phishReported:false, timeAdjustSec:0, coach:[], awareness:emptyAwareness(), story:emptyStory(), ...patch };
}
test("Pilotdoelen tellen alleen gestopte, gemeten crisisteams en echte ratings", () => {
  const cases = [
    team("a", { name:"=formule", missionTimes:{ milestones:[60,120,190,240,300], advances:0 }, solved:chapters.slice(0,5).flatMap(ch=>ch.puzzles), story:{...emptyStory(),scenes:["m6"]} }),
    team("b", { missionTimes:{ milestones:[180], advances:2 }, solved:[...chapters[0].puzzles] }),
    team("old", { missionTimes:null }),
    team("waiting", { status:"ready", breachOffsetSec:null }),
    team("active", { status:"playing", missionTimes:{milestones:[],advances:0} }),
    team("DEMO", { status:"completed", missionTimes:{milestones:[],advances:0} }),
  ];
  const report = pilotReport(session,cases,{ a:{...feedback,note:"=1+1"}, b:{...feedback,enjoyment:6}, waiting:feedback });
  assert.equal(report.counts.registered,5);
  assert.equal(report.counts.finished,3);
  assert.equal(report.counts.tracked,2);
  assert.equal(report.independentFinalePercent,50);
  assert.equal(report.finalePercent,33);
  assert.equal(report.enjoyment,7);
  assert.equal(report.clarity,9);
  assert.equal(report.missions[0].meanSec,120);
  assert.equal(report.missions[0].measured,2);
  assert.equal(report.missions[1].reportedBlockers,2);
  const csv=pilotCsv(report);
  assert.ok(csv.includes("'=1+1"));
  assert.ok(csv.includes("'=formule"));
  assert.ok(!csv.includes("DEMO"));
  assert.equal(pilotReport(session,[team("empty",{breachOffsetSec:null})],{}).enjoyment,null);
});

test("Migratie, start, doorzetting, feedback, sessiescheiding en verwijderen in SQLite", async () => {
  const actions = await import("../lib/game/actions");
  const store = await import("../lib/db/store");
  const create = (name:string) => actions.createSession({name,durationSec:3600,hintPenalty:false,hintPenaltySec:30,mode:"eenvoudig",teamNames:["Testteam","Niet gestart"]});
  const first = await create("Pilot A"), second = await create("Pilot B");
  const id = first.session.id, teamId=first.teams[0].id, code=first.teams[0].code;
  const before=await store.getSession(id);
  assert.equal(before?.teams.find(t=>t.id===teamId)?.missionTimes,null);
  assert.ok("error" in await store.storePilotFeedback(id,teamId,feedback));
  await actions.controlSession(id,"start");
  await actions.triggerBreach(code,true);
  await actions.triggerBreach(code,false);
  const started = await store.getSession(id);
  assert.deepEqual(started?.teams.find(t=>t.id===teamId)?.missionTimes,{milestones:[],advances:0,signals:{}});
  assert.ok(!("error" in await actions.saveStory(code,{scene:"incident"})));
  assert.ok(!("error" in await actions.saveStory(code,{scene:"m1"})));
  const invalid=await actions.solve(code,"ch1-bays",{pins:[]});
  assert.ok("mismatch" in invalid && invalid.mismatch);
  await actions.requestSupport(code,"ch1-bays","request");
  await actions.requestSupport(code,"ch1-bays","request");
  const signals=(await store.getByCode(code))?.team.missionTimes?.signals;
  assert.deepEqual(signals,{ "ch1-bays":{wrong:1,help:1} });
  assert.ok("error" in await store.submitPlayerPilotFeedback(code,feedback));
  assert.deepEqual(await store.playerPilotStatus(code),{eligible:false,submitted:false});
  for (let i=0;i<chapters[0].puzzles.length;i++) {
    assert.ok(!("error" in await actions.guideTeam(id,teamId,"advance")));
  }
  const advanced = (await store.getSession(id))?.teams.find(t=>t.id===teamId);
  assert.equal(advanced?.missionTimes?.milestones.length,1);
  assert.equal(advanced?.missionTimes?.advances,chapters[0].puzzles.length);
  assert.deepEqual(advanced?.missionTimes?.signals,signals);
  assert.ok("error" in await store.storePilotFeedback(id,teamId,feedback));
  await actions.controlSession(id,"end");
  assert.ok("error" in await store.storePilotFeedback(second.session.id,teamId,feedback));
  assert.ok("error" in await store.storePilotFeedback(id,first.teams[1].id,feedback));
  assert.deepEqual(await store.playerPilotStatus(code),{eligible:true,submitted:false});
  assert.ok("error" in await store.submitPlayerPilotFeedback(first.teams[1].code,feedback));
  assert.ok("error" in await store.submitPlayerPilotFeedback(code,{...feedback,blockedTask:"ch1-bays"}));
  assert.deepEqual(await store.submitPlayerPilotFeedback(code,{...feedback,blockedMission:1,blockedTask:"ch1-bays"}),{ok:true,submitted:true});
  assert.deepEqual(await store.playerPilotStatus(code),{eligible:true,submitted:true});
  await store.submitPlayerPilotFeedback(code,{...feedback,enjoyment:2});
  const firstSaved=(await store.listPilotFeedback(id))[teamId];
  assert.equal(firstSaved.enjoyment,8);
  assert.equal(firstSaved.blockedTask,"ch1-bays");
  const finalized=await store.getSession(id);
  const pr=pilotReport(finalized!.session,finalized!.teams,await store.listPilotFeedback(id));
  assert.equal(pr.taskTrackingTeams,1);
  const row=pr.tasks.find(t=>t.id==="ch1-bays")!;
  assert.equal(row.wrongAttempts,1);assert.equal(row.helpRequests,1);assert.equal(row.reportedBlockers,1);assert.equal(row.measured,1);
  assert.equal(pr.tasks.find(t=>t.id==="ch5-camera")?.wrongAttempts,null);
  assert.ok(pilotTasksCsv(pr).includes("foutieve_controles"));
  assert.ok(!("error" in await store.storePilotFeedback(id,teamId,feedback)));
  assert.ok(!("error" in await store.storePilotFeedback(id,teamId,{...feedback,enjoyment:7})));
  assert.equal((await store.listPilotFeedback(id))[teamId].enjoyment,7);
  assert.equal(Object.keys(await store.listPilotFeedback(second.session.id)).length,0);
  assert.ok(!("error" in await store.storePilotFeedback(id,teamId,null)));
  assert.equal(Object.keys(await store.listPilotFeedback(id)).length,0);
  await store.storePilotFeedback(id,teamId,feedback);
  await store.deleteSession(id);
  assert.equal(Object.keys(await store.listPilotFeedback(id)).length,0);
});

test("Taakmeting blijft optioneel en valideert specifieke opdracht",()=>{
  const legacy={milestones:[],advances:0};
  assert.deepEqual(addTaskSignal(legacy,"ch1-bays","help"),legacy);
  const start={...legacy,signals:{}};
  const one=addTaskSignal(start,"ch1-bays","help");
  const two=addTaskSignal(one,"ch1-bays","wrong");
  assert.deepEqual(two?.signals,{"ch1-bays":{help:1,wrong:1}});
  assert.deepEqual(addTaskSignal(two,"access","wrong"),two);
  assert.deepEqual(addMilestone(two,0,1,100)?.signals,two?.signals);
  assert.equal(parseTiming({...legacy,signals:{"bad":{wrong:1,help:1}}})?.signals,undefined);
  assert.equal(parseFeedback({...feedback,blockedTask:"ch1-bays"}),null);
  assert.equal(parseFeedback({...feedback,blockedTask:"ch2-meta"})?.blockedTask,"ch2-meta");
  const old=pilotReport(session,[team("old",{missionTimes:legacy})],{});
  assert.equal(old.taskTrackingTeams,0);
  assert.ok(old.tasks.every(t=>t.wrongAttempts===null&&t.helpRequests===null));
});
