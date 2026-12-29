import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { effectiveMediaFile, mediaFile, sceneVoice, mixVolumeSetting, musicLevel, cinematicMedia, cinematicStills } from "../lib/game/media";
import { guidedRetry } from "../lib/game/grade";

test("Alle filmmedia staan lokaal; optionele vervangbestanden zijn niet vereist", () => {
  const paths = [
    ...["m1", "m2", "m3", "m4", "m5", "m6", "d1", "d2", "d3", "d4", "d5"].map(sceneVoice),
    ...["bed-origin", "bed-office", "bed-crisis", "bed-finale"].map(effectiveMediaFile),
  ];
  assert.equal(new Set(paths).size, 15);
  assert.equal(effectiveMediaFile("bed-origin"), "/audio/eth-film/origin-bed.mp3");
  for (const asset of paths) {
    assert.ok(asset);
    const file = path.join(process.cwd(), "public", asset);
    assert.ok(existsSync(file), file);
    assert.ok(statSync(file).size > 10000, file);
  }
  assert.equal(mediaFile("bed-office"), null);
  assert.equal(sceneVoice("incident"), null);
});

test("De standaardvolumes werken, ook wanneer iemand expliciet 0 kiest", () => {
  assert.equal(mixVolumeSetting(null, 40), 40);
  assert.equal(mixVolumeSetting("0", 40), 0);
  assert.equal(mixVolumeSetting("bad", 70), 70);
  assert.equal(mixVolumeSetting("150", 40), 100);
  assert.ok(musicLevel(40, true) < musicLevel(40, false));
});

test("Gerichte herkansing wijst naar een onderdeel, zonder antwoorden te publiceren", () => {
  assert.match(guidedRetry("ch1-nodes", { links: {} }) ?? "", /wie leidt/);
  assert.match(guidedRetry("ch3-cables", { DNS: "onbekend" }) ?? "", /DNS/);
  assert.match(guidedRetry("ch5-share", {}) ?? "", /deelinstelling/);
  assert.match(guidedRetry("ch6-seals", {}) ?? "", /perimeterzegel/);
  assert.equal(guidedRetry("onbekende-opdracht", {}), undefined);
});

test("Een opname meldt geblokkeerde autoplay en kan vanuit een nieuwe poging starten", async () => {
  const { playSceneRecording, stopSceneVoice } = await import("../components/game/mix");
  let blocked = true;
  let started = 0, failed = 0, ended = 0;
  let last: FakeAudio | null = null;
  class FakeAudio {
    listeners = new Map<string, () => void>();
    volume=1;
    paused=true;
    constructor(public src: string) { last=this; }
    addEventListener(name:string, cb:()=>void){ this.listeners.set(name,cb); }
    play(){ if(blocked)return Promise.reject(new Error("NotAllowedError"));this.paused=false;return Promise.resolve(); }
    pause(){this.paused=true;}
  }
  const install=(key:string,value:unknown)=>Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});
  install("window",{});
  install("localStorage",{getItem:()=>null});
  install("Audio",FakeAudio);
  try{
    assert.equal(playSceneRecording("d1",()=>failed++,()=>started++,()=>ended++),true);
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(failed,1); assert.equal(started,0);
    blocked=false;
    assert.equal(playSceneRecording("d1",()=>failed++,()=>started++,()=>ended++),true);
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(started,1);
    (last as FakeAudio | null)?.listeners.get("ended")?.();
    assert.equal(ended,1);
    stopSceneVoice();
  }finally{
    for(const key of ["window","localStorage","Audio"])Reflect.deleteProperty(globalThis,key);
  }
});

test("De stemtest laat een ontbrekende of geblokkeerde apparaatstem niet als geslaagd zien", async () => {
  const { testDeviceVoice } = await import("../components/game/narrate");
  let fail=true;
  class FakeUtterance {
    onstart?:()=>void;
    onerror?:()=>void;
    onend?:()=>void;
    constructor(public text:string){}
  }
  const synth={cancel(){},resume(){},getVoices(){return [];},speak(u:FakeUtterance){if(fail)u.onerror?.();else u.onstart?.();}};
  const install=(key:string,value:unknown)=>Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});
  install("localStorage",{getItem:()=>null});
  install("SpeechSynthesisUtterance",FakeUtterance);
  install("window",{speechSynthesis:synth,SpeechSynthesisUtterance:FakeUtterance,setTimeout,clearTimeout});
  try { assert.equal(await testDeviceVoice(),false);fail=false;assert.equal(await testDeviceVoice(),true); }
  finally { for(const key of ["window","localStorage","SpeechSynthesisUtterance"])Reflect.deleteProperty(globalThis,key); }
});

test("Incidentdossier toont alleen eigen bevestigde ontdekkingen en behandelt beide uitkomsten correct", async () => {
  const { caseProgress, incidentChoice, noraIncidentLines, maraEnding, sceneContext } = await import("../lib/game/narrative");
  const early=caseProgress({scenes:["incident","m1","d1","m2"]},null,2);
  assert.equal(early.filter(item=>item.status==="confirmed").length,1);
  assert.equal(early[1].status,"current");
  assert.ok(early.slice(1).every(item=>item.finding===null));
  assert.equal(caseProgress({scenes:["incident","m1","d1","m2"]},"failed",2)[5].finding,null);
  assert.equal(caseProgress({scenes:["d1","d2","d3","d4","d5"]},"completed",6).filter(item=>item.status==="confirmed").length,6);
  assert.equal(sceneContext("incident"),null);
  assert.equal(sceneContext("d3")?.discovery,true);
  assert.equal(sceneContext("m4")?.discovery,false);
  assert.match(incidentChoice(true).detail,/bijlage bleef dicht/);
  assert.match(noraIncidentLines(true).join(" "),/Goed gedaan/);
  assert.doesNotMatch(noraIncidentLines(false).join(" "),/Goed gedaan/);
  assert.match(noraIncidentLines(true).join(" "),/Onderzoek starten/);
  assert.doesNotMatch(noraIncidentLines(false).join(" "),/60 minuten/);
  assert.match(maraEnding("failed",0),/nog niet aannemen/);
  assert.match(maraEnding("completed",6),/veilig hervatten/);
});

test("Experience: fragmenten blijven brongetrouw en voltooiing vereist servervoortgang", async () => {
  const {transmissionExcerpt,confirmedTaskAdvance,missionPresentationFor}=await import("../lib/game/experience");
  const {emptyStory,speech}=await import("../lib/game/story");
  const scene=speech("m2",false)!;
  assert.ok(transmissionExcerpt(scene).length<scene.lines.length);
  assert.ok(transmissionExcerpt(scene).every(line=>scene.lines.includes(line)));
  assert.equal(transmissionExcerpt(speech("k3a",false)!).length,3);
  assert.equal(missionPresentationFor(3).tool,"Netwerkkaart");
  const story=emptyStory();
  const before={solved:3,story};
  assert.equal(confirmedTaskAdvance("ch1-ports",before,{solved:3,story}),false);
  assert.equal(confirmedTaskAdvance("ch1-ports",before,{solved:4,story}),true);
  assert.equal(confirmedTaskAdvance("revoke",before,{solved:3,story:{...story,finale:["revoke"]}}),true);
  assert.equal(confirmedTaskAdvance("revoke",{solved:3,story:{...story,finale:["revoke"]}},{solved:3,story:{...story,finale:["revoke"]}}),false);
  assert.equal(confirmedTaskAdvance("backup",before,{solved:3,story:{...story,backup:true}}),true);
});

 test("ambience remains below foreground narration even at full device volume",()=>{
  assert.equal(musicLevel(100,false),0.35);
  assert.equal(musicLevel(100,true),0.06);
  assert.equal(musicLevel(0,true),0);
 });

test("Nieuwe filmische media en camerastills zijn lokaal en optioneel",()=>{
  assert.equal(cinematicMedia.opening.seconds,30);
  assert.equal(cinematicMedia.ending.seconds,8);
  const films=Object.values(cinematicMedia);
  for(const entry of films) {
    const file=path.join(process.cwd(),"public",entry.path);
    assert.ok(existsSync(file),file);
    assert.ok(statSync(file).size>10000,file);
  }
  for(const name of cinematicStills)assert.ok(statSync(path.join(process.cwd(),"public",name)).size>5000,name);
});
test("Acht gesimuleerde camerastills blijven gekoppeld aan hun bestaande registraties",async()=>{
 const {wall}=await import("../lib/game/insider");
 assert.equal(wall.length,4);
 const stills=wall.flatMap(camera=>camera.stills);
 assert.equal(stills.length,8);
 assert.equal(new Set(stills.map(still=>still.id)).size,8);
 for(const still of stills)assert.ok(statSync(path.join(process.cwd(),"public",still.image)).size>10000,still.image);
});
