"use client";

import { useEffect, useRef, useState } from "react";
import { asSector } from "@/lib/game/sector";
import { useSector } from "./SectorSkin";
import { CASE_REFERENCE } from "@/lib/game/narrative";
import { readVoiceVolume, duckMusic } from "./mix";
import { CinematicFilm } from "./CinematicFilm";

type Cue = { t: number; text: string };

const VIDEO_SRC = "/mara-intro.mp4?v=20";
const POSTER_SRC = "/mara-briefing.jpg";

const SCRIPT: Cue[] = [
  { t: 0, text: "Goedemorgen en welkom bij Nexora Technologies." },
  { t: 3, text: "Mijn naam is Mara de Vries en ik ben operationeel manager." },
  { t: 6.35, text: "Fijn dat jullie zo snel beschikbaar waren." },
  { t: 8.85, text: "Ik zal meteen ter zake komen." },
  { t: 11.03, text: "Gisteren ontvingen wij een verontrustend bericht van een externe partij. Zij beschikten over informatie waarvan wij dachten dat deze uitsluitend binnen onze organisatie bekend was." },
  { t: 19.56, text: "Hoe die informatie daar terecht is gekomen, weten we niet." },
  { t: 22.8, text: "Misschien is er ergens iets onbedoeld gedeeld. Misschien is er meer aan de hand." },
  { t: 27.31, text: "Daarom hebben wij jullie ingeschakeld." },
  { t: 29.66, text: "Jullie krijgen toegang tot onze interne werkomgeving. Hier vinden jullie onze e-mails, documenten, agenda's, medewerkersinformatie en leveranciersgegevens." },
  { t: 38.48, text: "Ik wil dat jullie onderzoeken wat er precies is gebeurd." },
  { t: 41.3, text: "Bekijk de informatie, leg verbanden en controleer alles wat jullie verdacht vinden." },
  { t: 45.58, text: "Verzamel bewijsmateriaal en trek niet te snel conclusies." },
  { t: 49, text: "En nog iets: ga zorgvuldig om met onverwachte berichten of bestanden. We weten op dit moment niet of onze omgeving volledig veilig is." },
  { t: 56.18, text: "Ik reken op jullie." },
  { t: 57.77, text: "Succes." },
];

export function Briefing({ audio, onToggleAudio, onStart }: {
  audio: boolean;
  onToggleAudio: () => void;
  onStart: () => void;
}) {
  const sector = useSector();
  const skin = (text: string) => asSector(sector, text);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cues, setCues] = useState<Cue[]>(SCRIPT);
  const [time, setTime] = useState(0);
  const [missing, setMissing] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [message, setMessage] = useState("");
  const [captions, setCaptions] = useState(true);
  const caption = [...cues].reverse().find(cue => time >= cue.t)?.text ?? "";

  useEffect(() => {
    let active = true;
    fetch("/mara-intro.json?v=20").then(r => r.ok ? r.json() : Promise.reject())
      .then((data: { cues?: Cue[] }) => { if (active && data.cues?.length) setCues(data.cues); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = !audio;
  }, [audio]);

  useEffect(()=>{const sync=()=>{if(videoRef.current)videoRef.current.volume=readVoiceVolume()/100;};sync();window.addEventListener("eth-mix",sync);return()=>window.removeEventListener("eth-mix",sync);},[]);
  useEffect(()=>{duckMusic(playing&&audio);return()=>duckMusic(false);},[playing,audio]);

  async function play() {
    const video = videoRef.current;
    if (!video || missing) return;
    if (!video.paused && !video.ended) { video.pause(); return; }
    if (video.ended) video.currentTime = 0;
    video.muted = !audio;
    try { await video.play(); setMessage(""); }
    catch { setMessage("Afspelen is niet gelukt. Probeer de videoknop opnieuw of lees de briefing hieronder."); }
  }

  return (
    <section className="eth-briefing" aria-label="Vertrouwelijke briefing">
      <div className="eth-briefing-inner">
        <header><p className="kicker">{skin("Nexora Technologies")} · vertrouwelijk</p><h1>Mara heeft jullie hulp nodig</h1></header>
        <div className="eth-briefing-video">
          {!missing ? <>
            <video ref={videoRef} src={VIDEO_SRC} poster={POSTER_SRC} playsInline controls preload="metadata" muted={!audio}
              onTimeUpdate={e=>setTime(e.currentTarget.currentTime)}
              onPlay={()=>{setPlaying(true);setMessage("");}} onPause={()=>setPlaying(false)}
              onEnded={()=>setPlaying(false)} onError={()=>{setMissing(true);setPlaying(false);}} />
            <div className="eth-briefing-controls">
              <button type="button" className="btn" onClick={()=>void play()}>{playing?"Pauzeren":"Video afspelen"}</button>
              <button type="button" className="btn" aria-pressed={audio} onClick={onToggleAudio}>{audio?"Geluid aan":"Geluid aanzetten"}</button>
              <button type="button" className="btn" aria-pressed={captions} onClick={()=>setCaptions(c=>!c)}>Ondertiteling {captions?"aan":"uit"}</button>
            </div>
            {captions && <p className="eth-briefing-caption">{skin(caption)}</p>}
          </> : <p role="status">Video niet beschikbaar. Lees de briefing hieronder; jullie kunnen gewoon verder.</p>}
          {message && <p role="status">{message}</p>}
          <details open={missing || undefined}><summary>Briefing lezen</summary><div>{cues.map(line=><p key={line.t}>{skin(line.text)}</p>)}</div></details>
        </div>
        <aside className="eth-briefing-goal">
          <h2>Jullie opdracht</h2>
          <p>Een externe partij kende interne details van {skin("Nexora Day")}. De voorbereiding van het evenement en de samenwerking met leveranciers kunnen daardoor in gevaar komen. Jullie zijn het ingehuurde onderzoeksteam.</p>
          <p>Onderzoek het spoor rond de interne planning <strong>{skin(CASE_REFERENCE)}</strong>. Wie had toegang en hoe kwam informatie buiten de organisatie?</p>
          <ol><li>Ontdek welke informatie is gelekt en hoe.</li><li>Verzamel bewijs en stop de dreiging.</li><li>Maak de systemen weer veilig.</li></ol>
          <p>Begin met de kantooromgeving. NORA vertelt steeds wat jullie hierna moeten doen. De crisisklok start pas na het incident.</p>
          <CinematicFilm id="opening"/>
          <button className="btn btn-primary eth-briefing-start" type="button" onClick={onStart}>Start het onderzoek</button>
        </aside>
      </div>
    </section>
  );
}
