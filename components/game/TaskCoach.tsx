"use client";
import { useEffect, useState } from "react";
import type { GameMode } from "@/lib/game/awareness";
import { coachLevel, taskPosition, taskSteps } from "@/lib/game/task-coach";
import { asSector } from "@/lib/game/sector";
import { useSector } from "./SectorSkin";

/** The offer never opens a dialog or requests a hint on its own. */
export function TaskCoach({taskKey, action, mission, mode, counting, rejections, onOpen}: {
  taskKey: string; action: string; mission: number; mode: GameMode; counting: boolean; rejections: number; onOpen: () => void;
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
  const message = level === 2 ? "Lukt het nog niet? Bekijk de stappen en kies zelf of je een hint wilt." :
    level === 1 && first ? asSector(sector,first) : asSector(sector,action);
  return (
    <div className={`ia-now${level > 0 ? " ia-offer" : ""}`}>
      <span className="ia-coach-copy">
        <small>{position ? `Opdracht ${position.index}/${position.total} · ` : ""}{level > 0 ? "NORA helpt" : "Nu aan de beurt"}</small>
        <strong role="status">{message}</strong>
      </span>
      <button className="btn" type="button" aria-haspopup="dialog" onClick={onOpen}>{mode === "eenvoudig" ? "NORA · stap voor stap" : level > 0 ? "Bekijk hulp van NORA" : "Wat moet ik doen?"}</button>
    </div>
  );
}
