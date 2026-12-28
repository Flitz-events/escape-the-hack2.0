"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { investigationProgress, missionGoals, type investigationCue } from "@/lib/game/investigation-guide";
import "./investigation-assist.css";
import { EasyGuide } from "./EasyGuide";
import { StepGuide } from "./StepGuide";
import { taskSteps, teamPrompts, taskTerms } from "@/lib/game/task-coach";
import { asSector, type Sector } from "@/lib/game/sector";

type Cue = NonNullable<ReturnType<typeof investigationCue>>;
type Hint = { level:number; lines:string[]; coach:string[]; penaltySec:number; canExtra:boolean };

export function InvestigationAssist({cue, mission, sector, done, discoveries, hint, busy, feedback, guide, support, onHint, onClose}:{
  cue:Cue; mission:number; sector:Sector; done:number;
  discoveries:{id:string;title:string;summary:string}[];
  support?:ReactNode;
  hint:Hint|null; busy:boolean; feedback?:string|null; guide?:{title:string;action:string;text:string;steps:string[]}|null; onHint:()=>void; onClose:()=>void;
}) {
  const closeLatest=useRef(onClose);
  closeLatest.current=onClose;
  const closeRef=useRef<HTMLButtonElement>(null);
  const dialogRef=useRef<HTMLElement>(null);
  useEffect(()=>{
    const previous=document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const key=(e:KeyboardEvent)=>{
      if(e.key==="Escape"){e.preventDefault();closeLatest.current();return;}
      if(e.key!=="Tab")return;
      const nodes=Array.from(dialogRef.current?.querySelectorAll<HTMLElement>("button:not([disabled]),summary,[href],input:not([disabled])") ?? []).filter(el=>el.getClientRects().length>0);
      if(!nodes.length)return;
      if(e.shiftKey && document.activeElement===nodes[0]){e.preventDefault();nodes[nodes.length-1].focus();}
      else if(!e.shiftKey && document.activeElement===nodes[nodes.length-1]){e.preventDefault();nodes[0].focus();}
    };
    window.addEventListener("keydown",key);
    return()=>{window.removeEventListener("keydown",key);previous?.focus();};
  },[]);
  return <div className="ia-scrim" role="presentation" onClick={onClose}>
    <section ref={dialogRef} className="ia-dialog" role="dialog" aria-modal="true" aria-labelledby="ia-title" onClick={e=>e.stopPropagation()}>
      <header className="ia-head"><div><p>Missie {mission} van 6</p><h2 id="ia-title">NORA helpt jullie verder</h2></div><button ref={closeRef} type="button" className="btn ia-close" onClick={onClose}>Terug naar opdracht</button></header>
      <section className="ia-task">
        <h3>{cue.title}</h3>
        <p className="ia-goal"><strong>Waarom doen we dit?</strong> {asSector(sector,missionGoals[mission])}</p>
        {guide&&taskSteps[cue.key]?<details className="ia-terms"><summary>Hoe bedien ik deze opdracht?</summary><StepGuide key={cue.key} steps={taskSteps[cue.key].map(step=>asSector(sector,step))}/></details> : taskSteps[cue.key] ? <StepGuide key={cue.key} steps={taskSteps[cue.key].map(step=>asSector(sector,step))} /> : <p>{cue.text}</p>}
        <p className="ia-free">Geen hintstraf voor deze uitleg. De spelklok loopt door.</p>
        {feedback && <p className="ia-hint" role="status"><strong>Bekijk nog even</strong>{feedback}</p>}
        {taskTerms[cue.key]?.length > 0 && <details className="ia-terms"><summary>Wat betekenen deze begrippen?</summary><dl>{taskTerms[cue.key].map(item=><div key={item.term}><dt>{item.term}</dt><dd>{asSector(sector,item.meaning)}</dd></div>)}</dl></details>}
        <details className="ia-team"><summary>Samen slimmer zoeken</summary><p>{asSector(sector,teamPrompts[mission] ?? "Bespreek eerst de bewijsstukken en kies samen.")}</p></details>
      </section>
      {guide && <EasyGuide guide={{...guide,steps:guide.steps.map(step=>asSector(sector,step))}} />}
      {hint && <section className="ia-help">
        <h3>Kom je er nog niet uit?</h3>
        {!guide && hint.lines.map((line,i)=><p key={i} className="ia-hint"><strong>Hint {i+1}</strong>{line}</p>)}
        {hint.coach.map((line,i)=><p key={i} className="ia-hint"><strong>Extra aanwijzing</strong>{line}</p>)}
        {!guide && hint.level<3 ? <button className="btn btn-primary" type="button" disabled={busy} onClick={onHint}>{busy?"Hint ophalen…":`Hint ${hint.level+1} bekijken${hint.penaltySec>0?` · −${hint.penaltySec} sec`:" · gratis"}`}</button> :
          hint.canExtra ? <button className="btn btn-primary" type="button" disabled={busy} onClick={onHint}>Extra hint vragen · gratis</button> : <p className="muted">Vraag de instructeur om hulp als jullie nog vastlopen.</p>}
      </section>}
      {support}
      <details className="ia-dossier">
        <summary>Ons onderzoeksdossier · {done}/6 missies afgerond</summary>
        <ol className="ia-progress">{investigationProgress(done,mission).map(step=><li key={step.id} className={step.state}><span>{step.id}</span><strong>{step.title}</strong><small>{step.state==="afgerond"?"Afgerond":step.state==="nu"?"Nu bezig":"Volgt"}</small></li>)}</ol>
        {discoveries.length>0&&<div className="ia-discoveries"><h3>Wat weten we al?</h3>{discoveries.map(d=><article key={d.id}><strong>{d.title}</strong><p>{d.summary}</p></article>)}</div>}
      </details>
      <button className="btn ia-return" type="button" onClick={onClose}>Terug naar de opdracht</button>
    </section>
  </div>;
}
