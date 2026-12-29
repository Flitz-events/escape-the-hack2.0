"use client";
import { useEffect, useState } from "react";
import type { GameMode } from "@/lib/game/awareness";
import { coachLevel, taskPosition, taskSteps, showFirstStep, taskContext, taskTerms, teamPrompts } from "@/lib/game/task-coach";
import { asSector } from "@/lib/game/sector";
import { useSector } from "./SectorSkin";
import { missionPresentationFor } from "@/lib/game/experience";
import { StepGuide } from "./StepGuide";

/** The offer never opens a dialog or requests a hint on its own. */
export function TaskCoach({taskKey, title, action, mission, mode, counting, rejections, supportPending = false, easySteps, onOpen}: {
  taskKey: string; title: string; action: string; mission: number; mode: GameMode; counting: boolean; rejections: number; supportPending?: boolean; easySteps?: readonly string[]; onOpen: () => void;
}) {
  const sector = useSector();
  const [seconds,setSeconds] = useState(0);
  useEffect(() => {
    if (!counting) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") setSeconds(n => n + 1);
    },1000);
    return () => window.clearInterval(timer);
  },[counting]);
  const level=coachLevel(mode,seconds,rejections);
  const position=taskPosition(mission,taskKey);
  const presentation=missionPresentationFor(mission);
  const first=taskSteps[taskKey]?.[0];
  const context=taskContext[taskKey];
  const terms=taskTerms[taskKey]??[];
  const training=mode!=="escape";
  const offer=level===2?"Loop je vast? NORA helpt je gratis met de volgende stap.":showFirstStep(mode,level)&&first?asSector(sector,first):null;
  const inline=mode==="eenvoudig"&&easySteps&&easySteps.length>0;
  const helper=supportPending?"Bekijk jullie hulpvraag":level===2?"Open aanwijzingen":"Stap voor stap";
  return (
    <div className={`eth-task-command mission-tone-${mission}${level > 0 ? " ia-offer" : ""}`} aria-label="Huidige opdracht">
      <div className="eth-task-command-body">
        <span className="eth-task-symbol" aria-hidden="true">{presentation.mark}</span>
        <div className="eth-task-command-copy">
          <div className="eth-task-meta">
            <small className="eth-task-eyebrow">{position ? `${mission === 6 ? "Handeling" : "Opdracht"} ${position.index} van ${position.total}` : "Huidige opdracht"}</small>
            {mission===6&&position&&<small>2 scoreopdrachten · 3 procedurestappen</small>}
            {position&&<span className="eth-task-segments" aria-hidden="true">{Array.from({length:position.total},(_,i)=><i key={i} className={i+1<position.index?"done":i+1===position.index?"current":""}/>)}</span>}
          </div>
          <div className="eth-task-command-title"><h2>{asSector(sector,title)}</h2><span>{asSector(sector,action)}</span></div>
          {offer && <p className="eth-task-offer" role="status">{training&&level<2?<b>Begin hier: </b>:null}{offer}</p>}
          {position?.index===1&&teamPrompts[mission]&&<details className="eth-team-task"><summary>Verdeel de rollen als team</summary><p>{asSector(sector,teamPrompts[mission])}</p></details>}
          {training&&context&&<details className="eth-task-context eth-task-offer"><summary style={{cursor:"pointer",minHeight:30,padding:"5px 0"}}>Waar kijken? Waarom?{terms.length>0?" · Begrippen":""}</summary>
            <p style={{margin:"3px 0"}}><b>Waar:</b> {asSector(sector,context.where)}. <b>Waarom:</b> {asSector(sector,context.why)}</p>
            {terms.map(term=><p key={term.term} style={{margin:"3px 0"}}><b>{asSector(sector,term.term)}:</b> {asSector(sector,term.meaning)}</p>)}
          </details>}
        </div>
        <button className={`btn eth-task-help${level===2?" eth-help-attention":""}`} type="button" aria-haspopup="dialog" onClick={onOpen}>
          <span className="eth-nora-avatar" aria-hidden="true">N</span>
          <span><strong>{supportPending ? "Hulp gevraagd" : "Hulp van NORA"}</strong><small>{helper}</small></span>
        </button>
      </div>
      {inline&&<details className="eth-inline-guide"><summary>Gratis aanwijzingen bij deze opdracht</summary>
        <StepGuide key={taskKey} label="NORA · extra hulp" steps={easySteps.map(step=>asSector(sector,step))}/>
      </details>}
    </div>
  );
}
