import test from "node:test";
import assert from "node:assert/strict";
import { clockTone, missionIndicators, readingSize } from "../lib/game/player-ui";

test("every mission has one distinct current marker and correct completed markers", () => {
  for (let mission = 1; mission <= 6; mission++) {
    const indicators = missionIndicators(mission - 1, mission);
    assert.deepEqual(indicators.map(item => item.id), [1, 2, 3, 4, 5, 6]);
    assert.deepEqual(indicators.filter(item => item.state === "current").map(item => item.id), [mission]);
    assert.equal(indicators.filter(item => item.state === "done").length, mission - 1);
    assert.equal(indicators.filter(item => item.state === "next").length, 6 - mission);
  }
  assert.ok(missionIndicators(6, 6).every(item => item.state === "done"));
});

test("timer color follows the existing two warning thresholds", () => {
  assert.equal(clockTone(600), "normal");
  assert.equal(clockTone(599), "warn");
  assert.equal(clockTone(120), "warn");
  assert.equal(clockTone(119), "late");
  assert.equal(clockTone(0), "late");
});

test("reading size defaults safely and stores only supported choices", () => {
  assert.equal(readingSize(null), "normal");
  assert.equal(readingSize("normal"), "normal");
  assert.equal(readingSize("large"), "large");
  assert.equal(readingSize("unsupported"), "normal");
});

import { taskContext, taskSteps } from "../lib/game/task-coach";
import { existsSync } from "node:fs";
import { sceneVoice } from "../lib/game/media";
test("alle begeleide opdrachten hebben een plaats en een leerdoel zonder cijfers of antwoordcodes",()=>{
  assert.deepEqual(Object.keys(taskContext).sort(),Object.keys(taskSteps).sort());
  for(const entry of Object.values(taskContext)){
    assert.ok(entry.where.length>0&&entry.why.length>0);
    assert.doesNotMatch(entry.why,/\d{3,}/);
  }
});
test("de neutrale opgenomen stemtest is als lokale audio beschikbaar",()=>{
  const file=sceneVoice("soundcheck");
  assert.ok(file&&existsSync("public"+file));
});

import { normalizeTeamCode, validTeamCode } from "../lib/game/player-ui";
import { questionStepAction, questionReviewLabel } from "../lib/game/guided-ui";
test("geplakte teamcodes werken met hoofdletters, spaties en koppeltekens",()=>{
  assert.equal(normalizeTeamCode(" abcd - 2345 "),"ABCD2345");
  assert.ok(validTeamCode("abcd-2345"));
  assert.equal(validTeamCode("ABCD!2345"),false);
  assert.equal(validTeamCode("ABCDEFGHIJKLMNOP"),false);
  assert.equal(validTeamCode("   "),false);
});
test("stapsgewijze vragen maken onderscheid tussen navigeren en indienen",()=>{
  assert.deepEqual(questionStepAction(0,[false,true]),{kind:"next",count:1,enabled:false});
  assert.deepEqual(questionStepAction(0,[true,false]),{kind:"next",count:1,enabled:true});
  assert.deepEqual(questionStepAction(1,[true,false]),{kind:"review",count:1,enabled:false});
  assert.deepEqual(questionStepAction(1,[true,true]),{kind:"review",count:2,enabled:true});
  assert.deepEqual(questionStepAction(2,[true,false]),{kind:"missing",count:1,enabled:true});
  assert.deepEqual(questionStepAction(2,[true,true]),{kind:"submit",count:2,enabled:true});
  assert.deepEqual(questionStepAction(0,[]),{kind:"submit",count:0,enabled:false});
});

test("antwoordoverzicht heeft geen twee gelijknamige knoppen op de laatste vraag",()=>{
  assert.equal(questionReviewLabel(0,[false,false]),null);
  assert.equal(questionReviewLabel(0,[true,false]),"Bekijk jullie keuzes");
  assert.equal(questionReviewLabel(1,[true,false]),"Bekijk ingevulde antwoorden");
  assert.equal(questionReviewLabel(1,[true,true]),null);
  assert.equal(questionReviewLabel(2,[true,false]),null);
});

import { createTransportGate, readQueuedActions, enqueueAction, transientStatus, retryWaitMs, confirmedBySnapshot, currentSnapshot, type QueuedAction } from "../lib/game/client-transport";
import { emptyStory } from "../lib/game/story";
import { emptyAwareness } from "../lib/game/awareness";
import type { PlaySnapshot } from "../lib/types";

test("transport wacht op een vertraagde poll, schrijft daarna en herstelt na een fout",async()=>{
  const gate=createTransportGate();
  const order:string[]=[];
  let release!:()=>void;
  const first=gate.run(async()=>{order.push("poll");await new Promise<void>(resolve=>{release=resolve;});order.push("poll klaar");});
  const second=gate.run(async()=>{order.push("invoer");});
  await Promise.resolve();
  assert.deepEqual(order,["poll"]);
  release();await Promise.all([first,second]);
  assert.deepEqual(order,["poll","poll klaar","invoer"]);
  await assert.rejects(gate.run(async()=>{throw new Error("offline");}));
  assert.equal(await gate.run(async()=>42),42);
});
test("lokale acties zijn begrensd tot geldige routes en de teamcode; dezelfde invoer stapelt niet",()=>{
  const body={puzzleId:"p1",answer:"voorbeeld"};
  const entries=readQueuedActions(JSON.stringify([{url:"/api/play/TEAM/solve",body},{url:"/api/play/OTHER/solve",body},{url:"https://other.invalid/api/play/TEAM/solve",body},{path:"unknown",body},{path:"hint",body:{level:1},sessionId:"A"}]),"TEAM");
  assert.deepEqual(entries,[{path:"solve",body},{path:"hint",body:{level:1},sessionId:"A"}]);
  assert.deepEqual(enqueueAction(entries,entries[1]),entries);
  assert.deepEqual(readQueuedActions("kapot","TEAM"),[]);
});
test("herstel herhaalt bevestigde oplossingen en hints niet en negeert oudere serverstanden",()=>{
  const snapshot={session:{id:"A"},serverNow:200,phase:"crisis",story:emptyStory(),awareness:emptyAwareness(),events:[],puzzles:[{id:"p1",solved:true,hintLevel:2,coach:[]}]} as unknown as PlaySnapshot;
  const action:QueuedAction={path:"solve",body:{puzzleId:"p1"},sessionId:"A"};
  assert.equal(confirmedBySnapshot(action,snapshot),true);
  assert.equal(confirmedBySnapshot({...action,sessionId:"B"},snapshot),false);
  assert.equal(confirmedBySnapshot({...action,path:"hint",body:{puzzleId:"p1",level:2}},snapshot),true);
  assert.equal(confirmedBySnapshot({...action,path:"hint",body:{puzzleId:"p1",level:3}},snapshot),false);
  assert.equal(confirmedBySnapshot({...action,path:"breach"},snapshot),true);
  assert.equal(currentSnapshot(snapshot,{...snapshot,serverNow:199}),false);
  assert.equal(currentSnapshot(snapshot,{...snapshot,serverNow:201}),true);
});
test("tijdelijke serverfouten worden opnieuw geprobeerd met begrensde wachttijd",()=>{
  for(const status of [408,429,500,502,503])assert.equal(transientStatus(status),true);
  for(const status of [400,401,404,422])assert.equal(transientStatus(status),false);
  assert.equal(retryWaitMs(null),2500);
  assert.equal(retryWaitMs("10"),10000);
  assert.equal(retryWaitMs("999"),60000);
});
