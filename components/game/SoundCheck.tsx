"use client";
import { useEffect, useRef, useState } from "react";
import { testSound, unlockSound } from "./audio";
import { readFxVolume, readVoiceVolume, setMixVolume, stopSceneVoice, playSceneRecording } from "./mix";
import { stopNarration, testDeviceVoice } from "./narrate";

/** Same simple controls in the waiting room, office and crisis. No test starts the clock. */
export function SoundCheck({audio,onToggle}:{audio:boolean;onToggle:()=>void}) {
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const [zero,setZero]=useState(false);
  const [fallback,setFallback]=useState(false);
  const generation=useRef(0);
  const testing=useRef(false);
  function stopTest(){
    generation.current++;
    if(testing.current){stopSceneVoice();stopNarration();testing.current=false;}
  }
  useEffect(()=>()=>stopTest(),[]);
  useEffect(()=>{if(!audio){stopTest();setBusy(false);}},[audio]);
  async function checkRecording(){
    return new Promise<boolean>(resolve=>{
      let settled=false;
      const finish=(ok:boolean)=>{if(settled)return;settled=true;window.clearTimeout(timer);resolve(ok);};
      const timer=window.setTimeout(()=>finish(false),4000);
      if(!playSceneRecording("soundcheck",()=>finish(false),()=>finish(true)))finish(false);
    });
  }
  async function check(kind:"signal"|"voice"|"device"){
    stopTest();
    const mine=++generation.current;
    setBusy(true);
    setMessage(kind==="signal"?"Testsignaal starten…":kind==="voice"?"NORA-opname starten…":"Apparaatstem starten…");
    unlockSound();
    const silent=kind==="signal"?readFxVolume()===0:readVoiceVolume()===0;
    setZero(silent);
    if(silent){setBusy(false);setMessage("Het opgeslagen volume staat op nul. Herstel het standaardvolume en test opnieuw.");return;}
    if(kind!=="signal"){stopSceneVoice();stopNarration();testing.current=true;}
    const ok=await (kind==="signal"?testSound():kind==="voice"?checkRecording():testDeviceVoice());
    if(mine!==generation.current)return;
    setBusy(false);
    if(kind==="voice")setFallback(!ok);
    setMessage(ok ? (kind==="signal"?"Testsignaal gestart. Horen jullie het?":kind==="voice"?"NORA-opname gestart. Horen jullie de zin duidelijk?":"Apparaatstem gestart. Horen jullie NORA?") : "Afspelen niet bevestigd. Controleer mediavolume en stille stand en probeer opnieuw. De tekst blijft beschikbaar.");
  }
  return <section className="eth-sound-check" aria-label="Geluid op deze tablet">
    <div className="eth-sound-actions">
      <button className="btn" type="button" aria-pressed={audio} onClick={()=>{stopTest();setBusy(false);setMessage("");setZero(false);setFallback(false);onToggle();}}>{audio?"Geluid aan":"Geluid aanzetten"}</button>
      <button className="btn" type="button" disabled={!audio||busy} onClick={()=>void check("signal")}>Geluid testen</button>
      <button className="btn" type="button" disabled={!audio||busy} onClick={()=>void check("voice")}>Stem testen</button>
    </div>
    <p className="eth-sound-caption">Test vóór de start het geluid. Alle gesproken instructies staan ook in tekst.</p>
    {message&&audio&&<p role="status">{message}</p>}
    {fallback&&audio&&<button className="btn" type="button" disabled={busy} onClick={()=>void check("device")}>Apparaatstem testen</button>}
    {zero&&audio&&<button className="btn" type="button" onClick={()=>{setMixVolume("fx",70);setMixVolume("voice",100);setZero(false);setMessage("Standaardvolume hersteld. Test opnieuw.");}}>Standaardvolume herstellen</button>}
  </section>;
}
