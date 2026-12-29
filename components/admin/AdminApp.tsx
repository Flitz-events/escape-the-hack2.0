"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { DemoJumps } from "../home/DemoJumps";
import { MODE_PLAN, type GameMode } from "@/lib/game/awareness";
import { SESSION_MAIN_MODES, MAIN_MODE_LABEL, MODE_COMPARISON, MODE_EXPLANATION, awarenessLevel, effectiveHintPenalty, mainMode, selectAwarenessLevel, selectMainMode, sessionModeLabel, PILOT_MODE_PRESET } from "@/lib/game/mode-selection";
import { SECTOR_PLAN, SECTORS, type Sector } from "@/lib/game/sector";
import { attentionReason, type Presence } from "@/lib/game/presence";
import type { AdminSnapshot, AdminTeam, Session, SessionRollup } from "@/lib/types";
import { SoundDesk } from "./SoundDesk";
import { PilotPanel } from "./PilotPanel";
import { ReadinessPanel } from "./ReadinessPanel";
import { AdminResults, PlayerResults } from "../results/ResultsApp";
import "./gcc.css";

type View = "dashboard" | "sessions" | "new" | "live" | "teams" | "test" | "board" | "results" | "settings";
type Filter = "all" | "draft" | "live" | "paused" | "ended";

const NAV: { id: View; label: string }[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "sessions", label: "Speelsessies" },
  { id: "new", label: "Nieuwe sessie" },
  { id: "live", label: "Live spelbeheer" },
  { id: "teams", label: "Teams" },
  { id: "test", label: "Testcentrum" },
  { id: "board", label: "Klassement" },
  { id: "results", label: "Resultaten & rapportages" },
  { id: "settings", label: "Instellingen" },
];

function clock(total: number) {
  const safe = Math.max(0, Math.floor(total));
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
}

function modeLabel(mode?: string) {
  return sessionModeLabel(mode === "awareness" || mode === "nis2" || mode === "eenvoudig" ? mode : "escape");
}

const MAIN_MODE_DESCRIPTION = {
  escape: "Recreatief bedrijfsuitje · ongeveer 60 minuten spel.",
  awareness: "Cybersecuritytraining met briefing, missies en meting voor en na.",
  nis2: "Verdiepende training · ongeveer 75 minuten inclusief nabespreking.",
} as const;

function SessionModePicker({ mode, onChange }: { mode: GameMode; onChange: (mode: GameMode) => void }) {
  const selected = mainMode(mode);
  return (
    <div className="gcc-mode-picker">
      <div className="gcc-mode-grid" role="group" aria-label="Spelmodus">
        {SESSION_MAIN_MODES.map((item) => (
          <button key={item} type="button" className={`gcc-mode-card${selected === item ? " on" : ""}`} aria-pressed={selected === item} onClick={() => onChange(selectMainMode(mode, item))}>
            <strong>{MAIN_MODE_LABEL[item]}</strong>
            <small>{MAIN_MODE_DESCRIPTION[item]}</small>
          </button>
        ))}
      </div>
      {selected === "awareness" && (
        <fieldset className="gcc-awareness-level">
          <legend>Moeilijkheidsniveau</legend>
          <div className="gcc-level-grid">
            <button type="button" className={`gcc-mode-card${awarenessLevel(mode) === "eenvoudig" ? " on" : ""}`} aria-pressed={awarenessLevel(mode) === "eenvoudig"} onClick={() => onChange(selectAwarenessLevel("eenvoudig"))}>
              <strong>Eenvoudig</strong><small>Voor beginners · stap-voor-stap begeleiding en gratis hints.</small>
            </button>
            <button type="button" className={`gcc-mode-card${awarenessLevel(mode) === "standaard" ? " on" : ""}`} aria-pressed={awarenessLevel(mode) === "standaard"} onClick={() => onChange(selectAwarenessLevel("standaard"))}>
              <strong>Standaard</strong><small>Meer zelfstandig onderzoeken, met hints indien nodig.</small>
            </button>
          </div>
        </fieldset>
      )}
      <section className="gcc-mode-comparison" aria-label="Verschillen tussen de drie spelmodi">
        <h3>Wat is het echte verschil?</h3>
        <p className="gcc-mode-summary">De zes hoofdmissies zijn bij alle drie hetzelfde. Het verschil zit vooral in het doel, de extra trainingsopdrachten en de evaluatie achteraf.</p>
        <div className="gcc-mode-comparison-scroll" tabIndex={0} role="region" aria-label="Vergelijking spelvarianten">
          <table>
            <thead>
              <tr><th scope="col">Onderdeel</th>{SESSION_MAIN_MODES.map((item) => <th key={item} scope="col">{MAIN_MODE_LABEL[item]}</th>)}</tr>
            </thead>
            <tbody>
              {MODE_COMPARISON.map(({ label, values }) => (
                <tr key={label}><th scope="row">{label}</th>{SESSION_MAIN_MODES.map((item) => <td key={item} className={values[item] ? "gcc-mode-yes" : "gcc-mode-no"}>{values[item] ? "✓ Ja" : "– Nee"}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="gcc-mode-explanations">
          {SESSION_MAIN_MODES.map((item) => (
            <article key={item} className="gcc-mode-explanation">
              <h4>{MAIN_MODE_LABEL[item]}</h4>
              <strong>{MODE_EXPLANATION[item].purpose}</strong>
              <p>{MODE_EXPLANATION[item].description}</p>
              <small>{MODE_EXPLANATION[item].duration}</small>
            </article>
          ))}
        </div>
        <p className="gcc-note"><strong>Cyber Awareness:</strong> Eenvoudig biedt stap-voor-stap begeleiding en gratis hints. Standaard laat teams zelfstandiger onderzoeken. De missies en score blijven gelijk.</p>
        <p className="gcc-note">De speelduur is instelbaar. NIS2 is een training, geen certificering of bewijs van naleving.</p>
      </section>
    </div>
  );
}

function sectorLabel(sector?: string) {
  if (sector === "ministeries") return "Ministeries";
  if (sector === "gemeenten") return "Gemeenten";
  return "Algemeen";
}

function statusLabel(status: string) {
  if (status === "draft") return "Klaargezet";
  if (status === "live") return "Live";
  if (status === "paused") return "Gepauzeerd";
  if (status === "ended") return "Beëindigd";
  return status;
}

function freshSession(session: Session, now = Date.now()) {
  const stamp = session.startedAt ?? session.createdAt;
  return now - stamp < 18 * 60 * 60 * 1000;
}

function stampText(ms: number) {
  return new Intl.DateTimeFormat("nl-NL", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(ms);
}

function eventDateText(value: string) {
  const [year, month, day] = value.split("-");
  if (!year || !month || !day) return value;
  return `${day}-${month}-${year}`;
}

function sessionWhen(session: Session) {
  if (session.startedAt) return { kind: "Gespeeld", text: stampText(session.startedAt) };
  if (session.eventDate) return { kind: "Gepland", text: eventDateText(session.eventDate) };
  return { kind: "Aangemaakt", text: stampText(session.createdAt) };
}

function progressLine(count: SessionRollup | undefined, status: string) {
  if (!count || count.teams === 0) return "Nog geen teams";
  if (status === "draft") return `${count.teams} teams klaar · de klok loopt nog niet`;
  if (count.completed === count.teams) return "Alle teams zijn klaar";
  const parts = [`${count.playing} van ${count.teams} bezig`];
  if (count.completed > 0) parts.push(`${count.completed} klaar`);
  if (count.attention > 0) parts.push(`${count.attention} vragen aandacht`);
  return parts.join(" · ");
}

function teamTone(sessionStatus: string, team: AdminTeam) {
  if (team.status === "completed") return { label: "Afgerond", tone: "done", link: "Klaar" };
  if (team.status === "failed") return { label: "Beëindigd", tone: "bad", link: "Gestopt" };
  if (sessionStatus === "paused") return { label: "Gepauzeerd", tone: "warn", link: "Sessie op pauze" };
  if (team.status === "ready") return { label: "Lobby", tone: "wait", link: "Nog niet in het spel" };
  const attention = attentionReason(sessionStatus,team);
  if (attention==="help") return {label:"Hulp gevraagd",tone:"warn",link:"Team wacht op instructeur"};
  if (attention==="thinking") return {label:"Mogelijk hulp nodig",tone:"warn",link:"2+ minuten zonder voortgang"};
  if (team.office) return { label: "Actief", tone: "ok", link: "Nog op kantoor" };
  return { label: "Actief", tone: "ok", link: "In de missie" };
}

function presenceLabel(presence: Presence) {
  if (presence === "online") return "Online";
  if (presence === "unstable") return "Verbinding instabiel";
  return "Offline";
}

function clockTime(at: number | null) {
  if (at === null) return "nog geen";
  return new Date(at).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

const PILOT_CHECKS = [
  "Geluid op een tablet aan en uit gezet",
  "Een teamcode opent de lobby",
  "Alle teams tegelijk gestart",
  "Pauze en hervatten gecontroleerd",
  "Extra tijd aan één team gegeven",
  "Extra tijd aan alle teams gegeven",
  "Wifi kort uit en weer aan: het team staat op dezelfde opdracht",
  "Verbinding toont Online terwijl het team nadenkt",
  "Een hint komt aan op de tablet",
  "Een hulpvraag verschijnt in Game Control en wordt als gezien bevestigd",
  "Een team vult de feedback op de tablet in; het pilotrapport toont die na Vernieuwen",
  "Scrollen en bevestigingsknoppen in Safari op de echte iPad zijn bereikbaar",
  "Mara-video en stemmen van KADE en NORA spelen af op de echte tablet",
  "Trainingsmodus toont de voor- en nameting; Escape Room niet",
  "Rapport en CSV openen met alleen gemeten gegevens",
  "Sitewachtwoord en instructeurswachtwoord zijn verschillend",
];

function PilotList() {
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("eth-pilot-checks") || "[]") as unknown;
      if (Array.isArray(saved)) setDone(saved.filter((item): item is string => typeof item === "string"));
    } catch { /* lege lijst */ }
  }, []);
  function toggle(item: string) {
    setDone((current) => {
      const next = current.includes(item) ? current.filter((line) => line !== item) : [...current, item];
      try { localStorage.setItem("eth-pilot-checks", JSON.stringify(next)); } catch { /* checklist blijft bruikbaar */ }
      return next;
    });
  }
  return (
    <div className="gcc-pilot">
      <h2>Checklist voor het evenement · {PILOT_CHECKS.filter(item=>done.includes(item)).length}/{PILOT_CHECKS.length}</h2>
      <p className="gcc-note">Vink af wat je zelf hebt gecontroleerd. Dit start geen tweede spel en raakt een echte sessie niet.</p>
      <button className="gcc-btn" type="button" onClick={()=>{if(window.confirm("De checklist voor een nieuw evenement leegmaken?")){setDone([]);try{localStorage.removeItem("eth-pilot-checks");}catch{}}}}>Checklist opnieuw beginnen</button>
      {PILOT_CHECKS.map((item) => (
        <label key={item}><input type="checkbox" checked={done.includes(item)} onChange={() => toggle(item)} />{item}</label>
      ))}
    </div>
  );
}

function Icon({ name }: { name: View }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, viewBox: "0 0 24 24" };
  if (name === "dashboard") return <svg {...common}><rect x="3" y="3" width="8" height="8" /><rect x="13" y="3" width="8" height="5" /><rect x="13" y="10" width="8" height="11" /><rect x="3" y="13" width="8" height="8" /></svg>;
  if (name === "sessions") return <svg {...common}><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M8 9h8M8 13h8M8 17h5" /></svg>;
  if (name === "new") return <svg {...common}><circle cx="12" cy="12" r="8" /><path d="M12 8v8M8 12h8" /></svg>;
  if (name === "live") return <svg {...common}><circle cx="12" cy="12" r="3" /><path d="M5 12a7 7 0 0 1 14 0" /><path d="M8 12a4 4 0 0 1 8 0" /></svg>;
  if (name === "teams") return <svg {...common}><circle cx="8" cy="9" r="2.5" /><circle cx="16" cy="9" r="2.5" /><path d="M4 18c1-3 2.5-4 4-4s3 1 4 4M12 18c1-3 2.5-4 4-4s3 1 4 4" /></svg>;
  if (name === "test") return <svg {...common}><path d="M9 3h6M10 3v6l-5 9h14l-5-9V3" /></svg>;
  if (name === "board") return <svg {...common}><path d="M5 19V9M12 19V5M19 19v-7" /></svg>;
  if (name === "results") return <svg {...common}><path d="M6 4h9l3 3v13H6z" /><path d="M9 12h6M9 16h6" /></svg>;
  return <svg {...common}><circle cx="12" cy="12" r="3" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2" /></svg>;
}

function Qr({ value }: { value: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let cancel = false;
    import("qrcode").then((lib) => lib.toDataURL(value, { margin: 1, width: 280, color: { dark: "#071018", light: "#ffffff" } })).then((url) => {
      if (!cancel) setSrc(url);
    }).catch(() => undefined);
    return () => { cancel = true; };
  }, [value]);
  if (!src) return <div className="qr" />;
  return <img className="qr" alt="" src={src} />;
}

export function AdminApp() {
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [devHint, setDevHint] = useState(false);
  const [configError, setConfigError] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [sessions, setSessions] = useState<Session[]>([]);
  const [counts, setCounts] = useState<SessionRollup[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [snapshot, setBoard] = useState<AdminSnapshot | null>(null);
  const [listError, setListError] = useState("");
  const [boardError, setBoardError] = useState("");
  const [boardUpdated, setBoardUpdated] = useState<number | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const actionLock = useRef(false);
  const pollEpoch = useRef(0);
  const activeRef = useRef<string | null>(null);
  const board = snapshot?.session.id === activeId ? snapshot : null;
  const [view, setView] = useState<View>("dashboard");
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [formError, setFormError] = useState("");
  const [creating, setCreating] = useState(false);
  const creatingLock = useRef(false);
  const [loginBusy, setLoginBusy] = useState(false);
  const [step, setStep] = useState(1);
  const [name, setName] = useState("Bedrijfsuitje");
  const [client, setClient] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [duration, setDuration] = useState(60);
  const [customDuration, setCustomDuration] = useState("");
  const [penaltyOn, setPenaltyOn] = useState(false);
  const [penaltySec, setPenaltySec] = useState(30);
  const [teams, setTeams] = useState(["Team 1", "Team 2"]);
  const [mode, setMode] = useState<GameMode>("escape");
  const [sector, setSector] = useState<Sector>("general");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [timeOpen, setTimeOpen] = useState<null | "add" | "cut">(null);
  const [timeTeam, setTimeTeam] = useState("all");
  const [timePick, setTimePick] = useState(5);
  const [customMin, setCustomMin] = useState("");
  const [reason, setReason] = useState("");
  const [timeBusy, setTimeBusy] = useState(false);
  const [resultsView, setResultsView] = useState<"report" | "stage" | "pilot" | null>(null);
  const [playerCode, setPlayerCode] = useState<string | null>(null);
  const [newTeam, setNewTeam] = useState("");

  const rollup = useMemo(() => new Map(counts.map((item) => [item.sessionId, item])), [counts]);
  const active = sessions.find((item) => item.id === activeId) ?? null;
  const sessionViews = ["live", "teams", "board", "results"].includes(view);
  const timeRequest = useRef<string | null>(null);
  const selected = board?.teams.find((item) => item.id === selectedId) ?? null;

  async function refreshList() {
    try {
      const response = await fetch("/api/sessions", { cache: "no-store" });
      if (response.status === 401) { setAuthed(false); return; }
      if (!response.ok) throw new Error();
      const data = await response.json();
      setSessions(data.sessions ?? []);
      setCounts(data.counts ?? []);
      setListError("");
    } catch { setListError("Sessielijst tijdelijk niet beschikbaar. De laatst geladen gegevens blijven staan."); }
  }

  useEffect(() => {
    fetch("/api/admin/login", { cache: "no-store" }).then((response) => response.json()).then((data) => {
      setAuthed(Boolean(data.authenticated));
      setDevHint(Boolean(data.devHint));
      setConfigError(data.configured === false ? String(data.error ?? "Beheer is niet geconfigureerd.") : "");
      setReady(true);
    }).catch(() => setReady(true));
  }, []);

  useEffect(() => {
    if (window.location.hash === "#instellingen") setView("settings");
  }, []);

  useEffect(() => {
    if (!authed) return;
    void refreshList();
    const id = window.setInterval(() => void refreshList(), 8000);
    return () => window.clearInterval(id);
  }, [authed]);

  useEffect(() => {
    if (!authed || !activeId || !sessionViews) return;
    let stop = false;
    let pending = false;
    async function tick() {
      if (pending || actionLock.current) return;
      pending = true;
      const epoch = pollEpoch.current;
      try {
        const response = await fetch(`/api/sessions/${activeId}`, { cache: "no-store" });
        if (response.status === 401 && !stop) { setAuthed(false); return; }
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!stop && !actionLock.current && epoch === pollEpoch.current && activeRef.current === activeId) {
          setBoard(data as AdminSnapshot); setBoardUpdated(Date.now()); setBoardError("");
        }
      } catch {
        if (!stop && epoch === pollEpoch.current) setBoardError("Live gegevens niet bereikbaar. Controleer de verbinding; acties zijn tijdelijk geblokkeerd.");
      } finally { pending = false; }
    }
    void tick();
    const id = window.setInterval(() => void tick(), 4000);
    return () => { stop = true; window.clearInterval(id); };
  }, [authed, activeId, sessionViews]);

  async function login(event: React.FormEvent) {
    event.preventDefault();
    if (loginBusy) return;
    setLoginBusy(true); setLoginError("");
    try {
      const response = await fetch("/api/admin/login", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({password})});
      const data = await response.json().catch(() => null);
      if (!response.ok) { setLoginError(data?.error ?? "Wachtwoord klopt niet."); return; }
      setAuthed(true); setPassword("");
    } catch { setLoginError("Geen verbinding met de spelserver. Probeer opnieuw."); }
    finally { setLoginBusy(false); }
  }

  async function control(action: string, extra: Record<string, unknown> = {}) {
    if (!activeId || actionLock.current || boardError) return false;
    const target = activeId;
    actionLock.current = true; pollEpoch.current++; setActionBusy(true); setNotice("");
    try {
      const response = await fetch(`/api/sessions/${target}/control`, {
        method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({action,...extra}),
      });
      const data = await response.json().catch(() => null);
      if (response.status === 401) setAuthed(false);
      if (!response.ok) { setNotice(data?.error ?? "Actie mislukt. Probeer opnieuw."); return false; }
      const labels: Record<string,string> = {start:"Sessie gestart. Teams kunnen nu beginnen.",pause:"Sessie gepauzeerd.",resume:"Sessie hervat.",end:"Sessie beëindigd.","skip-prologue":"Proloog overgeslagen.",coach:"Hint verstuurd.","support-ack":"Hulpvraag als gezien gemarkeerd.",retune:"Sessiegegevens bewaard."};
      setNotice(typeof data?.notice === "string" && data.notice ? data.notice : action === "hint" ? `Hint verstuurd: ${data.puzzle}` : labels[action] ?? "Actie uitgevoerd.");
      if (data?.snapshot && activeRef.current === target) { setBoard(data.snapshot as AdminSnapshot); setBoardUpdated(Date.now()); }
      await refreshList();
      return true;
    } catch { setNotice("Geen bevestiging van de server. Controleer de sessiestand voordat je opnieuw een actie uitvoert."); return false; }
    finally { actionLock.current = false; setActionBusy(false); }
  }

  async function createSession(openLive: boolean) {
    if (creatingLock.current) return;
    const invalid = validateStep(1) || validateStep(2) || validateStep(3);
    setFormError(invalid);
    if (invalid) return;
    creatingLock.current = true; setCreating(true);
    const minutes = customDuration.trim() ? Number(customDuration) : duration;
    try {
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          client: client.trim(),
          eventDate,
          durationMin: minutes,
          hintPenalty: effectiveHintPenalty(mode, penaltyOn),
          hintPenaltySec: penaltySec,
          teams,
          mode,
          sector,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.session) {
        setFormError(data?.error ?? "Aanmaken mislukt.");
        return;
      }
      selectSession(data.session.id);
      await refreshList();
      if (openLive) setView("live");
      else {
        setView("sessions");
        setNotice("Concept bewaard. De spelklok is niet gestart.");
      }
    } catch {
      setFormError("Geen bevestiging van de server. Bekijk Speelsessies voordat je nogmaals een sessie aanmaakt.");
    } finally { creatingLock.current = false; setCreating(false); }
  }

  async function removeSession(session: Session) {
    if (!window.confirm(`Sessie “${session.name}” verwijderen? Teams, codes en resultaten verdwijnen. Dit kan niet ongedaan.`)) return;
    if (!window.confirm("Tweede bevestiging: de historische resultaten van deze sessie worden gewist.")) return;
    const response = await fetch(`/api/sessions/${session.id}`, { method: "DELETE" });
    if (!response.ok) {
      setNotice("De sessie kon niet worden verwijderd.");
      return;
    }
    if (activeId === session.id) {
      selectSession(null);
    }
    await refreshList();
  }

  async function saveDetails(id: string, fields: Record<string, unknown>) {
    const response = await fetch(`/api/sessions/${id}/control`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "retune", ...fields }),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      setNotice(data?.error ?? "Gegevens niet bewaard.");
      return;
    }
    setNotice(typeof data?.notice === "string" ? data.notice : "Gegevens bewaard.");
    if (data?.snapshot && id === activeId) setBoard(data.snapshot as AdminSnapshot);
    setEditId(null);
    await refreshList();
  }

  function selectSession(id: string | null) {
    activeRef.current = id;
    setActiveId(id); setBoard(null); setBoardError(""); setBoardUpdated(null);
    setSelectedId(null); setTimeOpen(null); setTimeTeam("all"); setCustomMin(""); setReason("");
    timeRequest.current = null; setResultsView(null); setPlayerCode(null); setNotice("");
  }

  function openSession(id: string, next: View = "live") {
    if (id !== activeId) selectSession(id);
    setView(next);
  }

  function validateStep(current: number) {
    if (current === 1 && !name.trim()) return "Vul een naam voor het evenement in.";
    if (current === 2) {
      const minutes = customDuration.trim() ? Number(customDuration) : duration;
      if (!Number.isFinite(minutes) || minutes < 10 || minutes > 180) return "Kies een speelduur van 10 tot 180 minuten.";
      if (penaltyOn && (!Number.isFinite(penaltySec) || penaltySec < 0 || penaltySec > 300)) return "Kies een hintstraf van 0 tot 300 seconden.";
    }
    if (current === 3 && (teams.length < 1 || teams.length > 24 || teams.some(team=>!team.trim()))) return "Vul 1 tot 24 teamnamen in. Verwijder lege regels.";
    return "";
  }

  async function duplicate(session: Session) {
    const response = await fetch(`/api/sessions/${session.id}`, { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) {
      setNotice("De sessie kon niet worden gekopieerd.");
      return;
    }
    const snapshot = data as AdminSnapshot;
    const created = await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: `${session.name} kopie`,
        client: session.clientName,
        eventDate: session.eventDate,
        durationMin: Math.round(session.durationSec / 60),
        hintPenalty: session.hintPenalty,
        hintPenaltySec: session.hintPenaltySec,
        teams: snapshot.teams.map((team) => team.name),
        mode: session.mode,
        sector: session.sector,
      }),
    });
    const body = await created.json();
    if (!created.ok) {
      setNotice(body.error ?? "Kopiëren mislukt.");
      return;
    }
    setNotice("Kopie klaargezet met nieuwe codes. De spelvoortgang is niet meegenomen.");
    await refreshList();
    openSession(body.session.id, "live");
  }

  async function endSession(id: string) {
    if (!window.confirm("Sessie beëindigen voor alle teams die nog bezig zijn?")) return;
    const response = await fetch(`/api/sessions/${id}/control`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "end" }),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) setNotice(data?.error ?? "Beëindigen mislukt.");
    else setNotice("Sessie beëindigd.");
    await refreshList();
    if (activeId === id) {
      const snap = await fetch(`/api/sessions/${id}`, { cache: "no-store" });
      if (snap.ok) setBoard(await snap.json());
    }
  }

  async function grant(minutes: number) {
    if (!activeId || !board || timeBusy || actionBusy || boardError) return;
    if (!Number.isFinite(minutes) || minutes === 0 || Math.abs(minutes) > 180) {
      setNotice("Vul een aantal minuten in tussen −180 en 180, niet nul.");
      return;
    }
    const target = timeTeam === "all" ? null : board.teams.find((team) => team.id === timeTeam);
    if (timeTeam !== "all" && !target) return;
    const who = target ? target.name : "alle actieve teams";
    const ask = minutes > 0
      ? `Je staat op het punt om ${minutes} minuten toe te voegen aan ${who}. Weet je het zeker?`
      : `Je staat op het punt om ${Math.abs(minutes)} minuten af te trekken van ${who}. De resterende tijd blijft minstens één minuut. Weet je het zeker?`;
    if (!window.confirm(ask)) return;
    if (minutes < 0 && !window.confirm("Dit haalt speeltijd weg. Doorgaan?")) return;
    setTimeBusy(true);
    try {
      // randomUUID is not available on all local HTTP event networks.
      const id = timeRequest.current ?? Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");
      timeRequest.current = id;
      const ok = await control("adjust", {seconds:Math.round(minutes*60),teamId:target?.id,requestId:id,reason});
      if (ok) { setTimeOpen(null); setReason(""); timeRequest.current = null; }
    } finally {
      setTimeBusy(false);
    }
  }

  const filtered = sessions.filter((session) => {
    if (filter !== "all" && session.status !== filter) return false;
    const needle = query.trim().toLowerCase();
    return `${session.name} ${session.clientName}`.toLowerCase().includes(needle);
  });
  const currentSessions = sessions.filter((session) => session.status !== "ended" && freshSession(session));
  const featured = currentSessions.find((session) => session.status === "live" || session.status === "paused") ?? currentSessions[0] ?? null;
  const otherCurrent = currentSessions.filter((session) => session.id !== featured?.id);
  const olderLive = sessions.filter((session) => (session.status === "live" || session.status === "paused") && !freshSession(session)).length;
  const focusIds = new Set(currentSessions.map((session) => session.id));
  const today = counts.filter((item) => focusIds.has(item.sessionId)).reduce((acc, item) => ({
    teams: acc.teams + item.teams,
    playing: acc.playing + item.playing,
    completed: acc.completed + item.completed,
    attention: acc.attention + item.attention,
  }), { teams: 0, playing: 0, completed: 0, attention: 0 });

  if (!ready) return <main className="gcc"><p className="gcc-main">Beheer laden…</p></main>;

  if (!authed) {
    return (
      <main className="gcc" style={{ display: "block" }}>
        <form className="gcc-panel gcc-login" onSubmit={login}>
          <a className="gcc-back" href="/">← Startscherm</a>
          <h1>Game Control Center</h1>
          <p className="gcc-note">Log in als instructeur om sessies, teams en resultaten te beheren.</p>
          <label htmlFor="gcc-password">Wachtwoord</label>
          <input id="gcc-password" type="password" name="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Wachtwoord" data-testid="admin-password" />
          {configError && <p>{configError}</p>}
          {loginError && <p role="alert" className="gcc-alert">{loginError}</p>}
          {devHint && !configError && <p className="gcc-note">Lokaal ontwikkelwachtwoord: flitz-admin. Zet ADMIN_PASSWORD voor een echt evenement. In productie is er geen standaardwachtwoord.</p>}
          <button className="gcc-btn primary" type="submit" disabled={Boolean(configError) || loginBusy || !password}>{loginBusy ? "Inloggen…" : "Open beheer"}</button>
        </form>
      </main>
    );
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const host = typeof window !== "undefined" ? window.location.hostname : "";
  const port = typeof window !== "undefined" && window.location.port ? `:${window.location.port}` : "";
  const lan = board?.lanHosts[0];
  const base = host === "localhost" || host === "127.0.0.1" ? (lan ? `http://${lan}${port}` : origin) : origin;
  const chosenMinutes = customMin.trim() ? Number(customMin) : timePick;

  return (
    <main className="gcc">
      <aside className="gcc-side">
        <div className="gcc-brand">
          <strong>Game Control</strong>
          <span>Escape the Hack 2.0</span>
        </div>
        <nav className="gcc-nav" aria-label="Beheer">
          {NAV.map((item) => (
            <button key={item.id} type="button" className={view === item.id ? "on" : ""} aria-current={view === item.id ? "page" : undefined} onClick={() => {setNotice(""); setView(item.id);}}>
              <Icon name={item.id} />
              {item.label}
            </button>
          ))}
          <a className="gcc-doc-link" href="/admin/documenten" data-testid="admin-documents">Documentencentrum</a>
          <a className="gcc-doc-link" href="/">Spelersscherm</a>
        </nav>
        <button className="gcc-quit" type="button" onClick={() => void fetch("/api/admin/logout", { method: "POST" }).then(() => setAuthed(false))}>Afmelden</button>
      </aside>
      <section className="gcc-main">
        {listError && <p className="gcc-alert" role="alert">{listError}</p>}
        {sessionViews && <section className="gcc-context gcc-noprint">
          <label>Geselecteerde sessie
            <select aria-label="Geselecteerde sessie" value={activeId ?? ""} disabled={actionBusy || timeBusy} onChange={event=>selectSession(event.target.value || null)}>
              <option value="">Kies een speelsessie</option>
              {sessions.map(item=><option key={item.id} value={item.id}>{item.name}{item.clientName ? ` · ${item.clientName}` : ""} — {statusLabel(item.status)}</option>)}
            </select>
          </label>
          <div className="gcc-context-status"><span className={boardError ? "gcc-link offline" : boardUpdated ? "gcc-link online" : "gcc-note"}>{boardError ? "Verbinding onderbroken" : boardUpdated ? `Bijgewerkt ${clockTime(boardUpdated)}` : active ? "Sessie laden…" : "Geen sessie gekozen"}</span><button className="gcc-btn" type="button" onClick={()=>setView("sessions")}>Alle sessies</button></div>
        </section>}
        {sessionViews && boardError && <p role="alert" className="gcc-alert">{boardError}</p>}
        {notice && <div className="gcc-notice gcc-noprint" role="status"><span>{notice}</span><button className="gcc-btn" type="button" onClick={()=>setNotice("")}>Sluiten</button></div>}
        {view === "dashboard" && (
          <>
            <header className="gcc-top">
              <div>
                <p className="gcc-kicker">Vandaag</p>
                <h1>Dashboard</h1>
              </div>
              <div className="gcc-row gcc-noprint">
                <button className="gcc-btn primary" type="button" onClick={() => setView("new")}>Nieuwe sessie</button>
                <button className="gcc-btn" type="button" onClick={() => setView("sessions")}>Alle sessies</button>
              </div>
            </header>
            {featured ? (
              <section className="gcc-hero">
                <article className="gcc-panel gcc-hero-main">
                  <div className="gcc-row" style={{ justifyContent: "space-between" }}>
                    <span className={`gcc-pill ${featured.status === "live" ? "ok" : featured.status === "paused" ? "warn" : "wait"}`}><i />{statusLabel(featured.status)}</span>
                    <span className="gcc-note">{modeLabel(featured.mode)} · {sectorLabel(featured.sector)} · {Math.round(featured.durationSec / 60)} min</span>
                  </div>
                  <p className="gcc-when"><small>{sessionWhen(featured).kind}</small>{sessionWhen(featured).text}</p>
                  <h2>{featured.name}</h2>
                  {featured.clientName ? <p className="gcc-company">{featured.clientName}</p> : null}
                  <p>{progressLine(rollup.get(featured.id), featured.status)}</p>
                  <div className="gcc-bar" aria-hidden="true">
                    <span className="done" style={{ width: `${Math.round(((rollup.get(featured.id)?.completed ?? 0) / Math.max(1, rollup.get(featured.id)?.teams ?? 1)) * 100)}%` }} />
                    <span className="play" style={{ width: `${Math.round(((rollup.get(featured.id)?.playing ?? 0) / Math.max(1, rollup.get(featured.id)?.teams ?? 1)) * 100)}%` }} />
                  </div>
                  <div className="gcc-row">
                    <button className="gcc-btn primary" type="button" onClick={() => openSession(featured.id)}>Open live beheer</button>
                    <button className="gcc-btn" type="button" onClick={() => setEditId(editId === featured.id ? null : featured.id)}>Gegevens aanpassen</button>
                    <button className="gcc-btn" type="button" onClick={() => openSession(featured.id, "results")}>Resultaten</button>
                    {featured.status === "draft" && <button className="gcc-btn" type="button" onClick={() => openSession(featured.id, "teams")}>Teams</button>}
                  </div>
                  {editId === featured.id && (
                    <SessionEditor key={`${featured.id}-${featured.clientName}-${featured.name}-${featured.mode}`} session={featured} onSave={(fields) => void saveDetails(featured.id, fields)} />
                  )}
                </article>
                <div className="gcc-stats">
                  <article className="gcc-card"><small>Evenementen vandaag</small><strong>{currentSessions.length}</strong></article>
                  <article className="gcc-card"><small>Teams</small><strong>{today.teams}</strong></article>
                  <article className="gcc-card"><small>Bezig</small><strong>{today.playing}</strong></article>
                  <article className={`gcc-card${today.attention > 0 ? " warn" : ""}`}><small>Aandacht nodig</small><strong>{today.attention}</strong></article>
                </div>
              </section>
            ) : (
              <section className="gcc-panel gcc-hero-main">
                <p className="gcc-kicker">Geen lopend evenement</p>
                <h2>Klaar voor het volgende gezelschap</h2>
                <p className="gcc-note">Sessies van eerder vandaag of ouder blijven bewaard bij Speelsessies. Ze vullen dit scherm niet.</p>
                <button className="gcc-btn primary" type="button" onClick={() => setView("new")}>Nieuwe sessie</button>
              </section>
            )}
            {otherCurrent.length > 0 && (
              <section className="gcc-panel">
                <h2>Ook vandaag</h2>
                <div className="gcc-dash-list">
                  {otherCurrent.slice(0, 5).map((session) => (
                    <div key={session.id} className="gcc-dash-row">
                      <div>
                        <strong>{session.name}{session.clientName ? ` · ${session.clientName}` : ""}</strong>
                        <small className="gcc-note">{progressLine(rollup.get(session.id), session.status)}</small>
                      </div>
                      <span className={`gcc-pill ${session.status === "live" ? "ok" : session.status === "paused" ? "warn" : "wait"}`}><i />{statusLabel(session.status)}</span>
                      <button className="gcc-btn" type="button" onClick={() => openSession(session.id)}>Openen</button>
                    </div>
                  ))}
                </div>
              </section>
            )}
            {olderLive > 0 && (
              <button className="gcc-btn" type="button" onClick={() => { setFilter("live"); setView("sessions"); }}>
                {olderLive} oudere live {olderLive === 1 ? "sessie" : "sessies"} bekijken
              </button>
            )}
          </>
        )}

        {view === "sessions" && (
          <>
            <header className="gcc-top"><div><p className="gcc-kicker">Sessies</p><h1>Speelsessies</h1></div></header>
            <div className="gcc-session-tools">
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Zoek op evenement of bedrijf" aria-label="Zoek op evenement of bedrijf" />
              <div className="gcc-filters">
                {([["all", "Alle"], ["draft", "Concept / klaargezet"], ["live", "Live"], ["paused", "Gepauzeerd"], ["ended", "Beëindigd"]] as const).map(([id, label]) => (
                  <button key={id} className={`gcc-btn${filter === id ? " on" : ""}`} type="button" onClick={() => setFilter(id)}>{label}</button>
                ))}
              </div>
            </div>
            <div className="gcc-sessions">
              {filtered.map((session) => {
                const when = sessionWhen(session);
                const teams = rollup.get(session.id)?.teams ?? 0;
                return (
                  <article key={session.id} className="gcc-panel gcc-session-card">
                    <header>
                      <div>
                        <p className="gcc-when"><small>{when.kind}</small>{when.text}</p>
                        <h2>{session.name}</h2>
                        {session.clientName ? <p className="gcc-company">{session.clientName}</p> : null}
                      </div>
                      <span className={`gcc-pill ${session.status === "live" ? "ok" : session.status === "paused" ? "warn" : session.status === "ended" ? "done" : "wait"}`}><i />{statusLabel(session.status)}</span>
                    </header>
                    <ul className="gcc-facts">
                      <li>{modeLabel(session.mode)}</li>
                      <li>{sectorLabel(session.sector)}</li>
                      <li>{Math.round(session.durationSec / 60)} min</li>
                      <li>{teams} {teams === 1 ? "team" : "teams"}</li>
                    </ul>
                    <div className="gcc-session-actions">
                      <div className="gcc-row">
                        <button className="gcc-btn primary" type="button" onClick={() => openSession(session.id)}>Openen</button>
                        <button className="gcc-btn" type="button" onClick={() => setEditId(editId === session.id ? null : session.id)}>Gegevens</button>
                        <button className="gcc-btn" type="button" onClick={() => openSession(session.id, "results")}>Resultaten</button>
                      </div>
                      <div className="gcc-row">
                        <button className="gcc-btn" type="button" onClick={() => void duplicate(session)}>Dupliceren</button>
                        <a className="gcc-btn" href={`/api/sessions/${session.id}/export`}>Exporteren</a>
                        {session.status !== "ended" && <button className="gcc-btn warn" type="button" onClick={() => void endSession(session.id)}>Beëindigen</button>}
                        <button className="gcc-btn bad" type="button" onClick={() => void removeSession(session)}>Verwijderen</button>
                      </div>
                    </div>
                    {editId === session.id && (
                      <SessionEditor key={`${session.id}-${session.clientName}-${session.name}-${session.mode}-${session.sector}`} session={session} onSave={(fields) => void saveDetails(session.id, fields)} />
                    )}
                  </article>
                );
              })}
            </div>
          </>
        )}

        {view === "new" && (
          <>
            <header className="gcc-top"><div><p className="gcc-kicker">Voorbereiden</p><h1>Nieuwe sessie</h1></div></header>
            <div className="gcc-steps" aria-label="Voortgang nieuwe sessie">
              {["Evenement", "Spelinstellingen", "Teams", "Controle"].map((label, index) => (
                <span key={label} aria-current={step === index + 1 ? "step" : undefined} className={step === index + 1 ? "on" : step > index+1 ? "done" : ""}>{index + 1}. {label}</span>
              ))}
            </div>
            {step === 1 && (
              <section className="gcc-panel">
                <label>Naam evenement<input maxLength={60} value={name} onChange={(event) => setName(event.target.value)} /></label>
                <label>Bedrijfsnaam<input maxLength={80} value={client} onChange={(event) => setClient(event.target.value)} placeholder="Bijvoorbeeld Gemeente Havenstad" /></label>
                <label>Datum<input type="date" value={eventDate} onChange={(event) => setEventDate(event.target.value)} /></label>
                <h2 className="gcc-section-heading">Kies de spelvariant</h2>
                <div className="gcc-pilot-preset">
                  <div><strong>Test met nieuwe deelnemers</strong><p className="gcc-note">Aanbevolen voor de pilot: Cyber Awareness · Eenvoudig, 60 minuten, geen hintstraf.</p></div>
                  <button className="gcc-btn" type="button" onClick={()=>{setMode(PILOT_MODE_PRESET.mode);setDuration(PILOT_MODE_PRESET.duration);setCustomDuration("");setPenaltyOn(PILOT_MODE_PRESET.hintPenalty);setFormError("");}}>Gebruik pilotinstellingen</button>
                </div>
                <SessionModePicker mode={mode} onChange={(next) => { setMode(next); if (next === "eenvoudig") setPenaltyOn(false); }} />
              </section>
            )}
            {step === 2 && (
              <section className="gcc-panel">
                <div className="gcc-row">
                  {[30, 45, 60, 75, 90].map((minutes) => (
                    <button key={minutes} className={`gcc-btn${duration === minutes && !customDuration ? " primary" : ""}`} type="button" onClick={() => { setDuration(minutes); setCustomDuration(""); }}>{minutes} min</button>
                  ))}
                </div>
                <label>Aangepaste speelduur in minuten<input type="number" min={10} max={180} value={customDuration} onChange={(event) => setCustomDuration(event.target.value)} placeholder="Bijvoorbeeld 50" /></label>
                <div className="gcc-row">
                  {SECTORS.map((item) => (
                    <button key={item.id} className={`gcc-btn${sector === item.id ? " primary" : ""}`} type="button" onClick={() => setSector(item.id)}>{item.label}</button>
                  ))}
                </div>
                <p>{SECTOR_PLAN[sector]}</p>
                <button className="gcc-btn" type="button" disabled={mode==="eenvoudig"} onClick={() => setPenaltyOn((value) => !value)}>Hintstraffen: {effectiveHintPenalty(mode, penaltyOn) ? "aan" : "uit"}</button>
                <label>Strafseconden per hint<input type="number" min={0} max={300} disabled={!effectiveHintPenalty(mode, penaltyOn)} value={penaltySec} onChange={(event) => setPenaltySec(Number(event.target.value))} /></label>
                <p className="gcc-note">Voor nieuwe teams adviseren we hints zonder tijdstraf. Zo durven deelnemers sneller hulp te vragen. Zet tijdstraf alleen aan bij ervaren groepen.</p>
                <p className="gcc-note">Gekozen: {customDuration || duration} minuten, {sectorLabel(sector)}, tijdstraf hints {effectiveHintPenalty(mode, penaltyOn) ? `${penaltySec} seconden` : "uit"}.</p>
              </section>
            )}
            {step === 3 && (
              <section className="gcc-panel">
                {teams.map((team, index) => (
                  <div key={index} className="gcc-row">
                    <input aria-label={`Team ${index + 1}`} maxLength={32} value={team} onChange={(event) => setTeams(teams.map((item, itemIndex) => itemIndex === index ? event.target.value : item))} />
                    <button className="gcc-btn" type="button" onClick={() => setTeams(teams.filter((_, itemIndex) => itemIndex !== index))}>Verwijderen</button>
                  </div>
                ))}
                <div className="gcc-row">
                  <button className="gcc-btn" type="button" disabled={teams.length>=24} onClick={() => {let n=1;while(teams.includes(`Team ${n}`))n++;setTeams([...teams,`Team ${n}`]);}}>Team toevoegen</button>
                  <button className="gcc-btn" type="button" onClick={() => {if(window.confirm("De huidige teamlijst vervangen door drie testteams?"))setTeams(["Team 1","Team 2","Team 3"]);}}>Maak 3 testteams aan</button>
                  <button className="gcc-btn" type="button" onClick={() => {if(window.confirm("De huidige teamlijst vervangen door 10 teams?"))setTeams(Array.from({length:10},(_,index)=>`Team ${index+1}`));}}>Maak automatisch 10 teams aan</button>
                </div>
                <p className="gcc-note">Teamcodes en QR-codes worden gemaakt bij het klaarzetten en staan daarna in de lobby. De spelklok start dan nog niet.</p>
              </section>
            )}
            {step === 4 && (
              <section className="gcc-panel">
                <h2>{name}</h2>
                {client.trim() ? <p className="gcc-company">{client.trim()}</p> : null}
                <p>{modeLabel(mode)} · {sectorLabel(sector)} · {customDuration || duration} minuten</p>
                <p>Hints: {effectiveHintPenalty(mode, penaltyOn) ? `${penaltySec} seconden per hint` : "uit"}{eventDate ? ` · ${eventDate}` : ""}</p>
                <p>{MODE_PLAN[mode]}</p>
                <ul>{teams.filter(Boolean).map((team) => <li key={team}>{team}</li>)}</ul>

              </section>
            )}
            {formError && <p className="gcc-alert" role="alert">{formError}</p>}
            <div className="gcc-row gcc-wizard-actions">
              {step > 1 && <button className="gcc-btn" type="button" disabled={creating} onClick={() => {setFormError("");setStep(step-1);}}>Terug</button>}
              {step < 4 && <button className="gcc-btn primary" type="button" onClick={() => {const invalid=validateStep(step);setFormError(invalid);if(!invalid)setStep(step+1);}}>Volgende</button>}
              {step === 4 && <button className="gcc-btn" type="button" disabled={creating} onClick={() => void createSession(false)}>Opslaan als concept</button>}
              {step === 4 && <button className="gcc-btn primary" type="button" disabled={creating} onClick={() => void createSession(true)}>{creating ? "Sessie klaarzetten…" : "Sessie klaarzetten"}</button>}
            </div>
          </>
        )}

        {view === "live" && <LiveDesk key={activeId ?? "none"} blocked={actionBusy || Boolean(boardError)} board={activeId ? board : null} base={base} selected={selected} timeOpen={timeOpen} timeTeam={timeTeam} timePick={timePick} customMin={customMin} reason={reason} timeBusy={timeBusy} chosenMinutes={chosenMinutes} onSelect={setSelectedId} onTimeOpen={(value)=>{setTimeOpen(value);timeRequest.current=null;}} onTimeTeam={(value)=>{setTimeTeam(value);timeRequest.current=null;}} onTimePick={(value)=>{setTimePick(value);timeRequest.current=null;}} onCustom={(value)=>{setCustomMin(value);timeRequest.current=null;}} onReason={(value)=>{setReason(value);timeRequest.current=null;}} onGrant={() => void grant(timeOpen === "cut" ? -Math.abs(chosenMinutes) : Math.abs(chosenMinutes))} onControl={(action, extra) => void control(action, extra)} onRetune={(fields) => void control("retune", fields)} />}
        {view === "teams" && <TeamDesk blocked={actionBusy || Boolean(boardError)} board={activeId ? board : null} base={base} draft={board?.session.status === "draft"} newTeam={newTeam} onNewTeam={setNewTeam} onAdd={() => { if (newTeam.trim()) void control("add-team", { name: newTeam.trim() }).then(ok=>{if(ok)setNewTeam("");}); }} onOpen={(id) => { setSelectedId(id); setView("live"); }} onRename={(id, teamName) => void control("rename", { teamId: id, name: teamName })} onRemove={(team) => { if (window.confirm(`${team.name} verwijderen? Alleen een team zonder spelvoortgang kan weg.`)) void control("remove-team", { teamId: team.id }); }} onTime={(id) => { setSelectedId(id); setTimeTeam(id); setTimeOpen("add"); timeRequest.current=null; setView("live"); }} />}
        {view === "test" && (
          <section className="gcc-panel">
            <p className="gcc-kicker">Testcentrum</p>
            <h1>Voorbereiding & test</h1>
            <ReadinessPanel />
            <h2>Demo, los van het evenement</h2>
            <div className="gcc-alert">Dit zet alleen het demoteam met code DEMO terug. Een echte speelsessie en de teams daarvan blijven onaangeroerd. In productie blijft de demo-API dicht, tenzij die apart is aangezet.</div>
            <PilotList />
            <DemoJumps always />
          </section>
        )}
        {view === "board" && (
          <section className="gcc-panel">
            <div className="gcc-row" style={{ justifyContent: "space-between" }}>
              <h1>Klassement</h1>
              <button className="gcc-btn primary" type="button" disabled={!activeId} onClick={() => setResultsView("stage")}>Presentatie</button>
            </div>
            <p className="gcc-note">Alleen teams uit deze sessie. Gelijke score: hoogste score eerst, daarna teamnaam van A tot Z. Geslaagd betekent dat alle missies zijn afgerond.</p>
            {!activeId && <p className="gcc-note">Kies hierboven een sessie om het klassement te zien.</p>}
            <div className="gcc-table-scroll"><table className="gcc-table">
              <thead><tr><th>Positie</th><th>Team</th><th>Score</th><th>Missie</th><th>Opgelost</th><th>Tijd</th><th>Hints</th><th>Status</th></tr></thead>
              <tbody>
                {(activeId ? board?.teams ?? [] : []).map((team) => {
                  const state = teamTone(board?.session.status ?? "draft", team);
                  return (
                    <tr key={team.id}>
                      <td>{team.rank}</td>
                      <td>{team.name}</td>
                      <td>{team.score}</td>
                      <td>{team.chapter}</td>
                      <td>{team.solved}/{team.total}</td>
                      <td className="mono">{clock(team.remainingSec)}</td>
                      <td>{team.hints}</td>
                      <td><span className={`gcc-pill ${state.tone}`}><i />{state.label}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table></div>
          </section>
        )}
        {view === "results" && (
          <section>
            <header className="gcc-top"><div><p className="gcc-kicker">Na afloop</p><h1>Resultaten</h1></div></header>
            <p className="gcc-note">Geslaagd blijft de bestaande regel: het team heeft alle missies afgerond. Er is geen scoregrens. Deelnemersaantallen worden niet bewaard.</p>
            {!activeId && <p className="gcc-note">Kies hierboven de sessie waarvan je de rapporten wilt bekijken.</p>}
            {activeId && (
              <div className="gcc-row gcc-noprint">
                <button className="gcc-btn" type="button" onClick={() => setResultsView("report")}>Managementrapport</button>
                <button className="gcc-btn" type="button" onClick={() => setResultsView("stage")}>Klassement presenteren</button>
                <button className="gcc-btn" type="button" onClick={() => setResultsView("pilot")}>Pilot &amp; feedback</button>
                <a className="gcc-btn" href={`/api/sessions/${activeId}/report?format=csv`}>Scores als CSV</a>
                <a className="gcc-btn" href={`/api/sessions/${activeId}/export`}>Ruwe export</a>
              </div>
            )}
            {activeId && resultsView === "pilot" ? <PilotPanel key={activeId} sessionId={activeId} onClose={() => setResultsView(null)} /> : (
              <div className="gcc-grid">
                {(activeId ? board?.teams ?? [] : []).map((team) => (
                  <article key={team.id} className="gcc-panel">
                    <h2>{team.name}</h2>
                    <p>{team.score} pt · {team.status === "completed" ? "Geslaagd" : team.status === "failed" ? "Niet geslaagd" : "Nog bezig"}</p>
                    <button className="gcc-btn" type="button" onClick={() => setPlayerCode(team.code)}>Teamrapport</button>
                  </article>
                ))}
              </div>
            )}
            {activeId && resultsView === "report" && <AdminResults sessionId={activeId} view="report" onClose={() => setResultsView(null)} />}
          </section>
        )}
        {view === "settings" && (
          <section className="gcc-panel">
            <h1>Instellingen</h1>
            <SoundDesk />
            <p>Beheer vraagt om het wachtwoord uit de omgeving. In productie is er geen standaardwachtwoord en wordt dat wachtwoord hier niet getoond.</p>
            <p>Pauze geldt voor de hele sessie. Een team apart pauzeren zou de gedeelde klok uit elkaar halen, daarom blijft pauze een sessieactie.</p>
            <p>Het live scherm ververst de open sessie elke 4 seconden. Het dashboard ververst de sessielijst elke 8 seconden.</p>
            <a className="gcc-btn" href="/">Spelersscherm</a>
          </section>
        )}
        {resultsView === "stage" && activeId && <AdminResults sessionId={activeId} view="stage" onClose={() => setResultsView(null)} />}
        {playerCode && <PlayerResults code={playerCode} onClose={() => setPlayerCode(null)} />}
      </section>
    </main>
  );
}

function CopyButton({ value, label }: { value:string; label:string }) {
  const [state,setState]=useState<"idle"|"copied"|"failed">("idle");
  async function copy() {
    try {
      if(navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(value);
      else {
        const node=document.createElement("textarea"); node.value=value; node.style.position="fixed";node.style.opacity="0";
        document.body.appendChild(node);
        try { node.select(); if(!document.execCommand("copy"))throw new Error(); } finally {node.remove();}
      }
      setState("copied");
    } catch {setState("failed");}
  }
  useEffect(()=>{setState("idle");},[value]);
  return <><button className="gcc-btn" type="button" onClick={()=>void copy()}>{state==="copied"?"Gekopieerd":label}</button>{state==="failed"&&<label className="gcc-copy-fallback">Kopieer handmatig<input readOnly value={value} onFocus={e=>e.target.select()} /></label>}</>;
}

function HintGift({ team, onControl }: { team: AdminTeam; onControl: (action: string, extra?: Record<string, unknown>) => void }) {
  const open = team.hintsOpen ?? [];
  const [puzzleId, setPuzzleId] = useState(open[0]?.id ?? "");
  const [text, setText] = useState("");
  const puzzle = open.find((item) => item.id === puzzleId) ?? open[0];
  if (!puzzle) return <p>Dit team heeft geen open opdracht. Een hint kan zodra het speelt.</p>;
  const nextLevel = puzzle.level + 1;
  const rescueSent = Boolean(puzzle.rescue && (puzzle.coach ?? []).includes(puzzle.rescue));
  return (
    <div className="gcc-hintbox">
      <h3>Hint sturen</h3>
      <label>Opdracht
        <select aria-label="Opdracht voor de hint" value={puzzle.id} onChange={(event) => setPuzzleId(event.target.value)}>
          {open.map((item) => <option key={item.id} value={item.id}>{item.title} · {item.level}/3</option>)}
        </select>
      </label>
      <p className="gcc-note">{puzzle.level}/3 hints gebruikt. Jouw tekst kost geen tijd en verschijnt bij de opdracht.</p>
      <label>Jouw hint
        <textarea maxLength={180} value={text} onChange={(event) => setText(event.target.value)} placeholder="Schrijf zelf een korte aanwijzing" aria-label="Jouw hint" />
      </label>
      <button
        className="gcc-btn primary"
        type="button"
        disabled={text.trim().length < 3}
        onClick={() => {
          const line = text.trim().slice(0, 180);
          if (window.confirm(`Deze hint naar ${team.name}? Geen tijdstraf.\n\n${line}`)) {
            onControl("coach", { teamId: team.id, puzzleId: puzzle.id, text: line });
            setText("");
          }
        }}
      >
        Stuur deze hint
      </button>
      {puzzle.next ? (
        <>
          <p className="gcc-note">Voorbereide hint {nextLevel}/3: {puzzle.next}</p>
          <button
            className="gcc-btn"
            type="button"
            onClick={() => {
              if (window.confirm(`Voorbereide hint ${nextLevel} van 3 naar ${team.name}? Geen tijdstraf.\n\n${puzzle.next}`)) {
                onControl("hint", { teamId: team.id, puzzleId: puzzle.id });
              }
            }}
          >
            Stuur voorbereide hint {nextLevel}/3
          </button>
        </>
      ) : puzzle.rescue ? (
        <>
          <p className="gcc-note">Voorbereide extra hint: {puzzle.rescue}</p>
          <button
            className="gcc-btn"
            type="button"
            disabled={rescueSent}
            onClick={() => {
              if (!puzzle.rescue) return;
              if (window.confirm(`Voorbereide extra hint naar ${team.name}? Geen tijdstraf.\n\n${puzzle.rescue}`)) {
                onControl("coach", { teamId: team.id, puzzleId: puzzle.id, text: puzzle.rescue });
              }
            }}
          >
            {rescueSent ? "Voorbereide extra hint is verstuurd" : "Stuur voorbereide extra hint"}
          </button>
        </>
      ) : null}
      {(puzzle.coach ?? []).map((line) => <p key={line} className="gcc-note">Al verstuurd: {line}</p>)}
    </div>
  );
}

function TeamNameEditor({ team, onSave }: { team: AdminTeam; onSave: (name: string) => void }) {
  const [value, setValue] = useState(team.name);
  useEffect(() => setValue(team.name), [team.id, team.name]);
  return (
    <label>Teamnaam
      <span className="gcc-row">
        <input aria-label="Teamnaam" value={value} maxLength={32} onChange={(event) => setValue(event.target.value)} />
        <button className="gcc-btn" type="button" disabled={!value.trim() || value.trim() === team.name} onClick={() => onSave(value.trim())}>Naam bewaren</button>
      </span>
    </label>
  );
}

function LiveDesk({
  blocked, board, base, selected, timeOpen, timeTeam, timePick, customMin, reason, timeBusy, chosenMinutes,
  onSelect, onTimeOpen, onTimeTeam, onTimePick, onCustom, onReason, onGrant, onControl, onRetune,
}: {
  blocked: boolean;
  board: AdminSnapshot | null;
  base: string;
  selected: AdminTeam | null;
  timeOpen: null | "add" | "cut";
  timeTeam: string;
  timePick: number;
  customMin: string;
  reason: string;
  timeBusy: boolean;
  chosenMinutes: number;
  onSelect: (id: string) => void;
  onTimeOpen: (value: null | "add" | "cut") => void;
  onTimeTeam: (value: string) => void;
  onTimePick: (value: number) => void;
  onCustom: (value: string) => void;
  onReason: (value: string) => void;
  onGrant: () => void;
  onControl: (action: string, extra?: Record<string, unknown>) => void;
  onRetune: (fields: Record<string, unknown>) => void;
}) {
  const [teamFilter, setTeamFilter] = useState<"all"|"attention"|"ready"|"done">("all");
  const [teamQuery, setTeamQuery] = useState("");
  const timePanel = useRef<HTMLElement|null>(null);
  useEffect(()=>{ if(timeOpen) timePanel.current?.scrollIntoView({block:"start",behavior:"instant"}); },[timeOpen]);
  useEffect(() => {
    if (!board || board.teams.length === 0) return;
    if (selected && board.teams.some((team) => team.id === selected.id)) return;
    onSelect(board.teams[0].id);
  }, [board, onSelect, selected]);
  if (!board) return <section className="gcc-panel"><h1>Live spelbeheer</h1><p>Kies hierboven een sessie. Zodra de gegevens geladen zijn verschijnen de teams.</p></section>;
  const focus = selected ?? (board.teams.length === 1 ? board.teams[0] : null);
  const pausedAt = board.session.status === "paused" && board.session.pauseStartedAt ? new Date(board.session.pauseStartedAt).toLocaleTimeString("nl-NL") : null;
  const when = sessionWhen(board.session);
  const attention = board.teams.filter(t=>attentionReason(board.session.status,t));
  const helpCount = attention.filter(t=>attentionReason(board.session.status,t)==="help").length;
  const readyTeams = board.teams.filter(t=>t.status==="ready");
  const doneTeams = board.teams.filter(t=>t.status==="completed" || t.status==="failed");
  const visible = board.teams.filter(t=>(!teamQuery.trim() || `${t.name} ${t.code}`.toLowerCase().includes(teamQuery.trim().toLowerCase())) && (teamFilter==="all" || teamFilter==="attention" && attention.includes(t) || teamFilter==="ready" && readyTeams.includes(t) || teamFilter==="done" && doneTeams.includes(t)));
  if(teamFilter==="attention") visible.sort((a,b)=>Number(attentionReason(board.session.status,b)==="help")-Number(attentionReason(board.session.status,a)==="help"));
  return (
    <>
      <header className="gcc-top gcc-live-header">
        <div>
          <p className="gcc-kicker">{statusLabel(board.session.status)}</p>
          <h1>{board.session.name}</h1>
          {board.session.clientName ? <p className="gcc-company">{board.session.clientName}</p> : null}
          <p className="gcc-when"><small>{when.kind}</small>{when.text}</p>
          <p className="gcc-note">{modeLabel(board.session.mode)} · {sectorLabel(board.session.sector)} · {Math.round(board.session.durationSec / 60)} min · hintstraf {board.session.hintPenalty ? `${board.session.hintPenaltySec}s` : "uit"}</p>
        </div>
        <div className="gcc-live-actions gcc-noprint">
          {board.session.status === "draft" && <button className="gcc-btn ok" type="button" disabled={blocked} data-testid="start-session" onClick={() => onControl("start")}>Iedereen starten</button>}
          {board.session.status === "live" && <button className="gcc-btn warn" type="button" disabled={blocked} onClick={() => onControl("pause")}>Pauzeer sessie</button>}
          {board.session.status === "paused" && <button className="gcc-btn ok" type="button" disabled={blocked} onClick={() => onControl("resume")}>Hervat sessie</button>}
          {board.session.status !== "ended" && <>
            <button className="gcc-btn primary" type="button" disabled={blocked} onClick={() => {onTimeTeam("all");onTimeOpen("add");}}>+ Tijd voor alle teams</button>
            <details className="gcc-more">
              <summary className="gcc-btn">Meer acties</summary>
              <div className="gcc-more-menu">
                {board.session.mode !== "escape" && <button className="gcc-btn" type="button" disabled={blocked} onClick={() => {if(window.confirm("De proloog voor de sessie overslaan?"))onControl("skip-prologue");}}>Proloog overslaan</button>}
                <button className="gcc-btn" type="button" disabled={blocked} onClick={() => {onTimeTeam("all");onTimeOpen("cut");}}>Tijd verminderen</button>
                <button className="gcc-btn bad" type="button" disabled={blocked} onClick={() => {if(window.confirm("Sessie beëindigen voor alle teams die nog bezig zijn?"))onControl("end");}}>Beëindigen</button>
              </div>
            </details>
          </>}
        </div>
      </header>
      {pausedAt && <p className="gcc-alert">Sessie gepauzeerd sinds {pausedAt}. De klokken staan stil voor iedereen.</p>}
      {timeOpen && (
        <section ref={timePanel} className="gcc-panel gcc-time-panel gcc-noprint">
          <div className="gcc-row" style={{justifyContent:"space-between"}}><h2>{timeOpen === "add" ? "Tijd toevoegen" : "Tijd verminderen"}</h2><button className="gcc-btn" type="button" disabled={timeBusy} onClick={()=>onTimeOpen(null)}>Annuleren</button></div>
          <fieldset className="gcc-time-fields" disabled={timeBusy || blocked}>
          <div className="gcc-row">
            {[1, 5, 10, 15].map((minutes) => (
              <button key={minutes} className={`gcc-btn${timePick === minutes && !customMin ? " primary" : ""}`} type="button" onClick={() => { onTimePick(minutes); onCustom(""); }}>{timeOpen==="add"?"+":"−"}{minutes} min</button>
            ))}
            <input type="number" min={1} max={180} value={customMin} onChange={(event) => onCustom(event.target.value)} placeholder="Ander aantal" aria-label="Ander aantal minuten" />
          </div>
          <label>Voor
            <select value={timeTeam} onChange={(event) => onTimeTeam(event.target.value)}>
              <option value="all">Alle actieve teams</option>
              {board.teams.filter(team=>team.status==="ready"||team.status==="playing").map((team) => <option key={team.id} value={team.id}>{team.name} · {clock(team.remainingSec)}</option>)}
            </select>
          </label>
          <label>Reden, optioneel<input value={reason} onChange={(event) => onReason(event.target.value)} /></label>
          </fieldset>
          <button className="gcc-btn primary" type="button" disabled={blocked || timeBusy || board.session.status === "ended" || !Number.isFinite(chosenMinutes) || chosenMinutes<1 || chosenMinutes>180 || (timeTeam!=="all" && !board.teams.some(t=>t.id===timeTeam && (t.status==="ready"||t.status==="playing")))} onClick={onGrant}>
            {timeBusy ? "Bezig…" : `${Math.abs(chosenMinutes) || "…"} minuten ${timeOpen === "add" ? "toevoegen" : "aftrekken"}`}
          </button>
        </section>
      )}
      <div className="gcc-live-overview">
        <button className={`gcc-card ${teamFilter==="all"?"on":""}`} aria-pressed={teamFilter==="all"} onClick={()=>setTeamFilter("all")}><small>Alle teams</small><strong>{board.teams.length}</strong></button>
        <button className={`gcc-card ${teamFilter==="attention"?"on":""} ${attention.length?"warn":""}`} aria-pressed={teamFilter==="attention"} onClick={()=>setTeamFilter("attention")}><small>Aandacht nodig{helpCount? ` · ${helpCount} hulpvraag${helpCount===1?"":"en"}`:""}</small><strong>{attention.length}</strong></button>
        <button className={`gcc-card ${teamFilter==="ready"?"on":""}`} aria-pressed={teamFilter==="ready"} onClick={()=>setTeamFilter("ready")}><small>In lobby</small><strong>{readyTeams.length}</strong></button>
        <button className={`gcc-card ${teamFilter==="done"?"on":""}`} aria-pressed={teamFilter==="done"} onClick={()=>setTeamFilter("done")}><small>Afgerond / gestopt</small><strong>{doneTeams.length}</strong></button>
      </div>
      <SessionFacts session={board.session} onSave={onRetune} />
      <div className="gcc-live">
        <div className="gcc-live-teams">
          <div className="gcc-team-search"><label>Zoek een team<input value={teamQuery} onChange={event=>setTeamQuery(event.target.value)} placeholder="Teamnaam of code" type="search" /></label><small>{visible.length} van {board.teams.length} teams</small></div>
          {!visible.length && <p className="gcc-note">Geen teams in dit overzicht. Kies Alle teams of pas je zoekterm aan.</p>}
          {visible.map((team) => {
            const state = teamTone(board.session.status, team);
            const attention = attentionReason(board.session.status,team);
            const stuck = team.hintsOpen?.some((item) => item.level >= 3 && item.rescue && !item.coach.includes(item.rescue));
            return (
              <button key={team.id} className={`gcc-panel gcc-live-card gcc-print${focus?.id === team.id ? " on" : ""}`} type="button" aria-pressed={focus?.id===team.id} onClick={() => onSelect(team.id)}>
                <span>
                  <strong>{team.name}</strong>
                  <small><span className={`gcc-pill ${state.tone}`}><i />{state.label}</span></small>
                  {team.support?.request?.acknowledgedAt != null && <small>Hulpvraag gezien</small>}
                  <small className={`gcc-link ${team.presence}`}>{presenceLabel(team.presence)}</small>
                  <small>Verbinding {clockTime(team.lastSeenAt)}</small>
                  <small>Activiteit {clockTime(team.lastProgressAt)}{attention==="thinking" ? " · 2+ min zonder voortgang" : ""}</small>
                  <small>{state.link}</small>
                  <ul className="gcc-facts">
                    <li>Missie {team.chapter}</li>
                    <li>{team.currentPuzzle ?? "Geen open opdracht"}</li>
                    <li>{team.solved}/{team.total} opgelost</li>
                    {board.session.status==="draft" && <><li>{team.score} pt</li><li>{clock(team.remainingSec)} resterend</li></>}
                    <li>{team.hints} hints</li>
                    {team.extraSec ? <li>+{clock(team.extraSec)} extra</li> : null}
                    {stuck ? <li>Extra hint mogelijk</li> : null}
                  </ul>
                </span>
                {board.session.status==="draft" ? <Qr value={`${base}/play/${team.code}`} /> : <><span className="gcc-team-time"><small>Resterend</small><strong className="mono">{clock(team.remainingSec)}</strong><small>{team.score} pt</small></span><span className="gcc-live-printqr"><Qr value={`${base}/play/${team.code}`} /></span></>}
              </button>
            );
          })}
        </div>
        <aside className="gcc-panel gcc-detail">
          {board.teams.length > 1 && (
            <div className="gcc-row">
              {board.teams.map((team) => (
                <button key={team.id} className={`gcc-btn${focus?.id === team.id ? " primary" : ""}`} type="button" onClick={() => onSelect(team.id)}>{team.name}</button>
              ))}
            </div>
          )}
          {focus ? (
            <fieldset disabled={blocked} className="gcc-detail-actions">
              <h2>{focus.name}</h2>
              {focus.support?.request && <div className="gcc-alert" role="status"><strong>{focus.support.request.acknowledgedAt===null?"Team vraagt hulp":"Hulpvraag gezien"}</strong><p>{focus.support.label} · {clockTime(focus.support.request.requestedAt)}</p>{focus.support.request.acknowledgedAt===null && <button className="gcc-btn primary" type="button" onClick={()=>onControl("support-ack",{teamId:focus.id,task:focus.support!.task,supportId:focus.support!.request!.id})}>Markeer als gezien</button>}</div>}
              <TeamNameEditor team={focus} onSave={(name) => onControl("rename", { teamId: focus.id, name })} />
              <div className="gcc-statgrid">
                <div><small>Status</small><strong>{teamTone(board.session.status, focus).label}</strong></div>
                <div><small>Verbinding</small><strong className={`gcc-link ${focus.presence}`}>{presenceLabel(focus.presence)}</strong></div>
                <div><small>Laatste verbinding</small><strong>{clockTime(focus.lastSeenAt)}</strong></div>
                <div><small>Laatste activiteit</small><strong>{clockTime(focus.lastProgressAt)}{attentionReason(board.session.status,focus)==="thinking" ? " · 2+ min zonder voortgang" : ""}</strong></div>
                <div><small>Missie</small><strong>{focus.chapter}</strong></div>
                <div><small>Huidig scherm</small><strong>{focus.currentPuzzle ?? "Geen open opdracht"}</strong></div>
                <div><small>Opgelost</small><strong>{focus.solved}/{focus.total}</strong></div>
                <div><small>Score</small><strong>{focus.score} pt · plek {focus.rank}</strong></div>
                <div><small>Hints</small><strong>{focus.hints} · instructeur {focus.instructorHints}</strong></div>
                <div><small>Hintstraf</small><strong>{focus.penaltySec}s</strong></div>
                <div><small>Resterend</small><strong className="mono">{clock(focus.remainingSec)}</strong></div>
                <div><small>Extra tijd</small><strong className="mono">{focus.extraSec ? clock(focus.extraSec) : "00:00"}</strong></div>
                <div><small>Code</small><strong className="mono">{focus.code}</strong></div>
              </div>
              <div className="gcc-row">
                {board.session.status!=="ended" && focus.status!=="completed" && focus.status!=="failed" && <>
                  <button className="gcc-btn" type="button" onClick={() => { onTimeTeam(focus.id); onTimeOpen("add"); }}>+ Tijd voor dit team</button>
                  <button className="gcc-btn" type="button" onClick={() => { onTimeTeam(focus.id); onTimeOpen("cut"); }}>− Tijd</button>
                </>}
                <CopyButton value={`${base}/play/${focus.code}`} label="Link kopiëren" />
                <CopyButton value={focus.code} label="Code kopiëren" />
                <button className="gcc-btn" type="button" onClick={() => window.print()}>QR printen</button>
              </div>
              {board.session.status!=="ended" && <HintGift key={focus.id} team={focus} onControl={onControl} />}
            </fieldset>
          ) : <p>Kies een team. De gegevens en het hintveld verschijnen hier.</p>}
          <h3>Logboek</h3>
          {board.timeLog.length === 0 ? <p className="gcc-note">Nog geen tijdswijziging.</p> : board.timeLog.map((row) => (
            <p key={row.id}>{new Date(row.createdAt).toLocaleString("nl-NL", { dateStyle: "short", timeStyle: "medium" })} · {row.actor} · {row.targets} · {row.seconds > 0 ? "+" : ""}{row.seconds / 60} min{row.reason ? ` · ${row.reason}` : ""}</p>
          ))}
        </aside>
      </div>
    </>
  );
}

function SessionFacts({ session, onSave }: { session: Session; onSave: (fields: Record<string, unknown>) => void }) {
  const [open, setOpen] = useState(false);
  const when = sessionWhen(session);
  return (
    <section className="gcc-panel gcc-noprint">
      <div className="gcc-row" style={{ justifyContent: "space-between" }}>
        <h2>Sessiegegevens</h2>
        <button className="gcc-btn" type="button" onClick={() => setOpen((value) => !value)}>{open ? "Sluiten" : "Aanpassen"}</button>
      </div>
      <ul className="gcc-facts">
        <li>{session.name}</li>
        <li>{session.clientName.trim() ? session.clientName : "Bedrijfsnaam leeg"}</li>
        <li>{when.kind} {when.text}</li>
        <li>{modeLabel(session.mode)}</li>
        <li>{sectorLabel(session.sector)}</li>
        <li>{Math.round(session.durationSec / 60)} min</li>
        <li>Hintstraf {session.hintPenalty ? `${session.hintPenaltySec}s` : "uit"}</li>
      </ul>
      {open && <SessionEditor key={`${session.id}-${session.clientName}-${session.name}-${session.mode}-${session.sector}-${session.durationSec}`} session={session} onSave={onSave} />}
    </section>
  );
}

function SessionEditor({ session, onSave }: { session: Session; onSave: (fields: Record<string, unknown>) => void }) {
  const [title, setTitle] = useState(session.name);
  const [company, setCompany] = useState(session.clientName ?? "");
  const [date, setDate] = useState(session.eventDate ?? "");
  const [playMode, setPlayMode] = useState<GameMode>(session.mode);
  const [playSector, setPlaySector] = useState<Sector>(session.sector);
  const [minutes, setMinutes] = useState(Math.round(session.durationSec / 60));
  const [penaltyOnLocal, setPenaltyOnLocal] = useState(session.hintPenalty);
  const [penalty, setPenalty] = useState(session.hintPenaltySec);
  return (
    <section className="gcc-edit gcc-noprint">
      <h3>Gegevens aanpassen</h3>
      <label>Evenement<input aria-label="Evenementnaam" value={title} onChange={(event) => setTitle(event.target.value)} /></label>
      <label>Bedrijfsnaam<input aria-label="Bedrijfsnaam" value={company} onChange={(event) => setCompany(event.target.value)} placeholder="Bijvoorbeeld Gemeente Havenstad" /></label>
      <label>Datum<input aria-label="Datum" type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
      <SessionModePicker mode={playMode} onChange={(next) => { setPlayMode(next); if (next === "eenvoudig") setPenaltyOnLocal(false); }} />
      <div className="gcc-row">
        {SECTORS.map((item) => (
          <button key={item.id} className={`gcc-btn${playSector === item.id ? " primary" : ""}`} type="button" onClick={() => setPlaySector(item.id)}>{item.label}</button>
        ))}
      </div>
      <div className="gcc-row">
        <label>Speelduur in minuten<input aria-label="Speelduur" type="number" min={10} max={180} value={minutes} onChange={(event) => setMinutes(Number(event.target.value))} /></label>
        <button className="gcc-btn" type="button" disabled={playMode === "eenvoudig"} onClick={() => setPenaltyOnLocal((value) => !value)}>Hintstraffen: {effectiveHintPenalty(playMode, penaltyOnLocal) ? "aan" : "uit"}</button>
        <label>Strafseconden<input aria-label="Strafseconden" type="number" min={0} max={300} disabled={!effectiveHintPenalty(playMode, penaltyOnLocal)} value={penalty} onChange={(event) => setPenalty(Number(event.target.value))} /></label>
      </div>
      <p className="gcc-note">Starttijd, score en voortgang blijven staan. Een andere speelduur verschuift wel de resterende tijd.</p>
      <button className="gcc-btn primary" type="button" onClick={() => onSave({ name: title, client: company, eventDate: date, durationMin: minutes, hintPenalty: effectiveHintPenalty(playMode, penaltyOnLocal), hintPenaltySec: penalty, mode: playMode, sector: playSector })}>Bewaar gegevens</button>
    </section>
  );
}

function TeamDesk({
  blocked, board, base, draft, newTeam, onNewTeam, onAdd, onOpen, onRename, onRemove, onTime,
}: {
  blocked: boolean;
  board: AdminSnapshot | null;
  base: string;
  draft: boolean;
  newTeam: string;
  onNewTeam: (value: string) => void;
  onAdd: () => void;
  onOpen: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onRemove: (team: AdminTeam) => void;
  onTime: (id: string) => void;
}) {
  if (!board) return <section className="gcc-panel"><h1>Teams</h1><p>Open eerst een sessie.</p></section>;
  return (
    <>
      <header className="gcc-top"><div><p className="gcc-kicker">{board.session.name}</p><h1>Teams</h1></div></header>
      {draft && (
        <form className="gcc-row" onSubmit={(event) => { event.preventDefault(); onAdd(); }}>
          <input value={newTeam} onChange={(event) => onNewTeam(event.target.value)} placeholder="Nieuw team" aria-label="Nieuw team" />
          <button className="gcc-btn primary" type="submit" disabled={blocked || !newTeam.trim()}>Team toevoegen</button>
        </form>
      )}
      <div className="gcc-grid">
        {board.teams.map((team) => {
          const state = teamTone(board.session.status, team);
          return (
            <article key={team.id} className="gcc-panel gcc-print">
              <h2>{team.name}</h2>
              <p className="mono">{team.code}</p>
              <p><span className={`gcc-pill ${state.tone}`}><i />{state.label}</span> {state.link}</p>
              <p>{team.solved}/{team.total} · {team.score} pt · {clock(team.remainingSec)}</p>
              <Qr value={`${base}/play/${team.code}`} />
              <div className="gcc-row">
                <button className="gcc-btn" type="button" onClick={() => {
                  const next = window.prompt("Nieuwe teamnaam", team.name);
                  if (next && next.trim()) onRename(team.id, next.trim());
                }}>Naam wijzigen</button>
                <CopyButton value={team.code} label="Code kopiëren" />
                <button className="gcc-btn" type="button" onClick={() => window.print()}>QR printen</button>
                <button className="gcc-btn" type="button" onClick={() => onOpen(team.id)}>Details</button>
                {board.session.status!=="ended" && team.status!=="completed" && team.status!=="failed" && <button className="gcc-btn" type="button" disabled={blocked} onClick={() => onTime(team.id)}>Tijd aanpassen</button>}
                {draft && <button className="gcc-btn bad" type="button" disabled={blocked} onClick={() => onRemove(team)}>Verwijderen</button>}
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
