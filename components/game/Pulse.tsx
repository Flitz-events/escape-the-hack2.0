"use client";

import { useState } from "react";
import { PULSE } from "@/lib/game/awareness";

export function PulseBoard({ when, busy, onSubmit }: {
  when: "before" | "after";
  busy: boolean;
  onSubmit: (answers: Record<string, string>) => void;
}) {
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [index, setIndex] = useState(0);
  const item = PULSE[index];
  const ready = PULSE.every(question => picked[question.id]);
  return (
    <section className="pulse eth-pulse" aria-label={when === "before" ? "Meting aan het begin" : "Meting aan het eind"}>
      <div className="eth-pulse-content">
        <header><p className="kicker">{when === "before" ? "Voor het verhaal" : "Na het incident"}</p>
          <h1>{when === "before" ? "Wat zouden jullie doen?" : "Wat zouden jullie nu doen?"}</h1>
          <p>Overleg en kies samen. Dit telt niet mee voor de score.</p>
        </header>
        <div className="eth-pulse-progress"><strong>Vraag {index+1} van {PULSE.length}</strong><progress value={index+1} max={PULSE.length} aria-label="Voortgang"/></div>
        <div className="eth-pulse-question" role="group" aria-labelledby="eth-pulse-prompt">
          <h2 id="eth-pulse-prompt">{item.prompt}</h2>
          {item.choices.map(choice => <button key={choice.id} type="button" className={picked[item.id]===choice.id?"on":""} aria-pressed={picked[item.id]===choice.id} onClick={()=>setPicked(current=>({...current,[item.id]:choice.id}))}>{choice.label}</button>)}
        </div>
        <nav className="eth-pulse-nav" aria-label="Vragen">
          <button type="button" className="btn" disabled={busy || index===0} onClick={()=>setIndex(i=>i-1)}>Vorige vraag</button>
          {index<PULSE.length-1 ? <button className="btn btn-primary" type="button" disabled={!picked[item.id]||busy} onClick={()=>setIndex(i=>i+1)}>Volgende vraag</button> : <button className="btn btn-primary" type="button" disabled={busy || !ready} onClick={()=>onSubmit(picked)}>Meting vastleggen</button>}
        </nav>
      </div>
    </section>
  );
}
