"use client";

import { useEffect, useRef, useState } from "react";
import { BARRIERS, PILOT_TASKS, type PilotFeedback, type PilotReport } from "@/lib/game/pilot";
import "./pilot.css";

function duration(seconds: number | null) {
  if (seconds === null) return "—";
  const sec = Math.round(seconds);
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}
function rating(n: number | null) {
  return n === null ? "—" : `${n.toLocaleString("nl-NL", { maximumFractionDigits: 1 })}/10`;
}
type Row = PilotReport["teams"][number];

function FeedbackForm({ team, missions, onSave }: {
  team: Row;
  missions: PilotReport["missions"];
  onSave: (id: string, value: PilotFeedback | null) => Promise<boolean>;
}) {
  const [enjoyment, setEnjoyment] = useState(team.feedback?.enjoyment ?? 0);
  const [clarity, setClarity] = useState(team.feedback?.clarity ?? 0);
  const [mission, setMission] = useState(team.feedback?.blockedMission ?? 0);
  const [task, setTask] = useState(team.feedback?.blockedTask ?? "");
  const [barrier, setBarrier] = useState(team.feedback?.barrier ?? "");
  const [note, setNote] = useState(team.feedback?.note ?? "");
  const [busy, setBusy] = useState(false);
  async function save(value: PilotFeedback | null) {
    setBusy(true);
    try {
      if (await onSave(team.id, value) && value === null) {
        setEnjoyment(0); setClarity(0); setMission(0); setTask(""); setBarrier(""); setNote("");
      }
    } finally { setBusy(false); }
  }
  return <form className="pilot-form" onSubmit={event => {
    event.preventDefault();
    if (enjoyment && clarity && !busy) void save({ enjoyment, clarity, blockedMission: mission || null, blockedTask:task||null, barrier, note });
  }}>
    <h3>Feedback van {team.name}</h3>
    <p className="gcc-note">Vraag het team om samen twee cijfers te kiezen. Geen individuele gegevens of namen noteren.</p>
    <div className="pilot-form-grid">
      <label>Spelplezier <select required disabled={busy} value={enjoyment || ""} onChange={event => setEnjoyment(Number(event.target.value))}>
        <option value="">Kies 1–10</option>{Array.from({ length: 10 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
      </select></label>
      <label>Begrijpelijkheid <select required disabled={busy} value={clarity || ""} onChange={event => setClarity(Number(event.target.value))}>
        <option value="">Kies 1–10</option>{Array.from({ length: 10 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
      </select></label>
      <label>Waar liep het team vast? <select disabled={busy} value={mission} onChange={event => {setMission(Number(event.target.value));setTask("");}}>
        <option value={0}>Geen specifieke missie</option>{missions.map(m => <option value={m.id} key={m.id}>{m.id}. {m.title}</option>)}
      </select></label>
      {mission>0&&<label>Specifieke opdracht<select disabled={busy} value={task} onChange={event=>setTask(event.target.value)}><option value="">Geen specifieke opdracht</option>{PILOT_TASKS.filter(t=>t.mission===mission).map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</select></label>}
      <label>Reden <select disabled={busy} value={barrier} onChange={event => setBarrier(event.target.value)}>
        {BARRIERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
    </div>
    <label>Opmerking (optioneel) <textarea disabled={busy} rows={2} maxLength={250} value={note} onChange={event => setNote(event.target.value)} placeholder="Bijvoorbeeld: niet duidelijk waar we moesten tikken." /></label>
    <div className="gcc-row">
      <button className="gcc-btn primary" type="submit" disabled={busy || !enjoyment || !clarity}>{busy ? "Opslaan…" : "Feedback opslaan"}</button>
      {team.feedback && <button className="gcc-btn" type="button" disabled={busy} onClick={() => { if (window.confirm("Feedback van dit team verwijderen?")) void save(null); }}>Feedback verwijderen</button>}
    </div>
  </form>;
}

export function PilotPanel({ sessionId, onClose }: { sessionId: string; onClose: () => void }) {
  const [report, setReport] = useState<PilotReport | null>(null);
  const [selected, setSelected] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const serial = useRef(0);

  async function load() {
    const mine = ++serial.current;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/sessions/${sessionId}/pilot`, { cache: "no-store" });
      const data = await response.json();
      if (mine !== serial.current) return false;
      if (!response.ok) throw new Error(data.error || "Pilotgegevens niet beschikbaar.");
      setReport(data);
      return true;
    } catch (reason) {
      if (mine === serial.current) setError(reason instanceof Error ? reason.message : "Verbinding verbroken.");
      return false;
    } finally { if (mine === serial.current) setLoading(false); }
  }
  useEffect(() => { void load(); return () => { serial.current++; }; }, [sessionId]); // panel is keyed by session ID
  async function save(id: string, value: PilotFeedback | null) {
    setError(""); setNotice("");
    try {
      const response = await fetch(`/api/sessions/${sessionId}/pilot`, {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ teamId: id, feedback: value }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Opslaan mislukt.");
      setNotice(value ? "Feedback opgeslagen." : "Feedback verwijderd.");
      setReport(current => current ? { ...current, teams: current.teams.map(team => team.id === id ? { ...team, feedback: value } : team) } : current);
      await load();
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Opslaan mislukt. Probeer opnieuw.");
      return false;
    }
  }

  const team = report?.teams.find(row => row.id === selected && row.feedbackAllowed);
  const eligible = report?.teams.filter(row => row.feedbackAllowed) ?? [];
  return <section className="gcc-panel pilot-panel" aria-label="Pilot en feedback">
    <header className="pilot-head">
      <div><h2>Pilot &amp; feedback</h2><a className="gcc-btn" href="/cinematic/ipad-pilot.html" target="_blank" rel="noreferrer">Praktijktest iPads · checklist</a><p className="gcc-note">Meet waar teams vastlopen. Alleen voor instructeurs; heeft geen invloed op score of speeltijd.</p></div>
      <div className="gcc-row">
        <button type="button" className="gcc-btn" disabled={loading} onClick={() => void load()}>Vernieuwen</button>
        {report && <><a className="gcc-btn" href={`/api/sessions/${sessionId}/pilot?format=csv`}>Pilot CSV</a><a className="gcc-btn" href={`/api/sessions/${sessionId}/pilot?format=tasks`}>Opdrachten CSV</a></>}
        <button type="button" className="gcc-btn" onClick={onClose}>Sluiten</button>
      </div>
    </header>
    {error && <p className="pilot-error" role="alert">{error}</p>}
    {notice && <p className="pilot-notice" role="status">{notice}</p>}
    {!report && <p>{loading ? "Pilotgegevens laden…" : "Nog geen gegevens geladen."}</p>}
    {report && <>
      <div className="pilot-metrics">
        <article><span>Finale zonder doorzetten</span><strong>{report.independentFinalePercent === null ? "—" : `${report.independentFinalePercent}%`}</strong><small>{report.counts.reachedWithoutAdvance}/{report.counts.tracked} gemeten gestopte teams · doel 80%</small></article>
        <article><span>Spelplezier</span><strong>{rating(report.enjoyment)}</strong><small>{report.counts.responses} teambeoordelingen · doel 8/10</small></article>
        <article><span>Begrijpelijkheid</span><strong>{rating(report.clarity)}</strong><small>{report.counts.responses} teambeoordelingen · doel 8/10</small></article>
      </div>
      <p className="gcc-note">{report.counts.started} van {report.counts.registered} teams startten de crisis; {report.counts.finished} zijn gestopt. Finale geopend: {report.counts.reached} van {report.counts.finished} ({report.finalePercent === null ? "—" : `${report.finalePercent}%`}), inclusief handmatige doorzettingen. Voor het pilotdoel tellen alleen gestopte crisisteams met volledige registratie van doorzettingen mee. Een finale telt als geopend na de bevestiging van missie 6. Hints zijn toegestaan. Alleen ingevulde teambeoordelingen tellen mee voor de gemiddelden.</p>
      <h3>Waar kost het spel tijd?</h3>
      <div className="pilot-table-wrap"><table className="pilot-table">
        <thead><tr><th>Missie</th><th>Bereikbaar</th><th>Afgerond</th><th>Gem. tijd</th><th>Teams met hints</th><th>Gemeld knelpunt</th></tr></thead>
        <tbody>{report.missions.map(m => <tr key={m.id}><th scope="row">{m.id}. {m.title}</th><td>{m.reached}</td><td>{m.completed}</td><td>{duration(m.meanSec)} <small>({m.measured} gemeten)</small></td><td>{m.withHints}</td><td>{m.reportedBlockers}</td></tr>)}</tbody>
      </table></div>
      <p className="gcc-note">Tijd = seconden tussen de laatste opgeloste opdrachten per missie, vanaf Onderzoek starten. Inclusief gesprekken en nadenktijd, exclusief sessiepauzes. Geen exacte actieve puzzeltijd. Oudere sessies en onafgeronde missies hebben geen ingevulde tijd. Doorzettingen zijn geteld als de instructeur in Game Control handmatig doorgaat naar het volgende spelschermelement.</p>
      <details className="pilot-detail">
        <summary>Waar lopen teams vast per opdracht?</summary>
        <p className="gcc-note">Taakmeting vanaf de start van nieuwe crisissessies (bereikt afgeleid uit de spelstand): {report.taskTrackingTeams} teams. Fouten zijn afgekeurde inhoudelijke puzzelcontroles; niet fouten bij het verbinden, technische meldingen of finale-verhaalkeuzes. Hulpvragen tellen eenmaal per nieuwe aanvraag. Een nul staat voor geen geregistreerde signalen bij de gemeten bereikte teams, niet voor bewezen gemak. Een streepje betekent niet gemeten. Oudere teams tellen alleen mee bij hints en zelf gemelde knelpunten.</p>
        <div className="pilot-table-wrap"><table className="pilot-table"><thead><tr><th>Opdracht</th><th>Bereikt / gemeten</th><th>Foutieve controles</th><th>Hulpvragen</th><th>Teams met hints</th><th>Gemeld knelpunt</th></tr></thead><tbody>{report.tasks.map(t=><tr key={t.id}><th scope="row">{t.mission}. {t.title}</th><td>{t.reached} / {t.measured}</td><td>{t.wrongAttempts??"—"}</td><td>{t.helpRequests??"—"}{t.helpTeams!=null&&<small>{t.helpTeams} teams</small>}</td><td>{t.withHints}</td><td>{t.reportedBlockers}</td></tr>)}</tbody></table></div>
      </details>
      <h3>Teamevaluatie</h3><p className="gcc-note">Teams kunnen zelf feedback op de tablet versturen. Klik op Vernieuwen om nieuwe antwoorden te zien. Vul alleen aan als dat nodig is.</p>
      {eligible.length === 0 ? <p className="gcc-note">Feedback invoeren kan zodra een team de crisis heeft gespeeld en is gestopt.</p> : <>
        <label>Kies team <select value={selected} onChange={event => setSelected(event.target.value)}>
          <option value="">Kies een team</option>
          {eligible.map((row, i) => <option key={row.id} value={row.id}>{i + 1}. {row.name} {row.feedback ? "· ingevuld" : "· open"}</option>)}
        </select></label>
        {team && <FeedbackForm key={team.id+":"+JSON.stringify(team.feedback)} team={team} missions={report.missions} onSave={save} />}
      </>}
      <details className="pilot-detail">
        <summary>Bekijk tijden per team</summary>
        <div className="pilot-table-wrap"><table className="pilot-table">
          <thead><tr><th>Team</th>{report.missions.map(m => <th key={m.id}>M{m.id}</th>)}<th>Doorzettingen</th><th>Plezier</th><th>Begrijpelijk</th></tr></thead>
          <tbody>{report.teams.map(row => <tr key={row.id}><th scope="row">{row.name}</th>{row.durations.map((sec, i) => <td key={i}>{duration(sec)}</td>)}<td>{row.advances ?? "—"}</td><td>{rating(row.feedback?.enjoyment ?? null)}</td><td>{rating(row.feedback?.clarity ?? null)}</td></tr>)}</tbody>
        </table></div>
      </details>
      <p className="gcc-note">De doelen zijn interne pilotdoelen. Deze cijfers bewijzen geen certificering, blijvende leerwinst of marktkeurmerk.</p>
    </>}
  </section>;
}
