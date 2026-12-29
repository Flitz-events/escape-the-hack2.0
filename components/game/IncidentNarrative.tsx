"use client";
import { useState } from "react";
import type { Speech, StoryState } from "@/lib/game/story";
import { CASE_OBJECTIVE, CASE_REFERENCE, caseProgress, incidentChoice, maraMidpoint, maraEnding, sceneContext, type CaseOutcome } from "@/lib/game/narrative";
import { asSector } from "@/lib/game/sector";
import { useSector } from "./SectorSkin";
import { CinematicFilm } from "./CinematicFilm";

export function MaraMessage({message}:{message:string}) {
  const sector=useSector();
  const [missing,setMissing]=useState(false);
  return <article className="eth-mara-message">
    <div className="eth-mara-avatar" aria-hidden="true">{missing?<span>MV</span>:<img src="/mara-briefing.jpg" alt="" onError={()=>setMissing(true)}/>}</div>
    <div><div className="eth-mara-channel"><i aria-hidden="true"/>Intern bericht · Nexora</div><h3>Bericht van Mara de Vries</h3><small>Operationeel manager</small><p>{asSector(sector,message)}</p></div>
  </article>;
}

export function IncidentCasebook({story,mission,reported,outcome=null,compact=false}:{story:Pick<StoryState,"scenes">;mission:number;reported:boolean;outcome?:CaseOutcome;compact?:boolean}) {
  const sector=useSector();
  const skin=(value:string)=>asSector(sector,value);
  const items=caseProgress(story,outcome,mission);
  const count=items.filter(item=>item.status==="confirmed").length;
  return <section className={`eth-casebook${compact?" compact":""}`} aria-label="Incidentdossier">
    <header className="eth-case-intro">
      <small>Onderzoek · {skin(CASE_REFERENCE)}</small>
      <h3>{skin(CASE_OBJECTIVE)}</h3>
      <div className="eth-case-count"><progress value={count} max={6} aria-label="Bevestigde onderzoeksbevindingen"/><span>{count} van 6 bevestigd</span></div>
    </header>
    {story.scenes.includes("incident")&&<div className={`eth-case-choice${reported?" reported":""}`}><strong>{incidentChoice(reported).title}</strong><p>{skin(incidentChoice(reported).detail)}</p></div>}
    <ol className="eth-case-timeline">{items.map(item=><li key={item.id} className={item.status} aria-current={item.status==="current"?"step":undefined}>
      <span className="eth-case-marker" aria-hidden="true">{item.status==="confirmed"?"✓":item.id}</span>
      <div><span className="eth-case-label">{item.label} · {item.status==="confirmed"?"Bevestigd":item.status==="current"?"Nu onderzoeken":outcome?"Niet bevestigd":"Open vraag"}</span>
        <strong>{skin(item.question)}</strong>
        {item.finding&&<p>{skin(item.finding)}</p>}
      </div>
    </li>)}</ol>
    {outcome==="completed"&&<p className="eth-case-end">Het incident is in deze simulatie veilig beëindigd.</p>}
    {outcome==="failed"&&<p className="eth-case-end">Het incident is niet volledig beëindigd. Alleen bevestigde bevindingen zijn opgenomen.</p>}
  </section>;
}

/** Supplements existing, already-recorded dialogue rather than replacing it. */
export function NarrativeCue({scene}:{scene:Speech}) {
  const sector=useSector();
  const context=sceneContext(scene.id);
  if(!context)return null;
  const {chapter,discovery}=context;
  return <div className={`eth-story-cue${discovery?" eth-discovery":""}`}>
    <small>{discovery?<><span className="eth-discovery-check" aria-hidden="true">✓</span> Dossier bijgewerkt</>:"Jullie onderzoeksvraag"}</small>
    <strong>{asSector(sector,discovery?chapter.finding:chapter.question)}</strong>
    <p>{asSector(sector,discovery?chapter.next:chapter.purpose)}</p>
    {discovery&&scene.learn&&<div className="eth-story-learn"><b>Op jullie eigen werk</b><p>{asSector(sector,scene.learn.voorkom)}</p>
      <details><summary>Waarom is dit belangrijk?</summary><p>{asSector(sector,scene.learn.hoe)}</p></details></div>}
    {scene.id==="d2"&&<MaraMessage message="Dank voor het controleren van de leverancier. Onderzoek nu of er nog toegang openstaat."/>}
    {scene.id==="d3"&&<MaraMessage message={maraMidpoint}/>}
    {scene.id==="d5"&&<MaraMessage message="Dank voor het zorgvuldig onderzoeken van de registraties. Rond de beveiligingscontroles af voordat we de planning vrijgeven."/>}
  </div>;
}

export function RestoreCine({ score, outcome, confirmed, training, onDone }: {
  score: number; outcome: Exclude<CaseOutcome,null>; confirmed: number; training: boolean; onDone: () => void;
}) {
  const restored=outcome==="completed";
  return (
    <section className={`m6-restored eth-epilogue ${restored?"restored":"unresolved"}`} aria-label="Afsluiting van het incident">
      <small className="kicker">Nexora · einde onderzoek</small>
      <h2>{restored?"SYSTEM RESTORED":"SYSTEM COMPROMISED"}</h2>
      {restored&&<div className="eth-restored-symbol" aria-hidden="true">✓</div>}
      {restored&&<div className="m6-safe" aria-hidden>
        {["NEX", "EDGE", "DNS", "AUTH", "VAULT", "LOG"].map((node) => <b key={node}>{node}</b>)}
      </div>}
      {restored&&<ol className="eth-restore-sequence" aria-label="Bevestigde herstelstappen">{["Ongewenste toegang gesloten","Herstel gecontroleerd","Systemen vrijgegeven"].map((label,i)=><li key={label} style={{animationDelay:`${i*160}ms`}}><span aria-hidden="true">✓</span>{label}</li>)}</ol>}
      <p className="eth-epilogue-status">{restored?"Dreiging beheerst · herstel gecontroleerd":"Dreiging niet volledig beëindigd"}</p>
      <div className="eth-epilogue-metrics"><span><strong>{score}</strong> punten</span><span><strong>{confirmed}/6</strong> bevestigde bevindingen</span></div>
      <MaraMessage message={maraEnding(outcome,confirmed)}/>
      {restored&&<CinematicFilm id="ending"/>}
      <button className="m6-go" type="button" onClick={onDone}>{training?"Naar de nameting":"Naar het rapport"}</button>
    </section>
  );
}

