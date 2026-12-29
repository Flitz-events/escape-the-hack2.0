"use client";
import { useState } from "react";
import { cinematicMedia } from "@/lib/game/media";

type FilmId=keyof typeof cinematicMedia;
/** Optional, silent film. Nothing here changes the puzzle, session or timer. */
export function CinematicFilm({id}:{id:FilmId}){
  const film=cinematicMedia[id];
  const [open,setOpen]=useState(false);
  const [failed,setFailed]=useState(false);
  return <details className="eth-cine-film" onToggle={event=>setOpen(event.currentTarget.open)}>
    <summary><span className="eth-film-play" aria-hidden="true">▶</span>{film.label} <small>{`${film.seconds} sec · optioneel`}</small></summary>
    {open&&<div className="eth-film-box">{failed?<p role="status">Film niet beschikbaar. Jullie kunnen gewoon doorgaan.</p>:<video src={film.path} poster={film.poster} preload="none" playsInline muted controls aria-label={film.label} onError={()=>setFailed(true)}/>}
      <p>Filmische sfeerbeelden, geen bewijsstukken. Zonder gesproken tekst of nieuw geluid.</p>
    </div>}
  </details>;
}
