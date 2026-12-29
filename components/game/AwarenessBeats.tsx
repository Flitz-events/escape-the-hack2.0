"use client";

import { useState } from "react";
import { decisionView, evalView } from "@/lib/game/awareness";
import { Pick } from "./puzzles/ui";

export function DecisionCard({
  id,
  busy,
  feedback,
  onSubmit,
}: {
  id: "escalate" | "supplier";
  busy: boolean;
  feedback: string | null;
  onSubmit: (choice: string) => void;
}) {
  const view = decisionView(id);
  const [picked, setPicked] = useState<string[]>([]);
  return (
    <div className="stack aw">
      <p className="kicker">NORA</p>
      <h2>{view.prompt}</h2>
      <p className="muted">{view.multi ? "Kies alle passende antwoorden. Tik nog eens om een keuze te wissen." : "Kies één antwoord."}</p>
      <div className="stack">
        {view.choices.map((choice) => (
          <Pick
            key={choice.id}
            many={view.multi}
            className="token"
            on={picked.includes(choice.id)}
            disabled={busy}
            onClick={() => {
              if (!view.multi) {
                setPicked([choice.id]);
                return;
              }
              setPicked((current) => current.includes(choice.id) ? current.filter((item) => item !== choice.id) : [...current, choice.id]);
            }}
          >
            {choice.label}
          </Pick>
        ))}
      </div>
      {view.multi&&<p role="status">{picked.length} gekozen</p>}
      <button className="btn btn-primary" type="button" disabled={busy || picked.length === 0} onClick={() => onSubmit(view.multi ? picked.join(",") : picked[0])}>Keuze vastleggen</button>
      {feedback && <p className="note">{feedback}</p>}
    </div>
  );
}

export function DecisionHold({ text, onNext }: { text: string; onNext: () => void }) {
  return (
    <div className="stack aw">
      <p className="kicker">NORA</p>
      <p>{text}</p>
      <button className="btn btn-primary" type="button" onClick={onNext}>Verder</button>
    </div>
  );
}

export function RecoveryAwareness({
  priorityDone,
  priorityText,
  busy,
  onPriority,
}: {
  priorityDone: boolean;
  priorityText: string;
  busy: boolean;
  onPriority: (choice: string) => void;
}) {
  const view = decisionView("priority");
  const [open, setOpen] = useState(false);
  const [rejected, setRejected] = useState(false);
  const [picked, setPicked] = useState("");
  return (
    <div className="rv-aware">
      <div className="token eth-unknown-recovery">
        <strong>Onbekend herstelprogramma</strong>
        <small>{rejected ? "Afgewezen – gecontroleerd herstel vereist" : "Herkomst niet gecontroleerd · geen download"}</small>
        {!open ? (
          <button className="btn" type="button" onClick={() => setOpen(true)}>{rejected ? "Reden bekijken" : "Herkomst bekijken"}</button>
        ) : (
          <div className="stack">
            <p>Herkomst onbekend. De verkoper beweert dat dit een herstel is. Dat is niet gecontroleerd.</p>
            <p>Vertrouwen is laag. Een onbekend pakket kan extra toegang vragen of het herstel beschadigen.</p>
            <p>Gebruik geen onbekende software. Vergelijk straks de gecontroleerde back-uprapporten om een veilige kopie te vinden.</p>
            <button className="btn" type="button" onClick={() => {setRejected(true);setOpen(false);}}>Niet gebruiken</button>
          </div>
        )}
      </div>
      <div className="token">
        <p className="kicker">NORA</p>
        {priorityDone ? <details><summary>Herstelprioriteit vastgelegd · toelichting</summary><p>{priorityText}</p></details> : (
          <>
            <p>{view.prompt}</p>
            <p className="muted">Kies één antwoord. De ronde stip toont de keuze.</p>
            <div className="stack">
              {view.choices.map((choice) => (
                <Pick key={choice.id} className="token" on={picked === choice.id} disabled={busy} onClick={() => setPicked(choice.id)}>{choice.label}</Pick>
              ))}
            </div>
            <button className="btn btn-primary" type="button" disabled={busy || !picked} onClick={() => onPriority(picked)}>Keuze vastleggen</button>
          </>
        )}
      </div>
    </div>
  );
}

export function EvalBoard({
  done,
  feedback,
  busy,
  onSubmit,
}: {
  done: string[];
  feedback: { id: string; text: string } | null;
  busy: boolean;
  onSubmit: (id: string, choice: string) => void;
}) {
  const ids = ["invoice", "public-doc", "login", "colleague", "outage"];
  const current = ids.find((id) => !done.includes(id)) ?? null;
  const view = current ? evalView(current) : null;
  const [picked, setPicked] = useState("");
  return (
    <div className="stack">
      <p className="kicker">Nabespreking</p>
      <p>Vijf situaties voor het team. Dit is oefening, geen melding en geen certificaat.</p>
      <p className="muted">{current ? `Vraag ${ids.indexOf(current)+1} van ${ids.length}` : "Alle 5 vragen afgerond"}</p>
      <progress aria-label="Afgeronde vragen" value={ids.filter(id=>done.includes(id)).length} max={ids.length}/>
      {feedback&&done.includes(feedback.id)&&<p className="note" role="status">{feedback.text}</p>}
      {view && current && (
        <>
          <h3>{view.prompt}</h3>
          <p className="muted">Kies één antwoord en bevestig.</p>
          {view.choices.map((choice) => (
            <Pick key={choice.id} className="token" on={picked === choice.id} disabled={busy} onClick={() => setPicked(choice.id)}>{choice.label}</Pick>
          ))}
          <button className="btn btn-primary" type="button" disabled={busy || !picked} onClick={() => { onSubmit(current, picked); setPicked(""); }}>Keuze vastleggen</button>
          {feedback?.id === current && <p className="note">{feedback.text}</p>}
        </>
      )}
      {!current && <p>De vijf situaties zijn besproken. Bewaar het trainingsrapport voor de nabespreking.</p>}
    </div>
  );
}
