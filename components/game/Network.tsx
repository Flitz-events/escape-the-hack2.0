"use client";

import { useCallback, useEffect, useState } from "react";
import { useTeamScope, useTeamDraft, useClearTeamDraft } from "./TeamDraft";
import { routeComplete, setUniqueAssignment } from "@/lib/game/guided-ui";
import { adjacentRouteOptions } from "@/lib/game/task-input";
import { bootServers, cables, network, ports, puzzleCues } from "@/lib/game/content";
import {
  cableRole,
  clues,
  flows,
  hops,
  measures,
  noraNetwork,
  schema,
  sections,
  sessions,
} from "@/lib/game/network";
import { Mission3SessionInspector } from "./network/Inspector";
import { Mission3LogExplorer } from "./network/Logs";
import { Mission3NetworkMap } from "./network/Map";
import { nodeLabel } from "./network/shared";
import { Mission3Timeline } from "./network/Timeline";
import { Pick, ReturnToTask, TaskReadiness, TaskTabLabel } from "./puzzles/ui";
import "./network/soc.css";

function useDraft<T>(id:string,initial:T) { return useTeamDraft("m3",id,initial); }

export function NetworkDesk({
  puzzleId,
  solved,
  busy,
  onSolve,
}: {
  puzzleId: string;
  solved: boolean;
  busy: boolean;
  onSolve: (payload: unknown) => void;
}) {
  const animationKey=useTeamScope()+":eth-m3-glitch";
  const clearDraft=useClearTeamDraft("m3");
  const preferred = puzzleId === "ch3-boot" ? "measures" : puzzleId === "ch3-cables" ? "patch" : "board";
  const [section, setSection] = useState(preferred);
  const [glitch, setGlitch] = useState(false);
  const [focus, setFocus] = useState<string | null>(null);
  const [flowId, setFlowId] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [system, setSystem] = useState("alle");
  const [flash, setFlash] = useState("");
  const [session, setSession] = useDraft("ch3-logic-session", "");
  const [pickedClues, setClues] = useDraft<string[]>("ch3-logic-clues", []);
  const [path, setPath] = useDraft<string[]>("ch3-path", ["CRU"]);
  const [actions, setActions] = useDraft<string[]>("ch3-boot", []);
  const [cableMap, setCableMap] = useDraft<Record<string, string>>("ch3-cables", {});
  const [order, setOrder] = useDraft<string[]>("ch3-cables-order", []);
  const [cablePick, setCablePick] = useState<string | null>(null);
  const flow = flows.find((row) => row.id === flowId) ?? null;
  const tracing = puzzleId === "ch3-path";

  useEffect(() => {
    setSection(preferred);
    setFlash("");
    setPlaying(false);
  }, [preferred]);

  useEffect(() => {
    if (puzzleId !== "ch3-logic") return;
    if (sessionStorage.getItem(animationKey)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setGlitch(true);
    const timer = window.setTimeout(() => {
      setGlitch(false);
      sessionStorage.setItem(animationKey, "1");
    }, 900);
    return () => window.clearTimeout(timer);
  }, [puzzleId]);

  useEffect(() => {
    if (!solved) return;
    clearDraft(puzzleId);
  }, [puzzleId, solved]);

  const pickFlow = useCallback((id: string) => {
    setFlowId(id);
    const row = flows.find((item) => item.id === id);
    if (row) setFocus(row.source === "NEX" ? "CRU" : row.source === "HONEY" ? "HONEYPOT" : row.source);
  }, []);

  function tapNode(id: string) {
    setFocus(id);
    setFlowId(null);
    setSystem(nodeLabel(id));
    setPlaying(false);
    if (puzzleId !== "ch3-path") return;
    const last = path[path.length - 1] ?? "CRU";
    if (id === last && path.length > 1) {
      setPath(path.slice(0, -1));
      setFlash("");
      return;
    }
    const linked = network.edges.some(([a, b]) => (a === last && b === id) || (b === last && a === id));
    if (!linked) return setFlash("Geen kabel tussen deze twee.");
    if (network.nodes.find((node) => node.id === id)?.bad) return setFlash("Deze stap weigert het verkeer.");
    if (path.includes(id)) return;
    setPath([...path, id]);
    setFlash("");
  }

  function toggleAction(id: string) {
    setActions((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  function assignPort(portId:string, cableId=cablePick) {
    if(!cableId)return;
    setCableMap(prev=>setUniqueAssignment(prev,cableId,portId));
    setCablePick(null);
  }

  const tabs = [
    { id: "board", label: "Overzicht" },
    ...sections.filter((item) => item.id === "measures" || item.id === "patch"),
  ];

  return (
    <div className={`soc${glitch ? " glitch" : ""}`}>
      <details className="eth-cue-details soc-context"><summary>Netwerkbegrippen en context van NORA</summary><p className="soc-nora">{noraNetwork} Richting op de kaart: van het werkstation naar de kluis. Nachtelijke aanval: 15 oktober 2026; reguliere dagregistraties: 14 oktober. Authenticatie controleert of je bent wie je zegt dat je bent. Bij MFA gebruik je meer dan één factor. DNS vertaalt namen, AUTH controleert toegang, VAULT bewaart bestanden en LOG bewaart registraties.</p></details>
      <nav className="soc-tabs" aria-label="Netwerk">
        {tabs.map((item) => (
          <button key={item.id} className={section === item.id ? "on" : ""} type="button" data-task-tab={item.id === preferred ? "true" : undefined} aria-pressed={section === item.id} onClick={() => setSection(item.id)}>
            <TaskTabLabel label={item.label} current={item.id === preferred} />
          </button>
        ))}
        {section !== preferred && <ReturnToTask onClick={() => setSection(preferred)} />}
      </nav>
      <div className="soc-grid">
        <div className="soc-main">
          {section === "measures" ? (
            <MeasureBoard actions={actions} onToggle={toggleAction} />
          ) : section === "patch" ? (
            <PatchBoard pick={cablePick} map={cableMap} onPick={setCablePick} onAssign={assignPort} />
          ) : (
            <>
              {puzzleId==="ch3-logic"&&<SessionOverview selected={session} onSelect={id=>{if(id!==session)setClues([]);setSession(id);}}/>}
              {tracing&&<Mission3NetworkMap focusId={focus} flow={flow} path={path} tracing={tracing} onTap={tapNode}/>}
              <details className="eth-source-details"><summary>Volledige netwerkbronnen bekijken</summary>
                {!tracing&&<Mission3NetworkMap focusId={focus} flow={flow} path={path} tracing={false} onTap={tapNode}/>}
                <Mission3Timeline selectedId={flowId} playing={playing} onPick={pickFlow} onPlaying={setPlaying}/>
                <Mission3LogExplorer selectedId={flowId} system={system} onSystem={setSystem} onSelect={row=>{setPlaying(false);pickFlow(row.id);}}/>
                <Mission3SessionInspector flow={flow} focusId={focus}/>
              </details>
            </>
          )}
        </div>
        <aside className="soc-rail">

          {puzzleId === "ch3-logic" && (
            <SessionCase session={session} clues={pickedClues} setSession={setSession} setClues={setClues} solved={solved} busy={busy} onSolve={onSolve} />
          )}
          {puzzleId === "ch3-path" && (
            <RouteCase path={path} flash={flash} solved={solved} busy={busy} onBack={() => { if (path.length > 1) setPath(path.slice(0, -1)); setFlash(""); }} onTap={tapNode} onReset={() => { setPath(["CRU"]); setFlash(""); }} onSolve={onSolve} />
          )}
          {puzzleId === "ch3-boot" && (
            <IsolateCase actions={actions} solved={solved} busy={busy} onSolve={onSolve} />
          )}
          {puzzleId === "ch3-cables" && (
            <RestoreCase order={order} setOrder={setOrder} map={cableMap} solved={solved} busy={busy} onSolve={onSolve} />
          )}
        </aside>
      </div>
    </div>
  );
}

function SessionOverview({selected,onSelect}:{selected:string;onSelect:(id:string)=>void}){
  return <section className="eth-session-overview"><header><h2>Vergelijk de verbindingen</h2><p>Een sessie is een actieve verbinding van een account. Vergelijk de tijd, het doel en wat er gebeurde.</p></header>
    {sessions.map(id=><Pick key={id} className="eth-session-card" on={selected===id} onClick={()=>onSelect(id)}><b>{id}</b><span>{flows.filter(row=>row.account===id).map(row=><small key={row.id}>{row.time} · {row.source} → {row.dest} · {row.note}</small>)}</span></Pick>)}
  </section>;
}
function SessionCase({
  session,
  clues: picked,
  setSession,
  setClues,
  solved,
  busy,
  onSolve,
}: {
  session: string;
  clues: string[];
  setSession: (id: string) => void;
  setClues: (value: string[] | ((current: string[]) => string[])) => void;
  solved: boolean;
  busy: boolean;
  onSolve: (payload: unknown) => void;
}) {
  function toggle(id: string) {
    setClues((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }
  const ready = Boolean(session) && picked.length >= 2;
  const cue = puzzleCues["ch3-logic"];
  return (
    <div className="soc-case">
      <p className="kicker">Onderzoek</p>
      {cue && <p className="soc-cue"><b>Nu doen. </b>{cue.text}</p>}
      <div className="soc-ask">
        <p>Welke sessie wijkt af? Kies een account in het overzicht. Vergelijk wat het deed en wanneer.</p>
        <p className="eth-evidence-note"><b>Gekozen verbinding:</b> {session||"Nog geen. Kies een account in het overzicht."}</p>
        <p>Waar blijkt dat uit? Kies meerdere. Het vakje vinkt aan.</p>
        <div className="soc-picks stack">
          {clues.map((item) => (
            <Pick key={item.id} many className="soc-pick" on={picked.includes(item.id)} onClick={() => toggle(item.id)}>{item.label}</Pick>
          ))}
        </div>
      </div>
      <p className="soc-count">{picked.length} aanwijzing{picked.length === 1 ? "" : "en"} gekozen</p>
      <TaskReadiness ready={ready} missing={!session ? "Kies één sessie." : "Kies minstens twee aanwijzingen."} />
      <button className="btn soc-go" type="button" disabled={busy || solved || !ready} onClick={() => onSolve({ session, clues: picked })}>
        Conclusie vastleggen
      </button>
    </div>
  );
}

function RouteCase({
  path,
  flash,
  solved,
  busy,
  onBack,
  onTap,
  onReset,
  onSolve,
}: {
  path: string[];
  flash: string;
  solved: boolean;
  busy: boolean;
  onBack: () => void;
  onTap: (id: string) => void;
  onReset: () => void;
  onSolve: (payload: unknown) => void;
}) {
  const labels = path.map((id) => network.nodes.find((node) => node.id === id)?.label ?? id);
  const cue = puzzleCues["ch3-path"];
  const complete=routeComplete(path,"CRU","VAULT");
  const options = adjacentRouteOptions(network.edges, path);
  const neighbors = network.nodes.filter((node) => options.includes(node.id));
  return (
    <div className="soc-case">
      <p className="kicker">Sprongen</p>
      {cue && <p className="soc-cue"><b>Nu doen. </b>{cue.text}</p>}
      <div className="soc-ask">
        {hops.map((hop) => (
          <p key={hop.id}><b>{hop.time}</b> {hop.text}</p>
        ))}
        <p className="soc-chain">{labels.join(" → ")}</p>
        {flash && <p role="status">{flash}</p>}
        <p><b>Kies de volgende verbinding</b> op de kaart of via deze knoppen.</p>
        <div className="soc-picks stack">
          {neighbors.map((node) => <button key={node.id} type="button" onClick={() => onTap(node.id)}>{node.label}</button>)}
          {!neighbors.length && <p>Geen nieuwe verbinding vanaf hier. Ga een stap terug of controleer de route.</p>}
        </div>
      </div>
      <button className="btn btn-ghost" type="button" disabled={path.length <= 1} onClick={onBack}>Stap terug</button>
      <button className="btn btn-ghost" type="button" onClick={onReset}>Route wissen</button>
      <TaskReadiness ready={complete} missing="Begin bij NEX en volg de verbindingen totdat je de bestandskluis bereikt." />
      <button className="btn soc-go" type="button" disabled={busy || solved || !complete} onClick={() => onSolve({ path })}>
        Route vastleggen
      </button>
    </div>
  );
}

function IsolateCase({
  actions,
  solved,
  busy,
  onSolve,
}: {
  actions: string[];
  solved: boolean;
  busy: boolean;
  onSolve: (payload: unknown) => void;
}) {
  const notes = measures.filter((item) => actions.includes(item.id));
  const cue = puzzleCues["ch3-boot"];
  return (
    <div className="soc-case">
      <p className="kicker">Isolatie</p>
      {cue && <p className="soc-cue"><b>Nu doen. </b>{cue.text}</p>}
      <div className="soc-ask">
        <p>Tijdelijk. De sessie blijft bestaan tot de finale.</p>
        {notes.map((item) => <p key={item.id}>{item.preview}</p>)}
      </div>
      <TaskReadiness ready={actions.length >= 2} missing="Kies minstens twee maatregelen." />
      <button className="btn soc-go" type="button" disabled={busy || solved || actions.length < 2} onClick={() => onSolve({ actions })}>
        Maatregelen uitvoeren
      </button>
    </div>
  );
}

function RestoreCase({
  order,
  setOrder,
  map,
  solved,
  busy,
  onSolve,
}: {
  order: string[];
  setOrder: (value: string[] | ((current: string[]) => string[])) => void;
  map: Record<string, string>;
  solved: boolean;
  busy: boolean;
  onSolve: (payload: unknown) => void;
}) {
  const rest = bootServers.filter((server) => !order.includes(server.id));
  const ready = Object.keys(map).length >= 4 && order.length === 3;
  const cue = puzzleCues["ch3-cables"];
  return (
    <div className="soc-case">
      <p className="kicker">Startvolgorde</p>
      {cue && <p className="soc-cue"><b>Nu doen. </b>{cue.text}</p>}
      <div className="soc-ask">
        <p>Een systeem start pas als datgene waar het op wacht al draait.</p>
        {order.map((id, index) => {
          const server = bootServers.find((item) => item.id === id);
          return (
            <button key={id} className="soc-slot" type="button" onClick={() => setOrder(order.filter((item) => item !== id))}>
              <small>{index + 1}</small>
              <strong>{server?.label}</strong>
            </button>
          );
        })}
        <div className="soc-picks stack">
          {rest.map((server) => (
            <button key={server.id} type="button" onClick={() => setOrder([...order, server.id])}>
              <strong>{server.label}</strong>
              <small>{server.need}</small>
            </button>
          ))}
        </div>
      </div>
      <TaskReadiness ready={ready} missing={`Aansluitingen: ${Object.keys(map).length}/4 · startvolgorde: ${order.length}/3. Vul beide onderdelen in.`} />
      <button className="btn soc-go" type="button" disabled={busy || solved || !ready} onClick={() => onSolve({ ...map, order })}>
        Verbindingen herstellen
      </button>
    </div>
  );
}

function MeasureBoard({ actions, onToggle }: { actions: string[]; onToggle: (id: string) => void }) {
  return (
    <div className="soc-tools">
      <Lights actions={actions} restore={false} />
      <div className="soc-cards">
        {measures.map((item) => (
          <button key={item.id} type="button" className={actions.includes(item.id) ? "on" : ""} aria-pressed={actions.includes(item.id)} onClick={() => onToggle(item.id)}>
            <strong>{item.label}</strong>
            <small>{item.preview}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

function Lights({ actions, restore }: { actions: string[]; restore: boolean }) {
  const down = new Set<string>();
  if (actions.includes("block-all")) ["DNS", "AUTH", "LOG", "VAULT", "EDGE"].forEach((id) => down.add(id));
  if (actions.includes("cut-vault")) down.add("VAULT");
  if (actions.includes("cut-dns")) down.add("DNS");
  if (actions.includes("cut-log")) down.add("LOG");
  if (restore) ["DNS", "AUTH", "VAULT"].forEach((id) => down.add(id));
  const lights = ["NEX", "EDGE", "DNS", "AUTH", "LOG", "VAULT", "HONEY", "TRAP"];
  return (
    <div className="soc-lights">
      {lights.map((id) => {
        const tone = down.has(id) ? "down" : id === "TRAP" && actions.includes("isolate-session") ? "trap" : id === "LOG" && (actions.includes("keep-log") || restore) ? "up" : "";
        return <span key={id} className={tone}>{id}</span>;
      })}
    </div>
  );
}

function PatchBoard({
  pick,
  map,
  onPick,
  onAssign,
}: {
  pick: string | null;
  map: Record<string, string>;
  onPick: (id: string) => void;
  onAssign: (portId: string,cableId?:string) => void;
}) {
  return (
    <div className="soc-tools">
      <Lights actions={[]} restore />
      <div className="soc-schema">
        {schema.map((line) => <p key={line}>{line}</p>)}
      </div>
      <div className="eth-cable-list"><p>Maak per kabel één keuze. Dezelfde poort kan maar één keer worden gebruikt.</p>{cables.map(cable=><label key={cable.id}><span><b>{cable.label}</b><small>{cableRole[cable.id]}</small></span><select aria-label={`Poort voor ${cable.label}`} value={map[cable.id]??""} onChange={event=>onAssign(event.target.value,cable.id)}><option value="">Kies poort</option>{ports.map(port=><option key={port.id} value={port.id}>{port.label}</option>)}</select></label>)}</div>
      <details className="eth-source-details"><summary>Ook beschikbaar: aansluitkast met tikbediening</summary><div className="soc-bay">
        <div>
          {cables.map((cable) => (
            <button key={cable.id} type="button" className={pick === cable.id ? "on" : ""} onClick={() => onPick(cable.id)}>
              <strong>{cable.label}</strong>
              <small>{cableRole[cable.id]}{map[cable.id] ? ` → ${map[cable.id]}` : ""}</small>
            </button>
          ))}
        </div>
        <div>
          {ports.map((port) => (
            <button key={port.id} type="button" disabled={!pick} onClick={() => onAssign(port.id)}>{port.label}</button>
          ))}
        </div>
      </div></details>
    </div>
  );
}
