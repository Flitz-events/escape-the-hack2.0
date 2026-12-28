"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Speech } from "@/lib/game/story";
import { playMessage, unlockSound } from "./audio";
import { playSceneRecording, stopSceneVoice } from "./mix";
import { narrate, stopNarration } from "./narrate";
import { sceneVoice } from "@/lib/game/media";

export function KadeTransmission({
  scene,
  audio,
  onDone,
  videoSrc,
}: {
  scene: Speech;
  audio: boolean;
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
      setAudioStatus("De apparaatstem wordt geprobeerd; de tekst blijft zichtbaar.");
      let index = 0;
      const next = () => {
        if (mine !== generation.current || index >= current.lines.length) return;
        const line = current.lines[index++];
        narrate(line, true, next, nora ? "nora" : "kade", fromTap && index === 1);
      };
      next();
    };
    if (forceDevice || !sceneVoice(current.id)) { playDevice(); return; }
    if (!playSceneRecording(current.id, () => {
      if(mine !== generation.current)return;
      // Autoplay rejection on iPad is not proof that the recording is broken.
      if(!fromTap){setAudioStatus("Tik op Stem afspelen om de opname te horen.");return;}
      setDeviceFallback(true);
      setAudioStatus("De opname kon niet starten. Tik op Apparaatstem afspelen of lees de tekst.");
    }, () => {if(mine === generation.current)setAudioStatus("Opname speelt.");},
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

  if (scene.id === "m2") {
    return <SupplierBrief scene={scene} onReplay={audio ? () => play(true,deviceFallback) : undefined} replayLabel={deviceFallback?"Apparaatstem afspelen":"Stem afspelen"} audioStatus={audio?audioStatus:""} onDone={onDone} />;
  }

  return (
    <div className="kade">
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
        <p className="kicker">{scene.kicker} · {nora ? "NORA" : "KADE"}</p>
        <h2>{scene.title}</h2>
        {scene.lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
        {scene.id === "k3" && (
          <div className="stack">
            {["planning-nexora-day.xlsx", "contracten-nexora.pdf", "crew-dokzaal.xlsx"].map((file) => (
              <div key={file} className="token"><small>Vergrendeld</small>{file}</div>
            ))}
          </div>
        )}
        {scene.learn && (
          <div className="stack">
            <div className="token"><small>Wat gebeurde er?</small>{scene.learn.deed}</div>
            <div className="token"><small>Waarom was dit gevaarlijk?</small>{scene.learn.hoe}</div>
            <div className="token"><small>Wat doe je op je eigen werk anders?</small>{scene.learn.voorkom}</div>
          </div>
        )}
        {audio&&audioStatus&&<p className="eth-voice-status" role="status">{audioStatus}</p>}
        <div className="row">
          {audio && <button className="btn" type="button" onClick={() => play(true,deviceFallback)}>{deviceFallback?"Apparaatstem afspelen":"Stem afspelen"}</button>}
          <button className="btn btn-primary" type="button" onClick={onDone}>{scene.continueLabel}</button>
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
  onReplay,
  audioStatus,
  replayLabel,
  onDone,
}: {
  scene: Speech;
  onReplay?: () => void;
  audioStatus: string;
  replayLabel: string;
  onDone: () => void;
}) {
  return (
    <div className="m2-brief">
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
        {scene.lines.map((line) => <p key={line}>{line}</p>)}
        <div className="m2-task">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /></svg>
          <div>
            <strong>Jullie opdracht</strong>
            <p>Onderzoek de beschikbare informatie en ontdek welk bericht echt van Helix Events afkomstig is.</p>
          </div>
        </div>
        <div className="m2-facts">
          <span><b>Berichten</b><small>E-mails en bijlagen</small></span>
          <span><b>Leverancier</b><small>Helix Events</small></span>
          <span><b>Let op details</b><small>Afzender, links en bijlagen</small></span>
        </div>
        {audioStatus&&<p className="eth-voice-status" role="status">{audioStatus}</p>}
        <div className="m2-actions">
          {onReplay && <button className="btn" type="button" onClick={onReplay}>{replayLabel}</button>}
          <button className="btn btn-primary" type="button" onClick={onDone}>{scene.continueLabel}</button>
        </div>
      </div>
    </div>
  );
}
