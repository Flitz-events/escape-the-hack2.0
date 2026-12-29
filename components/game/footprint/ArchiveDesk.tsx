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
  const sector = useSector();
  const skin = (text:string)=>asSector(sector,text);
  const clearDraft=useClearDraft();
  const [pins,setPins] = useDraft<ArchivePin[]>("ch1-bays",[]);
  const [index,setIndex] = useState(0);
  const [selected,setSelected] = useState<string|null>(null);
  const [review,setReview] = useState(false);
  const [filter,setFilter]=useState<FilterId>("all");
  const scroll = useRef<HTMLDivElement>(null);
  const question = claims[index];
  const linked = pins.find(pin=>pin.claim===question.id);
  const open = sources.find(source=>source.id===selected);
  const filled = archiveFilled(pins);
  const unavailable = open && pins.some(pin=>pin.id===open.id && pin.claim!==question.id);

  useEffect(()=>{ if(solved)clearDraft("ch1-bays"); },[solved]);
  useEffect(()=>{scroll.current?.scrollTo({top:0});},[index,selected,review]);

  function go(n:number) { setIndex(n);setSelected(null);setReview(false);setFilter("all"); }
  function link() {
    if(!open || unavailable || solved || busy) return;
    const next = linkArchiveSource(pins,question.id,open.id);
    setPins(next);
    if(archiveFilled(next)===claims.length){setReview(true);setSelected(null);}
    else {
      const firstMissing = claims.findIndex(q=>!next.some(pin=>pin.claim===q.id));
      go(firstMissing<0?index:firstMissing);
    }
  }

  return <section className="eth-archive" aria-label="Wat wist KADE?">
    <header className="eth-archive-head">
      <div><p className="kicker">NORA · Wat wist KADE?</p>
        <h2>{review?"Controleer jullie zes verbanden":skin(archiveQuestions[question.id])}</h2>
        {!review&&<details className="eth-archive-tip"><summary>Zoektip voor deze vraag</summary><p>Lees welk soort bron de vraag verlangt. Gebruik de filters en open een bron om te controleren of de informatie de volledige vraag beantwoordt.</p></details>}
        <p>{review?"Bekijk jullie keuzes en pas ze aan als dat nodig is.":"Kies per vraag één bron. Meerdere bronnen kunnen hetzelfde vertellen; let op het gevraagde brontype."}</p></div>
      <div className="eth-archive-counter"><strong>{filled}/6 gekoppeld</strong><progress value={filled} max={claims.length} aria-label="Bronnen gekoppeld"/><span>{review?"Controle":"Vraag "+(index+1)+" van "+claims.length}</span></div>
    </header>
    <div className="eth-archive-scroll" ref={scroll}>
      {review ? <ol className="eth-archive-review">
        {filled<claims.length&&<li role="status" className="eth-review-notice">Nog {claims.length-filled} {claims.length-filled===1?"bron":"bronnen"} koppelen voordat jullie kunnen indienen.</li>}
        {claims.map((q,n)=><li key={q.id}><div><strong>{skin(q.label)}</strong><span>{skin(sources.find(s=>s.id===pins.find(pin=>pin.claim===q.id)?.id)?.title??"Nog niet gekoppeld")}</span></div><div className="eth-archive-review-actions"><button className="btn" type="button" onClick={()=>go(n)}>Wijzigen</button>{!solved&&!busy&&pins.some(pin=>pin.claim===q.id)&&<button className="btn" type="button" onClick={()=>setPins(unlinkArchiveSource(pins,q.id))}>Verwijderen</button>}</div></li>)}
      </ol> : open ? <div className="eth-archive-source">
        <button type="button" className="btn" onClick={()=>setSelected(null)}>← Alle bronnen</button>
        <Mission1SourceContent source={open}/>
        {unavailable && <p role="status">Deze bron is al gekoppeld aan een andere vraag. Bekijk jullie koppelingen of kies een bron van het gevraagde type.</p>}
      </div> : <><nav className="eth-source-filters" aria-label="Filter bronnen op soort">{filters.map(item=><button type="button" key={item.id} className="btn" aria-pressed={filter===item.id} onClick={()=>setFilter(item.id)}>{item.label} <small>{ordered.filter(s=>item.id==="all"||s.kind===item.id).length}</small></button>)}</nav><div className="eth-archive-grid">
        {ordered.filter(source=>filter==="all"||source.kind===filter).map(source=>{
          const other = pins.some(pin=>pin.id===source.id&&pin.claim!==question.id);
          return <button key={source.id} type="button" className={linked?.id===source.id?"on":""} aria-pressed={linked?.id===source.id} onClick={()=>setSelected(source.id)}>
            {sourcePhoto[source.id]&&<img className="eth-source-thumb" src={sourcePhoto[source.id]} alt="" loading="lazy" onError={e=>{e.currentTarget.hidden=true;}}/>}
            <small>{typeLabel[source.kind]}</small><strong>{skin(source.title)}</strong><span>{skin(source.author)}</span><span className={linked?.id===source.id?"eth-source-state linked":other?"eth-source-state used":"eth-source-state"}>{linked?.id===source.id?"Aan deze vraag gekoppeld":other?"Bij andere vraag gekoppeld":"Bekijk bron →"}</span>
          </button>;
        })}
      </div></>}
    </div>
    <footer className="eth-archive-foot">
      {review ? <><button className="btn" type="button" onClick={()=>go(Math.max(0,claims.findIndex(q=>!pins.some(pin=>pin.claim===q.id))))}>{filled<claims.length?"Naar eerste open vraag":"Terug naar vragen"}</button><button type="button" className="btn btn-primary" disabled={busy||solved||filled!==claims.length} onClick={()=>onSolve({pins})}>Verbanden indienen</button></> :
        <><button className="btn" type="button" disabled={index===0||busy} onClick={()=>go(index-1)}>Vorige vraag</button>
        <button className="btn" type="button" onClick={()=>{setReview(true);setSelected(null);}}>Bekijk koppelingen</button>
        {open?<button className="btn btn-primary" type="button" disabled={busy||solved||Boolean(unavailable)} onClick={link}>Bron koppelen</button>:
          linked?<button className="btn btn-primary" type="button" onClick={()=>index===claims.length-1?setReview(true):go(index+1)}>Volgende vraag</button>:<span>Kies eerst een bron.</span>}</>}
    </footer>
  </section>;
}
