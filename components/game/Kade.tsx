"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Speech } from "@/lib/game/story";
import { playMessage, unlockSound } from "./audio";
import { playSceneRecording, stopSceneVoice } from "./mix";
import { narrate, stopNarration } from "./narrate";
import { sceneVoice } from "@/lib/game/media";
import { transmissionExcerpt } from "@/lib/game/experience";
import { NarrativeCue } from "./IncidentNarrative";

export function KadeTransmission({
  scene,
  audio,
  busy = false,
  onDone,
  videoSrc,
}: {
  scene: Speech;
  audio: boolean;
  busy?: boolean;
  onDone: () => void;
  videoSrc?: string;
}) {
  const [audioStatus, setAudioStatus] = useState("");
  const [deviceFallback,setDeviceFallback]=useState(false);
  const nora = scene.speaker === "nora";
  const sceneRef = useRef(scene);
  sceneRef.current = scene;
  const generation = useRef(0);

  const play = useCallback((fromTap: boolean, forceDevice=false) => {
    const current = sceneRef.current;
    const mine = ++generation.current;
    stopNarration();
    stopSceneVoice();
    if (!audio) return;
    if (fromTap) unlockSound();
    setAudioStatus("Spraak starten…");
    const playDevice = () => {
      if (mine !== generation.current) return;
      setAudioStatus("Apparaatstem gevraagd. De tekst blijft zichtbaar.");
      let index = 0;
      const next = () => {
        if (mine !== generation.current) return;
        if (index >= current.lines.length) {setAudioStatus("Spraak afgerond.");return;}
        const line = current.lines[index++];
        narrate(line, true, next, nora ? "nora" : "kade", fromTap && index === 1);
      };
      next();
    };
    // Mission 2 text changed after the pilot; its original recording contains the reversed question.
    if (forceDevice || current.id === "m2" || !sceneVoice(current.id)) { playDevice(); return; }
    if (!playSceneRecording(current.id, () => {
      if(mine !== generation.current)return;
      // Autoplay rejection on iPad is not proof that the recording is broken.
      if(!fromTap){setAudioStatus("Tik op Stem afspelen om de opname te horen.");return;}
      setDeviceFallback(true);
      setAudioStatus("De opname kon niet starten. Tik op Apparaatstem afspelen of lees de tekst.");
    }, () => {if(mine === generation.current)setAudioStatus("Opname gestart. Controleer het mediavolume als je niets hoort.");},
       () => {if(mine === generation.current)setAudioStatus("");})) playDevice();
  }, [audio,nora]);

  useEffect(() => {
    setDeviceFallback(false);
    if (audio) {
      if (scene.id === "m2") playMessage();
      play(false);
    } else setAudioStatus("");
    return () => { generation.current += 1; stopSceneVoice(); stopNarration(); };
  }, [scene.id,audio,play]);

  function stop() { generation.current += 1; stopSceneVoice(); stopNarration(); setAudioStatus("Spraak gestopt."); }

  if (scene.id === "m2") {
    return <SupplierBrief scene={scene} busy={busy} onReplay={audio ? () => play(true,deviceFallback) : undefined} onStop={audio ? stop : undefined} replayLabel={deviceFallback?"Apparaatstem afspelen":"Stem afspelen"} audioStatus={audio?audioStatus:""} onDone={onDone} />;
  }

  return (
    <div className={`kade eth-transmission ${nora?"nora-signal":"kade-signal"}`}>
      {videoSrc && !nora ? (
        <video className="kade-portrait" src={videoSrc} autoPlay playsInline muted={!audio} />
      ) : nora ? (
        <div className="kade-portrait nora-portrait" aria-hidden>
          <span className="nora-ring" />
          <span className="nora-core" />
        </div>
      ) : (
        <div className="kade-portrait kade-live" aria-hidden>
          <img src="/kade.jpg" alt="" />
          <span className="cine-noise" />
        </div>
      )}
      <div className="stack kade-copy">
        <p className="kicker">{scene.kicker === (nora ? "NORA" : "KADE") ? scene.kicker : `${scene.kicker} · ${nora ? "NORA" : "KADE"}`}</p>
        <h2>{scene.title}</h2>
        {!nora&&<NarrativeCue scene={scene}/>}
        <TransmissionCopy key={scene.id} scene={scene}/>
        {scene.id === "k3" && (
          <div className="stack">
            {["planning-nexora-day.xlsx", "contracten-nexora.pdf", "crew-dokzaal.xlsx"].map((file) => (
              <div key={file} className="token"><small>Vergrendeld</small>{file}</div>
            ))}
          </div>
        )}
        {nora&&<NarrativeCue scene={scene}/>}
        {audio&&audioStatus&&<p className="eth-voice-status" role="status">{audioStatus}</p>}
        <div className="row">
          {audio && <button className="btn" type="button" onClick={() => play(true,deviceFallback)}>{deviceFallback?"Apparaatstem afspelen":"Stem afspelen"}</button>}
          {audio && <button className="btn" type="button" onClick={stop}>Spraak stoppen</button>}
          <button className="btn btn-primary" type="button" disabled={busy} onClick={onDone}>{busy ? "Bezig met verwerken…" : scene.continueLabel}</button>
        </div>
      </div>
    </div>
  );
}

export function NoraStrip({ text }: { text: string }) {
  return (
    <div className="nora-strip">
      <span className="nora-mark" aria-hidden />
      <p><strong>NORA</strong> {text}</p>
    </div>
  );
}

function SupplierBrief({
  scene,
  busy,
  onReplay,
  onStop,
  audioStatus,
  replayLabel,
  onDone,
}: {
  scene: Speech;
  busy: boolean;
  onReplay?: () => void;
  onStop?: () => void;
  audioStatus: string;
  replayLabel: string;
  onDone: () => void;
}) {
  return (
    <div className="m2-brief eth-transmission kade-signal">
      <figure className="m2-shot">
        <img src="/kade/kade-portrait.jpg" alt="" />
        <span className="m2-tag tl">Unknown<br />threat<br />tracked</span>
        <span className="m2-tag tr">
          Helix<br />supplier
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l9 16H3z" /><path d="M12 9v5" /></svg>
        </span>
        <span className="m2-tag bl">Supply chain<br />infiltration<small>Nexora network</small></span>
        <div className="m2-film">
          <img src="/m2/port.jpg" alt="" />
          <img src="/m2/helix.jpg" alt="" />
          <img src="/m2/keys.jpg" alt="" />
        </div>
      </figure>
      <div className="m2-copy">
        <p className="kicker">{scene.kicker}</p>
        <h2>{scene.title}</h2>
        <NarrativeCue scene={scene}/>
        <TransmissionCopy key={scene.id} scene={scene}/>
        {audioStatus&&<p className="eth-voice-status" role="status">{audioStatus}</p>}
        <div className="m2-actions">
          {onReplay && <button className="btn" type="button" onClick={onReplay}>{replayLabel}</button>}
          {onStop && <button className="btn" type="button" onClick={onStop}>Spraak stoppen</button>}
          <button className="btn btn-primary" type="button" disabled={busy} onClick={onDone}>{busy ? "Bezig met verwerken…" : scene.continueLabel}</button>
        </div>
      </div>
    </div>
  );
}

function TransmissionCopy({scene}:{scene:Speech}) {
  const excerpt=transmissionExcerpt(scene);
  return <section className="eth-transmission-copy" aria-label="Bericht">
    <div className="eth-transmission-channel"><span aria-hidden="true" className="eth-signal-dot"/><strong>{scene.speaker==="nora"?"NORA · beveiligd bericht":"KADE · onderschept bericht"}</strong></div>
    <div className="eth-transmission-quote">{excerpt.map((line,i)=><p key={i}>{line}</p>)}</div>
    {excerpt.length<scene.lines.length&&<details className="eth-transcript"><summary>Lees het volledige bericht</summary>{scene.lines.map((line,i)=><p key={i}>{line}</p>)}</details>}
  </section>;
}
