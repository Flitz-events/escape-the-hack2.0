import test from "node:test";
import assert from "node:assert/strict";
import { puzzles, puzzleCues } from "../lib/game/content";
import { investigationCue, investigationProgress, missionGoals } from "../lib/game/investigation-guide";

test("iedere bestaande opdracht heeft een gratis actie-uitleg inclusief de finale",()=>{
  for(const puzzle of puzzles){
    const cue=investigationCue({kind:"puzzle",puzzleId:puzzle.id},puzzle);
    const key=puzzle.id==="ch6-seals"?"seals":puzzle.id==="ch6-shutdown"?"shutdown":puzzle.id;
    assert.ok(cue?.text&&cue.action);
    assert.equal(cue.key,puzzle.id);
    assert.equal(cue.text,puzzleCues[key].text);
    assert.ok(missionGoals[puzzle.chapterId]);
  }
});
test("bij speciale verhaalopdrachten is de uitleg beschikbaar maar niet tijdens transmissies",()=>{
  for(const step of ["access","revoke","backup-check"] as const)assert.ok(investigationCue({kind:"finale",step})?.text);
  assert.ok(investigationCue({kind:"social"})?.text);
  assert.ok(investigationCue({kind:"backup"})?.text);
  assert.equal(investigationCue({kind:"transmission",id:"m1"}),null);
  assert.equal(investigationCue({kind:"discovery",id:"d1"}),null);
  assert.equal(investigationCue({kind:"done"}),null);
});
test("de voortgang toont geen niet-afgeronde missies als afgerond",()=>{
  assert.deepEqual(investigationProgress(2,3).map(x=>x.state),["afgerond","afgerond","nu","volgt","volgt","volgt"]);
  assert.ok(investigationProgress(6,6).every(x=>x.state==="afgerond"));
});
