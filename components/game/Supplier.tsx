"use client";

import { QuestionStepper } from "./QuestionStepper";
import { useTeamDraft, useClearTeamDraft } from "./TeamDraft";
import { useEffect, useState } from "react";
import { asSector } from "@/lib/game/sector";
import { useSector } from "./SectorSkin";
import {
  accessLog,
  contract,
  exportLog,
  fakePlan,
  fileMeta,
  jobs,
  mails,
  marks,
  nightCards,
  noraSupplier,
  realMeta,
  realPlan,
  sections,
  supports,
  traceSupports,
} from "@/lib/game/supplier";
import { toggleTimelineCard } from "@/lib/game/task-input";
import { puzzleCues } from "@/lib/game/content";
import { Pick, TaskReadiness, ReturnToTask, TaskTabLabel } from "./puzzles/ui";

function useDraft<T>(id:string,initial:T) { return useTeamDraft("m2",id,initial); }

export function SupplierDesk({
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
  const sector = useSector();
  const clearDraft=useClearTeamDraft("m2");
  const preferred = puzzleId === "ch2-meta" ? "file" : puzzleId === "ch2-timeline" ? "time" : puzzleId === "ch2-trace" ? "log" : "mail";
  const [section, setSection] = useState(preferred);
  const [openId, setOpenId] = useState<string>("prior");
  const [headers, setHeaders] = useState(false);
  const [query, setQuery] = useState("");
  const [lane, setLane] = useState<"all" | "intern" | "extern">("all");
  const [fileTab, setFileTab] = useState<"meta" | "body" | "compare" | "scan">("compare");
  const [dossier, setDossier] = useState(puzzleId !== "ch2-acrostic");
  const [note, setNote] = useState<string | null>(null);
  const [seen, setSeen] = useDraft<string[]>("ch2-seen", []);
  const [suspect, setSuspect] = useDraft("ch2-acrostic-mail", "");
  const [evidence, setEvidence] = useDraft<string[]>("ch2-acrostic-evidence", []);
  const open = mails.find((mail) => mail.id === openId) ?? null;
  const investigating = puzzleId === "ch2-acrostic";
  const cue = puzzleCues[puzzleId];

  useEffect(() => {
    setSection(preferred);
    setDossier(puzzleId !== "ch2-acrostic");
  }, [preferred, puzzleId]);
  useEffect(() => {
    if (!note) return;
    const timer = window.setTimeout(() => setNote(null), 2200);
    return () => window.clearTimeout(timer);
  }, [note]);
  useEffect(() => {
    if (!solved) return;
    clearDraft(puzzleId);
  }, [puzzleId, solved]);

  function selectMail(id: string) {
    setOpenId(id);
    setHeaders(false);
    setSection("mail");
    setSeen((current) => (current.includes(id) ? current : [...current, id]));
  }

  function addEvidence(id: string) {
    setEvidence((current) => (current.includes(id) ? current : [...current, id]));
    const label = supports.find((item) => item.id === id)?.label ?? "Bewijs";
    setNote(`Vastgelegd: ${label}`);
  }

  function showEvidence(id: string) {
    if (id.startsWith("mail:")) selectMail(id.slice(5));
    if (id === "contract") setSection("dossier");
    if (id === "prior") selectMail("prior");
    if (id === "header") {
      if (suspect) selectMail(suspect);
      setHeaders(true);
    }
    if (id === "logo" && suspect) selectMail(suspect);
    setDossier(false);
  }

  const visible = mails.filter((mail) => {
    const kind = mailKind(mail.from);
    if (lane !== "all" && kind !== lane) return false;
    const hay = `${mail.subject} ${mail.from} ${mail.body} ${senderName(mail.from)}`.toLowerCase();
    return hay.includes(query.trim().toLowerCase());
  });

  if(puzzleId==="ch2-meta")return <SupplierDocument solved={solved} busy={busy} onSolve={onSolve}/>;
  if(investigating)return <MailInvestigation suspect={suspect} setSuspect={id=>{if(id!==suspect)setEvidence(current=>current.filter(item=>item!=="header"&&item!=="logo"));setSuspect(id);}} evidence={evidence} setEvidence={setEvidence} busy={busy} solved={solved} onSolve={()=>onSolve({mail:suspect,evidence})}/>;

  return (
    <div className={`sp sp-app${puzzleId === "ch2-timeline" ? " sp-time" : ""}`}>
      <div className="sp-bar">
      <nav className="sp-tabs" aria-label="Bronnen">
        {sections.map((item) => (
          <button key={item.id} className={section === item.id ? "on" : ""} type="button" data-task-tab={item.id === preferred ? "true" : undefined} aria-pressed={section === item.id} onClick={() => setSection(item.id)}>
            <TabIcon id={item.id} />
            <TaskTabLabel label={item.label} current={item.id === preferred} />
          </button>
        ))}
      </nav>
      {section !== preferred && !investigating && <ReturnToTask onClick={() => { setSection(preferred); setDossier(true); }} />}
      <button className="sp-open-case" type="button" aria-expanded={dossier} onClick={() => setDossier((value) => !value)}>
        {dossier ? "Opdracht verbergen" : investigating && suspect && evidence.length >= 2 ? "Conclusie controleren" : "Opdracht / dossier openen"}
        {investigating && <b>{evidence.length}</b>}
      </button>
      </div>
      <div className={`sp-work${dossier && section !== "mail" ? " task-open" : ""}`}>
      <div className={`sp-body${section === "mail" ? "" : " wide"}${section === "time" ? " time" : ""}`}>
        {section === "mail" && (
          <section className="sp-inbox" aria-label="E-mails">
            <header>
              <strong>E-mails</strong>
              <span>{visible.length}</span>
            </header>
            <label className="sp-search">
              <SearchIcon />
              <input value={query} placeholder="Zoek in e-mails..." onChange={(event) => setQuery(event.target.value)} />
            </label>
            <div className="sp-filters">
              {(["all", "intern", "extern"] as const).map((id) => (
                <button key={id} className={lane === id ? "on" : ""} type="button" aria-pressed={lane === id} onClick={() => setLane(id)}>
                  {id === "all" ? "Alle" : id === "intern" ? "Intern" : "Extern"} ({mails.filter((mail) => id === "all" || mailKind(mail.from) === id).length})
                </button>
              ))}
            </div>
            <div className="sp-list">
              {visible.map((mail) => (
                <button key={mail.id} className={`sp-mail${openId === mail.id ? " on" : ""}`} type="button" aria-current={openId === mail.id ? "true" : undefined} onClick={() => selectMail(mail.id)}>
                  <span className={`sp-ava${mail.from.includes("helix") ? " helix" : ""}`} aria-hidden="true">{initials(senderName(mail.from))}</span>
                  <span>
                    <b>{senderName(mail.from)}</b>
                    <small>{asSector(sector, mail.subject)}</small>
                    <em>{mail.from}</em>
                  </span>
                  <span className="sp-when">
                    <small>{shortWhen(mail.when)}</small>
                    <i className={`sp-badge${mailKind(mail.from) === "intern" ? " intern" : ""}`}>{mailKind(mail.from) === "intern" ? "Intern" : "Extern"}</i>
                    <i className="sp-state">{suspect === mail.id ? "Aangewezen" : seen.includes(mail.id) ? "Bekeken" : "Nieuw"}</i>
                  </span>
                </button>
              ))}
              {visible.length === 0 && <p className="sp-quiet">Geen berichten voor deze zoekopdracht.</p>}
            </div>
          </section>
        )}
        <section className="sp-read" aria-label="Bron">
          <details className="sp-nora">
            <summary>Uitleg</summary>
            <p>{noraSupplier}</p>
          </details>
          {section === "mail" && open && (
            <Letter
              mail={open}
              headers={headers}
              noted={suspect === open.id}
              saved={evidence}
              onHeaders={() => setHeaders((value) => !value)}
              onFile={() => { setSection("file"); setFileTab("compare"); }}
              onPoint={() => { setSuspect(open.id); setNote(`Aangewezen: ${open.subject}`); }}
              onAdd={addEvidence}
              showInspect={investigating}
            />
          )}
          {note && section === "mail" && <p className="sp-note" role="status">{note}</p>}
          {section === "dossier" && (
            <article className="sp-contract">
              <img src="/m2/port.jpg" alt="" />
              <p className="kicker">Leveranciersdossier</p>
              <h2>{asSector(sector, contract.party)}</h2>
              <p>{asSector(sector, contract.work)}</p>
              <p>Contract {contract.ref}</p>
              <p className="sp-addr">{contract.contact}</p>
              <p>{contract.note}</p>
              {investigating && (
                <button className="btn" type="button" onClick={() => addEvidence("contract")}>
                  {evidence.includes("contract") ? "Adres staat in het dossier" : "Adres op het contract vastleggen"}
                </button>
              )}
            </article>
          )}
          {section === "file" && <FileView tab={fileTab} onTab={setFileTab} />}
          {section === "log" && (
            <article className="sp-log">
              <p className="kicker">Nachtregistratie</p>
              <h2>Nachtlog</h2>
              <p>Vastgelegd tussen 02:00 en 03:00, vóór de aanval die jullie vandaag op kantoor zagen. KADE zette dit op terwijl het gebouw sliep.</p>
              <h3>Toegang</h3>
              <pre>{accessLog.join("\n")}</pre>
              <h3>Export</h3>
              <pre>{exportLog.join("\n")}</pre>
              {puzzleId==="ch2-trace"&&<><h3>Bijlage bij het bericht</h3><ul>{fakePlan.map(line=><li key={line}>{asSector(sector,line)}</li>)}</ul><p>Vergelijk de bijlage met de exportregistratie.</p></>}
            </article>
          )}
          {section === "time" && (
            <article className="sp-log">
              <p className="kicker">Tijdlijn</p>
              <h2>De nacht op volgorde</h2>
              <p className="sp-quiet">De kaarten noemen geen tijdstip. Vergelijk ze met onderstaande nachtlog.</p>
              <h3>Toegang</h3><ol className="eth-night-log">{accessLog.map(row=><li key={row}><time>{row.slice(0,5)}</time><span>{row.slice(5).trim()}</span></li>)}</ol>
              <h3>Export</h3><ol className="eth-night-log">{exportLog.map(row=><li key={row}><time>{row.slice(0,5)}</time><span>{row.slice(5).trim()}</span></li>)}</ol>
            </article>
          )}
        </section>
      </div>
      <div className="sp-drawer" hidden={!dossier}>
        <header>
          <strong>Jullie opdracht</strong>
          <button type="button" onClick={() => setDossier(false)}>Sluiten</button>
        </header>
        {investigating ? (
          <MailDossier
            suspect={suspect}
            evidence={evidence}
            cue={cue?.text}
            solved={solved}
            busy={busy}
            onView={showEvidence}
            onRemove={(id) => setEvidence((current) => current.filter((item) => item !== id))}
            onClearSuspect={() => setSuspect("")}
            onSolve={() => onSolve({ mail: suspect, evidence })}
          />
        ) : (
          <Case puzzleId={puzzleId} cue={cue?.text} solved={solved} busy={busy} onSolve={onSolve} />
        )}
      </div>
      </div>
    </div>
  );
}

function MailInvestigation({suspect,setSuspect,evidence,setEvidence,busy,solved,onSolve}:{
  suspect:string;setSuspect:(id:string)=>void;evidence:string[];setEvidence:(value:string[]|((current:string[])=>string[]))=>void;busy:boolean;solved:boolean;onSolve:()=>void;
}) {
  const sector=useSector();
  const skin=(value:string)=>asSector(sector,value);
  const [query,setQuery]=useState("");
  const [openId,setOpenId]=useState(suspect);
  const message=mails.find(mail=>mail.id===openId);
  const nominated=mails.find(mail=>mail.id===suspect);
  const prior=mails.find(mail=>mail.id==="prior");
  const visible=mails.filter(mail=>skin(`${mail.from} ${mail.subject} ${mail.body}`).toLowerCase().includes(query.toLowerCase().trim()));
  function toggle(id:string){setEvidence(current=>current.includes(id)?current.filter(item=>item!==id):[...current,id]);}
  const excerpts:Record<string,string>={
    contract:`${contract.party} · ${contract.ref} · ${contract.contact}`,
    prior:prior?`${prior.from} · ${prior.subject}`:"",
    header:nominated?.headers.map(row=>`${row.label}: ${row.value}`).join("\n")??"",
    logo:nominated?.body??""
  };
  return <section className="eth-guided-work eth-mail-work" aria-label="Leveranciersmail onderzoeken">
    <div className="eth-research-space">
      <aside className="eth-research-panel eth-research-sources" aria-label="E-mails">
        <header><h2>Inbox</h2><small>{visible.length} berichten</small></header>
        <label className="eth-guided-search">Zoek e-mail<input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Onderwerp of afzender"/></label>
        <div className="eth-research-list">{visible.map(mail=><button key={mail.id} type="button" className={openId===mail.id?"on":""} aria-pressed={openId===mail.id} onClick={()=>setOpenId(mail.id)}><span><strong>{skin(mail.subject)}</strong><small>{mail.from}</small><small>{mail.when}</small>{suspect===mail.id&&<em>Aangewezen</em>}</span></button>)}</div>
      </aside>
      <section className="eth-research-panel eth-research-view" aria-label="Bericht lezen">
        <header><h2>Bericht lezen</h2></header>
        <div className="eth-research-scroll">
          <div className="eth-evidence-note"><b>Bekend contact uit het contract</b><span>{contract.contact}</span><small>{contract.party} · {contract.ref}</small></div>
          {message?<article className="eth-mail-inspection"><header><h3>{skin(message.subject)}</h3><small>{message.when}</small></header><dl><dt>Van</dt><dd>{message.from}</dd><dt>Aan</dt><dd>{skin(message.to)}</dd></dl><p>{skin(message.body)}</p>
            <details><summary>Technische mailgegevens</summary><dl>{message.headers.map(row=><div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl></details>
            {message.file&&<details><summary>Bijlage bekijken · alleen lezen</summary><p>{message.file}</p></details>}
            <button type="button" className="btn btn-primary" aria-pressed={suspect===message.id} disabled={busy||solved} onClick={()=>setSuspect(message.id)}>{suspect===message.id?"Bericht aangewezen":"Dit bericht aanwijzen"}</button>
          </article>:<p className="eth-research-empty">Open een e-mail en vergelijk de afzender met het contract.</p>}
        </div>
      </section>
      <aside className="eth-research-panel eth-research-board" aria-label="Bewijsstukken">
        <header><h2>Bewijsstukken</h2><small>{evidence.length} gekozen</small></header>
        <div className="eth-research-scroll">
          {nominated?<><p>Onderzoek: <b>{skin(nominated.subject)}</b></p><p>Kies minimaal twee bronnen die jullie conclusie onderbouwen.</p><div className="eth-proof-list">{supports.map(item=><Pick key={item.id} many className="eth-proof-pick" on={evidence.includes(item.id)} onClick={()=>toggle(item.id)}><b>{item.label}</b><small>{skin(excerpts[item.id])}</small></Pick>)}</div></>:<p className="eth-research-empty">Wijs eerst een bericht aan om bewijs vast te leggen.</p>}
        </div>
      </aside>
    </div>
    <footer className="eth-guided-confirm"><TaskReadiness ready={Boolean(suspect)&&evidence.length>=2} missing="Wijs een bericht aan en kies minstens twee bewijsbronnen."/><button type="button" className="btn btn-primary" disabled={busy||solved||!suspect||evidence.length<2} onClick={onSolve}>Conclusie vastleggen</button></footer>
  </section>;
}

export function SupplierDocument({solved,busy,onSolve}:{solved:boolean;busy:boolean;onSolve:(payload:unknown)=>void}){
  const sector=useSector();
  const [picked,setPicked]=useDraft<string[]>("ch2-meta",[]);
  const skin=(value:string)=>asSector(sector,value);
  function toggle(id:string){setPicked(current=>current.includes(id)?current.filter(item=>item!==id):[...current,id]);}
  const mark=(id:string)=>marks.find(item=>item.id===id)?.label??id;
  function field(id:string,value:string){return <button type="button" className="eth-document-field" aria-pressed={picked.includes(id)} disabled={busy||solved} onClick={()=>toggle(id)} aria-label={mark(id)}><small>{mark(id)}</small><span>{skin(value)}</span></button>;}
  return <section className="eth-guided-work eth-document-work" aria-label="Bijlagen vergelijken">
    <div className="eth-document-grid">
      <article className="eth-document-paper"><header><small>Gecontroleerd document</small><h2>Eerdere planning</h2></header><div className="eth-document-content"><div><small>Bestandsnaam</small><p>{realMeta.name}</p></div><div><small>Maker/auteur</small><p>{realMeta.author}</p></div><div><small>Laatst gewijzigd</small><p>{realMeta.modified}</p></div><h3>{skin(realPlan[0])}</h3><ol>{realPlan.slice(1).map(line=><li key={line}>{skin(line)}</li>)}</ol></div></article>
      <article className="eth-document-paper"><header><small>Ontvangen bijlage · alleen lezen</small><h2>Nieuwe bijlage</h2></header><div className="eth-document-content">
        {field("filename",fileMeta.name)}{field("author",fileMeta.author)}{field("modified",fileMeta.modified)}
        {field("font",fakePlan[0])}
        <button type="button" className="eth-document-field eth-document-lines" aria-pressed={picked.includes("dock-row")} disabled={busy||solved} onClick={()=>toggle("dock-row")} aria-label={mark("dock-row")}><small>{mark("dock-row")}</small>{fakePlan.slice(1).map(line=><span key={line}>{skin(line)}</span>)}</button>
      </div></article>
      <aside className="eth-research-panel eth-document-proof"><header><h2>Gemarkeerd</h2><small>{picked.length} gekozen</small></header><p>Vergelijk beide documenten. Tik op relevante verschillen in de nieuwe bijlage.</p>{picked.length===0?<p className="eth-research-empty">Nog geen markeringen.</p>:<div className="eth-research-list">{marks.filter(item=>picked.includes(item.id)).map(item=><button type="button" key={item.id} onClick={()=>toggle(item.id)}><span>{item.label}<small>Verwijderen</small></span></button>)}</div>}</aside>
    </div>
    <footer className="eth-guided-confirm"><TaskReadiness ready={picked.length>0} missing="Markeer één of meer verschillen."/><button type="button" className="btn btn-primary" disabled={busy||solved||picked.length===0} onClick={()=>onSolve({marks:picked})}>Verschillen opslaan</button></footer>
  </section>;
}

function Letter({
  mail,
  headers,
  noted,
  saved,
  showInspect,
  onHeaders,
  onFile,
  onPoint,
  onAdd,
}: {
  mail: (typeof mails)[number];
  headers: boolean;
  noted: boolean;
  saved: string[];
  showInspect: boolean;
  onHeaders: () => void;
  onFile: () => void;
  onPoint: () => void;
  onAdd: (id: string) => void;
}) {
  const sector = useSector();
  const helixMail = mail.from.endsWith("@helix-events.nl");
  const signed = mail.body.includes("Helix");
  return (
    <div className="sp-letter">
      <div className="sp-who">
        <span className={`sp-ava${mail.from.includes("helix") ? " helix" : ""}`} aria-hidden="true">{initials(senderName(mail.from))}</span>
        <div>
          <p><b>Van</b> {senderName(mail.from)} <span className="sp-addr">&lt;{mail.from}&gt;</span></p>
          <p><b>Aan</b> <span className="sp-addr">{asSector(sector, mail.to)}</span></p>
        </div>
        <div className="sp-meta">
          <span>{mail.when}</span>
          <i className={`sp-badge${mailKind(mail.from) === "intern" ? " intern" : ""}`}>{mailKind(mail.from) === "intern" ? "Intern" : "Extern"}</i>
        </div>
      </div>
      <h2>{asSector(sector, mail.subject)}</h2>
      <p className="sp-copy">{asSector(sector, mail.body)}</p>
      <div className="sp-actions">
        <button className="sp-headbtn" type="button" aria-expanded={headers} onClick={onHeaders}>{headers ? "Bericht" : "Headers bekijken"}</button>
      </div>
      {showInspect && (
        <div className="sp-inspect" role="group" aria-label="Bewijs vastleggen">
          <button type="button" onClick={onPoint}>{noted ? "Dit bericht is aangewezen" : "Dit bericht aanwijzen"}</button>
          {headers && <button type="button" onClick={() => onAdd("header")}>{saved.includes("header") ? "Headers staan in het dossier" : "Headers vastleggen"}</button>}
          {helixMail && <button type="button" onClick={() => onAdd("prior")}>{saved.includes("prior") ? "Eerder bericht staat in het dossier" : "Eerder bericht van Helix vastleggen"}</button>}
          {signed && <button type="button" onClick={() => onAdd("logo")}>{saved.includes("logo") ? "Ondertekening staat in het dossier" : "Naam Helix in de ondertekening vastleggen"}</button>}
        </div>
      )}
      {headers && (
        <dl className="sp-headers">
          {mail.headers.map((row) => (
            <div key={row.label}>
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {mail.file && (
        <div className="sp-files">
          <p>Bijlage</p>
          <article className="sp-filecard">
            <span className="sp-fileico">XLS</span>
            <div>
              <strong>{mail.file}</strong>
              <small>Alleen lezen · niet uitgevoerd</small>
            </div>
            <button className="btn" type="button" onClick={onFile}>Bekijken</button>
          </article>
        </div>
      )}
    </div>
  );
}

function senderName(from: string) {
  const known: Record<string, string> = {
    "events@helix-events.nl": "Helix Events",
    "mara.de.vries@nexora.internal": "Mara de Vries",
    "s.adler@helix-events.nl": "S. Adler",
    "planning@helix-event.co": "Planning",
    "facilitair@nexora.internal": "Facilitair",
    "finance@nexora.internal": "Finance",
    "l.crowe@nexora.internal": "L. Crowe",
    "m.okonkwo@nexora.internal": "M. Okonkwo",
    "planning@noordlicht-catering.nl": "Noordlicht",
  };
  return known[from] ?? from;
}

function mailKind(from: string) {
  return from.endsWith("@nexora.internal") ? "intern" : "extern";
}

function initials(name: string) {
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length < 2) return name.slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function shortWhen(when: string) {
  const clock = when.match(/\d{1,2}:\d{2}/);
  const day = when.split(",")[0];
  return clock ? `${day.replace(/^[a-z]{2}\s/i, "")} ${clock[0]}` : when;
}

function TabIcon({ id }: { id: string }) {
  if (id === "dossier") return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h6l2 2h10v10H3z" /></svg>;
  if (id === "file") return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8l5 5-5 5" /><path d="M15 8v10" /><path d="M4 12h3" /></svg>;
  if (id === "log") return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a7 7 0 1 0 7 7" /><path d="M12 7v5l3 2" /></svg>;
  if (id === "time") return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h10M4 18h7" /></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16v11H4z" /><path d="M4 7l8 6 8-6" /></svg>;
}

function SearchIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6" /><path d="M16 16l4 4" /></svg>;
}

function FileView({ tab, onTab }: { tab: "meta" | "body" | "compare" | "scan"; onTab: (tab: "meta" | "body" | "compare" | "scan") => void }) {
  const sector = useSector();
  return (
    <article className="sp-fileview">
      <header>
        <strong>planning-nexora-day.xlsx</strong>
        <span>alleen lezen · niet uitgevoerd</span>
      </header>
      <div className="sp-subnav">
        {([["meta", "Metadata"], ["body", "Inhoud"], ["compare", "Vergelijking"], ["scan", "Scan"]] as const).map(([id, label]) => (
          <button key={id} className={tab === id ? "on" : ""} type="button" aria-pressed={tab === id} onClick={() => onTab(id)}>{label}</button>
        ))}
      </div>
      {tab === "meta" && (
        <div className="sp-split">
          <dl>
            <dt>Nieuw bestand</dt>
            <dd>{fileMeta.name}</dd>
            <dd>gemaakt {fileMeta.created}</dd>
            <dd>gewijzigd {fileMeta.modified}</dd>
            <dd>{fileMeta.author}</dd>
            <dd>{asSector(sector, fileMeta.tool)}</dd>
          </dl>
          <dl>
            <dt>Eerdere planning</dt>
            <dd>{realMeta.name}</dd>
            <dd>gemaakt {realMeta.created}</dd>
            <dd>gewijzigd {realMeta.modified}</dd>
            <dd>{realMeta.author}</dd>
            <dd>{asSector(sector, realMeta.tool)}</dd>
          </dl>
        </div>
      )}
      {tab === "body" && (
        <ol>{fakePlan.map((line) => <li key={line}>{asSector(sector, line)}</li>)}</ol>
      )}
      {tab === "compare" && (
        <div className="sp-split">
          <div>
            <p>Links: eerdere planning van {realMeta.author}</p>
            <ol>{realPlan.map((line) => <li key={line}>{asSector(sector, line)}</li>)}</ol>
          </div>
          <div>
            <p>Rechts: bijlage van {fileMeta.author}</p>
            <ol>{fakePlan.map((line) => <li key={line}>{asSector(sector, line)}</li>)}</ol>
          </div>
        </div>
      )}
      {tab === "scan" && (
        <p>Deze weergave voert het bestand niet uit. Er is geen actieve lading gevonden. Het document bevat een instructie die in de vorige planning niet stond.</p>
      )}
    </article>
  );
}

function Case({
  puzzleId,
  cue,
  solved,
  busy,
  onSolve,
}: {
  puzzleId: string;
  cue?: string;
  solved: boolean;
  busy: boolean;
  onSolve: (payload: unknown) => void;
}) {
  if (puzzleId === "ch2-acrostic") return null;
  if (puzzleId === "ch2-meta") return <FileCase cue={cue} solved={solved} busy={busy} onSolve={onSolve} />;
  if (puzzleId === "ch2-timeline") return <TimeCase cue={cue} solved={solved} busy={busy} onSolve={onSolve} />;
  return <TraceCase cue={cue} solved={solved} busy={busy} onSolve={onSolve} />;
}

function Invest({ kicker, cue }: { kicker: string; cue?: string }) {
  return (
    <header className="sp-invest">
      <p className="kicker">Nu doen · {kicker}</p>
      {cue ? <p>{cue}</p> : null}
    </header>
  );
}

function MailDossier({
  suspect,
  evidence,
  cue,
  solved,
  busy,
  onView,
  onRemove,
  onClearSuspect,
  onSolve,
}: {
  suspect: string;
  evidence: string[];
  cue?: string;
  solved: boolean;
  busy: boolean;
  onView: (id: string) => void;
  onRemove: (id: string) => void;
  onClearSuspect: () => void;
  onSolve: () => void;
}) {
  const message = mails.find((item) => item.id === suspect);
  const ready = Boolean(suspect) && evidence.length >= 2;
  return (
    <div className="sp-case">
      <Invest kicker="Onderzoek" cue={cue} />
      <div className="sp-ask">
        <p className="sp-q">Aangewezen bericht</p>
        {message ? (
          <article className="sp-filed">
            <span>
              <small>{senderName(message.from)}</small>
              <strong>{message.subject}</strong>
            </span>
            <button type="button" onClick={() => onView(`mail:${message.id}`)}>Bekijk</button>
            {!solved && <button type="button" onClick={onClearSuspect}>Los</button>}
          </article>
        ) : (
          <p className="sp-quiet">Nog geen bericht aangewezen. Wijs er een aan vanuit de post.</p>
        )}
        <p className="sp-q">Bewijsbronnen · {evidence.length} vastgelegd, minstens 2</p>
        {evidence.length === 0 && <p className="sp-quiet">Nog niets vastgelegd. Onderzoek een bericht, de headers of het contract.</p>}
        {evidence.map((id) => {
          const item = supports.find((row) => row.id === id);
          return (
            <article key={id} className="sp-filed">
              <strong>{item?.label ?? id}</strong>
              <button type="button" onClick={() => onView(id)}>Bekijk</button>
              {!solved && <button type="button" onClick={() => onRemove(id)}>Los</button>}
            </article>
          );
        })}
      </div>
      <TaskReadiness ready={ready} missing={!suspect ? "Wijs eerst een bericht aan." : `Leg nog minstens ${Math.max(0, 2 - evidence.length)} bewijsbron(nen) vast.`} />
      <button className="btn sp-go" type="button" disabled={busy || solved || !ready} onClick={onSolve}>
        Conclusie vastleggen
      </button>
    </div>
  );
}

function FileCase({ cue, solved, busy, onSolve }: { cue?: string; solved: boolean; busy: boolean; onSolve: (payload: unknown) => void }) {
  const [picked, setPicked] = useDraft<string[]>("ch2-meta", []);
  function toggle(id: string) {
    setPicked((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }
  return (
    <div className="sp-case">
      <Invest kicker="Verschil" cue={cue} />
      <div className="sp-ask">
        <p className="sp-q">Wat maakte dit bestand een risico? Kies één of meer. Het vakje vinkt aan.</p>
        <div className="sp-picks">
          {marks.map((item) => (
            <Pick key={item.id} many className="fp-chip" on={picked.includes(item.id)} onClick={() => toggle(item.id)}>
              {item.label}
            </Pick>
          ))}
        </div>
      </div>
      <button className="btn sp-go" type="button" disabled={busy || solved || picked.length === 0} onClick={() => onSolve({ marks: picked })}>
        Verschillen vastleggen
      </button>
    </div>
  );
}

function TimeCase({ cue, solved, busy, onSolve }: { cue?: string; solved: boolean; busy: boolean; onSolve: (payload: unknown) => void }) {
  const [order, setOrder] = useDraft<string[]>("ch2-timeline", []);
  function pick(id: string) {
    setOrder((current) => toggleTimelineCard(current, id, 3));
  }
  const filled = [0, 1, 2].every((index) => Boolean(order[index]));
  return (
    <div className="sp-case">
      <Invest kicker="Keten" cue={cue} />
      <div className="sp-ask">
      <p>Kies precies drie kaarten die samen het incident verklaren. Tik ze aan van vroeg naar laat. Niet alle logregels horen bij het incident. Tik een gekozen kaart opnieuw om die te verwijderen.</p>
      <div className="sp-picks">
        {nightCards.map((card) => (
          <button key={card.id} className={`fp-chip${order.includes(card.id) ? " on" : ""}`} aria-pressed={order.includes(card.id)} type="button" onClick={() => pick(card.id)}>
            {card.label}
          </button>
        ))}
      </div>
      {[0, 1, 2].map((index) => {
        const card = nightCards.find((item) => item.id === order[index]);
        return (
          <button key={index} className={`fp-slot${card ? " filled" : ""}`} type="button" onClick={() => card && pick(card.id)}>
            <small>{index + 1}</small>
            <strong>{card?.label ?? "Nog leeg"}</strong>
          </button>
        );
      })}
      </div>
      <button className="btn btn-ghost" type="button" onClick={() => setOrder([])}>Leegmaken</button>
      <TaskReadiness ready={filled} missing={`Nog ${3 - order.filter(Boolean).length} kaart(en) plaatsen.`} />
      <button className="btn sp-go" type="button" disabled={busy || solved || !filled} onClick={() => onSolve({ order: order.slice(0, 3) })}>
        Keten vastleggen
      </button>
    </div>
  );
}

function TraceCase({ cue, solved, busy, onSolve }: { cue?: string; solved: boolean; busy: boolean; onSolve: (payload: unknown) => void }) {
  const [job, setJob] = useDraft("ch2-trace-job", "");
  const [supportsPicked, setSupports] = useDraft<string[]>("ch2-trace-supports", []);
  function toggle(id: string) {
    setSupports((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }
  const ready = Boolean(job) && supportsPicked.length >= 2;
  return (
    <div className="sp-case">
      <Invest kicker="Spoor" cue={cue} />
      <div className="sp-ask">
        <p className="sp-q">Welke exportopdracht (job) verliet het dok?</p>
        <div className="sp-picks">
          {jobs.map((item) => (
            <button key={item.id} className={`fp-chip${job === item.id ? " on" : ""}`} type="button" onClick={() => setJob(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
        <p className="sp-q">Waar zie je dat terug?</p>
        <div className="sp-picks">
          {traceSupports.map((item) => (
            <button key={item.id} className={`fp-chip${supportsPicked.includes(item.id) ? " on" : ""}`} type="button" onClick={() => toggle(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <TaskReadiness ready={ready} missing={!job ? "Kies een job." : "Selecteer minstens twee bijbehorende bewijsregels."} />
      <button className="btn sp-go" type="button" disabled={busy || solved || !ready} onClick={() => onSolve({ job, supports: supportsPicked })}>
        Spoor bevestigen
      </button>
    </div>
  );
}
