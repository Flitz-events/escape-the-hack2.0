"use client";
import { useEffect, useRef, useState } from "react";
import { claims, sources } from "@/lib/game/footprint";
import { archiveFilled, archiveQuestions, archiveSources, linkArchiveSource, unlinkArchiveSource, type ArchivePin } from "@/lib/game/archive-guide";
import { asSector } from "@/lib/game/sector";
import { useSector } from "../SectorSkin";
import { useClearDraft, useDraft } from "./draft";
import { Mission1SourceContent } from "./SourceViewer";
import { filters, sourcePhoto, type FilterId, typeLabel } from "./meta";
import "./desk.css";

const ordered = archiveSources();

export function ArchivePuzzle({solved,busy,onSolve}:{solved:boolean;busy:boolean;onSolve:(payload:unknown)=>void}) {
  const sector=useSector();
  const skin=(value:string)=>asSector(sector,value);
  const clearDraft=useClearDraft();
  const [pins,setPins]=useDraft<ArchivePin[]>("ch1-bays",[]);
  const [index,setIndex]=useState(0);
  const [selected,setSelected]=useState<string|null>(null);
  const [filter,setFilter]=useState<FilterId>("all");
  const [query,setQuery]=useState("");
  const viewer=useRef<HTMLDivElement>(null);
  const question=claims[index];
  const open=sources.find(source=>source.id===selected);
  const filled=archiveFilled(pins);
  const unavailable=Boolean(open&&pins.some(pin=>pin.id===open.id&&pin.claim!==question.id));
  const needle=query.trim().toLowerCase();
  const visible=ordered.filter(source=>(filter==="all"||source.kind===filter)&&skin(`${source.title} ${source.author}`).toLowerCase().includes(needle));
  useEffect(()=>{ if(solved)clearDraft("ch1-bays"); },[solved]);
  useEffect(()=>{viewer.current?.scrollTo({top:0});},[selected]);
  function link(){
    if(!open||unavailable||solved||busy)return;
    const next=linkArchiveSource(pins,question.id,open.id);
    setPins(next);
    const missing=claims.findIndex(q=>!next.some(pin=>pin.claim===q.id));
    if(missing>=0)setIndex(missing);
    setSelected(null);
  }
  return <section className="eth-archive eth-archive-integrated" aria-label="Wat wist KADE?">
    <div className="eth-research-space">
      <aside className="eth-research-panel eth-research-sources" aria-label="Alle bronnen">
        <header><h2>Bronnen</h2><small>{ordered.length} beschikbaar</small></header>
        <label className="eth-guided-search">Zoek bronnen<input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Titel of auteur"/></label>
        <nav className="eth-source-filters" aria-label="Filter bronnen op soort">{filters.map(item=><button type="button" key={item.id} className="btn" aria-pressed={filter===item.id} onClick={()=>setFilter(item.id)}>{item.label}</button>)}</nav>
        <div className="eth-research-list">{visible.map(source=>{
          const pin=pins.find(item=>item.id===source.id);
          return <button key={source.id} type="button" className={selected===source.id?"on":""} aria-pressed={selected===source.id} onClick={()=>setSelected(source.id)}>
            {sourcePhoto[source.id]&&<img src={sourcePhoto[source.id]} alt="" loading="lazy" onError={e=>{e.currentTarget.hidden=true;}}/>}
            <span><small>{typeLabel[source.kind]}</small><strong>{skin(source.title)}</strong><small>{skin(source.author)}</small>{pin&&<em>Gekoppeld</em>}</span>
          </button>;
        })}{visible.length===0&&<p>Geen bronnen gevonden.</p>}</div>
      </aside>
      <section className="eth-research-panel eth-research-view" aria-label="Bron bekijken">
        <header><h2>Bekijk bron</h2>{open&&<small>{typeLabel[open.kind]}</small>}</header>
        <div className="eth-research-scroll" ref={viewer}>{open?<div className="eth-archive-source"><Mission1SourceContent source={open}/>{unavailable&&<p role="status">Deze bron is al aan een andere vraag gekoppeld. Kies die vraag om de koppeling te wijzigen.</p>}</div>:<p className="eth-research-empty">Kies eerst een bron. Lees deze en koppel hem aan een onderzoeksvraag.</p>}</div>
      </section>
      <aside className="eth-research-panel eth-research-board" aria-label="Onderzoeksbord">
        <header><h2>Onderzoeksbord</h2><small>{filled}/{claims.length} gekoppeld</small></header>
        <progress value={filled} max={claims.length} aria-label="Bronnen gekoppeld"/>
        <div className="eth-research-list">{claims.map((q,n)=>{
          const pin=pins.find(item=>item.claim===q.id);
          const source=sources.find(item=>item.id===pin?.id);
          return <div key={q.id} className={n===index?"eth-board-question on":"eth-board-question"}><button type="button" aria-current={n===index?"step":undefined} onClick={()=>{setIndex(n);if(pin)setSelected(pin.id);}}><span>{pin?"✓":n+1}</span><span><strong>{skin(q.label)}</strong><small>{source?skin(source.title):"Nog open"}</small></span></button>{pin&&!solved&&!busy&&<button type="button" className="eth-unlink" aria-label={`Koppeling verwijderen: ${skin(q.label)}`} onClick={()=>setPins(current=>unlinkArchiveSource(current,q.id))}>×</button>}</div>;
        })}</div>
        <div className="eth-research-question"><small>Vraag {index+1} van {claims.length}</small><strong>{skin(archiveQuestions[question.id])}</strong><p>Let op het brontype. Eén bron per vraag.</p></div>
        <button type="button" className="btn btn-primary" disabled={busy||solved||!open||unavailable} onClick={link}>Koppel aan dossier</button>
      </aside>
    </div>
    <footer className="eth-archive-foot"><span>{filled===claims.length?"Controleer jullie zes verbanden.":`${claims.length-filled} koppelingen open`}</span><button type="button" className="btn btn-primary" disabled={busy||solved||filled!==claims.length} onClick={()=>onSolve({pins})}>Verbanden indienen</button></footer>
  </section>;
}
