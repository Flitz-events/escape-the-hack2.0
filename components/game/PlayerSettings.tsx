"use client";

import { useEffect, useRef, useState } from "react";
import { readSoundSet, setSoundSet, soundSets, testSound, type SoundSetId } from "./audio";
import { readVoicePreset, setVoicePreset, voicePresets, type VoicePresetId } from "./narrate";
import type { ReadingSize } from "@/lib/game/player-ui";

export function PlayerSettings({ audio, reading, onAudio, onReading, onClose }: {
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
  const [audioTest,setAudioTest] = useState("");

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
      const focusable = Array.from(dialog.current?.querySelectorAll<HTMLElement>("button:not([disabled]), select:not([disabled])") ?? []);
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
        <header><h2 id="eth-settings-title">Instellingen</h2><button className="btn" ref={close} type="button" onClick={onClose}>Sluiten</button></header>
        <div className="eth-setting">
          <div><h3>Geluid</h3><p>Stemmen, muziek en geluidseffecten op dit toestel.</p></div>
          <button className="btn" aria-pressed={audio} type="button" onClick={onAudio}>{audio ? "Geluid aan" : "Geluid uit"}</button>
        </div>
        <label className="eth-setting"><span><strong>Geluidseffecten</strong><small>Wijzigt alleen de klank van meldingen.</small></span><select value={soundSet} onChange={event => { const next = event.target.value as SoundSetId; setSoundSet(next, false); chooseSoundSet(next); }}>{soundSets.map(set => <option value={set.id} key={set.id}>{set.label}</option>)}</select></label>
        <label className="eth-setting"><span><strong>Apparaatstem</strong><small>Voor dialogen zonder vaste opname.</small></span><select value={voice} onChange={event => { const next = event.target.value as VoicePresetId; setVoicePreset(next); chooseVoice(next); }}>{voicePresets.map(preset => <option value={preset.id} key={preset.id}>{preset.label}</option>)}</select></label>
        <button type="button" className="btn" disabled={!audio} onClick={() => { setAudioTest("Testsignaal starten…"); void testSound().then(ok=>setAudioTest(ok?"Testsignaal gestart. Hoor je niets? Controleer het mediavolume en de stille stand van de iPad.":"Geluid kon niet starten. Zet het toestelvolume hoger en probeer opnieuw.")); }}>Geluid testen</button>
        {audioTest && <p role="status">{audioTest}</p>}
        <label className="eth-setting"><span><strong>Leesbaarheid</strong><small>Vergroot opdrachten en geselecteerde bewijsdetails.</small></span><select value={reading} onChange={event => onReading(event.target.value === "large" ? "large" : "normal")}><option value="normal">Normaal</option><option value="large">Grotere tekst</option></select></label>
        <div className="eth-setting"><div><h3>Scherm</h3><p>{fullscreenAvailable ? "Gebruik het hele scherm als dit prettig is." : "Volledig scherm wordt niet ondersteund door dit toestel."}</p></div><button className="btn" type="button" disabled={!fullscreenAvailable} onClick={() => void toggleFullscreen()}>{fullscreen ? "Normaal scherm" : "Volledig scherm"}</button></div>
        {message && <p role="status">{message}</p>}
        <button className="btn btn-primary" type="button" onClick={onClose}>Terug naar het spel</button>
      </section>
    </div>
  );
}
