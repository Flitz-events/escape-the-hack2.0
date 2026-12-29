"use client";

import { TeamDraftProvider } from "./TeamDraft";
import { useCallback, useEffect, useRef, useState } from "react";
import { emptyAwareness, gradeDecision, includesTraining, pendingStoryDecision, prologueComplete, pulseComplete, trainingReport } from "@/lib/game/awareness";
import { chapters, puzzleCues } from "@/lib/game/content";
import { asSector, sectorLine } from "@/lib/game/sector";
import { SectorProvider } from "./SectorSkin";
import { dossier, emptyStory, failLines, missionTitle, nextBeat, noraNote, speech, winLines } from "@/lib/game/story";
import { savedOfficePieces } from "./Intranet";
import type { PlaySnapshot } from "@/lib/types";
import { playAlert, playClick, playFinale, playMessage, playOk, setSound, soundOn, unlockSound } from "./audio";
import { setMusic, stopMusic, stopSceneVoice } from "./mix";
import { stopNarration } from "./narrate";
import { MissionSting } from "./MissionSting";
import { TeamFeedback } from "./TeamFeedback";
import { PulseBoard } from "./Pulse";
import { GameToolbar } from "./GameToolbar";
import { SoundCheck } from "./SoundCheck";
import { PlayerSettings } from "./PlayerSettings";
import { readingSize, type ReadingSize } from "@/lib/game/player-ui";
import { DecisionCard, DecisionHold, EvalBoard } from "./AwarenessBeats";
import { KadeTransmission, NoraStrip } from "./Kade";
import { OfficeDesk } from "./OfficeDesk";
import { OriginPrologue } from "./Origin";
import { AttackCine } from "./AttackCine";
import { PuzzleStage } from "./puzzles";
import { BackupBoard, SocialBoard } from "./StoryBoards";
import { FinaleAlerts, ShutdownDesk } from "./Shutdown";
import { PlayerResults } from "../results/ResultsApp";
import { Pwa } from "../Pwa";
import { investigationCue } from "@/lib/game/investigation-guide";
import { InvestigationAssist } from "./InvestigationAssist";
import { SupportCall } from "./SupportCall";
import { TaskCoach } from "./TaskCoach";
import { EvidenceReader } from "./EvidenceReader";
import { TaskFeedback } from "./TaskFeedback";
import { IncidentCasebook, RestoreCine } from "./IncidentNarrative";
import { confirmedTaskAdvance } from "@/lib/game/experience";
import { caseChapters, caseProgress } from "@/lib/game/narrative";
import { countRejection, taskLearning } from "@/lib/game/task-coach";
import { createTransportGate, readQueuedActions, enqueueAction, transientStatus, retryWaitMs, submissionKey, confirmedBySnapshot, belongsToSession, currentSnapshot, isWritePath, type QueuedAction } from "@/lib/game/client-transport";
import "./lobby.css";
import "./player-ui.css";

function clock(total: number) {
  const safe = Math.max(0, total);
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
}

export function PlayApp({ code }: { code: string }) {
  const [snap, setSnap] = useState<PlaySnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [rejection,setRejection] = useState<{key:string;count:number;text:string}|null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [dossierView,setDossierView] = useState<"story"|"files">("story");
  const [evalOpen, setEvalOpen] = useState(false);
  const [writing, setBusy] = useState(false);
  const [pendingCount,setPendingCount]=useState(0);
  const busy=writing||pendingCount>0;
  const [fileId, setFileId] = useState<string | null>(null);
  const [mode, setMode] = useState<"puzzle" | "file">("puzzle");
  const [rail, setRail] = useState<"mission" | "evidence" | null>(null);
  const [audio, setAudio] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [supportOnly, setSupportOnly] = useState(false);
  const [reading, setReading] = useState<ReadingSize>("normal");
  const [officeReady, setOfficeReady] = useState(false);
  const [cine, setCine] = useState(false);
  const [cineResume, setCineResume] = useState(false);
  const [alertsSeen, setAlertsSeen] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [feedback, setFeedback] = useState<{ id: string; text: string } | null>(null);
  const [originTick, setOriginTick] = useState(0);
  const [sting, setSting] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [dismissedHints, setDismissedHints] = useState<string[]>([]);
  const [assistKey,setAssistKey] = useState<string|null>(null);
  const [rescueAsk, setRescueAsk] = useState(false);
  const [inboxReady, setInboxReady] = useState(false);
  const synced = useRef(Date.now());
  const seenEvent = useRef("");
  const playedEnd = useRef(false);
  const solvedSeen = useRef<number | null>(null);
  const starting = useRef(false);
  const originSync = useRef(false);
  const originWrites = useRef<Promise<unknown>>(Promise.resolve());
  const pulling = useRef(false);
  const sending=useRef(false);
  const transport=useRef(createTransportGate());
  const snapshotRef=useRef<PlaySnapshot|null>(null);
  const pendingRef=useRef<QueuedAction[]>([]);
  const retryAt=useRef(0);

  const saveQueue=useCallback((items:QueuedAction[])=>{
    pendingRef.current=items;
    setPendingCount(items.length);
    try {
      if(items.length)localStorage.setItem(`eth-queue-${code}`,JSON.stringify(items));
      else localStorage.removeItem(`eth-queue-${code}`);
    } catch { /* The in-memory queue is still available while this screen is open. */ }
  },[code]);

  async function request(url:string,init?:RequestInit){
    const controller=new AbortController();
    const timer=window.setTimeout(()=>controller.abort(),10000);
    try {
      const response=await fetch(url,{...init,signal:controller.signal});
      let data:any=null;
      try{data=await response.json();}catch{if(response.ok)throw new Error("Onvolledige serverreactie");}
      return {response,data};
    }finally{window.clearTimeout(timer);}
  }

  const apply = useCallback((next: PlaySnapshot) => {
    if(!currentSnapshot(snapshotRef.current,next))return;
    snapshotRef.current=next;
    setSnap(next);
    synced.current=Date.now();
    try {
      localStorage.setItem(`eth-snap-${code}`, JSON.stringify(next));
      localStorage.setItem(`eth-snap-received-${code}`,String(synced.current));
    } catch { /* cached progress is optional */ }
    setOffline(false);
    setError(null);
  }, [code]);

  const pull = useCallback(async () => {
    if(pulling.current||sending.current||Date.now()<retryAt.current)return;
    pulling.current=true;
    try {
      await transport.current.run(async()=>{
        const {response,data}=await request(`/api/play/${code}`,{cache:"no-store"});
        if (!response.ok) {
          if (transientStatus(response.status)) {
            retryAt.current=Date.now()+retryWaitMs(response.headers.get("Retry-After"));
            setOffline(true);return;
          }
          if(response.status===404){snapshotRef.current=null;setSnap(null);setOffline(false);try{localStorage.removeItem(`eth-snap-${code}`);}catch{}}
          setError(data?.error ?? "Code niet herkend.");return;
        }
        if(!data?.ok)throw new Error("Geen geldige spelstand");
        apply(data);
        let latest=snapshotRef.current!;
        while(pendingRef.current.length){
          const item=pendingRef.current[0];
          if(!belongsToSession(item,latest)){
            saveQueue(pendingRef.current.slice(1));
            setNote("Een oudere invoer hoort niet bij deze sessie en is niet opnieuw verstuurd.");
            continue;
          }
          // An already recorded action (e.g. response lost after saving) needs no replay.
          const already=confirmedBySnapshot(item,latest);
          if(!already&&latest.session.status==="paused")break;
          if(!already){
            const result=await request(`/api/play/${code}/${item.path}`,{
              method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(item.body),
            });
            if(transientStatus(result.response.status)){
              retryAt.current=Date.now()+retryWaitMs(result.response.headers.get("Retry-After"));
              setOffline(true);break;
            }
            const received=result.data?.snapshot??(result.data?.team?result.data:null);
            if(received){apply(received);latest=snapshotRef.current!;}
            if(!result.response.ok){
              if(latest.session.status==="paused")break;
              setNote(result.data?.error??"De server heeft jullie invoer niet bevestigd. Controleer de huidige opdracht.");
              const key=submissionKey(item.path,item.body);
              if(key&&(result.response.status===422||(item.path==="story"&&result.response.status===400&&latest.session.status==="live"))){
                setRejection(prev=>({...countRejection(prev,key),text:result.data?.error??"Bekijk de opdracht en probeer het opnieuw."}));
              }
              saveQueue(pendingRef.current.slice(1));continue;
            }
            if(!received)throw new Error("Onvolledige serverreactie");
            if(typeof result.data?.feedback==="string"){
              const body=item.body as {id?:string};
              if(body?.id)setFeedback({id:body.id,text:result.data.feedback});
            }
          }
          let rest=pendingRef.current.slice(1);
          // The team explicitly clicked Onderzoek starten. Finish the already-viewed incident
          // when its breach request was saved while the device had no connection.
          if(item.path==="breach"&&latest.phase==="crisis"){
            // Preserve any other queued actions behind the incident.
            if(!latest.story.scenes.includes("incident"))rest=[{path:"story",body:{scene:"incident"},sessionId:latest.session.id},...pendingRef.current.slice(1).filter(action=>!(action.path==="story"&&(action.body as {scene?:string})?.scene==="incident"))];
            try{sessionStorage.removeItem(`eth-hack-${code}`);sessionStorage.removeItem(`eth-cine-${code}`);}catch{}
            setCine(false);setCineResume(false);starting.current=false;
          }
          saveQueue(rest);
          const confirmedKey=submissionKey(item.path,item.body);
          if(confirmedKey)setRejection(prev=>prev?.key===confirmedKey?null:prev);
          setNote("Verbinding hersteld · invoer bevestigd door de spelserver.");
        }
      });
    } catch {
      setOffline(true);
      retryAt.current=Date.now()+2500;
    } finally { pulling.current=false; }
  }, [apply, code,saveQueue]);

  useEffect(() => {
    try{
      saveQueue(readQueuedActions(localStorage.getItem(`eth-queue-${code}`),code));
      const cached=localStorage.getItem(`eth-snap-${code}`);
      if(cached){
        const parsed=JSON.parse(cached) as PlaySnapshot;
        if(parsed.story&&parsed.awareness&&parsed.session&&Array.isArray(parsed.puzzles)){
          snapshotRef.current=parsed;setSnap(parsed);setOffline(true);
          const received=Number(localStorage.getItem(`eth-snap-received-${code}`));
          synced.current=Number.isFinite(received)&&received>0?Math.min(Date.now(),received):Date.now();
        }
      }
    }catch{ /* Device cache is optional. */ }
    setAudio(soundOn());
    try { setReading(readingSize(localStorage.getItem("eth-reading-size"))); } catch { /* device setting is optional */ }
    try{setAlertsSeen(sessionStorage.getItem(`eth-m6-alerts-${code}`) === "1");}catch{}
    try {
      const stored = JSON.parse(localStorage.getItem(`eth-inbox-${code}`) || "[]") as string[];
      if (Array.isArray(stored)) setDismissedHints(stored.filter((item) => typeof item === "string"));
    } catch { /* oude lijst negeren */ }
    setInboxReady(true);
    void pull();
    const poll = window.setInterval(() => void pull(), 2500);
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    const reconnect=()=>void pull();
    const visible=()=>{if(document.visibilityState==="visible")reconnect();};
    window.addEventListener("online",reconnect);document.addEventListener("visibilitychange",visible);
    return () => {
      window.removeEventListener("online",reconnect);document.removeEventListener("visibilitychange",visible);
      window.clearInterval(poll);
      window.clearInterval(tick);
    };
  }, [code, pull,saveQueue]);

  useEffect(() => {
    if (cine) sessionStorage.setItem(`eth-cine-${code}`, "1");
  }, [cine, code]);

  useEffect(() => {
    if (!snap?.finished) return;
    if (new URLSearchParams(window.location.search).get("voorbeeld") === "1") {
      setReportOpen(true);
      setEvalOpen(true);
      return;
    }
    try { if (sessionStorage.getItem(`eth-epilogue:${snap.session.id}:${code}`) === "1") setReportOpen(true); } catch { /* optional presentation preference */ }
  }, [snap?.finished, snap?.session.id, code]);

  useEffect(() => {
    if (!snap || originSync.current) return;
    if (!includesTraining(snap.session.mode ?? "escape") || prologueComplete(snap.awareness ?? emptyAwareness())) return;
    const local = sessionStorage.getItem(`eth-origin-${code}`);
    if (local !== "hours" && local !== "skip") return;
    originSync.current = true;
    void send("origin", { scene: local === "skip" ? "skip" : "hours" });
  }, [snap, code]);

  useEffect(() => {
    if (!snap) return;
    if (snap.phase === "office" && sessionStorage.getItem(`eth-cine-${code}`) === "1") {
      setCineResume(true);
      setCine(true);
    }
    if (snap.phase !== "crisis") return;
    if (solvedSeen.current === null) {
      solvedSeen.current = snap.progress.solved;
      return;
    }
    if (snap.progress.solved > solvedSeen.current) {
      const next = snap.puzzles.find((puzzle) => puzzle.available && !puzzle.solved);
      if (next) {
        setMode("puzzle");
      }
      solvedSeen.current = snap.progress.solved;
    }
  }, [snap, code]);

  const event = snap?.events[0];
  const timedEvent = event && ["kade-30","kade-10","five-min"].includes(event.id);
  useEffect(() => {
    if (!event || event.id === seenEvent.current) return;
    seenEvent.current = event.id;
    if (event.tone === "message") playMessage();
    else playAlert();
  }, [event]);

  useEffect(() => {
    const scene = !audio || snap?.session.status === "paused" || cine ? null
      : snap?.finished ? (snap.finished.outcome === "completed" ? "finale" : null)
      : snap?.phase === "crisis" ? "crisis"
      : snap?.phase === "office" ? (officeReady ? "office" : "origin") : null;
    if (!scene) {
      stopMusic();
      return;
    }
    setMusic(scene);
    // Browsers may require a real user gesture before starting media.
    const retry = () => { unlockSound(); setMusic(scene); };
    window.addEventListener("click", retry);
    window.addEventListener("touchend", retry, {passive:true});
    window.addEventListener("keydown", retry);
    return () => {
      window.removeEventListener("click", retry);
      window.removeEventListener("touchend", retry);
      window.removeEventListener("keydown", retry);
      stopMusic();
    };
  }, [audio, snap?.finished?.outcome, snap?.phase, snap?.session.status, officeReady, cine]);

  useEffect(() => {
    if (!snap || snap.phase !== "crisis" || snap.finished) return;
    const currentStory = snap.story ?? emptyStory();
    const solved = snap.puzzles.filter((item) => item.solved).map((item) => item.id);
    const currentBeat = nextBeat(currentStory, solved, snap.team.phishReported);
    if (currentBeat.kind === "transmission" || currentBeat.kind === "discovery") return;
    const id = currentBeat.kind === "social" ? 1 : currentBeat.kind === "backup" ? 4 : currentBeat.kind === "finale" ? 6 : currentBeat.kind === "puzzle" ? (snap.puzzles.find((item) => item.id === currentBeat.puzzleId)?.chapterId ?? snap.chapter.id) : snap.chapter.id;
    const key = `eth-sting-${code}`;
    const prev = sessionStorage.getItem(key);
    if (prev === null) {
      sessionStorage.setItem(key, String(id));
      return;
    }
    if (prev !== String(id)) {
      sessionStorage.setItem(key, String(id));
      setSting(id);
    }
  }, [code, snap]);

  useEffect(() => {
    if (!snap?.finished || playedEnd.current) return;
    playedEnd.current = true;
    playFinale(snap.finished.outcome === "completed");
  }, [snap?.finished]);

  async function send(path: string, body: unknown) {
    if(!isWritePath(path)||sending.current)return false;
    const queued:QueuedAction={path,body,sessionId:snapshotRef.current?.session.id};
    if(pendingRef.current.length){
      if(path==="origin")saveQueue(enqueueAction(pendingRef.current,queued));
      setNote("Jullie eerdere invoer wacht op bevestiging. Laat dit scherm open.");
      return false;
    }
    sending.current=true;
    playClick();
    setBusy(true);
    setNote(null);
    try {
      return await transport.current.run(async()=>{
        const before=snapshotRef.current?.progress.solved??0;
        const beforeStory=snapshotRef.current?.story??emptyStory();
        const actionKey=submissionKey(path,body);
        const queue=()=>{
          saveQueue(enqueueAction(pendingRef.current,queued));
          setOffline(true);
          setNote("Invoer op dit toestel bewaard. Wacht op bevestiging van de server; stuur dit niet opnieuw.");
        };
        try {
          const {response,data}=await request(`/api/play/${code}/${path}`,{
            method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),
          });
          if(transientStatus(response.status)){
            retryAt.current=Date.now()+retryWaitMs(response.headers.get("Retry-After"));queue();return false;
          }
          if (data?.snapshot) apply(data.snapshot);
          else if (data?.team) apply(data as PlaySnapshot);
          if (!response.ok) {
            setNote(data?.error ?? "De keuze is nog niet opgeslagen. Probeer opnieuw.");
            if (actionKey && (response.status === 422 || (path === "story" && response.status === 400 && data?.snapshot?.session?.status === "live"))) setRejection(prev => ({...countRejection(prev,actionKey),text:data?.error ?? "Bekijk de opdracht en probeer het opnieuw."}));
            else { setShaking(true); window.setTimeout(() => setShaking(false), 400); }
            return false;
          }
          if(!data?.snapshot&&!data?.team)throw new Error("Geen geldige spelstand");
          if(actionKey)setRejection(null);
          if(typeof data.feedback==="string"&&data.feedback){
            const id=body&&typeof body==="object"&&"id" in body?String((body as {id:unknown}).id):"";
            if(id)setFeedback({id,text:data.feedback});
          }
          if(path==="rescue"){setNote("Extra hint staat bij de opdracht.");return true;}
          if(["decision","eval","origin","pulse"].includes(path))return true;
          const accepted=data.snapshot??(data.team?data:null);
          const solvedNow=(accepted?.progress?.solved??before)>before;
          const learned=actionKey&&taskLearning[actionKey];
          const advanced=actionKey&&accepted&&confirmedTaskAdvance(actionKey,{solved:before,story:beforeStory},{solved:accepted.progress.solved,story:accepted.story??emptyStory()});
          setNote(advanced&&learned?"Goed gedaan! "+learned:solvedNow?"Goed gedaan! Bewijs vastgelegd.":null);
          if(advanced||solvedNow)playOk();
          return true;
        }catch{retryAt.current=Date.now()+2500;queue();return false;}
      });
    } finally { sending.current=false;setBusy(false); }
  }

  useEffect(() => {
    if (cine || snap?.session.status === "paused" || snap?.finished) setSettingsOpen(false);
  }, [cine, snap?.session.status, snap?.finished]);

  useEffect(() => {
    if (snap?.finished || cine || snap?.session.status === "paused") { setFileId(null); setMode("puzzle"); setRail(null); setAssistKey(null); }
  }, [snap?.finished, cine, snap?.session.status]);

  useEffect(() => {
    if (!rail) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setRail(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rail]);

  function toggleAudio() {
    const next = !audio;
    setAudio(next);
    setSound(next);
    if (!next) {
      stopNarration();
      stopSceneVoice();
      stopMusic(true);
    } else {
      unlockSound();
      // Start on this actual tap, especially on iPad where effects can lose user activation.
      if (snap?.phase === "office" && !snap.finished && snap.session.status !== "paused" && !cine) {
        setMusic(officeReady ? "office" : "origin");
      }
    }
  }

  function changeReading(size: ReadingSize) {
    setReading(size);
    try { localStorage.setItem("eth-reading-size", size); } catch { /* device setting is optional */ }
  }

  if (error && !snap) {
    return (
      <main className="scroll-page">
        <div className="panel eth-connect-card">
          <h1>Teamcode niet beschikbaar</h1>
          <p>{error}</p>
          <a className="btn btn-primary" href="/">Terug naar startscherm</a>
          <button className="btn" type="button" onClick={()=>void pull()}>Opnieuw controleren</button>
        </div>
      </main>
    );
  }

  if (!snap) {
    return <main className="eth-connect"><section className="panel eth-connect-card">
      <h1>{offline?"Geen verbinding met de spelserver":"Verbinding met Nexora…"}</h1>
      <p role="status">{offline?"Controleer of dit toestel op het evenement-wifi zit. We proberen automatisch opnieuw te verbinden.":"De teamgegevens worden opgehaald."}</p>
      {offline && <button className="btn btn-primary" type="button" onClick={()=>void pull()}>Opnieuw proberen</button>}
      <a className="btn" href="/">Terug naar startscherm</a>
    </section></main>;
  }

  if (snap.phase === "lobby" && snap.team.status === "ready") {
    return <main className="eth-lobby">
      <Pwa />
      <header className="eth-lobby-header"><div><strong>ESCAPE THE HACK 2.0</strong><small>THE BREACH</small></div><span className={offline?"eth-lobby-state offline":"eth-lobby-state"}>{offline?"Verbinding onderbroken":"Verbonden met spelserver"}</span></header>
      <section className="eth-lobby-card" aria-label="Teamlobby">
        <p className="eth-lobby-session">{snap.session.name}{snap.session.clientName?` · ${snap.session.clientName}`:""}</p>
        <h1>{snap.team.name}</h1>
        <p className="eth-lobby-wait" role="status">{offline?"We proberen opnieuw verbinding te maken":"Jullie staan klaar!"}</p>
        <p>Wacht tot de instructeur alle teams start. Het spel opent vanzelf. De spelklok begint pas wanneer het onderzoek na de aanval start.</p>
        <div className="eth-lobby-facts"><div><small>Teamcode</small><strong className="mono">{snap.team.code}</strong></div><div><small>Speelduur</small><strong>{Math.round(snap.session.durationSec/60)} min</strong></div></div>
        <div className="eth-lobby-buttons">
          <SoundCheck audio={audio} onToggle={toggleAudio}/>
          {offline && <button className="btn" type="button" onClick={()=>void pull()}>Verbinding controleren</button>}
        </div>
        <section className="eth-lobby-roles">
          <h2>Verdeel de taken in je team</h2>
          <ul><li><strong>Bedien de tablet</strong><span>Voer de gezamenlijke keuzes uit.</span></li><li><strong>Lees de sporen</strong><span>Bekijk details en lees ze hardop.</span></li><li><strong>Houd overzicht</strong><span>Verbind de informatie en vraag door.</span></li></ul>
          <p>Wissel na iedere missie. Eén persoon mag meerdere taken doen.</p>
        </section>
        <p className="eth-lobby-tip">Speel op een tablet in liggende stand.</p>
      </section>
      <a href="/" className="eth-lobby-back">← Ander team kiezen</a>
    </main>;
  }

  const remaining = snap.session.running ? Math.max(0, snap.session.remainingSec - Math.max(0, Math.floor((now - synced.current) / 1000))) : snap.session.remainingSec;
  const file = snap.files.find((item) => item.id === fileId) ?? null;

  function openFile(id: string) {
    if (fileId === id && mode === "file") {
      setFileId(null);
      setMode("puzzle");
    } else {
      setFileId(id);
      setMode("file");
    }
    setRail(null);
  }

  function closeFile() {
    setFileId(null);
    setMode("puzzle");
  }

  function download() {
    if (!snap) return;
    const lines = [
      `Team: ${snap.team.name}`,
      `Status: ${snap.finished?.title ?? snap.team.status}`,
      `Score: ${snap.team.score}`,
      `Positie: ${snap.team.rank}`,
      `Hints: ${snap.team.hintCount}`,
      `Instructeurhints: ${snap.team.instructorHintCount}`,
      `Opgelost: ${snap.progress.solved}/${snap.progress.total}`,
      `Speeltijd: ${snap.finished ? clock(snap.finished.elapsedSec) : ""}`,
      `Resterend: ${clock(snap.session.remainingSec)}`,
      `Valse mail herkend: ${snap.team.phishReported ? "ja" : "nee"}`,
      ...snap.puzzles.filter((item) => item.solved).map((item) => `Opgelost: ${item.title}`),
      ...story.scenes.map((id) => speech(id, snap.team.phishReported)?.title).filter(Boolean).map((title) => `Moment: ${title}`),
      ...savedOfficePieces(code).map((item) => `Dossier: ${item.title} — ${item.excerpt}`),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${snap.team.name}-resultaat.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function saveTraining() {
    if (!snap?.awareness || !snap.session.mode || snap.session.mode === "escape") return;
    const text = trainingReport({
      team: snap.team.name,
      date: new Date(snap.serverNow).toLocaleDateString("nl-NL"),
      mode: snap.session.mode,
      sector: snap.session.sector,
      chaptersDone: snap.progress.chaptersDone,
      hintCount: snap.team.hintCount + snap.team.instructorHintCount,
      awareness: snap.awareness,
    });
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${snap.team.name}-training.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const savedBreach = typeof window === "undefined" ? null : sessionStorage.getItem(`eth-hack-${code}`);
  const reported = snap.team.phishReported || savedBreach === "report";
  const clockLabel = snap.phase === "office" ? "werkdag" : clock(remaining);
  const story = snap.story ?? emptyStory();
  const awareness = snap.awareness ?? emptyAwareness();
  const gameMode = snap.session.mode ?? "escape";
  const training = includesTraining(gameMode);
  const localOrigin = originTick >= 0 && typeof window !== "undefined" ? sessionStorage.getItem(`eth-origin-${code}`) : null;
  const showOrigin = !snap.finished && training && snap.phase === "office" && !prologueComplete(awareness) && localOrigin !== "hours" && localOrigin !== "skip";
  const showPulseBefore = showOrigin && awareness.prologue.length === 0 && localOrigin !== "skip" && !pulseComplete(awareness.pulse?.before);
  const gate = pendingStoryDecision(gameMode, story.scenes, awareness);
  const held = feedback && (feedback.id === "escalate" || feedback.id === "supplier") && !gate ? feedback : null;
  const priority = awareness.decisions.find((item) => item.id === "priority");
  const priorityText = priority ? gradeDecision("priority", priority.choice)?.explanation ?? "" : "";
  const solvedIds = snap.puzzles.filter((item) => item.solved).map((item) => item.id);
  const beat = nextBeat(story, solvedIds, snap.team.phishReported);
  const spoken = beat.kind === "transmission" || beat.kind === "discovery" ? speech(beat.id, reported) : null;
  const missionId = beat.kind === "social" ? 1 : beat.kind === "backup" ? 4 : beat.kind === "finale" ? 6 : beat.kind === "puzzle" ? (snap.puzzles.find((item) => item.id === beat.puzzleId)?.chapterId ?? snap.chapter.id) : beat.kind === "transmission" || beat.kind === "discovery" ? Number(beat.id.replace(/\D/g, "")) || 1 : snap.chapter.id;
  const missionSteps = snap.puzzles.filter((item) => item.chapterId === missionId);
  const lessons = dossier(story);
  const confirmedCount = caseProgress(story, snap.finished?.outcome ?? null, missionId).filter(item=>item.status==="confirmed").length;
  const finaleStep = beat.kind === "finale" ? beat.step : beat.kind === "puzzle" && beat.puzzleId === "ch6-seals" ? "seals" as const : beat.kind === "puzzle" && beat.puzzleId === "ch6-shutdown" ? "shutdown" as const : null;
  const stagePuzzle = beat.kind === "puzzle" ? snap.puzzles.find((item) => item.id === beat.puzzleId) ?? null : null;
  const missionOne = snap.phase === "crisis" && missionId === 1 && !snap.finished;
  const missionTwo = spoken?.id === "m2" || (snap.phase === "crisis" && missionId === 2 && !snap.finished && !spoken);
  const assist = snap.phase === "crisis" && !snap.finished && !cine && !gate && !held && snap.session.status !== "paused" ? investigationCue(beat,stagePuzzle ?? undefined) : null;

  const helpRequest = snap.support && snap.session.status === "live" ? <SupportCall key={snap.support.task} code={code} status={snap.support} offline={offline} onUpdate={apply}/> : null;

  const currentRejection = assist && rejection?.key === assist.key ? rejection : null;
  const taskMessage = currentRejection && !busy ? asSector(snap.session.sector,currentRejection.text) :
    note && (!rejection || !assist) ? asSector(snap.session.sector,note) : null;

  const guided = Boolean(snap.guide && snap.guide.puzzleId === stagePuzzle?.id);

  function requestHint() {
    if (!stagePuzzle) return;
    if (guided || stagePuzzle.hintLevel >= 3) {
      if (stagePuzzle.coach.length > 0) return;
      setRescueAsk(true);
      return;
    }
    void send("hint", { puzzleId: stagePuzzle.id, level: stagePuzzle.hintLevel + 1 });
  }

  function beginBreach(report: boolean) {
    sessionStorage.setItem(`eth-hack-${code}`, report ? "report" : "open");
    sessionStorage.removeItem(`eth-cine-${code}`);
    setCineResume(false);
    setCine(true);
  }

  async function enterCrisis() {
    if (starting.current||pendingRef.current.length) return;
    starting.current = true;
    const ok = await send("breach", { reported });
    if (!ok) {
      starting.current = false;
      return;
    }
    await send("story", { scene: "incident" });
    sessionStorage.removeItem(`eth-hack-${code}`);
    sessionStorage.removeItem(`eth-cine-${code}`);
    setCine(false);
    setCineResume(false);
  }

  return (
    <SectorProvider sector={snap.session.sector ?? "general"}>
    <TeamDraftProvider key={snap.session.id+":"+code} scope={snap.session.id+":"+code}>
    <main className={`${snap.phase === "office" ? "office-root" : "play-root"}${missionOne ? " m1-shell" : ""}${missionTwo ? " m2-shell" : ""} app-shell`} data-reading={reading}>
      <Pwa />
      <div className="turn">
        <div>
          <p className="kicker">Tablet</p>
          <h1>Draai naar liggend</h1>
        </div>
      </div>
      <GameToolbar
        office={snap.phase === "office"}
        finished={Boolean(snap.finished)}
        team={snap.team.name}
        mission={missionId}
        title={missionTitle(missionId)}
        done={snap.progress.chaptersDone}
        score={snap.team.score}
        clock={clockLabel}
        remaining={remaining}
        rail={rail}
        help={Boolean(assist)}
        hintLevel={stagePuzzle?.hintLevel}
        busy={writing}
        audio={audio}
        connection={pendingCount>0?"pending":offline?"offline":"online"}
        supportPending={Boolean(snap.support?.request)}
        onSupport={helpRequest&&!cine&&!assist?()=>{setRail(null);setAssistKey(null);setSupportOnly(true);setSettingsOpen(true);}:undefined}
        onHelp={() => { if (assist) { setRail(null); setAssistKey(assist.key); } }}
        onRail={next => { closeFile(); setRail(rail === next ? null : next); }}
        onSettings={() => { closeFile(); setRail(null); setAssistKey(null); setSupportOnly(false);setSettingsOpen(true); }}
      />
      {(offline||pendingCount>0) && <div className="eth-player-offline" role="status"><span><strong>{pendingCount>0?"Invoer wacht op bevestiging.":"Verbinding onderbroken."}</strong> {pendingCount>0?"Jullie invoer is op dit toestel bewaard. Wacht tot de server reageert; verstuur niet opnieuw.":"Laat dit scherm open; we verbinden automatisch opnieuw. De weergegeven tijd is indicatief."}</span><button type="button" className="btn" onClick={()=>void pull()}>Verbinding controleren</button></div>}


      {showPulseBefore && (
        <PulseBoard when="before" busy={busy} onSubmit={(answers) => void send("pulse", { when: "before", answers })} />
      )}

      {showOrigin && !showPulseBefore && (
        <OriginPrologue
          code={code}
          seen={awareness.prologue}
          audio={audio}
          onToggleAudio={toggleAudio}
          onSeen={(scene) => { setOriginTick((value) => value + 1); originWrites.current = originWrites.current.then(() => send("origin", { scene })); }}
        />
      )}

      {!snap.finished && snap.phase === "office" && !showOrigin && !showPulseBefore && (
        <OfficeDesk
          teamCode={code}
          busy={busy}
          audio={audio}
          onToggleAudio={toggleAudio}
          onBreach={beginBreach}
          onDeskReady={setOfficeReady}
        />
      )}

      {snap.phase === "crisis" && !snap.finished && !cine && (
        <>
          {assist && sting === null && <TaskCoach key={assist.key} taskKey={assist.key} title={assist.title} action={assist.action} mission={missionId} mode={gameMode}
            counting={snap.session.running && !offline && !busy && sting === null && !rail && mode !== "file" && !settingsOpen && !rescueAsk && assistKey !== assist.key && (!event || Boolean(timedEvent)) && !(snap.inbox ?? []).some(item=>!dismissedHints.includes(item.id))}
            rejections={currentRejection?.count ?? 0} supportPending={Boolean(snap.support?.request)} easySteps={gameMode==="eenvoudig"&&guided?snap.guide?.steps:undefined}
            onOpen={()=>{setRail(null);setAssistKey(assist.key);}} />}
          {taskMessage && sting === null && <TaskFeedback key={taskMessage} message={taskMessage} tone={currentRejection ? "retry" : taskMessage.startsWith("Goed gedaan!") ? "success" : "info"} onDismiss={()=>setNote(null)} onHelp={assist?()=>{setRail(null);setAssistKey(assist.key);}:undefined} />}
          {timedEvent && event && assist && <aside className="ia-clock-notice" role="status"><span><strong>{event.title}:</strong> {event.body}</span><button type="button" className="btn" disabled={busy} onClick={()=>void send("ack",{eventId:event.id})}>Begrepen</button></aside>}
          <section className="desk">
            <aside id="eth-mission-dossier" aria-label="Onderzoeksdossier" className={`panel col rail-left${rail === "mission" ? " open" : ""}`}>
              <div className="eth-rail-heading"><h2>Onderzoeksdossier</h2><button className="btn" type="button" onClick={() => setRail(null)}>Sluiten</button></div>
              <div className="eth-case-tabs" role="group" aria-label="Dossierweergave">
                <button className="btn" type="button" aria-pressed={dossierView==="story"} onClick={()=>setDossierView("story")}>Verhaallijn</button>
                <button className="btn" type="button" aria-pressed={dossierView==="files"} onClick={()=>setDossierView("files")}>Bewijsstukken</button>
              </div>
              {dossierView==="story" ? <IncidentCasebook story={story} mission={missionId} reported={reported} compact/> : <>
              <p className="kicker">{missionTitle(missionId)}</p>
              {snap.session.sector && snap.session.sector !== "general" && <p className="muted">{sectorLine(snap.session.sector)}</p>}
              <p className="muted">Nu: {stagePuzzle ? puzzleCues[stagePuzzle.id]?.text : beat.kind === "finale" ? puzzleCues[beat.step]?.text : beat.kind === "social" ? "Kies vijf openbare sporen. Druk daarna op Dit zijn de vijf sporen." : beat.kind === "backup" ? "Vergelijk de kopieën en kies er één. Druk daarna op Deze back-up terugzetten." : spoken?.title ?? "Volg de opdracht op dit scherm."}</p>
              <div className="list" style={{ marginTop: 10 }}>
                {missionSteps.map((item) => (
                  <div key={item.id} className={`task${item.id === stagePuzzle?.id ? " on" : ""}${item.solved ? " done" : ""}`}>
                    {item.title}
                    <small>{item.solved ? "hersteld" : item.id === stagePuzzle?.id ? "nu" : "volgt"}</small>
                  </div>
                ))}
              </div>
              <p className="kicker" style={{ marginTop: 16 }}>Dossier</p>
              <div className="list">
                {lessons.map((item) => (
                  <div key={item.id} className="token">
                    <strong>{item.title}</strong>
                    <small>{item.learn?.voorkom}</small>
                  </div>
                ))}
                {snap.files.filter((item) => item.chapter === missionId || item.chapter < missionId).map((item) => (
                  <button key={item.id} type="button" className={`task${fileId === item.id && mode === "file" ? " on" : ""}`} onClick={() => openFile(item.id)}>
                    {item.name}
                  </button>
                ))}
              </div>
              </>}
            </aside>
            <section className={`panel stage${shaking ? " shake" : ""}${event?.tone === "glitch" ? " glitch" : ""}`}>
              {sting === null && !spoken && stagePuzzle && stagePuzzle.chapterId > 6 && <NoraStrip text={noraNote(missionId)} />}
              {sting !== null ? (
                <MissionSting
                  mission={sting}
                  title={chapters.find((item) => item.id === sting)?.title ?? missionTitle(sting)}
                  subtitle={asSector(snap.session.sector, caseChapters.find(item=>item.id===sting)?.question ?? "")}
                  audio={audio}
                  onDone={() => setSting(null)}
                />
              ) : gate ? (
                <DecisionCard id={gate} busy={busy} feedback={feedback?.id === gate ? feedback.text : null} onSubmit={(choice) => void send("decision", { id: gate, choice })} />
              ) : held ? (
                <DecisionHold text={held.text} onNext={() => setFeedback(null)} />
              ) : spoken && spoken.id === "m6" && !alertsSeen ? (
                <FinaleAlerts audio={audio} onDone={() => { sessionStorage.setItem(`eth-m6-alerts-${code}`, "1"); setAlertsSeen(true); }} />
              ) : spoken ? (
                <KadeTransmission
                  scene={spoken}
                  busy={busy}
                  audio={audio && snap.session.status !== "paused"}
                  onDone={() => {
                    if (spoken.id === "incident") {
                      setCineResume(true);
                      setCine(true);
                      return;
                    }
                    void send("story", { scene: spoken.id });
                  }}
                />
              ) : beat.kind === "social" ? (
                <SocialBoard busy={busy} onSubmit={(ids) => void send("story", { social: ids })} />
              ) : beat.kind === "backup" ? (
                <BackupBoard busy={busy} onSubmit={(id) => void send("story", { backup: id })} />
              ) : finaleStep ? (
                <div className="fp-stage">
                  <ShutdownDesk
                    step={finaleStep}
                    busy={busy}
                    inventory={snap.inventory}
                    onAccess={(id, clues) => void send("story", { finale: "access", pick: id, clues })}
                    onRevoke={() => void send("story", { finale: "revoke" })}
                    onBackup={(checks) => void send("story", { finale: "backup-check", checks })}
                    onSolve={(payload) => stagePuzzle && void send("solve", { puzzleId: stagePuzzle.id, payload })}
                  />
                </div>
              ) : stagePuzzle && stagePuzzle.chapterId <= 5 ? (
                <div className="fp-stage">
                  <PuzzleStage
                    key={stagePuzzle.id}
                    id={stagePuzzle.id}
                    solved={stagePuzzle.solved}
                    busy={busy}
                    inventory={snap.inventory}
                    simple={gameMode==="eenvoudig"}
                    training={training && stagePuzzle.chapterId === 4}
                    priorityDone={Boolean(priority)}
                    priorityText={priorityText}
                    onPriority={(choice) => void send("decision", { id: "priority", choice })}
                    onOpenFile={openFile}
                    onSolve={(payload) => void send("solve", { puzzleId: stagePuzzle.id, payload })}
                  />
                </div>
              ) : stagePuzzle ? (
                <div className="stack">
                  <div>
                    <p className="kicker">{stagePuzzle.title}</p>
                    <p className="muted">{stagePuzzle.bridge}</p>
                    <p>{stagePuzzle.brief}</p>
                  </div>
                  <PuzzleStage
                    key={stagePuzzle.id}
                    id={stagePuzzle.id}
                    solved={stagePuzzle.solved}
                    busy={busy}
                    inventory={snap.inventory}
                    onOpenFile={openFile}
                    onSolve={(payload) => void send("solve", { puzzleId: stagePuzzle.id, payload })}
                  />
                </div>
              ) : <p>Geen opdracht geselecteerd.</p>}

            </section>
            <aside id="eth-evidence-dossier" aria-label="Bewijs en inventaris" className={`panel col rail-right${rail === "evidence" ? " open" : ""}`}>
              <div className="eth-rail-heading"><h2>Bewijs &amp; inventaris</h2><button className="btn" type="button" onClick={() => setRail(null)}>Sluiten</button></div>
              <p className="kicker">Inventaris</p>
              <div className="stack">
                {snap.inventory.length === 0 && <p className="muted">Nog geen tokens.</p>}
                {snap.inventory.map((token) => <div key={token.id} className="token mono">{token.label}</div>)}
              </div>
              <p className="kicker" style={{ marginTop: 16 }}>Stand</p>
              <div className="stack">
                {snap.leaderboard.map((row) => (
                  <div key={row.name} className="token"><strong>{1 + snap.leaderboard.filter(item=>item.score>row.score).length}. {row.name}</strong><small>{row.score} pt{row.status === "ready" ? "" : ""}</small></div>
                ))}
              </div>
            </aside>
          </section>
        </>
      )}

      {snap.session.status === "paused" && !snap.finished && (
        <div className="pause"><div className="panel"><p className="kicker">Pauze</p><h2>De instructeur heeft de klok stilgezet.</h2></div></div>
      )}

      {cine && !snap.finished && (
        <AttackCine
          reported={reported}
          audio={audio}
          resumed={cineResume}
          live={snap.phase === "office" || spoken?.id === "incident"}
          score={snap.team.score}
          allottedSec={snap.session.durationSec}
          onToggleAudio={toggleAudio}
          onStart={() => void enterCrisis()}
          onClose={() => setCine(false)}
        />
      )}

      {event && !timedEvent && !snap.finished && !cine && snap.session.status !== "paused" && snap.phase === "crisis" && beat.kind !== "transmission" && beat.kind !== "discovery" && (
        <div className={`modal ${event.tone === "glitch" ? "glitch" : ""}`}>
          <div className="panel">
            <p className="kicker">{event.tone === "message" ? "Inkomend" : "Systeem"}</p>
            <h2>{event.title}</h2>
            <p style={{ marginTop: 10 }}>{event.body}</p>
            <button className="btn btn-primary" type="button" style={{ marginTop: 16 }} onClick={() => void send("ack", { eventId: event.id })}>Begrepen</button>
          </div>
        </div>
      )}

      {mode === "file" && file && !cine && !snap.finished && snap.session.status !== "paused" && !settingsOpen && !rescueAsk && !(assist && assistKey === assist.key) && <EvidenceReader key={file.id} file={file} onClose={closeFile}/>}

      {settingsOpen && !cine && !snap.finished && snap.session.status !== "paused" && <PlayerSettings audio={audio} reading={reading} onAudio={toggleAudio} onReading={changeReading} supportOnly={supportOnly} support={supportOnly?helpRequest:undefined} onClose={() => setSettingsOpen(false)} />}

      {assist && assistKey === assist.key && <InvestigationAssist
        cue={{...assist,text:asSector(snap.session.sector,assist.text)}}
        mission={missionId}
        sector={snap.session.sector}
        done={Math.min(snap.progress.chaptersDone,missionId-1)}
        discoveries={lessons.map(item=>({id:item.id,title:item.title,summary:asSector(snap.session.sector,item.learn?.deed ?? "")}))}
        hint={stagePuzzle&&!stagePuzzle.solved?{level:stagePuzzle.hintLevel,lines:stagePuzzle.hints.map(line=>asSector(snap.session.sector,line)),coach:stagePuzzle.coach,penaltySec:snap.session.hintPenalty?snap.session.hintPenaltySec:0,canExtra:(guided || stagePuzzle.hintLevel>=3)&&stagePuzzle.coach.length===0}:null}
        guide={snap.guide?.puzzleId===stagePuzzle?.id?snap.guide:null}
        busy={busy}
        support={snap.support?.task===assist.key?helpRequest:undefined}
        feedback={currentRejection ? asSector(snap.session.sector,currentRejection.text) : null}
        onHint={()=>{if(guided || stagePuzzle?.hintLevel===3)setAssistKey(null);requestHint();}}
        onClose={()=>setAssistKey(null)}
      />}
      {rescueAsk && stagePuzzle && (
        <div className="hint-pop" role="dialog" aria-label="Extra hint" onClick={() => setRescueAsk(false)}>
          <article onClick={(event) => event.stopPropagation()}>
            <p className="kicker">Extra hint</p>
            <h2>{stagePuzzle.title}</h2>
            <p>Deze hint noemt het onderdeel waar je nu aan werkt. Ze kost geen tijd. Het scherm erachter blijft bruikbaar zodra je dit venster sluit.</p>
            <div className="row" style={{ marginTop: 16 }}>
              <button className="btn btn-primary" type="button" onClick={() => { setRescueAsk(false); void send("rescue", { puzzleId: stagePuzzle.id }); }}>Vraag de hint</button>
              <button className="btn" type="button" onClick={() => setRescueAsk(false)}>Annuleren</button>
            </div>
          </article>
        </div>
      )}
      {inboxReady && !(assist && assistKey === assist.key) && <InstructorHint incoming={(snap.inbox ?? []).filter((item) => !dismissedHints.includes(item.id))} onClose={(id) => {
        setDismissedHints((current) => {
          const next = current.includes(id) ? current : [...current, id];
          localStorage.setItem(`eth-inbox-${code}`, JSON.stringify(next));
          return next;
        });
      }} />}
      {evalOpen && snap.finished && <PlayerResults code={code} onClose={() => setEvalOpen(false)} />}

      {snap.finished && !reportOpen && (
        <div className={`ending ${snap.finished.outcome === "completed" ? "win" : "fail"}`}>
          <RestoreCine score={snap.team.score} outcome={snap.finished.outcome} confirmed={confirmedCount}
            training={training && !pulseComplete(awareness.pulse?.after)} onDone={()=>{
              try { sessionStorage.setItem(`eth-epilogue:${snap.session.id}:${code}`,"1"); } catch { /* optional */ }
              setReportOpen(true);
            }} />
        </div>
      )}

      {training && snap.finished && reportOpen && !pulseComplete(awareness.pulse?.after) && (
        <div className="ending">
          <PulseBoard when="after" busy={busy} onSubmit={(answers) => void send("pulse", { when: "after", answers })} />
        </div>
      )}

      {snap.finished && reportOpen && !(training && !pulseComplete(awareness.pulse?.after)) && (
        <div className={`ending ${snap.finished.outcome === "completed" ? "win" : "fail"}`}>
          <div className="panel stack sd-report">
            <p className="kicker mono">{snap.team.name}</p>
            <h2>{snap.finished.outcome === "completed" ? "SYSTEM RESTORED" : "SYSTEM COMPROMISED"}</h2>
            {(snap.finished.outcome === "completed" ? winLines : failLines).map((line) => <p key={line}>{line}</p>)}
            {snap.finished.outcome === "completed" && <div className="sd-map safe" aria-hidden><b>NEX</b><b>EDGE</b><b>AUTH</b><b>VAULT</b><b>LOG</b></div>}
            <div className="grid-2">
              <div className="token"><small>Score</small><strong>{snap.team.score}</strong></div>
              <div className="token"><small>Positie</small><strong>#{snap.team.rank}</strong></div>
              <div className="token"><small>Hints</small><strong>{snap.team.hintCount}</strong>{snap.team.instructorHintCount>0&&<small>+ {snap.team.instructorHintCount} van instructeur</small>}</div>
              <div className="token"><small>Speeltijd</small><strong className="mono">{clock(snap.finished.elapsedSec)}</strong></div>
              <div className="token"><small>Tijd over</small><strong className="mono">{clock(snap.session.remainingSec)}</strong></div>
              <div className="token"><small>Valse mail</small><strong>{snap.team.phishReported ? "herkend" : "niet gemeld"}</strong></div>
            </div>
            <div className="eth-report-actions">
              <button className="btn" type="button" onClick={download}>Resultaat bewaren</button>
              {training && <button className="btn" type="button" onClick={saveTraining}>Trainingsrapport</button>}
              <button className="btn btn-primary" type="button" onClick={() => setEvalOpen(true)}>Bekijk uitgebreide resultaten</button>
              <a className="btn btn-ghost" href={`/results/${snap.team.code}`}>Opnieuw bekijken</a>
            </div>
            <TeamFeedback key={snap.session.id+":"+code} code={code} offline={offline}/>
            {training && gameMode === "nis2" && (
              <EvalBoard
                done={awareness.evals.filter((item) => item.correct).map((item) => item.id)}
                feedback={feedback}
                busy={busy}
                onSubmit={(id, choice) => void send("eval", { id, choice })}
              />
            )}
            <details className="eth-report-detail">
              <summary>Missies · {snap.progress.chaptersDone} van 6 afgerond</summary>
              {[1, 2, 3, 4, 5, 6].map((id) => {
                const items = snap.puzzles.filter((item) => item.chapterId === id);
                const done = items.length > 0 && items.every((item) => item.solved);
                return <div key={id} className="token"><strong>{missionTitle(id)}</strong><small>{done ? "afgerond" : "open"}</small></div>;
              })}
            </details>
            {lessons.length > 0 && (
              <details className="eth-report-detail">
                <summary>Ontdekkingen · {lessons.length}</summary>
                {lessons.map((item) => (
                  <div key={item.id} className="token"><strong>{item.title}</strong><small>{item.learn?.deed}</small></div>
                ))}
              </details>
            )}
            <details className="eth-report-detail" open>
              <summary>Incidentdossier · {confirmedCount} van 6 bevestigd</summary>
              <IncidentCasebook story={story} mission={missionId} reported={reported} outcome={snap.finished.outcome}/>
            </details>
            {training && (
              <div className="token">
                <strong>Missie 6</strong>
                <small>Volg de incidentprocedure, werk samen en controleer of het herstel uit een gecontroleerde back-up komt.</small>
              </div>
            )}

          </div>
        </div>
      )}
    </main>
    </TeamDraftProvider>
    </SectorProvider>
  );
}

function InstructorHint({ incoming, onClose }: { incoming: { id: string; puzzle: string; text: string; source?: "nora" | "instructor" }[]; onClose: (id: string) => void }) {
  const current = incoming[0];
  useEffect(() => {
    if (current) playMessage();
  }, [current?.id]);
  if (!current) return null;
  const label = current.source === "nora" ? "Extra hint van NORA" : current.source === "instructor" ? "Hint van de instructeur" : "Extra hint";
  return (
    <div className="hint-pop" role="dialog" aria-label={label} onClick={() => onClose(current.id)}>
      <article onClick={(event) => event.stopPropagation()}>
        <button className="hint-x" type="button" aria-label="Hint sluiten" onClick={() => onClose(current.id)}>×</button>
        <p className="kicker">{label}</p>
        <h2>{current.puzzle}</h2>
        <p>{current.text}</p>
        {incoming.length > 1 ? <p className="kicker" style={{ marginTop: 12 }}>Nog {incoming.length - 1} {incoming.length === 2 ? "hint" : "hints"}</p> : null}
      </article>
    </div>
  );
}

