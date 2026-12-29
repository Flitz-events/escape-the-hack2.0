"use client";

import { useEffect, useState, type ReactNode } from "react";
import { PHISH_AFTER_MS, phishDue, phishReady, officeProgress } from "@/lib/game/office";
import { Briefing } from "./Briefing";
import { IntranetBody, type IntranetPage, type Suspicion } from "./Intranet";
import { type OsAppId } from "./office/Center";
import { OfficeSuite } from "./office/Suite";
import "./investigation-assist.css";

const APPS = ["home", "center", "outlook", "crm", "leveranciers", "downloads", "agenda", "nieuws", "dossier", "social", "chat", "projecten", "contacten", "notities", "helpdesk", "security", "instellingen"] as const;
type AppId = (typeof APPS)[number];

const LEGACY: Record<string, AppId> = {
  Post: "outlook",
  Agenda: "agenda",
  Documenten: "downloads",
  Mensen: "crm",
  Leveranciers: "leveranciers",
  Nieuws: "nieuws",
  Dossier: "dossier",
};

function asApp(value: unknown): AppId {
  if (typeof value === "string" && (APPS as readonly string[]).includes(value)) return value as AppId;
  if (typeof value === "string" && LEGACY[value]) return LEGACY[value];
  return "home";
}

function readOffice(teamCode: string) {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(`eth-office-${teamCode}`);
    return raw ? JSON.parse(raw) as { desk?: string; mailOpen?: boolean; briefed?: boolean; seen?: string[]; dossier?: string[]; marks?: Record<string, Suspicion>; noticed?: boolean; readMail?: string[]; startedAt?: number } : null;
  } catch {
    return null;
  }
}

const LABELS: Record<Exclude<AppId, "home">, string> = {
  center: "App Center",
  outlook: "Mail",
  crm: "Medewerkers",
  leveranciers: "Leveranciers",
  downloads: "Documenten",
  agenda: "Agenda",
  nieuws: "Nieuws",
  dossier: "Onderzoeksdossier",
  social: "Nexora Social",
  chat: "Nexora Chat",
  projecten: "Projecten",
  contacten: "Contacten",
  notities: "Notities",
  helpdesk: "IT Helpdesk",
  security: "Security",
  instellingen: "Instellingen",
};

const INTRANET = new Set<AppId>(["outlook", "crm", "leveranciers", "downloads", "agenda", "nieuws", "dossier"]);

const officeApps = [
  { id: "outlook", label: "Mail", icon: "M3 5h18v14H3z M3 6l9 7 9-7" },
  { id: "agenda", label: "Agenda", icon: "M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16 M8 14h2 M14 14h2 M8 17h2" },
  { id: "downloads", label: "Documenten", icon: "M3 7h8l2 2h8v11H3z M5 7V4h10l4 4" },
  { id: "crm", label: "Medewerkers", icon: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M2 20v-2a6 6 0 0 1 12 0v2z M16 5a3 3 0 0 1 0 6 M16 14a5 5 0 0 1 6 5v1h-5" },
  { id: "leveranciers", label: "Leveranciers", icon: "M3 9l2-5h14l2 5 M3 9h18v3a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z M5 15v6h14v-6 M10 21v-5h4v5" },
  { id: "nieuws", label: "Nieuws", icon: "M3 4h15v16H3z M18 8h3v10l-3 2 M6 7h4v4H6z M12 7h3 M12 10h3 M6 14h9 M6 17h9" },
  { id: "dossier", label: "Onderzoeksdossier", icon: "M3 5h7l3 3h7v4 M3 5v15h10 M17 19a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M20 18l3 3" },
] as const;

function pageFor(app: Exclude<AppId, "home">): IntranetPage {
  if (app === "outlook") return "Mail";
  if (app === "crm" || app === "leveranciers") return "CRM";
  if (app === "downloads") return "Documenten";
  if (app === "agenda") return "Agenda";
  if (app === "nieuws") return "Nieuws";
  return "Dossier";
}

export function OfficeDesk({
  teamCode,
  busy,
  audio,
  onToggleAudio,
  onBreach,
  onDeskReady,
}: {
  teamCode: string;
  busy: boolean;
  audio: boolean;
  onToggleAudio: () => void;
  onBreach: (reported: boolean) => void;
  onDeskReady?: (ready: boolean) => void;
}) {
  const [app, setApp] = useState<AppId>("home");
  const [mailOpen, setMailOpen] = useState(false);
  const [briefed, setBriefed] = useState(false);
  const [reading, setReading] = useState<string | null>(null);
  const [seen, setSeen] = useState<string[]>([]);
  const [dossier, setDossier] = useState<string[]>([]);
  const [marks, setMarks] = useState<Record<string, Suspicion>>({});
  const [readMail, setReadMail] = useState<string[]>([]);
  const [noticed, setNoticed] = useState(false);
  const [focus, setFocus] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [forced, setForced] = useState(false);
  const ready = phishReady(seen) || forced;

  useEffect(() => {
    const saved = readOffice(teamCode);
    if (saved?.desk) setApp(asApp(saved.desk));
    const read = [...(saved?.readMail ?? [])];
    if (saved?.mailOpen) {
      setMailOpen(true);
      setReading("phish");
      if (!read.includes("phish")) read.push("phish");
    }
    setReadMail(read);
    if (saved?.seen) setSeen(saved.seen);
    if (saved?.dossier) setDossier(saved.dossier);
    if (saved?.marks) setMarks(saved.marks);
    if (saved?.noticed) setNoticed(true);
    if (saved?.briefed) setBriefed(true);
    if (typeof saved?.startedAt === "number") setStartedAt(saved.startedAt);
    setRestored(true);
  }, [teamCode]);

  useEffect(() => {
    if (!restored) return;
    try{localStorage.setItem(`eth-office-${teamCode}`, JSON.stringify({ desk: app, mailOpen, briefed, seen, dossier, marks, noticed, readMail, startedAt }));}catch{/* optional device cache */}
  }, [restored, teamCode, app, mailOpen, briefed, seen, dossier, marks, noticed, readMail, startedAt]);

  useEffect(() => {
    if (!restored || !briefed) return;
    if (startedAt === null) {
      setStartedAt(Date.now());
      return;
    }
    const left = PHISH_AFTER_MS - (Date.now() - startedAt);
    if (phishDue(startedAt, Date.now())) {
      setForced(true);
      return;
    }
    const timer = window.setTimeout(() => setForced(true), left);
    return () => window.clearTimeout(timer);
  }, [restored, briefed, startedAt]);

  useEffect(() => {
    if (!restored || !ready || noticed) return;
    setNoticed(true);
  }, [restored, ready, noticed]);

  useEffect(() => {
    onDeskReady?.(restored && briefed);
    return () => onDeskReady?.(false);
  }, [restored, briefed, onDeskReady]);

  if (!restored) return null;
  if (!briefed) {
    return (
      <Briefing
        audio={audio}
        onToggleAudio={onToggleAudio}
        onStart={() => { setBriefed(true); setApp("home"); setStartedAt((current) => current ?? Date.now()); }}
      />
    );
  }

  const unread = ready && !mailOpen;
  const mailCue = ready && !readMail.includes("phish");
  function see(id: string) {
    setSeen((current) => current.includes(id) ? current : [...current, id]);
  }
  function pin(id: string) {
    setDossier((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
    setMarks((current) => {
      if (!current[id]) return current;
      const next = { ...current };
      delete next[id];
      return next;
    });
  }
  function mark(id: string, verdict: Suspicion) {
    setDossier((current) => current.includes(id) ? current : [...current, id]);
    setMarks((current) => ({ ...current, [id]: verdict }));
  }
  function openApp(id: AppId, piece?: string | null) {
    setApp(id);
    setFocus(piece ?? null);
    if (id === "outlook" && piece) {
      setReading(piece);
      setReadMail(current=>current.includes(piece)?current:[...current,piece]);
      if (piece === "astra") see("astra");
      if (piece === "phish") setMailOpen(true);
    }
  }
  function openPiece(id: string) {
    if (id.startsWith("doc-")) return openApp("downloads", id);
    if (id.startsWith("vendor-")) return openApp("leveranciers", id);
    if (id.startsWith("p-")) return openApp("crm", id);
    if (id.startsWith("news-")) return openApp("nieuws", id);
    if (id.startsWith("ag-") || id === "agenda-event") return openApp("agenda", id);
    if (id.startsWith("social-")) return openApp("social", id);
    if (id.startsWith("chat-")) return openApp("chat", id);
    if (id.startsWith("hd-")) return openApp("helpdesk", id);
    if (id.startsWith("task-")) return openApp("projecten", id);
    if (id.startsWith("note-")) return openApp("notities", id);
    openApp("outlook", id);
  }
  function openPerson(name: string) {
    const ids: Record<string, string> = {
      "Mara de Vries": "p-mara",
      "J. Vale": "p-vale",
      "L. Crowe": "p-crowe",
      "M. Okonkwo": "p-okon",
      "S. Adler": "p-adler",
      "T. Berg": "p-berg",
      "Helix Events": "vendor-helix",
    };
    const id = ids[name];
    if (id) openPiece(id);
  }

  const investigation = {
    ready,
    busy,
    openMail: reading,
    dossier,
    marks,
    readMail,
    onOpenMail: (id: string | null) => {
      setReading(id);
      if (id) setReadMail((current) => current.includes(id) ? current : [...current, id]);
      if (id === "phish") setMailOpen(true);
    },
    onSeen: see,
    onPin: pin,
    onMark: mark,
    onRead: (id: string) => setReadMail((current) => current.includes(id) ? current : [...current, id]),
    onBreach,
  };

  const tasks = officeProgress(seen);
  const completedTasks = tasks.filter(task=>task.done).length;
  const nextTask = tasks.find(task=>!task.done);
  const nextApp = ready ? "outlook" : nextTask?.id==="doc-plan" ? "downloads" : nextTask?.id==="vendor-helix" ? "leveranciers" : nextTask?.id==="agenda-event" ? "agenda" : "outlook";
  const nextOffice = ready ? "Beoordeel de nieuwe e-mail: controleer afzender en verzoek." : nextTask?.title ?? "Bekijk de onderzochte bronnen.";
  const goNextOffice = () => ready ? openApp("outlook", "phish") : nextTask && openPiece(nextTask.id);
  const officeGuide = (
    <section className="eth-office-guide eth-office-guide-v2" aria-label="NORA kantooronderzoek">
      <span className="eth-nora-avatar" aria-hidden="true">N</span>
      <div><p className="kicker">NORA</p><strong>{nextOffice}</strong>
      <small>{ready ? "Er is een nieuw bericht beschikbaar." : `${Math.min(completedTasks,3)}/3 benodigde bronnen bekeken`}</small></div>
      <button type="button" className="btn eth-office-next" onClick={goNextOffice}>{ready?"Open nieuwe mail":"Open deze bron"}</button>
    </section>
  );
  if(app==="home")return <OfficeHome guide={officeGuide} nextApp={nextApp} mailCue={mailCue} dossierCount={dossier.length} onOpen={openApp}/>;


  return (
    <section className={`brief-app nx-work tb-shell os-shell os-in eth-office-detail has-bar`} aria-label={LABELS[app]}>
      {(
        <header className="tb-bar">
          <button className="tb-back" type="button" onClick={() => openApp("home")}>← Werkomgeving</button>
          <strong>{LABELS[app]}</strong>
          {mailCue && app !== "outlook" && (
            <button className="nx-toast tb-note" type="button" onClick={() => openApp("outlook", "phish")}>
              Nieuw bericht
            </button>
          )}
          {app === "outlook" && unread ? <em className="tb-inline-badge">1</em> : null}
          <div className="brief-user"><b>MV</b><span>Mara de Vries<small>Extern team</small></span></div>
        </header>
      )}
      {officeGuide}
      <div className="brief-stage">
        <section className="nx-panel">
          {INTRANET.has(app) ? (
            <IntranetBody key={app} page={pageFor(app)} crmTab={app==="leveranciers"?"Leveranciers":"Medewerkers"} investigation={investigation} onJump={(target) => openApp(target)} focusId={focus} onOpenSource={openPiece} />
          ) : (
            <OfficeSuite
              app={app as OsAppId | "center"}
              investigation={investigation}
              focusId={focus}
              audio={audio}
              teamCode={teamCode}
              onToggleAudio={onToggleAudio}
              onOpen={(id: OsAppId) => openApp(id)}
              onOpenDoc={(id) => openPiece(id)}
              onPerson={openPerson}
            />
          )}
        </section>
      </div>

    </section>
  );
}

export function OfficeHome({guide,nextApp,mailCue,dossierCount,onOpen}:{guide:ReactNode;nextApp:string;mailCue:boolean;dossierCount:number;onOpen:(app:AppId)=>void}){
  return (
    <section className="eth-office-home" aria-label="Nexora werkomgeving">
        <header className="eth-office-heading"><div><h1>Werkomgeving</h1><p>Open een applicatie om het informatielek te onderzoeken.</p></div><div className="eth-office-profile"><span>MV</span><strong>Mara de Vries</strong></div></header>
        {guide}
        <nav className="eth-office-grid" aria-label="Zeven applicaties">
          {officeApps.map(item=><button key={item.id} className={`eth-office-tile${item.id===nextApp?" next":""}`} type="button" onClick={()=>onOpen(item.id)} aria-label={item.label+(item.id===nextApp?" · volgende bron":"")}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={item.icon}/></svg>
            <strong>{item.label}</strong>
            {item.id===nextApp&&!mailCue&&<small className="eth-office-next-label">Volgende bron</small>}
            {item.id==="outlook"&&mailCue&&<span className="eth-office-notification">Nieuw bericht</span>}
            {item.id==="dossier"&&dossierCount>0&&<small>{dossierCount} bewaard</small>}
          </button>)}
        </nav>
        <p className="eth-office-online"><span aria-hidden="true"/> Verbonden met Nexora</p>
      </section>
  );
}
