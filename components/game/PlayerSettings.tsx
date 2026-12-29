"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { readSoundSet, setSoundSet, soundSets, type SoundSetId } from "./audio";
import { readVoicePreset, setVoicePreset, voicePresets, type VoicePresetId } from "./narrate";
import { SoundCheck } from "./SoundCheck";
import { readMusicVolume, readVoiceVolume, readFxVolume, setMixVolume } from "./mix";
import type { ReadingSize } from "@/lib/game/player-ui";

export function PlayerSettings({ audio, reading, onAudio, onReading, onClose, support, supportOnly=false }: {
  support?: ReactNode;
  supportOnly?: boolean;
  audio: boolean;
  reading: ReadingSize;
  onAudio: () => void;
  onReading: (size: ReadingSize) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const closeLatest = useRef(onClose);
  closeLatest.current = onClose;
  const [soundSet, chooseSoundSet] = useState<SoundSetId>("bureau");
  const [voice, chooseVoice] = useState<VoicePresetId>("helder");
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenAvailable, setFullscreenAvailable] = useState(false);
  const [message, setMessage] = useState("");
  const [volumes,setVolumes]=useState({music:25,voice:100,fx:45});
  function updateVolume(kind:"music"|"voice"|"fx",value:number){setVolumes(current=>({...current,[kind]:value}));setMixVolume(kind,value);}
  useEffect(()=>{const sync=()=>setVolumes({music:readMusicVolume(),voice:readVoiceVolume(),fx:readFxVolume()});sync();window.addEventListener("eth-mix",sync);return()=>window.removeEventListener("eth-mix",sync);},[]);

  useEffect(() => {
    chooseSoundSet(readSoundSet());
    chooseVoice(readVoicePreset());
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const sync = () => {
      setFullscreen(Boolean(document.fullscreenElement));
      setFullscreenAvailable(Boolean(document.fullscreenEnabled && document.documentElement.requestFullscreen));
    };
    sync();
    document.addEventListener("fullscreenchange", sync);
    close.current?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); closeLatest.current(); return; }
      if (event.key !== "Tab") return;
      const focusable = Array.from(dialog.current?.querySelectorAll<HTMLElement>("button:not([disabled]), select:not([disabled]), input:not([disabled]), summary") ?? []).filter(el=>el.getClientRects().length>0);
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("fullscreenchange", sync);
      previous?.focus();
    };
  }, []);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.fullscreenEnabled && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else { setMessage("Volledig scherm is niet beschikbaar op dit toestel. Je kunt gewoon verder spelen."); return; }
      setMessage("");
    } catch { setMessage("Volledig scherm is niet gelukt. Je kunt gewoon verder spelen."); }
  }

  return (
    <div className="eth-settings-scrim" onClick={onClose}>
      <section ref={dialog} className="eth-settings-dialog" role="dialog" aria-modal="true" aria-labelledby="eth-settings-title" onClick={event => event.stopPropagation()}>
        <header><h2 id="eth-settings-title">{supportOnly?"Hulp":"Instellingen"}</h2><button className="btn" ref={close} type="button" onClick={onClose}>Sluiten</button></header>
        {support}
        {!supportOnly && <>
        <SoundCheck audio={audio} onToggle={onAudio}/>
        <div className="eth-volume-controls" aria-label="Volume per geluidsbron">{([{id:"music",label:"Achtergrondmuziek"},{id:"voice",label:"Gesproken uitleg"},{id:"fx",label:"Geluidseffecten"}] as const).map(item=><label key={item.id}><span>{item.label} <output>{volumes[item.id]}%</output></span><input type="range" min={0} max={100} step={5} value={volumes[item.id]} aria-label={item.label} onChange={event=>updateVolume(item.id,Number(event.target.value))}/></label>)}</div>
        <details className="eth-sound-advanced"><summary>Extra geluidsinstellingen</summary>
          <label className="eth-setting"><span><strong>Geluidseffecten</strong></span><select value={soundSet} onChange={event => { const next = event.target.value as SoundSetId; setSoundSet(next, false); chooseSoundSet(next); }}>{soundSets.map(set => <option value={set.id} key={set.id}>{set.label}</option>)}</select></label>
          <label className="eth-setting"><span><strong>Apparaatstem</strong><small>Alleen voor dialogen zonder vaste opname.</small></span><select value={voice} onChange={event => { const next = event.target.value as VoicePresetId; setVoicePreset(next); chooseVoice(next); }}>{voicePresets.map(preset => <option value={preset.id} key={preset.id}>{preset.label}</option>)}</select></label>
        </details>
        <label className="eth-setting"><span><strong>Leesbaarheid</strong><small>Vergroot opdrachten en geselecteerde bewijsdetails.</small></span><select value={reading} onChange={event => onReading(event.target.value === "large" ? "large" : "normal")}><option value="normal">Normaal</option><option value="large">Grotere tekst</option></select></label>
        <div className="eth-setting"><div><h3>Scherm</h3><p>{fullscreenAvailable ? "Gebruik het hele scherm als dit prettig is." : "Volledig scherm wordt niet ondersteund door dit toestel."}</p></div><button className="btn" type="button" disabled={!fullscreenAvailable} onClick={() => void toggleFullscreen()}>{fullscreen ? "Normaal scherm" : "Volledig scherm"}</button></div>
        {message && <p role="status">{message}</p>}
        </>}
        <button className="btn btn-primary" type="button" onClick={onClose}>Terug naar het spel</button>
      </section>
    </div>
  );
}
