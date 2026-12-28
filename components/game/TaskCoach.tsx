"use client";
import { useEffect, useState } from "react";
import type { GameMode } from "@/lib/game/awareness";
import { coachLevel, taskPosition, taskSteps, showFirstStep } from "@/lib/game/task-coach";
import { asSector } from "@/lib/game/sector";
import { useSector } from "./SectorSkin";

/** The offer never opens a dialog or requests a hint on its own. */
export function TaskCoach({taskKey, title, action, mission, mode, counting, rejections, supportPending = false, onOpen}: {
  taskKey: string; title: string; action: string; mission: number; mode: GameMode; counting: boolean; rejections: number; supportPending?: boolean; onOpen: () => void;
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
  const level = coachLevel(mode,seconds,rejections);
  const position = taskPosition(mission,taskKey);
  const first = taskSteps[taskKey]?.[0];
  const offer = level === 2 ? "Lukt het nog niet? NORA helpt stap voor stap." :
    showFirstStep(mode,level) && first ? asSector(sector,first) : null;
  return (
    <div className={`eth-task-command${level > 0 ? " ia-offer" : ""}`} aria-label="Huidige opdracht">
      <div className="eth-task-command-copy">
        <small className="eth-task-eyebrow">{position ? `Opdracht ${position.index} van ${position.total}` : "Huidige opdracht"}</small>
        <div className="eth-task-command-title"><h2>{asSector(sector,title)}</h2><span>{asSector(sector,action)}</span></div>
        {offer && <p className="eth-task-offer" role="status">{offer}</p>}
      </div>
      <button className="btn eth-task-help" type="button" aria-haspopup="dialog" onClick={onOpen}>
        <span className="eth-nora-avatar" aria-hidden="true">N</span>
        <span><strong>{supportPending ? "Hulp gevraagd" : "Hulp van NORA"}</strong><small>{supportPending ? "Bekijk jullie hulpvraag" : "Stap voor stap"}</small></span>
      </button>
    </div>
  );
}
