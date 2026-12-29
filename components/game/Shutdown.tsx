"use client";

import { setUniqueAssignment, setUniqueSlot } from "@/lib/game/guided-ui";
import { useTeamScope, useTeamDraft } from "./TeamDraft";
import { useEffect, useRef, useState } from "react";
import { files, network, puzzleCues } from "@/lib/game/content";
import { flows, nodeInfo } from "@/lib/game/network";
import {
  alertLines,
  finaleClues,
  finaleSessions,
  kadeAfterRevoke,
  noraReady,
  noraShutdown,
  restoreChecks,
  sealNodes,
  shutdownSteps,
} from "@/lib/game/shutdown";
import type { Token } from "@/lib/types";
import { ReturnToTask, TaskReadiness, TaskTabLabel } from "./puzzles/ui";
import { playGlitch, playLock, playOk } from "./audio";
import "./shutdown/desk.css";

function useDraft<T>(id:string,initial:T) { return useTeamDraft("m6",id,initial); }

const phases = [
  { id: "overview", label: "Overzicht" },
  { id: "sessions", label: "Sessie-analyse" },
  { id: "links", label: "Verbindingen" },
  { id: "actions", label: "Acties" },
  { id: "close", label: "Afsluiten" },
] as const;

type Phase = (typeof phases)[number]["id"];
type Step = "access" | "revoke" | "seals" | "backup-check" | "shutdown";

const actionOrder: Step[] = ["access", "revoke", "seals", "backup-check", "shutdown"];

const mapNodes = [
  ...network.nodes.map((node) => ({ id: node.id, label: node.label, x: node.x, y: node.y })),
  { id: "EXPORT", label: "export-node", x: 90, y: 78 },
];

const exportLog = (files.find((file) => file.id === "export")?.body ?? "").split("\n").filter(Boolean);

function labelOf(id: string) {
  return mapNodes.find((node) => node.id === id)?.label ?? id;
}

function pairKey(left: string, right: string) {
  return [left, right].sort().join(">");
}

function edgeTone(a: string, b: string, revoked: boolean) {
  const key = pairKey(labelOf(a), labelOf(b));
  const match = flows.filter((row) => pairKey(row.source, row.dest) === key && row.unusual);
  if (match.some((row) => row.account === "helix-svc")) return revoked ? "cut" : "hot";
  if (match.some((row) => row.account === "backup-svc")) return "warm";
  if (match.some((row) => row.status === "geweigerd")) return revoked ? "cut" : "hot";
  return "";
}

export function FinaleAlerts({ audio, onDone }: { audio: boolean; onDone: () => void }) {
  const [line, setLine] = useState(0);
  useEffect(() => {
    if (audio) playGlitch();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (line >= alertLines.length - 1) return;
    const timer = window.setTimeout(() => setLine((value) => value + 1), 900);
    return () => window.clearTimeout(timer);
  }, [audio, line]);
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const shown = reduced ? alertLines : alertLines.slice(0, line + 1);
  const ready = reduced || line >= alertLines.length - 1;
  return (
    <div className="m6-open">
      {shown.map((item) => <p key={item}>{item}</p>)}
      {ready && <button className="m6-go" type="button" onClick={onDone}>Bekijk de finale</button>}
    </div>
  );
}


export function ShutdownDesk({
  step,
  busy,
  inventory,
  onAccess,
  onRevoke,
  onBackup,
  onSolve,
}: {
  step: Step;
  busy: boolean;
  inventory: Token[];
  onAccess: (id: string, clues: string[]) => void;
  onRevoke: () => void;
  onBackup: (checks: string[]) => void;
  onSolve: (payload: unknown) => void;
}) {
  const animationKey=useTeamScope()+":eth-m6-react";
  const preferred: Phase = step === "access" ? "sessions" : step === "shutdown" ? "close" : "actions";
  const [section, setSection] = useState<Phase>(preferred);
  const [node, setNode] = useState<string | null>(null);
  const [flowId, setFlowId] = useState<string | null>(null);
  const [flash, setFlash] = useState("");
  const [cut, setCut] = useState(false);
  const [kade, setKade] = useState(false);
  const previous = useRef(step);
  const revoked = step !== "access" && step !== "revoke";


  useEffect(() => {
    setSection(preferred);
  }, [preferred, step]);

  useEffect(() => {
    if (previous.current === step) return;
    const from = previous.current;
    previous.current = step;
    const text = from === "access" ? "Sessie vastgelegd." : from === "revoke" ? "Sessie ingetrokken." : from === "seals" ? "Systemen vastgezet." : from === "backup-check" ? "Herstel gecontroleerd." : "";
    if (!text) return;
    setFlash(text);
    if (from === "revoke") {
      setCut(true);
      playLock();
    } else playOk();
    const timer = window.setTimeout(() => { setFlash(""); setCut(false); }, 1600);
    return () => window.clearTimeout(timer);
  }, [step]);

  useEffect(() => {
    if (step !== "seals" || sessionStorage.getItem(animationKey)) return;
    setKade(true);
  }, [step]);

  return (
    <div className="m6">
      <div className="m6-top">
        <div className="m6-status">
          <span className={revoked ? "up" : "bad"}>{revoked ? "Sessie ingetrokken" : "Sessie open"}</span>
          <span className="up">LOG online</span>
          {actionOrder.indexOf(step)>actionOrder.indexOf("seals")&&<span className="up">✓ 3 modules beveiligd</span>}
          <span className={step === "shutdown" ? "up" : "warn"}>{step === "shutdown" ? "Herstel gecontroleerd" : "Herstel open"}</span>
        </div>

        <ol className="eth-finale-progress" aria-label="Vijf stappen van het herstel">{["Sessie kiezen","Verbinding sluiten","Systemen beveiligen","Herstel controleren","Afsluiten"].map((label,index)=><li key={label} aria-current={index===actionOrder.indexOf(step)?"step":undefined} className={index<actionOrder.indexOf(step)?"done":index===actionOrder.indexOf(step)?"now":""}><span>{index<actionOrder.indexOf(step)?"✓":index+1}</span>{label}</li>)}</ol>

        {step === "access" && (
          <details className="m6-kade">
            <summary>NORA</summary>
            <p>{noraShutdown}</p>
          </details>
        )}
        {kade && <KadeNote onDone={() => { sessionStorage.setItem(animationKey, "1"); setKade(false); }} />}
      </div>
      <nav className="m6-tabs" aria-label="Commandocentrale">
        {phases.map((item, index) => (
          <button key={item.id} className={section === item.id ? "on" : ""} type="button" data-task-tab={item.id === preferred ? "true" : undefined} aria-pressed={section === item.id} onClick={() => setSection(item.id)}>
            <TaskTabLabel label={`${index+1}. ${item.label}`} current={item.id === preferred} />
          </button>
        ))}
        {section !== preferred && <ReturnToTask onClick={() => setSection(preferred)} />}
      </nav>
      <div className="m6-stage">
        {section === "overview" && <Overview revoked={revoked} node={node} onNode={setNode} step={step} />}
        {section === "sessions" && <Sessions step={step} busy={busy} onAccess={onAccess} />}
        {section === "links" && <Links flowId={flowId} onFlow={setFlowId} revoked={revoked} />}
        {section === "actions" && (
          <Actions step={step} busy={busy} inventory={inventory} onRevoke={onRevoke} onBackup={onBackup} onSolve={onSolve} />
        )}
        {section === "close" && <CloseStep step={step} busy={busy} inventory={inventory} onSolve={onSolve} />}
        {flash && <div className="m6-flash" role="status">{flash}</div>}
        {cut && <div className="m6-cut" role="status">Verbinding verbroken. De log blijft staan.</div>}
      </div>
    </div>
  );
}

function KadeNote({ onDone }: { onDone: () => void }) {
  const [line, setLine] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setLine(kadeAfterRevoke.length - 1);
      return;
    }
    if (line >= kadeAfterRevoke.length - 1) return;
    const timer = window.setTimeout(() => setLine((value) => value + 1), 1400);
    return () => window.clearTimeout(timer);
  }, [line]);
  return (
    <details className="m6-kade" open>
      <summary>KADE</summary>
      <p>{kadeAfterRevoke[line]}</p>
      {line >= kadeAfterRevoke.length - 1 && <button className="m6-mini" type="button" onClick={onDone}>Verder</button>}
    </details>
  );
}

function Overview({ revoked, node, onNode, step }: { revoked: boolean; node: string | null; onNode: (id: string) => void; step: Step }) {
  const current = mapNodes.find((item) => item.id === node);
  const info = node ? nodeInfo[node] : null;
  const spot = (id: string) => {
    const item = mapNodes.find((entry) => entry.id === id);
    return item ? { x: 50 + item.x * 9, y: 40 + item.y * 5.2 } : { x: 0, y: 0 };
  };
  return (
    <div className="m6-split wide">
      <section className="m6-pane" aria-label="Netwerk">
        <header><h2>Netwerk</h2></header>
        <div className="m6-mapwrap">
          <svg className="m6-map" viewBox="0 0 1000 620">
            {network.edges.map(([a, b]) => {
              const from = spot(a);
              const to = spot(b);
              return <line key={`${a}-${b}`} className={`m6-edge ${edgeTone(a, b, revoked)}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />;
            })}
            {mapNodes.map((item) => {
              const at = spot(item.id);
              const tone = step === "shutdown" ? "safe" : "";
              return (
                <g key={item.id} className={`m6-node${node === item.id ? " on" : ""} ${tone}`} onClick={() => onNode(item.id)}>
                  <circle cx={at.x} cy={at.y} r="46" />
                  <text x={at.x} y={at.y + 5}>{item.label}</text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>
      <section className="m6-pane">
        <header><h2>{current ? current.label : "Systeem"}</h2></header>
        <div className="m6-detail">
          {!current && <p className="m6-empty">Tik een systeem voor de rol die het al in het netwerk heeft.</p>}
          {info && <p><b>Rol</b>{info.role}</p>}
          {current?.id === "EXPORT" && <pre className="m6-warn">{exportLog.join("\n")}</pre>}
          {!revoked && alertLines.map((item) => <p key={item} className="m6-warn">{item}</p>)}
          {step === "shutdown" && noraReady.map((item) => <p key={item}>{item}</p>)}
        </div>
      </section>
    </div>
  );
}

function Sessions({ step, busy, onAccess }: { step: Step; busy: boolean; onAccess: (id: string, clues: string[]) => void }) {
  const [session, setSession] = useDraft("access-session", "");
  const [marked, setMarked] = useDraft("access-marked", "");
  const [clues, setClues] = useDraft<string[]>("access-clues", []);
  const open = finaleSessions.find((item) => item.id === session);
  const locked = step !== "access";
  function toggle(id: string) {
    setClues((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }
  return (
    <div className="m6-split">
      <section className="m6-pane" aria-label="Sessies">
        <header><h2>Actieve sessies</h2><span className="m6-count">{finaleSessions.length}</span></header>
        <div className="m6-scroll">
          {finaleSessions.map((item) => (
            <button key={item.id} className={`m6-card${session === item.id ? " on" : ""}`} type="button" aria-pressed={session === item.id} disabled={locked||busy} onClick={() => {setSession(item.id);if(item.id!==session)setClues([]);}}>
              <b>{item.title}</b>
              <span>{item.where}</span>
              <small>{item.note}</small>
              {session === item.id && !locked && <i className="m6-badge">Geselecteerd</i>}
              {locked && marked === item.id && <i className="m6-badge">Aangewezen</i>}
            </button>
          ))}
        </div>
      </section>
      <section className="m6-pane">
        <header><h2>{open ? open.title : "Sessie"}</h2></header>
        <div className="m6-detail">
          {!open && <p className="m6-empty">Kies een sessie. Een open kaart is nog geen conclusie.</p>}
          {open && (
            <>
              <p><b>Plaats</b>{open.where}</p>
              <p><b>Wat de log zegt</b>{open.note}</p>
              <details className="eth-source-details"><summary>Bekijk de bijbehorende nachtregels</summary>
                {flows.filter(row=>row.account===open.title).map(row=><p key={row.id}>{row.time} · {row.source} → {row.dest} · {row.note}</p>)}
                <p><b>Exportlog (alle accounts)</b></p><pre>{exportLog.join("\n")}</pre>
              </details>
              <p className="m6-count">Sporen {clues.length} · minstens 2</p>
              <div className="m6-chips">
                {finaleClues.map((clue) => (
                  <button key={clue.id} className={`m6-chip${clues.includes(clue.id) ? " on" : ""}`} type="button" aria-pressed={clues.includes(clue.id)} disabled={locked||busy} onClick={() => toggle(clue.id)}>{clue.label}</button>
                ))}
              </div>
              {!locked && <TaskReadiness ready={Boolean(session) && clues.length >= 2} missing={!session ? "Kies een sessie." : "Kies minstens twee aanwijzingen."} />}
              {!locked && <button className="m6-go" type="button" disabled={busy || !session || clues.length < 2} onClick={() => { setMarked(session); onAccess(session, clues); }}>Sessie vastleggen</button>}
              {locked && <p>Deze aanwijzing is vastgelegd. De volgende actie staat onder Acties.</p>}
            </>
          )}
        </div>
      </section>
    </div>
  );
}

function Links({ flowId, onFlow, revoked }: { flowId: string | null; onFlow: (id: string) => void; revoked: boolean }) {
  const [account, setAccount] = useState("alle");
  const accounts = ["alle", ...new Set(flows.filter((row) => row.bucket === "nacht").map((row) => row.account))];
  const visible = flows.filter((row) => row.bucket === "nacht" && (account === "alle" || row.account === account));
  const open = flows.find((row) => row.id === flowId) ?? null;
  return (
    <div className="m6-split">
      <section className="m6-pane" aria-label="Verbindingen">
        <header><h2>Nachtelijke verbindingen</h2></header>
        <div className="m6-filters">
          {accounts.map((item) => (
            <button key={item} className={account === item ? "on" : ""} type="button" onClick={() => setAccount(item)}>{item}</button>
          ))}
        </div>
        <div className="m6-scroll">
          {visible.map((row) => (
            <button key={row.id} className={`m6-row${flowId === row.id ? " on" : ""}`} type="button" onClick={() => onFlow(row.id)}>
              <b>{row.time}</b>
              <span>{row.source} → {row.dest}<small>{row.account} · {row.status}</small></span>
            </button>
          ))}
          {exportLog.map((line) => (
            <button key={line} className={`m6-row${flowId === line ? " on" : ""}`} type="button" onClick={() => onFlow(line)}>
              <b>log</b>
              <span>{line}</span>
            </button>
          ))}
        </div>
      </section>
      <section className="m6-pane">
        <header><h2>{open ? `${open.source} → ${open.dest}` : "Exportlog"}</h2></header>
        <div className="m6-detail">
          {open && (
            <>
              <p><b>Tijd</b>{open.time}</p>
              <p><b>Account</b>{open.account}</p>
              <p><b>Status</b>{open.status}</p>
              <p><b>Notitie</b>{open.note}</p>
              {revoked && open.account === "helix-svc" && <p className="m6-warn">Deze lijn is ingetrokken. De regel blijft in de log.</p>}
            </>
          )}
          {!open && flowId && <pre className="m6-warn">{flowId}</pre>}
          {!flowId && <p className="m6-empty">Tik een regel om de sprong te lezen.</p>}
        </div>
      </section>
    </div>
  );
}

function Actions({
  step,
  busy,
  inventory,
  onRevoke,
  onBackup,
  onSolve,
}: {
  step: Step;
  busy: boolean;
  inventory: Token[];
  onRevoke: () => void;
  onBackup: (checks: string[]) => void;
  onSolve: (payload: unknown) => void;
}) {
  const items = [
    { id: "access" as const, title: "Sessie aanwijzen", detail: "Kies de sessie en minstens twee sporen." },
    { id: "revoke" as const, title: "Sessie intrekken", detail: "De log blijft bewaard." },
    { id: "seals" as const, title: "Systemen vastzetten", detail: "Leg een token op elk systeem." },
    { id: "backup-check" as const, title: "Herstelcontrole", detail: "Vink wat bij de schone set hoort." },
    { id: "shutdown" as const, title: "Afsluiten", detail: "Zet de vondsten in de volgorde van de missies." },
  ];
  const at = actionOrder.indexOf(step);
  if(step==="seals")return <Seals busy={busy} inventory={inventory} onSolve={onSolve}/>;
  return (
    <div className="m6-split">
      <section className="m6-pane" aria-label="Acties">
        <header><h2>Shutdownprocedure</h2></header>
        <div className="m6-scroll">
          {items.map((item, index) => {
            const state = index < at ? "done" : index === at ? "now" : "wait";
            const label = state === "done" ? "Voltooid" : state === "now" ? (busy ? "Bezig" : "Beschikbaar") : "Geblokkeerd";
            return (
              <article key={item.id} className={`m6-step ${state}`}>
                <i>{index + 1}</i>
                <span><strong>{item.title}</strong><small>{item.detail}</small></span>
                <em>{label}</em>
              </article>
            );
          })}
        </div>
      </section>
      <section className="m6-pane">
        <header><h2>{items.find((item) => item.id === step)?.title}</h2></header>
        <div className="m6-detail">
          {step === "access" && <p>Wijs eerst de sessie aan onder Sessie-analyse. Intrekken blijft geblokkeerd tot die aanwijzing is vastgelegd.</p>}
          {step === "revoke" && <Revoke busy={busy} onRevoke={onRevoke} />}
          {step === "backup-check" && <Checks busy={busy} onBackup={onBackup} />}
          {step === "shutdown" && <p>De controles zijn rond. De afsluitvolgorde staat onder Afsluiten.</p>}
        </div>
      </section>
    </div>
  );
}

function Revoke({ busy, onRevoke }: { busy: boolean; onRevoke: () => void }) {
  const [sure, setSure] = useState(false);
  return (
    <>
      <p>De gekozen sessie hangt aan EDGE, AUTH en de export-node. De log blijft bewaard.</p>
      <button className={`m6-chip${sure ? " on" : ""}`} type="button" aria-pressed={sure} onClick={() => setSure(value=>!value)}>Ik trek deze sessie in</button>
      <TaskReadiness ready={sure} missing="Bevestig eerst dat jullie de sessie intrekken." />
      <button className="m6-go" type="button" disabled={busy || !sure} onClick={onRevoke}>Lijn verbreken</button>
    </>
  );
}

type ModuleSlot={id:string;label:string;detail?:string};
function TokenBoard({slots,placed,inventory,busy,onAssign}:{slots:ModuleSlot[];placed:Record<string,string>;inventory:Token[];busy:boolean;onAssign:(slot:string,token:string)=>void}){
  const [picked,setPicked]=useState<string|null>(null);
  function assign(slot:string,token:string){if(busy||!inventory.some(item=>item.id===token))return;onAssign(slot,token);setPicked(null);}
  return <div className="eth-token-board">
    <aside className="eth-token-inventory"><h3>Bewijsdossier</h3><p>Tik bewijs aan en kies een module, of sleep het naar de module.</p>
      <div>{inventory.map(token=><button type="button" className={picked===token.id?"on":""} aria-pressed={picked===token.id} disabled={busy} draggable={!busy} key={token.id} onDragStart={event=>{event.dataTransfer.setData("application/x-eth-token",token.id);event.dataTransfer.effectAllowed="move";setPicked(token.id);}} onClick={()=>setPicked(current=>current===token.id?null:token.id)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h6"/></svg><span>{token.label}</span>{Object.values(placed).includes(token.id)&&<small>Geplaatst</small>}</button>)}</div>
    </aside>
    <section className="eth-module-space"><h3>Beveiligingsmodules</h3><div className="eth-module-grid">{slots.map(slot=>{
      const token=inventory.find(item=>item.id===placed[slot.id]);
      return <article key={slot.id} className={token?"eth-module placed":"eth-module"} onDragOver={event=>{event.preventDefault();event.dataTransfer.dropEffect="move";}} onDrop={event=>{event.preventDefault();assign(slot.id,event.dataTransfer.getData("application/x-eth-token"));}}>
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M16 3l11 5v8c0 6-5 10-11 13C10 26 5 22 5 16V8z M11 16h10 M16 11v10"/></svg>
        <h4>{slot.label}</h4>{slot.detail&&<p>{slot.detail}</p>}
        <button type="button" className="btn eth-module-target" disabled={busy||!picked} onClick={()=>picked&&assign(slot.id,picked)}>{token?token.label:picked?"Plaats geselecteerd bewijs":"Plaats bewijs"}</button>
        {token?<><small>Geplaatst · nog te controleren</small><button type="button" className="eth-module-remove" disabled={busy} onClick={()=>onAssign(slot.id,"")}>Verwijderen</button></>:<small>Wacht op bewijs</small>}
      </article>;
    })}</div></section>
  </div>;
}
export function Seals({busy,inventory,onSolve}:{busy:boolean;inventory:Token[];onSolve:(payload:unknown)=>void}){
  const [placed,setPlaced]=useDraft<Record<string,string>>("seal-placed",{});
  const ready=sealNodes.every(node=>inventory.some(token=>token.id===placed[node.id]));
  const descriptions:Record<string,string>={perimeter:"Randbeveiliging · gecontroleerd herstel",trace:"Bewijs van de nachtelijke export",lockout:"Toegang afsluiten · toegangsmiddel"};
  return <section className="eth-guided-work eth-seal-work" aria-label="Systemen vastzetten">
    <TokenBoard slots={sealNodes.map(node=>({id:node.id,label:node.label,detail:descriptions[node.id]}))} placed={placed} inventory={inventory} busy={busy} onAssign={(slot,value)=>setPlaced(current=>setUniqueAssignment(current,slot,value))}/>
    <footer className="eth-guided-confirm"><TaskReadiness ready={ready} missing={`${sealNodes.filter(node=>Boolean(placed[node.id])).length}/3 systemen ingevuld.`}/><button className="m6-go" type="button" disabled={busy||!ready} onClick={()=>onSolve(placed)}>Systemen vastzetten</button></footer>
  </section>;
}
function Checks({ busy, onBackup }: { busy: boolean; onBackup: (checks: string[]) => void }) {
  const [checks, setChecks] = useDraft<string[]>("checks", []);
  function toggle(id: string) {
    setChecks((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }
  return (
    <>
      <p>Controleer wat al hersteld is en welke laatste actie jullie nog moeten uitvoeren. Kies alleen wat bij veilig herstel hoort.</p>
      <div className="m6-chips">
        {restoreChecks.map((item) => (
          <button key={item.id} className={`m6-chip${checks.includes(item.id) ? " on" : ""}`} type="button" aria-pressed={checks.includes(item.id)} onClick={() => toggle(item.id)}>{item.label}</button>
        ))}
      </div>
      <TaskReadiness ready={checks.length > 0} missing="Vink de controles aan die volgens jullie kloppen." />
      <button className="m6-go" type="button" disabled={busy || checks.length === 0} onClick={() => onBackup(checks)}>Controle vastleggen</button>
    </>
  );
}

function CloseStep({step,busy,inventory,onSolve}:{step:Step;busy:boolean;inventory:Token[];onSolve:(payload:unknown)=>void}){
  const [order,setOrder]=useDraft<(string|null)[]>("order",[null,null,null,null]);
  const ready=order.length===shutdownSteps.length&&order.every(id=>inventory.some(token=>token.id===id));
  if(step!=="shutdown")return <section className="m6-pane"><header><h2>Afsluiten</h2></header><div className="m6-detail"><p>Maak eerst de voorgaande herstelstappen af.</p></div></section>;
  return <section className="eth-guided-work" aria-label="Finale afsluitvolgorde"><header className="eth-guided-intro"><h2>Laatste bevestiging</h2><p>Jullie hebben de systemen hersteld. Zet de vier vondsten op de bijbehorende plek uit het onderzoek.</p></header>
    <div className="eth-guided-scroll eth-final-slots">
      <TokenBoard slots={shutdownSteps.map((item,index)=>({id:String(index),label:`${index+1}. ${item.label}`}))} placed={Object.fromEntries(order.map((item,index)=>[String(index),item??""]))} inventory={inventory} busy={busy} onAssign={(slot,value)=>setOrder(current=>setUniqueSlot(current,Number(slot),value))}/>
      <button className="btn btn-ghost" type="button" onClick={()=>setOrder([null,null,null,null])}>Opnieuw invullen</button>
      <details className="eth-source-details"><summary>Wat is al veilig?</summary>{noraReady.map(item=><p key={item}>{item}</p>)}</details>
    </div>
    <footer className="eth-guided-confirm"><TaskReadiness ready={ready} missing={`${order.filter(Boolean).length}/4 plekken ingevuld.`}/><button className="m6-go" type="button" disabled={busy||!ready} onClick={()=>onSolve({order})}>Bevestig afsluiten</button></footer>
  </section>;
}
