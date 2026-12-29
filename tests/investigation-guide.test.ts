import test from "node:test";
import assert from "node:assert/strict";
import { adjacentRouteOptions, toggleTimelineCard } from "../lib/game/task-input";
import { coachLevel, coachTiming, countRejection, taskPosition, taskSteps, teamPrompts, taskLearning, showFirstStep, moveGuideStep, taskTerms } from "../lib/game/task-coach";
import { network, puzzles, puzzleCues } from "../lib/game/content";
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

test("NORA biedt eerder hulp aan beginners en bouwt die op na herhaalde pogingen",()=>{
  assert.equal(coachLevel("eenvoudig",19,0),0);
  assert.equal(coachLevel("eenvoudig",20,0),1);
  assert.equal(coachLevel("eenvoudig",40,0),2);
  assert.equal(coachLevel("awareness",29,0),0);
  assert.equal(coachLevel("nis2",30,0),1);
  assert.equal(coachLevel("escape",59,0),0);
  assert.equal(coachLevel("escape",60,0),1);
  assert.equal(coachLevel("escape",120,0),2);
  assert.equal(coachLevel("escape",0,1),1);
  assert.equal(coachLevel("escape",0,2),2);
  const once=countRejection(null,"a");
  assert.deepEqual(countRejection(once,"a"),{key:"a",count:2});
  assert.deepEqual(countRejection(once,"b"),{key:"b",count:1});
});
test("iedere opdracht heeft drie stappen en een werkelijke, missiegebonden positie",()=>{
  for(const p of puzzles){
    assert.equal(taskSteps[p.id].length,3,p.id);
    assert.ok(taskPosition(p.chapterId,p.id));
    assert.ok(teamPrompts[p.chapterId]);
    assert.ok(taskLearning[p.id],p.id);
  }
  for(const key of ["access","revoke","backup-check","backup","social"])assert.equal(taskSteps[key].length,3);
  assert.deepEqual(taskPosition(4,"ch4-decode"),{index:5,total:5});
  assert.deepEqual(taskPosition(4,"backup"),{index:6,total:6});
  assert.deepEqual(["access","revoke","ch6-seals","backup-check","ch6-shutdown"].map(key=>taskPosition(6,key)),[
    {index:1,total:5},{index:2,total:5},{index:3,total:5},{index:4,total:5},{index:5,total:5}
  ]);
  assert.equal(taskPosition(1,"ch2-meta"),null);
});

test("tijdlijnkaarten vullen in één tik en zijn zonder dubbels te wijzigen",()=>{
  let order=toggleTimelineCard([],"b",3);
  order=toggleTimelineCard(order,"a",3);
  order=toggleTimelineCard(order,"c",3);
  assert.deepEqual(order,["b","a","c"]);
  assert.deepEqual(toggleTimelineCard(order,"d",3),order);
  assert.deepEqual(toggleTimelineCard(order,"a",3),["b","c"]);
  assert.deepEqual(toggleTimelineCard(["b","","c"],"a",3),["b","c","a"]);
});

test("netwerkknoppen tonen alle aangrenzende opties inclusief loksporen",()=>{
  assert.deepEqual(adjacentRouteOptions(network.edges,["CRU"]),["EDGE","HONEYPOT"]);
  assert.deepEqual(adjacentRouteOptions(network.edges,["CRU","EDGE"]),["DNS","PROXY"]);
  assert.ok(adjacentRouteOptions(network.edges,["CRU","EDGE","PROXY"]).includes("LOG"));
  assert.deepEqual(adjacentRouteOptions(network.edges,[]),[]);
});

test("beginners krijgen meteen een aanpak zonder een verplichte hint; andere modi behouden de bestaande drempel",()=>{
  assert.equal(showFirstStep("eenvoudig",0),true);
  for(const mode of ["escape","awareness","nis2"] as const){
    assert.equal(showFirstStep(mode,0),mode !== "escape");
    assert.equal(showFirstStep(mode,1),true);
  }
  assert.equal(showFirstStep("eenvoudig",2),true);
});
test("helpstappen navigeren lokaal vooruit en achteruit zonder buiten de uitleg te gaan",()=>{
  assert.equal(moveGuideStep(0,-1,3),0);
  assert.equal(moveGuideStep(0,1,3),1);
  assert.equal(moveGuideStep(1,1,3),2);
  assert.equal(moveGuideStep(2,1,3),2);
  assert.equal(moveGuideStep(2,-1,3),1);
  assert.equal(moveGuideStep(2,0,1),0);
  assert.equal(moveGuideStep(2,0,0),0);
});
test("begrippen horen uitsluitend bij bestaande opdrachten en hebben korte definities",()=>{
  for(const [key,terms] of Object.entries(taskTerms)){
    assert.ok(taskSteps[key],key);
    assert.ok(terms.length>0);
    for(const term of terms) assert.ok(term.term && term.meaning.length>0 && term.meaning.length<200);
  }
});

test("guided archive retains all 13 original sources in mixed order and six original questions",async()=>{
  const {archiveSources,archiveQuestions,archiveFilled,linkArchiveSource}=await import("../lib/game/archive-guide");
  const {sources,claims}=await import("../lib/game/footprint");
  const {grade}=await import("../lib/game/grade");
  assert.equal(archiveSources().length,sources.length);
  assert.equal(new Set(archiveSources().map(x=>x.id)).size,13);
  assert.notDeepEqual(archiveSources().map(x=>x.id),sources.map(x=>x.id));
  assert.equal(Object.keys(archiveQuestions).length,claims.length);
  let pins: {id:string;claim:string}[]=[];
  pins=linkArchiveSource(pins,"who","mara-lead");
  assert.equal(archiveFilled(pins),1);
  assert.deepEqual(linkArchiveSource(pins,"where","mara-lead"),pins);
  pins=linkArchiveSource(pins,"who","news-week");
  assert.equal(archiveFilled(pins),1);
  pins=linkArchiveSource(pins,"who","mara-lead");
  for(const [claim,id] of [["where","dock-shot"],["vendor","helix-floor"],["leak","adler-table"],["trust","helix-card"],["public","berg-vrij"]]) pins=linkArchiveSource(pins,claim,id);
  assert.equal(archiveFilled(pins),6);
  assert.equal(grade("ch1-bays",{pins}).ok,true);
  assert.equal(grade("ch1-bays",{pins:linkArchiveSource(pins,"who","news-week")}).ok,false);
});
test("moving options never removes or adds an answer",async()=>{
  const {reorderChoices}=await import("../lib/game/archive-guide");
  assert.deepEqual(reorderChoices(["A","B","C"],[1,2,0]),["B","C","A"]);
  assert.deepEqual(reorderChoices(["A","B","C"],[1,1,0]),["A","B","C"]);
});
test("visible office tasks match the existing 3-of-4 trigger",async()=>{
  const {officeProgress,phishReady,phishDue,PHISH_AFTER_MS}=await import("../lib/game/office");
  assert.equal(officeProgress([]).filter(task=>task.done).length,0);
  assert.equal(officeProgress(["mail-helix","vendor-helix","doc-contract"]).filter(task=>task.done).length,1);
  assert.equal(phishReady(["astra","doc-plan","doc-contract"]),true);
  assert.equal(phishReady(["astra","doc-contract"]),false);
  assert.equal(phishDue(0,PHISH_AFTER_MS),true);
});


test("een gekoppelde bron kan veilig worden vrijgemaakt en opnieuw gekoppeld",async()=>{
  const {unlinkArchiveSource,linkArchiveSource}=await import("../lib/game/archive-guide");
  const pins=[{id:"dock-shot",claim:"who"},{id:"mara-lead",claim:"where"}];
  const cleared=unlinkArchiveSource(pins,"where");
  assert.deepEqual(cleared,[pins[0]]);
  const corrected=linkArchiveSource(cleared,"who","mara-lead");
  assert.deepEqual(linkArchiveSource(corrected,"where","dock-shot"),[{id:"mara-lead",claim:"who"},{id:"dock-shot",claim:"where"}]);
  assert.equal(pins.length,2);
});


test("conceptantwoorden zijn gescheiden per sessie, team en missie",async()=>{
  const {draftKey,draftPrefix}=await import("../lib/game/draft-key");
  const a=draftKey("session-a:ABCD","m2","ch2-acrostic");
  assert.notEqual(a,draftKey("session-a:EFGH","m2","ch2-acrostic"));
  assert.notEqual(a,draftKey("session-b:ABCD","m2","ch2-acrostic"));
  assert.notEqual(a,draftKey("session-a:ABCD","m3","ch2-acrostic"));
  assert.ok(a.startsWith(draftPrefix("session-a:ABCD","m2")));
  assert.ok(!a.startsWith(draftPrefix("session-a:EFGH","m2")));
});

test("stap voor stap controleren en unieke keuzen wijzigen zonder antwoorden te verraden",async()=>{
  const {firstMissingStep,setUniqueAssignment,setUniqueSlot,routeComplete}=await import("../lib/game/guided-ui");
  assert.equal(firstMissingStep([true,false,true]),1);
  assert.equal(firstMissingStep([true,true]),2);
  assert.deepEqual(setUniqueAssignment({A:"1",B:"2"},"B","1"),{B:"1"});
  assert.deepEqual(setUniqueAssignment({B:"1"},"B",""),{});
  assert.deepEqual(setUniqueSlot(["a","b",null,null],2,"a"),[null,"b","a",null]);
  assert.deepEqual(setUniqueSlot([null,"b","a",null],1,""),[null,null,"a",null]);
  assert.equal(routeComplete(["CRU","EDGE"],"CRU","VAULT"),false);
  assert.equal(routeComplete(["CRU","EDGE","VAULT"],"CRU","VAULT"),true); // completeness, not route correctness
});

test("cameranavigatie volgt het geopende fragment en één keuze per camera",async()=>{
  const {nextCameraFrame,toggleCameraSelection}=await import("../lib/game/guided-ui");
  assert.equal(nextCameraFrame(["a","b"],"b",1),"a");
  assert.equal(nextCameraFrame(["a","b"],"b",-1),"a");
  assert.equal(nextCameraFrame(["a","b"],"a",1),"b");
  assert.deepEqual(toggleCameraSelection(["a","c"],["a","b"],"b"),["c","b"]);
  assert.deepEqual(toggleCameraSelection(["b","c"],["a","b"],"b"),["c"]);
  assert.deepEqual(toggleCameraSelection(["b","c"],["a","b"],"z"),["b","c"]);
});


 test("NORA has per-task timing and a third opt-in reminder without changing the grade",()=>{
  assert.deepEqual(coachTiming("escape","ch1-bays"),[90,180,360]);
  assert.equal(coachLevel("escape",89,0,"ch1-bays"),0);
  assert.equal(coachLevel("escape",180,0,"ch1-bays"),2);
  assert.equal(coachLevel("escape",360,0,"ch1-bays"),3);
  assert.equal(coachLevel("eenvoudig",60,0),3);
 });
