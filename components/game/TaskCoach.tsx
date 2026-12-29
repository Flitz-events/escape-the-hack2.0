"use client";
import { useEffect, useState } from "react";
import type { GameMode } from "@/lib/game/awareness";
import { coachLevel, taskPosition, taskSteps, showFirstStep, taskContext, taskTerms, teamPrompts } from "@/lib/game/task-coach";
import { asSector } from "@/lib/game/sector";
import { useSector } from "./SectorSkin";
import { caseChapters } from "@/lib/game/narrative";
import { StepGuide } from "./StepGuide";

/** The offer never opens a dialog or requests a hint on its own. */
export function TaskCoach({taskKey, title, action, mission, mode, counting, rejections, supportPending = false, easySteps, onOpen}: {
  taskKey: string; title: string; action: string; mission: number; mode: GameMode; counting: boolean; rejections: number; supportPending?: boolean; easySteps?: readonly string[]; onOpen: () => void;
}) {
  const sector = useSector();
  const [seconds,setSeconds] = useState(0);
  const [showEasy,setShowEasy]=useState(mode==="eenvoudig");
  useEffect(() => {
    if (!counting) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") setSeconds(n => n + 1);
    },1000);
    return () => window.clearInterval(timer);
  },[counting]);
  const level=coachLevel(mode,seconds,rejections,taskKey);
  const position=taskPosition(mission,taskKey);
  const purpose=caseChapters.find(chapter=>chapter.id===mission)?.purpose;
  const first=taskSteps[taskKey]?.[0];
  const context=taskContext[taskKey];
  const terms=taskTerms[taskKey]??[];
  const training=mode!=="escape";
  const offer=level===3?"Kom je er niet uit? Open de stap-voor-stap hulp en kies zo nodig een hint.":level===2&&context?`Kijk hier: ${asSector(sector,context.where)}`:showFirstStep(mode,level)&&first?asSector(sector,first):null;
  const inline=mode==="eenvoudig"&&easySteps&&easySteps.length>0;
  const helper=supportPending?"Bekijk jullie hulpvraag":level>=2?"Open aanwijzingen":"Stap voor stap";
  return (
    <div className={`eth-task-command mission-tone-${mission}${level > 0 ? " ia-offer" : ""}`} aria-label="Huidige opdracht" data-coach-level={level}>
      <div className="eth-task-command-body">
        <span className="eth-nora-avatar" aria-hidden="true">N</span>
        <div className="eth-task-command-copy">
          <div className="eth-task-meta">
            <small className="eth-task-eyebrow">NORA · {position ? `${mission === 6 ? "Handeling" : "Opdracht"} ${position.index} van ${position.total}` : "Huidige opdracht"}</small>

            {position&&<span className="eth-task-segments" aria-hidden="true">{Array.from({length:position.total},(_,i)=><i key={i} className={i+1<position.index?"done":i+1===position.index?"current":""}/>)}</span>}
          </div>
          <div className="eth-task-command-title"><h2>{asSector(sector,title)}</h2><span>{asSector(sector,action)}</span></div>
          {offer && <p className="eth-task-offer" role="status">{training&&level<2?<b>Begin hier: </b>:null}{offer}</p>}
          <details className="eth-task-context"><summary>Missiedoel en uitleg</summary>{purpose&&<p>{asSector(sector,purpose)}</p>}{context&&<p><b>Waar:</b> {asSector(sector,context.where)} · <b>Waarom:</b> {asSector(sector,context.why)}</p>}{position?.index===1&&teamPrompts[mission]&&<p>{asSector(sector,teamPrompts[mission])}</p>}{terms.map(term=><p key={term.term}><b>{asSector(sector,term.term)}:</b> {asSector(sector,term.meaning)}</p>)}</details>
        </div>
        <button className={`btn eth-task-help${level>=2?" eth-help-attention":""}`} type="button" aria-haspopup="dialog" onClick={onOpen}>
          <span><strong>{supportPending ? "Hulp gevraagd" : "Hulp van NORA"}</strong><small>{helper}</small></span>
        </button>
      </div>
      {inline&&<details className="eth-inline-guide" open={showEasy} onToggle={event=>setShowEasy(event.currentTarget.open)}><summary>Gratis aanwijzingen bij deze opdracht</summary>
        <StepGuide key={taskKey} label="NORA · extra hulp" steps={easySteps.map(step=>asSector(sector,step))}/>
      </details>}
    </div>
  );
}
