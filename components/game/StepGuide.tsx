"use client";
import { useState } from "react";
import { moveGuideStep } from "@/lib/game/task-coach";

/** Small, locally controlled reading cards. No server calls or hint penalties. */
export function StepGuide({ steps, label = "Zo pak je het aan" }: {steps: readonly string[]; label?: string}) {
  const [cursor, setCursor] = useState(0);
  const index = moveGuideStep(cursor, 0, steps.length);
  if (!steps.length) return null;
  return (
    <section className="ia-step-guide" aria-label={label}>
      <div className="ia-step-head"><h4>{label}</h4><span>Stap {index+1} van {steps.length}</span></div>
      <div className="ia-step-progress" aria-hidden="true">{steps.map((_, n) => <i key={n} className={n===index?"current":n<index?"read":""}/>)}</div>
      <p className="ia-step-text" aria-live="polite">{steps[index]}</p>
      <div className="ia-step-nav">
        <button type="button" className="btn" disabled={index===0} onClick={()=>setCursor(n=>moveGuideStep(n,-1,steps.length))}>Vorige stap</button>
        {index<steps.length-1 ? <button type="button" className="btn btn-primary" onClick={()=>setCursor(n=>moveGuideStep(n,1,steps.length))}>Volgende stap</button> : <button type="button" className="btn" onClick={()=>setCursor(0)}>Opnieuw lezen</button>}
      </div>
    </section>
  );
}
