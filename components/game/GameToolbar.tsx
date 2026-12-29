"use client";

import { clockTone, missionIndicators } from "@/lib/game/player-ui";

type Rail = "mission" | "evidence" | null;

export function GameToolbar({ office, finished, team, mission, title, done, score, clock, remaining, rail, help, busy, audio, onHelp, onRail, onSettings, onSupport, supportPending, hintLevel, connection="online" }: {
  office: boolean;
  finished: boolean;
  team: string;
  mission: number;
  title: string;
  done: number;
  score: number;
  clock: string;
  remaining: number;
  rail: Rail;
  help: boolean;
  busy: boolean;
  audio: boolean;
  onSupport?: () => void;
  supportPending?: boolean;
  hintLevel?:number;
  connection?:"online"|"offline"|"pending";
  onHelp: () => void;
  onRail: (rail: Exclude<Rail, null>) => void;
  onSettings: () => void;
}) {
  const activeCrisis = !office && !finished;
  return (
    <header className="topbar eth-controlbar" aria-label="Spelbediening">
      <div className="eth-control-brand">
        <span className="eth-control-mark" aria-hidden="true" />
        <div>
          <strong>{office ? "NEXORA TECHNOLOGIES" : "ESCAPE THE HACK"}</strong>
          <small>{team}</small><small className={`eth-connection ${connection}`} aria-label={connection==="online"?"Verbonden met spelserver":connection==="pending"?"Invoer wacht op server":"Geen bevestigde verbinding"}><i aria-hidden="true"/>{connection==="online"?"Online":connection==="pending"?"Invoer wacht":"Offline"}</small>
        </div>
      </div>
      <div className="eth-control-progress">
        <div className="eth-control-title">
          <span>{office ? "Onderzoek op kantoor" : finished ? "Onderzoek afgesloten" : `Missie ${mission} van 6`}</span>
          {!office && !finished && <strong title={title}>{title}</strong>}
        </div>
        {!office && <ol className="eth-control-segments" aria-label="Voortgang van zes missies">
          {missionIndicators(done, mission).map(({ id, state }) => (
            <li key={id} className={state} aria-label={`Missie ${id}: ${state === "done" ? "afgerond" : state === "current" ? "nu bezig" : "volgt"}`} aria-current={state === "current" ? "step" : undefined}>{state==="done"?"✓":id}</li>
          ))}
        </ol>}
      </div>
      <div className="eth-control-metrics">
        {!office && <div className="eth-control-points"><small>Score</small><strong>{score} <span>pt</span></strong>{activeCrisis&&typeof hintLevel==="number"&&<small>Hint {hintLevel}/3</small>}</div>}
        <div className={`eth-control-clock ${office ? "normal" : clockTone(remaining)}`}>
          <small>{office ? "Status" : connection==="online"?"Resterende tijd":"Tijd (indicatief)"}</small>
          <strong className={office ? "" : "mono"}>{clock}</strong>
        </div>
      </div>
      <nav className="eth-control-actions" aria-label="Spelfuncties">
        {activeCrisis && <>
          {help && <button className="eth-control-btn eth-control-help" type="button" aria-haspopup="dialog" disabled={busy} onClick={onHelp}>{supportPending?"Hulp gevraagd":"Hulp"}</button>}
          <button className="eth-control-btn" type="button" id="eth-dossier-toggle" aria-expanded={rail === "mission"} aria-controls="eth-mission-dossier" onClick={() => onRail("mission")}>Dossier</button>
          <button className="eth-control-btn" type="button" aria-expanded={rail === "evidence"} aria-controls="eth-evidence-dossier" onClick={() => onRail("evidence")}>Bewijs</button>
        </>}
        {!finished && onSupport && (!activeCrisis || !help) && <button className="eth-control-btn eth-control-help" type="button" aria-haspopup="dialog" disabled={busy} onClick={onSupport}>{supportPending?"Hulp gevraagd":"Hulp"}</button>}
        {!finished && <button className="eth-control-btn eth-control-settings" type="button" aria-haspopup="dialog" aria-label={audio ? "Instellingen, geluid aan" : "Instellingen, geluid uit"} onClick={onSettings}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/><circle cx="12" cy="12" r="8"/></svg>
          <span>Instellingen</span><i className={audio ? "on" : ""} title={audio ? "Geluid aan" : "Geluid uit"} aria-hidden="true"/>
        </button>}
      </nav>
    </header>
  );
}
