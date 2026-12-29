"use client";

import { useEffect, useRef } from "react";
import { missionPresentationFor } from "@/lib/game/experience";
import { playIncoming } from "./audio";

export function MissionSting({
  mission,
  title,
  subtitle,
  audio,
  onDone,
}: {
  mission:number;
  title: string;
  subtitle: string;
  audio: boolean;
  onDone: () => void;
}) {
  const presentation=missionPresentationFor(mission);
  const visual=presentation.visual || (mission===3?"/cinematic/racks.webp":mission===6?"/cinematic/campus.webp":"/cinematic/response.webp");
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (audio) playIncoming();
    const timer = window.setTimeout(() => done.current(), window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 700 : 2100);
    return () => window.clearTimeout(timer);
  }, [audio, title,mission]);
  return (
    <button className={`sting eth-mission-sting mission-tone-${mission}`} type="button" onClick={onDone} aria-label={`Missie ${mission}: ${title}. Tik om door te gaan`}>
      <img className="eth-sting-image" src={visual} alt=""/>
      <span className="eth-sting-mark" aria-hidden="true">{presentation.mark}</span>
      <p className="kicker">Missie {mission} van 6 · {presentation.tool}</p>
      <strong>{title}</strong>
      <span>{subtitle}</span>
      <span className="eth-sting-progress" aria-hidden="true">{Array.from({length:6},(_,n)=><i key={n} className={n+1<mission?"done":n+1===mission?"current":""}/>)}</span>
      <small>Wissel wie de tablet bedient.</small>
      <span className="eth-sting-continue">Tik om verder te gaan →</span>
    </button>
  );
}
