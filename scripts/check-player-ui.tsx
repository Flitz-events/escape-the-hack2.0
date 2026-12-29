import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import assert from "node:assert/strict";
import { GameToolbar } from "../components/game/GameToolbar";
import { PulseBoard } from "../components/game/Pulse";
import { Briefing } from "../components/game/Briefing";
import { PULSE } from "../lib/game/awareness";
import { PlayerSettings } from "../components/game/PlayerSettings";
import { StepGuide } from "../components/game/StepGuide";
import { TaskTabLabel, TaskReadiness } from "../components/game/puzzles/ui";
import { Mission1Briefing } from "../components/game/footprint/Briefing";

Object.assign(globalThis, { React });
const noop = () => {};
const defaults = { office: false, finished: false, team: "Noord", mission: 1, title: "Onderzoek", done: 0, score: 200, clock: "56:59", remaining: 3419, rail: null, help: true, busy: false, audio: false, onHelp: noop, onRail: noop, onSettings: noop } as const;
for (let mission = 1; mission <= 6; mission++) {
  const html = renderToStaticMarkup(<GameToolbar {...defaults} mission={mission} done={mission-1} rail="evidence" />);
  assert.ok(html.includes(`Missie ${mission} van 6`));
  assert.equal((html.match(/aria-current="step"/g) ?? []).length, 1);
  assert.ok(html.includes('aria-expanded="true" aria-controls="eth-evidence-dossier"'));
  for (const label of ["Hulp", "Dossier", "Bewijs", "Instellingen"]) assert.ok(html.includes(label));
  assert.ok(html.includes("56:59"));
}
const office = renderToStaticMarkup(<GameToolbar {...defaults} office clock="Werkdag" />);
assert.ok(office.includes("Werkdag"));
assert.ok(!office.includes("Voortgang van zes missies"));
assert.ok(!office.includes(">Hulp<"));
const finished = renderToStaticMarkup(<GameToolbar {...defaults} mission={6} done={6} finished />);
assert.ok(!finished.includes("Instellingen"));
const settings = renderToStaticMarkup(<PlayerSettings audio={false} reading="large" onAudio={noop} onReading={noop} onClose={noop}/>);
assert.ok(settings.includes('role="dialog" aria-modal="true"'));
assert.match(settings, /<button[^>]*disabled[^>]*>Geluid testen<\/button>/);
assert.ok(settings.includes("Grotere tekst"));
console.log("Player UI markup ok — six missions, office, completed game and muted settings");

const instructions = renderToStaticMarkup(<StepGuide steps={["Bekijk eerst de bron.","Vergelijk de gegevens.","Bevestig jullie keuze."]}/>);
assert.ok(instructions.includes("Stap 1 van 3"));
assert.ok(instructions.includes("Bekijk eerst de bron."));
assert.ok(!instructions.includes("Vergelijk de gegevens."));
assert.match(instructions, /<button[^>]*disabled[^>]*>Vorige stap<\/button>/);
assert.ok(instructions.includes("Volgende stap"));
assert.equal(renderToStaticMarkup(<StepGuide steps={[]}/>),"");
assert.ok(renderToStaticMarkup(<TaskTabLabel label="Logs" current/>).includes("Opdracht"));
assert.ok(!renderToStaticMarkup(<TaskTabLabel label="Logs" current={false}/>).includes("Opdracht"));
assert.ok(renderToStaticMarkup(<TaskReadiness ready={false} missing="Kies een bron."/>).includes("Kies een bron."));
assert.ok(renderToStaticMarkup(<TaskReadiness ready missing="Kies een bron."/>).includes("Je kunt de keuze nu controleren."));
for(const filled of [0,5,6]){
  const html=renderToStaticMarkup(<Mission1Briefing filled={filled} total={6} open={false} mode="sources" onToggle={noop} onMode={noop}/>);
  assert.equal((html.match(/data-task-tab="true"/g)??[]).length,1);
  assert.ok(html.includes(filled===6?"Bord controleren":"Bronnen"));
}
console.log("Guidance markup ok — one step at a time, actual task tab and neutral readiness");

for(const when of ["before","after"] as const){
  const pulse=renderToStaticMarkup(<PulseBoard when={when} busy={false} onSubmit={noop}/>);
  assert.ok(pulse.includes("Vraag 1 van 4") && pulse.includes(PULSE[0].prompt));
  assert.ok(!pulse.includes(PULSE[1].prompt));
  assert.match(pulse, /<button[^>]*disabled[^>]*>Volgende vraag <span aria-hidden="true">→<\/span><\/button>/);
  assert.equal((pulse.match(/class="eth-pulse-step(?: current)?"/g) ?? []).length, PULSE.length);
  assert.equal((pulse.match(/aria-current="step"/g) ?? []).length, 1);
  assert.equal((pulse.match(/aria-pressed="false"/g) ?? []).length, PULSE[0].choices.length);
  assert.ok(pulse.includes("0 van 4 beantwoord"));
  assert.ok(pulse.includes(when === "before" ? "Voormeting" : "Nameting"));
}
const briefing=renderToStaticMarkup(<Briefing audio onToggleAudio={noop} onStart={noop}/>);
assert.ok(briefing.includes("controls") && briefing.includes("playsInline") && briefing.includes("Start het onderzoek"));
assert.ok(!briefing.includes('muted=""'));
assert.ok(!briefing.includes("cb-thumbs") && !briefing.includes("cb-script"));
const mutedBriefing=renderToStaticMarkup(<Briefing audio={false} onToggleAudio={noop} onStart={noop}/>);
assert.ok(mutedBriefing.includes('muted=""'));
console.log("Opening markup ok — one question, native video controls, settings-driven mute and single briefing route");

import { SupplierDesk } from "../components/game/Supplier";
import { InsiderDesk } from "../components/game/Insider";
import { QuestionStepper } from "../components/game/QuestionStepper";
const deskProps={solved:false,busy:false,onSolve:noop};
const mail=renderToStaticMarkup(<SupplierDesk {...deskProps} puzzleId="ch2-acrostic"/>);
assert.ok(mail.includes("Bekend contact uit het contract")&&mail.includes("events@helix-events.nl")&&mail.includes("planning@helix-event.co"));
assert.ok(mail.includes("Inbox")&&mail.includes("Bericht lezen")&&mail.includes("Wijs eerst een bericht aan"));
const places=renderToStaticMarkup(<InsiderDesk {...deskProps} puzzleId="ch5-places"/>);
assert.ok(places.includes("Vraag 1 van 5")&&places.includes("Waar was J. Vale volgens de bronnen?")&&!places.includes("Pas 4418 om 02:31"));
const report=renderToStaticMarkup(<InsiderDesk {...deskProps} puzzleId="ch5-accuse"/>);
assert.ok(report.includes("Vraag 1 van 5")&&report.includes("Wie wijzigde de deling?")&&!report.includes("Welke bronnen onderbouwen dit rapport?"));
const camera=renderToStaticMarkup(<InsiderDesk {...deskProps} puzzleId="ch5-camera"/>);
assert.equal((camera.match(/Dit beeld bewaren/g)??[]).length,1);assert.ok(camera.includes("Camerawand")&&camera.includes("CAM-01")&&camera.includes("CAM-04"));
const steps=renderToStaticMarkup(<QuestionStepper steps={[{label:"Eerste",summary:"",filled:false,content:<p>Unieke eerste vraag</p>},{label:"Tweede",summary:"",filled:false,content:<p>Unieke tweede vraag</p>}]} submitLabel="Indienen" solved={false} busy={false} onSubmit={noop}/>);
assert.ok(steps.includes("Unieke eerste vraag")&&!steps.includes("Unieke tweede vraag"));
assert.match(steps,/<button[^>]*disabled[^>]*>Volgende vraag<\/button>/);
console.log("Pilot UX markup ok — supplier, camera, places, report and stepper");

import { SoundCheck } from "../components/game/SoundCheck";
import { KadeTransmission } from "../components/game/Kade";
import { SettingsApp } from "../components/game/office/DeskApps";
import { speech } from "../lib/game/story";
const check=renderToStaticMarkup(<SoundCheck audio onToggle={noop}/>);
assert.ok(check.includes("Geluid testen")&&check.includes("Stem testen"));
assert.ok(!/<button[^>]*disabled[^>]*>Stem testen<\/button>/.test(check));
assert.match(renderToStaticMarkup(<SoundCheck audio={false} onToggle={noop}/>),/<button[^>]*disabled[^>]*>Stem testen<\/button>/);
const officeAudio=renderToStaticMarkup(<SettingsApp audio onToggleAudio={noop}/>);
assert.ok(officeAudio.includes("Geluid testen")&&officeAudio.includes("Stem testen")&&!officeAudio.includes("Audiofragmenten"));
const voiceScene=renderToStaticMarkup(<KadeTransmission scene={speech("m1",false)!} audio onDone={noop}/>);
assert.ok(voiceScene.includes("Stem afspelen"));
assert.ok(!renderToStaticMarkup(<KadeTransmission scene={speech("m1",false)!} audio={false} onDone={noop}/>).includes("Stem afspelen"));
console.log("Pilot audio markup ok — same sound check, muted modes and manual narration playback");

import { createRequire } from "node:module";
// The real Next.js build handles CSS; static markup tests only need the components.
const loadTs = createRequire(import.meta.url);
loadTs.extensions[".css"] = () => {};
const { BoardPuzzle, ReconPuzzle } = loadTs("../components/game/Footprint") as typeof import("../components/game/Footprint");
import { SupportCall } from "../components/game/SupportCall";
const boardQuestion=renderToStaticMarkup(<BoardPuzzle {...deskProps}/>);
assert.ok(boardQuestion.includes("Vraag 1 van 5")&&boardQuestion.includes("Wie leidt Nexora Day?"));
assert.ok(!boardQuestion.includes("Waar is het evenement?"));
const reconQuestion=renderToStaticMarkup(<ReconPuzzle {...deskProps}/>);
assert.ok(reconQuestion.includes("Vraag 1 van 3")&&reconQuestion.includes("Welk evenement?"));
assert.ok(!reconQuestion.includes("Welke naam kon KADE gebruiken?"));
const support={task:"ch1-bays",label:"Wat wist KADE?",kind:"task" as const,request:null};
const call=renderToStaticMarkup(<SupportCall code="TEST" status={support} offline={false} onUpdate={noop}/>);
assert.ok(call.includes("Vraag de instructeur om hulp")&&call.includes("geen punten of hintstraf"));
const offlineCall=renderToStaticMarkup(<SupportCall code="TEST" status={support} offline onUpdate={noop}/>);
assert.match(offlineCall,/<button[^>]*disabled[^>]*>Vraag de instructeur om hulp/);
const seenCall=renderToStaticMarkup(<SupportCall code="TEST" status={{...support,request:{task:support.task,id:"test",requestedAt:1,acknowledgedAt:2}}} offline={false} onUpdate={noop}/>);
assert.ok(seenCall.includes("hulpvraag gezien")&&seenCall.includes("Hulpvraag intrekken"));
console.log("Mission 1 and help markup ok — one question, explicit actionable help, offline and acknowledged state");

const {FeedbackRating}=loadTs("../components/game/TeamFeedback") as typeof import("../components/game/TeamFeedback");
const feedbackRating=renderToStaticMarkup(<FeedbackRating label="Hoe duidelijk waren de opdrachten?" value={7} onChange={noop}/>);
assert.ok(feedbackRating.includes("Hoe duidelijk waren de opdrachten?"));
assert.equal((feedbackRating.match(/<button /g)??[]).length,10);
assert.equal((feedbackRating.match(/aria-pressed="true"/g)??[]).length,1);
assert.ok(feedbackRating.includes('aria-label="Hoe duidelijk waren de opdrachten? 7 van 10"'));
console.log("Pilot feedback markup ok — ten distinct accessible choices, one selected");

import { TaskCoach } from "../components/game/TaskCoach";
import { TaskFeedback } from "../components/game/TaskFeedback";
import { EvidenceReader } from "../components/game/EvidenceReader";
import { taskPosition } from "../lib/game/task-coach";
import { chapters } from "../lib/game/content";
for (const chapter of chapters) {
  for (const id of chapter.puzzles) {
    const position=taskPosition(chapter.id,id)!;
    const rendered=renderToStaticMarkup(<TaskCoach taskKey={id} title="Huidige titel" action="Kies het passende bewijs" mission={chapter.id} mode="eenvoudig" counting={false} rejections={0} onOpen={noop}/>);
    assert.ok(rendered.includes(`${chapter.id === 6 ? "Handeling" : "Opdracht"} ${position.index} van ${position.total}`));
    assert.ok(rendered.includes("Huidige titel")&&rendered.includes("Kies het passende bewijs")&&rendered.includes("Hulp van NORA"));
    assert.equal((rendered.match(/<button /g)??[]).length,1);
  }
}
const requested=renderToStaticMarkup(<TaskCoach taskKey="ch1-bays" title="Opdracht" action="Kies een bron" mission={1} mode="escape" counting={false} rejections={0} supportPending onOpen={noop}/>);
assert.ok(requested.includes("Hulp gevraagd")&&requested.includes("Bekijk jullie hulpvraag"));
const retry=renderToStaticMarkup(<TaskFeedback tone="retry" message="Vergelijk de bronnen."/>);
assert.ok(retry.includes('role="status"')&&retry.includes("Controleer jullie keuze.")&&retry.includes("Vergelijk de bronnen."));
assert.ok(renderToStaticMarkup(<TaskFeedback tone="success" message="Goed gedaan!"/>).includes('eth-task-feedback success'));
const reader=renderToStaticMarkup(<EvidenceReader file={{id:"source",kind:"note",chapter:1,name:"Notitie.txt",body:"Een bewijsregel",meta:[{label:"Onderwerp",value:"Test"}]}} onClose={noop}/>);
assert.ok(reader.includes('role="dialog" aria-modal="true"')&&reader.includes("Notitie.txt")&&reader.includes("Een bewijsregel")&&reader.includes("Terug naar opdracht")&&reader.includes("Onderwerp"));
assert.ok(reader.includes('tabindex="0"')&&reader.includes("Inhoud van het bewijsstuk"));
const jump=renderToStaticMarkup(<QuestionStepper steps={[{label:"Een",summary:"Gekozen",filled:true,content:<p>Vraag een inhoud</p>},{label:"Twee",summary:"",filled:false,content:<p>Vraag twee inhoud</p>}]} submitLabel="Bevestigen" busy={false} solved={false} onSubmit={noop}/>);
assert.ok(jump.includes("Vraag 1: ingevuld")&&jump.includes("Vraag 2: nog open")&&jump.includes('aria-current="step"'));
assert.ok(!jump.includes("Vraag twee inhoud"));
const {ArchivePuzzle}=loadTs("../components/game/footprint/ArchiveDesk") as typeof import("../components/game/footprint/ArchiveDesk");
const archive=renderToStaticMarkup(<ArchivePuzzle {...deskProps}/>);
assert.ok(archive.includes("Bekijk bron")&&archive.includes("Kies eerst een bron."));
const {PuzzleStage}=loadTs("../components/game/puzzles") as typeof import("../components/game/puzzles");
for(const chapter of chapters.filter(c=>c.id!==6)){
  for(const id of chapter.puzzles){
    const rendered=renderToStaticMarkup(<PuzzleStage id={id} solved={false} busy={false} inventory={[]} onOpenFile={noop} onSolve={noop}/>);
    assert.ok(rendered.length>250,`Render ${id}`);
    assert.ok(!rendered.includes("Deze opdracht is niet beschikbaar."));
  }
}
console.log("Focus UX markup ok — current task in every mission, one help action, feedback, full evidence reader, question navigation, source status and every puzzle render");

import { IncidentCasebook, NarrativeCue, RestoreCine } from "../components/game/IncidentNarrative";
const caseHtml=renderToStaticMarkup(<IncidentCasebook story={{scenes:["incident","m1","d1","m2"]}} mission={2} reported/>);
assert.ok(caseHtml.includes("1 van 6 bevestigd")&&caseHtml.includes("Jullie hebben de phishingpoging gemeld"));
assert.ok(!caseHtml.includes("De planning werd onbedoeld te ruim gedeeld"));
const later=renderToStaticMarkup(<IncidentCasebook story={{scenes:["incident","d1","d2","d3","d4","d5"]}} mission={6} reported={false}/>);
assert.ok(later.includes("De planning werd onbedoeld te ruim gedeeld")&&later.includes("5 van 6 bevestigd"));
assert.ok(renderToStaticMarkup(<NarrativeCue scene={speech("d3",false)!}/>).includes("Bericht van Mara de Vries"));
const ending=renderToStaticMarkup(<RestoreCine score={2000} outcome="completed" confirmed={6} training onDone={noop}/>);
assert.ok(ending.includes("SYSTEM RESTORED")&&ending.includes("Naar de nameting")&&ending.includes("Bericht van Mara de Vries"));
const unresolved=renderToStaticMarkup(<RestoreCine score={200} outcome="failed" confirmed={1} training={false} onDone={noop}/>);
assert.ok(unresolved.includes("SYSTEM COMPROMISED")&&unresolved.includes("Naar het rapport")&&!unresolved.includes("m6-safe"));
console.log("Narrative markup ok — no future answers, Mara, branch-specific epilogue and training route");

const easyCoach=renderToStaticMarkup(<TaskCoach taskKey="ch4-decode" title="Herstel controleren" action="Kies het herstelpunt" mission={4} mode="eenvoudig" counting={false} rejections={0} easySteps={["Aanwijzing één","Aanwijzing twee"]} onOpen={noop}/>);
assert.ok(easyCoach.includes("Opdracht 5 van 6")&&easyCoach.includes("Gratis aanwijzingen bij deze opdracht")&&easyCoach.includes("Begin hier:"));
assert.ok(easyCoach.includes("Aanwijzing één")&&!easyCoach.includes("Aanwijzing twee"));
const normalCoach=renderToStaticMarkup(<TaskCoach taskKey="ch4-decode" title="Herstel controleren" action="Kies" mission={4} mode="escape" counting={false} rejections={2} easySteps={["Aanwijzing één"]} onOpen={noop}/>);
assert.ok(normalCoach.includes("Open aanwijzingen")&&!normalCoach.includes("Aanwijzing één"));
const guidedCamera=renderToStaticMarkup(<InsiderDesk {...deskProps} puzzleId="ch5-camera" simple/>);
assert.equal((guidedCamera.match(/Dit beeld bewaren/g)??[]).length,1);
assert.ok(guidedCamera.includes("Volgende camera")&&guidedCamera.includes("Kies camera"));
assert.ok(archive.includes("Filter bronnen op soort"));
const longVoice=renderToStaticMarkup(<KadeTransmission scene={speech("m2",false)!} audio onDone={noop}/>);
assert.ok(longVoice.includes("Lees het volledige bericht")&&speech("m2",false)!.lines.every(line=>longVoice.includes(line)));
const retryAction=renderToStaticMarkup(<TaskFeedback tone="retry" message="Probeer opnieuw" onHelp={noop}/>);
assert.ok(retryAction.includes("Help ons verder"));
console.log("Experience markup ok — visual progress, easy hints, one camera at a time, filterable sources, complete transcript and retry help");


// Keep the new visual guidance independent of server grading.
const {PhotoPuzzle}=loadTs("../components/game/Footprint") as typeof import("../components/game/Footprint");
const photo=renderToStaticMarkup(<PhotoPuzzle {...deskProps}/>);
assert.ok(photo.includes("Vergroot de foto met +")&&photo.includes("0 gemarkeerd")&&photo.includes("Toegangspas"));
assert.ok(ending.includes("Bevestigde herstelstappen")&&!unresolved.includes("Bevestigde herstelstappen"));
assert.ok(renderToStaticMarkup(<NarrativeCue scene={speech("d2",false)!}/>).includes("Bericht van Mara de Vries"));
assert.ok(renderToStaticMarkup(<NarrativeCue scene={speech("d5",false)!}/>).includes("Bericht van Mara de Vries"));
console.log("New interface guidance and confirmed restoration markup ok");

const {OfficeHome}=loadTs("../components/game/OfficeDesk") as typeof import("../components/game/OfficeDesk");
import { SupplierDocument } from "../components/game/Supplier";
const {Seals}=loadTs("../components/game/Shutdown") as typeof import("../components/game/Shutdown");
const newOffice=renderToStaticMarkup(<OfficeHome guide={<span>NORA</span>} nextApp="outlook" mailCue dossierCount={0} onOpen={noop}/>);
assert.equal((newOffice.match(/class="eth-office-tile/g)??[]).length,7);
assert.ok(newOffice.includes("Leveranciers")&&newOffice.includes("Onderzoeksdossier")&&!newOffice.includes("tb-dock")&&!newOffice.includes("Nieuwe aanvragen"));
assert.ok(archive.includes("Onderzoeksbord")&&archive.includes("Koppel aan dossier")&&archive.includes("Zoek bronnen"));
const comparison=renderToStaticMarkup(<SupplierDocument {...deskProps}/>);
assert.ok(comparison.includes("Eerdere planning")&&comparison.includes("Nieuwe bijlage")&&comparison.includes("Verschillen opslaan"));
const modules=renderToStaticMarkup(<Seals busy={false} inventory={[]} onSolve={noop}/>);
assert.ok(modules.includes("Perimeter")&&modules.includes("Trace")&&modules.includes("Lockout")&&!modules.includes("<select"));
assert.ok(settings.includes("Achtergrondmuziek")&&settings.includes("Gesproken uitleg")&&settings.includes('type="range"'));
console.log("NJ moodboard markup: seven destinations, three-pane investigation, documents, camera wall, separate audio and visual modules");

assert.ok(briefing.includes("Filmische openingsmontage")&&briefing.includes("30 sec")&&briefing.includes("optioneel"));
assert.ok(ending.includes("Nexora na het herstel")&&!unresolved.includes("Nexora na het herstel"));
assert.ok(camera.includes("Vergelijk twee tijdstippen")&&camera.includes("Bekijk dit camerabeeld groot")&&camera.includes("gesimuleerde beelden"));
console.log("Cinematic presentation markup ok — optional silent film, success-only epilogue, CCTV comparison and enlargement");

const waiting=renderToStaticMarkup(<GameToolbar {...defaults} connection="pending" />);
assert.ok(waiting.includes("Invoer wacht")&&waiting.includes("Tijd (indicatief)"));
assert.match(newOffice,/Volgende bron|Nieuw bericht/);
console.log("Premium guidance markup: connection state and consistent next action");
