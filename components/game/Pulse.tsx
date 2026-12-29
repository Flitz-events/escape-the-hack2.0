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
  const answered = PULSE.filter(question => picked[question.id]).length;
  const ready = answered === PULSE.length;
  return (
    <section className="pulse eth-pulse" aria-label={when === "before" ? "Meting aan het begin" : "Meting aan het eind"}>
      <div className="eth-pulse-content">
        <header className="eth-pulse-header">
          <div className="eth-pulse-meta">
            <span className="eth-pulse-phase">{when === "before" ? "Voormeting" : "Nameting"}</span>
            <span className="eth-pulse-nonscore">Telt niet mee voor de score</span>
          </div>
          <h1>{when === "before" ? "Wat zouden jullie doen?" : "Wat zouden jullie nu doen?"}</h1>
          <p>Overleg met je team en kies samen wat jullie zouden doen.</p>
        </header>
        <div className="eth-pulse-progress">
          <div className="eth-pulse-progress-label"><strong>Vraag {index + 1} van {PULSE.length}</strong><span>{answered} van {PULSE.length} beantwoord</span></div>
          <ol className="eth-pulse-steps" aria-label="Voortgang vragen">
            {PULSE.map((question, step) => (
              <li key={question.id} className={`eth-pulse-step${picked[question.id] ? " answered" : ""}${step === index ? " current" : ""}`} aria-current={step === index ? "step" : undefined} aria-label={`Vraag ${step + 1}, ${picked[question.id] ? "beantwoord" : "nog niet beantwoord"}`}>
                <span aria-hidden="true">{picked[question.id] ? "✓" : String(step + 1).padStart(2, "0")}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="eth-pulse-question" role="group" aria-labelledby="eth-pulse-prompt">
          <h2 id="eth-pulse-prompt" aria-live="polite">{item.prompt}</h2>
          <div className="eth-pulse-answers">
            {item.choices.map((choice, choiceIndex) => {
              const selected = picked[item.id] === choice.id;
              return (
                <button key={choice.id} type="button" className={selected ? "on" : ""} aria-pressed={selected} disabled={busy} onClick={() => setPicked(current => ({ ...current, [item.id]: choice.id }))}>
                  <span className="eth-pulse-letter" aria-hidden="true">{String.fromCharCode(65 + choiceIndex)}</span>
                  <span className="eth-pulse-answer-text">{choice.label}</span>
                  <span className="eth-pulse-radio" aria-hidden="true">{selected ? "✓" : ""}</span>
                </button>
              );
            })}
          </div>
        </div>
        <nav className="eth-pulse-nav" aria-label="Vragen">
          <button type="button" className="btn eth-pulse-back" disabled={busy || index === 0} onClick={() => setIndex(i => i - 1)}><span aria-hidden="true">←</span> Vorige vraag</button>
          {index < PULSE.length - 1 ? (
            <button className="btn eth-pulse-next" type="button" disabled={!picked[item.id] || busy} onClick={() => setIndex(i => i + 1)}>Volgende vraag <span aria-hidden="true">→</span></button>
          ) : (
            <button className="btn eth-pulse-next" type="button" disabled={busy || !ready} onClick={() => onSubmit(picked)}>{busy ? "Meting wordt vastgelegd…" : "Meting vastleggen"} <span aria-hidden="true">→</span></button>
          )}
        </nav>
      </div>
    </section>
  );
}
