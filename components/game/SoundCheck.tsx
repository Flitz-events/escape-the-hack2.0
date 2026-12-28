"use client";
import { useState } from "react";
import { testSound, unlockSound } from "./audio";
import { readFxVolume, readVoiceVolume, setMixVolume, stopSceneVoice } from "./mix";
import { testDeviceVoice } from "./narrate";

/** Same simple controls in the waiting room, office and crisis. No test starts the clock. */
export function SoundCheck({audio,onToggle}:{audio:boolean;onToggle:()=>void}) {
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const [zero,setZero]=useState(false);
  async function check(kind:"signal"|"voice"){
    setBusy(true);
    setMessage(kind==="signal"?"Testsignaal starten…":"Apparaatstem starten…");
    unlockSound();
    const silent=kind==="signal"?readFxVolume()===0:readVoiceVolume()===0;
    setZero(silent);
    if(silent){setBusy(false);setMessage("Het opgeslagen volume staat op nul. Herstel het standaardvolume en test opnieuw.");return;}
    if(kind==="voice")stopSceneVoice();
    const ok=await (kind==="signal"?testSound():testDeviceVoice());
    setBusy(false);
    setMessage(ok ? (kind==="signal"?"Testsignaal gestart. Horen jullie het?":"De apparaatstem is gestart. Horen jullie NORA?") : "Afspelen niet bevestigd. Tik opnieuw, controleer mediavolume en stille stand. Je kunt altijd verder met de tekst.");
  }
  return <section className="eth-sound-check" aria-label="Geluid op deze tablet">
    <div className="eth-sound-actions">
      <button className="btn" type="button" aria-pressed={audio} onClick={()=>{setMessage("");setZero(false);onToggle();}}>{audio?"Geluid aan":"Geluid aanzetten"}</button>
      <button className="btn" type="button" disabled={!audio||busy} onClick={()=>void check("signal")}>Geluid testen</button>
      <button className="btn" type="button" disabled={!audio||busy} onClick={()=>void check("voice")}>Stem testen</button>
    </div>
    <p className="eth-sound-caption">Test vóór de start het geluid. Alle gesproken instructies staan ook in tekst.</p>
    {message&&audio&&<p role="status">{message}</p>}
    {zero&&audio&&<button className="btn" type="button" onClick={()=>{setMixVolume("fx",70);setMixVolume("voice",100);setZero(false);setMessage("Standaardvolume hersteld. Test opnieuw.");}}>Standaardvolume herstellen</button>}
  </section>;
}
