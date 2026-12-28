"use client";
import { useEffect, useRef } from "react";
import type { PlayFile } from "@/lib/types";
import { asSector } from "@/lib/game/sector";
import { useSector } from "./SectorSkin";

/** The current puzzle stays mounted while a previously unlocked file is read. */
export function EvidenceReader({file,onClose}:{file:PlayFile;onClose:()=>void}) {
  const sector=useSector();
  const close=useRef<HTMLButtonElement>(null);
  const content=useRef<HTMLDivElement>(null);
  const latest=useRef(onClose);
  latest.current=onClose;
  useEffect(()=>{
    const previous=document.activeElement instanceof HTMLElement ? document.activeElement : null;
    close.current?.focus();
    const key=(event:KeyboardEvent)=>{
      if(event.key==="Escape"){event.preventDefault();latest.current();}
      if(event.key==="Tab"){
        if(event.shiftKey && document.activeElement===close.current){event.preventDefault();content.current?.focus();}
        else if(!event.shiftKey && document.activeElement===content.current){event.preventDefault();close.current?.focus();}
      }
    };
    document.addEventListener("keydown",key);
    return()=>{
      document.removeEventListener("keydown",key);
      if(previous?.getClientRects().length)previous.focus();
      else document.getElementById("eth-dossier-toggle")?.focus();
    };
  },[]);
  return <div className="eth-evidence-scrim" onClick={onClose}>
    <section className="eth-evidence-reader" role="dialog" aria-modal="true" aria-labelledby="eth-file-title" onClick={event=>event.stopPropagation()}>
      <header><div><small>Bewijsstuk</small><h2 id="eth-file-title">{file.name}</h2></div>
        <button ref={close} className="btn btn-primary" type="button" onClick={onClose}>Terug naar opdracht</button></header>
      <div ref={content} className="eth-evidence-content" tabIndex={0} role="region" aria-label="Inhoud van het bewijsstuk">
        {file.meta && <dl className="eth-evidence-meta">{file.meta.map(row=><div key={row.label}><dt>{row.label}</dt><dd>{asSector(sector,row.value)}</dd></div>)}</dl>}
        <div className="eth-evidence-body">{asSector(sector,file.body)}</div>
      </div>
    </section>
  </div>;
}
