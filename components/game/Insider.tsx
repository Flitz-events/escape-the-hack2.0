"use client";

import { QuestionStepper } from "./QuestionStepper";
import { nextCameraFrame, toggleCameraSelection } from "@/lib/game/guided-ui";
import { useTeamScope, useTeamDraft, useClearTeamDraft } from "./TeamDraft";
import { useEffect, useState, type ReactNode } from "react";
import {
  accessRows,
  causes,
  chatLines,
  documents,
  intents,
  noraInsider,
  people,
  placeChoices,
  proof,
  sections,
  shareHistory,
  wall,
} from "@/lib/game/insider";
import { Pick, TaskCue, TaskReadiness, ReturnToTask, TaskTabLabel } from "./puzzles/ui";

function ChoiceGroup({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <section className="in-group">
      <b>{title}</b>
      <small>{hint}</small>
      <div className="in-picks">{children}</div>
    </section>
  );
}

function useDraft<T>(id:string,initial:T) { return useTeamDraft("m5",id,initial); }

const blankPlaces = { vale: "", crew: "", okonkwo: "", crowe: "" };

export function InsiderDesk({
  puzzleId,
  solved,
  busy,
  onSolve,
  simple=false,
}: {
  puzzleId: string;
  solved: boolean;
  busy: boolean;
  onSolve: (payload: unknown) => void;
  simple?:boolean;
}) {
  const animationKey=useTeamScope()+":eth-m5-intro";
  const clearDraft=useClearTeamDraft("m5");
  const preferred = puzzleId === "ch5-places" ? "time" : (puzzleId === "ch5-share" || puzzleId === "ch5-accuse") ? "doc" : "wall";
  const [section, setSection] = useState(preferred);
  const [intro, setIntro] = useState(false);
  const [zoom, setZoom] = useState<string | null>(null);
  const [cameraIndex,setCameraIndex]=useState(0);
  const [cameraFrame,setCameraFrame]=useState(0);
  const [compare,setCompare]=useState(false);
  const [frames, setFrames] = useDraft<string[]>("ch5-camera", []);
  const [places, setPlaces] = useDraft<Record<string, string>>("ch5-places", blankPlaces);
  const [badge, setBadge] = useDraft("ch5-places-badge", "");
  const [setting, setSetting] = useDraft("ch5-share-setting", "");
  const [opened, setOpened] = useDraft("ch5-share-open", "");
  const [message, setMessage] = useDraft("ch5-share-msg", "");
  const [person, setPerson] = useDraft("ch5-accuse-person", "");
  const [documentId, setDocumentId] = useDraft("ch5-accuse-doc", "");
  const [cause, setCause] = useDraft("ch5-accuse-cause", "");
  const [intent, setIntent] = useDraft("ch5-accuse-intent", "");
  const [evidence, setEvidence] = useDraft<string[]>("ch5-accuse-proof", []);

  useEffect(() => {
    setSection(preferred);
    setZoom(null);
  }, [preferred]);

  useEffect(() => {
    if (puzzleId !== "ch5-camera") return;
    if (sessionStorage.getItem(animationKey)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      sessionStorage.setItem(animationKey, "1");
      return;
    }
    setIntro(true);
    const timer = window.setTimeout(() => {
      setIntro(false);
      sessionStorage.setItem(animationKey, "1");
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [puzzleId]);

  useEffect(() => {
    if (!solved) return;
    clearDraft(puzzleId);
  }, [puzzleId, solved]);

  const camera = wall.find((item) => item.stills.some((still) => still.id === zoom));
  const still = camera?.stills.find((item) => item.id === zoom) ?? null;
  const guidedCamera=simple&&puzzleId==="ch5-camera";
  const activeCamera=wall[cameraIndex];
  const activeStill=activeCamera.stills[cameraFrame]??activeCamera.stills[0];
  function pickCamera(index:number){setCameraIndex(index);setCameraFrame(0);setZoom(null);setCompare(false);}
  const savedCamera=(id:string)=>Boolean(wall.find(c=>c.id===id)?.stills.some(still=>frames.includes(still.id)));

  return (
    <div className="rv in">
      <TaskCue id={puzzleId} nora={puzzleId === "ch5-camera" ? noraInsider : undefined} />
      <div className="rv-main">
        <div className="in-tabs" role="tablist" aria-label="Bewijs van missie 5">
          {sections.map((item) => (
            <button key={item.id} className={section === item.id ? "on" : ""} type="button" role="tab" aria-selected={section === item.id} data-task-tab={item.id === preferred ? "true" : undefined} onClick={() => { setSection(item.id); setZoom(null); }}><TaskTabLabel label={item.label} current={item.id === preferred} /></button>
          ))}
        </div>
        {(section !== preferred || zoom) && <ReturnToTask onClick={() => { setSection(preferred); setZoom(null); }} />}
        {intro ? (
          <div className="in-banner">Nieuwe bewijsstukken beschikbaar.</div>
        ) : still && camera ? (
          <StillView
            code={camera.code}
            place={camera.place}
            still={still}
            saved={frames.includes(still.id)}
            onPrev={() => shift(camera.id, -1)}
            onNext={() => shift(camera.id, 1)}
            onSave={puzzleId==="ch5-camera"?()=>toggleFrame(still.id):undefined}
            onBack={() => setZoom(null)}
          />
        ) : section === "wall" ? (
          <div className="eth-camera-workspace">
            <section className="eth-camera-overview"><header><h2>Camerawand</h2><small>Vier camera's · gesimuleerde beelden</small></header><div className="eth-camera-wall" aria-label="Kies camera">{wall.map((cam,index)=><button type="button" key={cam.id} className={cameraIndex===index?"on":""} aria-pressed={cameraIndex===index} onClick={()=>pickCamera(index)}><img src={cam.stills[0].image} alt=""/><span><b>{cam.code}</b> {cam.place}</span>{savedCamera(cam.id)&&<small>Beeld bewaard</small>}</button>)}</div></section>
            <section className="eth-camera-detail"><header><h2>{activeCamera.code} · {activeCamera.place}</h2><small>Stilstaand beeld · {activeStill.time}</small></header>
              <button className="eth-camera-enlarge" type="button" onClick={()=>setZoom(activeStill.id)} aria-label="Bekijk dit camerabeeld groot"><img src={activeStill.image} alt={activeStill.caption} className="eth-camera-large"/><span>⤢ Vergroten</span></button>
              <p>{activeStill.caption}</p>
              <div className="eth-camera-timeline" aria-label="Beschikbare tijdstippen">{activeCamera.stills.map((frame,index)=><button className={index===cameraFrame?"on":""} type="button" key={frame.id} aria-pressed={index===cameraFrame} onClick={()=>setCameraFrame(index)}><span>{frame.time}</span>{frames.includes(frame.id)&&<small>Bewaard</small>}</button>)}</div>
              <button type="button" className="btn eth-camera-compare" aria-expanded={compare} onClick={()=>setCompare(value=>!value)}>{compare?"Vergelijking sluiten":"Vergelijk twee tijdstippen"}</button>
              {compare&&<div className="eth-camera-pair" aria-label="Vergelijk twee tijdstippen">{activeCamera.stills.map((frame,index)=><button key={frame.id} type="button" className={index===cameraFrame?"on":""} onClick={()=>setCameraFrame(index)} aria-pressed={index===cameraFrame}><img src={frame.image} alt={frame.caption}/><strong>{frame.time}</strong><small>{frame.caption}</small></button>)}</div>}
              {puzzleId==="ch5-camera"&&<button type="button" className="btn btn-primary" aria-pressed={frames.includes(activeStill.id)} onClick={()=>toggleFrame(activeStill.id)} disabled={busy||solved}>{frames.includes(activeStill.id)?"Bewaard · verwijderen":"Dit beeld bewaren"}</button>}
              {guidedCamera&&cameraIndex<wall.length-1&&<button type="button" className="btn" disabled={busy||!savedCamera(activeCamera.id)} onClick={()=>pickCamera(cameraIndex+1)}>Volgende camera</button>}
            </section>
          </div>
        ) : section === "time" ? (
          <ol className="in-time">
            {puzzleId === "ch5-places" && <li><b>Gebruik deze regels</b><p>Combineer beelden, verklaringen en de onafhankelijke dienstcontrole. Een pas of werkjas alleen bewijst geen identiteit.</p></li>}
            <li className="eth-camera-crossref"><details><summary>Bekijk camerabeelden naast de registraties</summary><p>Een camera toont een waarneming; een registratie toont een gebeurtenis. Vergelijk beide met de verklaringen.</p><div className="eth-crossref-grid">{wall.flatMap(cam=>cam.stills.map(still=><button type="button" className="btn" key={still.id} onClick={()=>setZoom(still.id)}><img src={still.image} alt={still.caption}/><strong>{cam.place}</strong><small>{still.time} · {still.caption}</small></button>))}</div></details></li>
            {accessRows.map((row) => (
              <li key={`${row.time}-${row.kind}`}>
                <b>{row.time}</b>
                <span>{row.kind}</span>
                <p>{row.text}</p>
              </li>
            ))}
            {puzzleId==="ch5-places"&&<li><b>Verklaringen</b><div>{people.map(item=><p key={item.id}><strong>{item.name}:</strong> {item.quote}</p>)}</div></li>}
          </ol>
        ) : section === "people" ? (
          <div className="in-people">
            {puzzleId === "ch5-places" && <p className="in-note">Lees waar iemand zegt te zijn geweest. Koppel die plek rechts.</p>}
            {people.map((item) => (
              <article key={item.id}>
                <h3>{item.name}</h3>
                <p>{item.role}</p>
                <q>{item.quote}</q>
              </article>
            ))}
          </div>
        ) : section === "doc" ? (
          <article className="rv-doc">
            <h2>planning-nexora-day.xlsx</h2>
            <p>Eigenaar in de deellijst: S. Adler, namens de vloercrew. Versie v3. De nachtmail en de export staan apart.</p>
            <ul className="in-time">
              {shareHistory.map((row) => (
                <li key={row.id}><b>{row.time}</b><p>{row.text}</p></li>
              ))}
            </ul>
            {(puzzleId==="ch5-share"||puzzleId==="ch5-accuse")&&<><h3>Bijbehorende chat</h3><div className="in-chat">{chatLines.map(line=><p key={line.id}><b>{line.time} {line.who}</b>{line.text}</p>)}</div></>}
          </article>
        ) : section === "chat" ? (
          <div className="in-chat">
            {chatLines.map((line) => (
              <p key={line.id}><b>{line.time} {line.who}</b>{line.text}</p>
            ))}
          </div>
        ) : (
          <div className="in-board">
            <p>Bewaard uit de wand: {frames.length === 0 ? "nog geen momentopname" : frames.join(", ")}</p>
            <p>Koppel hier alleen bewijs dat het delen zelf laat zien. Een deurbeeld toont een plek, geen bestand.</p>
          </div>
        )}
      </div>
      {puzzleId === "ch5-camera" && (
        <aside className="fp-side">
          <p className="kicker">Momentopnames</p>
          <p>Bewaar het beeld waarop een persoon óf een pas een plek bewijst. Een pasregistratie noemt een naam. Een camera laat een plek zien. Dat hoeft niet dezelfde persoon te zijn. Kies één beeld per camera; een andere keuze vervangt het eerste beeld.</p>
          <p>{wall.filter(cam=>cam.stills.some(still=>frames.includes(still.id))).length}/4 camera’s gekozen</p>
          {wall.flatMap((camera) => camera.stills.filter((still) => frames.includes(still.id)).map((still) => (
            <button key={still.id} className="fp-chip on" type="button" onClick={() => toggleFrame(still.id)}>{camera.code} · {still.time} · {still.caption} — verwijderen</button>
          )))}
          <TaskReadiness ready={wall.every(cam=>cam.stills.some(still=>frames.includes(still.id)))} missing="Kies bij iedere camera één fragment." />
          <button className="btn btn-mint" type="button" disabled={busy || solved || !wall.every(cam=>cam.stills.some(still=>frames.includes(still.id)))} onClick={() => onSolve({ frames })}>Beelden vastleggen</button>
        </aside>
      )}
      {puzzleId === "ch5-places" && (
        <PlaceCase places={places} setPlaces={setPlaces} badge={badge} setBadge={setBadge} solved={solved} busy={busy} onSolve={onSolve} />
      )}
      {puzzleId === "ch5-share" && (
        <ShareCase setting={setting} setSetting={setSetting} opened={opened} setOpened={setOpened} message={message} setMessage={setMessage} solved={solved} busy={busy} onSolve={onSolve} />
      )}
      {puzzleId === "ch5-accuse" && (
        <ReportCase
          person={person}
          setPerson={setPerson}
          documentId={documentId}
          setDocumentId={setDocumentId}
          cause={cause}
          setCause={setCause}
          intent={intent}
          setIntent={setIntent}
          evidence={evidence}
          setEvidence={setEvidence}
          solved={solved}
          busy={busy}
          onSolve={onSolve}
        />
      )}
    </div>
  );

  function shift(cameraId: string, delta: number) {
    const item = wall.find((entry) => entry.id === cameraId);
    if (!item) return;
    const next=nextCameraFrame(item.stills.map(still=>still.id),zoom??"",delta);
    if(next)setZoom(next);
  }

  function toggleFrame(id: string) {
    const cam=wall.find(item=>item.stills.some(still=>still.id===id));
    if(cam)setFrames(current=>toggleCameraSelection(current,cam.stills.map(still=>still.id),id));
  }
}

function StillView({
  code,
  place,
  still,
  saved,
  onPrev,
  onNext,
  onSave,
  onBack,
}: {
  code: string;
  place: string;
  still: { id: string; time: string; image: string; caption: string };
  saved: boolean;
  onPrev: () => void;
  onNext: () => void;
  onSave?: () => void;
  onBack: () => void;
}) {
  return (
    <figure className="in-zoom">
      <img src={still.image} alt="" />
      <figcaption>
        <b>{code}</b> {place}
        <span>fragment {still.time} · stilstaand beeld</span>
        <p>{still.caption}</p>
      </figcaption>
      <div className="in-zoom-actions">
        <button className="btn btn-ghost" type="button" onClick={onBack}>Terug naar alle camera’s</button>
        <button className="btn" type="button" onClick={onPrev}>Vorig fragment</button>
        <button className="btn" type="button" onClick={onNext}>Volgend fragment</button>
        {onSave&&<button className="btn btn-mint" type="button" onClick={onSave}>{saved ? "Bewaard" : "Dit fragment bewaren"}</button>}
        {onSave&&<p className="in-note">Kies één fragment per camera. Je kunt het weer verwijderen.</p>}
      </div>
    </figure>
  );
}

function PlaceCase({
  places,
  setPlaces,
  badge,
  setBadge,
  solved,
  busy,
  onSolve,
}: {
  places: Record<string, string>;
  setPlaces: (value: Record<string, string> | ((current: Record<string, string>) => Record<string, string>)) => void;
  badge: string;
  setBadge: (value: string) => void;
  solved: boolean;
  busy: boolean;
  onSolve: (payload: unknown) => void;
}) {
  const slots = [
    { id: "vale", label: "J. Vale", hint: "Nachtdienst" },
    { id: "crew", label: "De werkjas", hint: "De persoon in een werkjas op de beelden" },
    { id: "okonkwo", label: "M. Okonkwo", hint: "Netwerk" },
    { id: "crowe", label: "L. Crowe", hint: "Analist" },
  ];
  const questions=slots.map(slot=>({
    label:slot.label,summary:placeChoices.find(place=>place.id===places[slot.id])?.label??"",filled:Boolean(places[slot.id]),
    content:<ChoiceGroup title={`Waar was ${slot.label} volgens de bronnen?`} hint={slot.hint}>{placeChoices.map(place=><Pick key={place.id} className="fp-chip" on={places[slot.id]===place.id} onClick={()=>setPlaces(current=>({...current,[slot.id]:place.id}))}>{place.label}</Pick>)}</ChoiceGroup>
  }));
  return <aside className="fp-side eth-guided-side"><p className="in-note">Gebruik de tijdlijn en verklaringen. Vergelijk de pasregistratie met wat er werkelijk op beeld staat.</p>
    <QuestionStepper steps={[...questions,{label:"Pas en beeld",summary:badge==="same"?"Horen bij elkaar":badge==="apart"?"Wijken af":"",filled:Boolean(badge),content:<ChoiceGroup title="Pas 4418 om 02:31" hint="Laten de registratie en het beeld dezelfde situatie zien?"><Pick className="fp-chip" on={badge==="same"} onClick={()=>setBadge("same")}>Ze horen bij elkaar</Pick><Pick className="fp-chip" on={badge==="apart"} onClick={()=>setBadge("apart")}>Ze wijken af</Pick></ChoiceGroup>}]} submitLabel="Plekken vastleggen" busy={busy} solved={solved} onSubmit={()=>onSolve({places,badge})}/>
  </aside>;
}

function ShareCase({
  setting,
  setSetting,
  opened,
  setOpened,
  message,
  setMessage,
  solved,
  busy,
  onSolve,
}: {
  setting: string;
  setSetting: (value: string) => void;
  opened: string;
  setOpened: (value: string) => void;
  message: string;
  setMessage: (value: string) => void;
  solved: boolean;
  busy: boolean;
  onSolve: (payload: unknown) => void;
}) {
  const history= (value:string)=>shareHistory.find(row=>row.id===value)?.time??"";
  return <aside className="fp-side eth-guided-side">
    <QuestionStepper steps={[
      {label:"Deelinstelling",summary:history(setting),filled:Boolean(setting),content:<ChoiceGroup title="Wanneer werd de deelinstelling ruimer?" hint="Kies één regel uit de geschiedenis.">{shareHistory.map(row=><Pick key={row.id} className="fp-chip" on={setting===row.id} onClick={()=>setSetting(row.id)}>{row.time} · {row.text}</Pick>)}</ChoiceGroup>},
      {label:"Externe opening",summary:history(opened),filled:Boolean(opened),content:<ChoiceGroup title="Wanneer werd de link van buiten geopend?" hint="Kies één regel.">{shareHistory.map(row=><Pick key={row.id} className="fp-chip" on={opened===row.id} onClick={()=>setOpened(row.id)}>{row.time} · {row.text}</Pick>)}</ChoiceGroup>},
      {label:"Chatbericht",summary:chatLines.find(line=>line.id===message)?.time??"",filled:Boolean(message),content:<ChoiceGroup title="Welk chatbericht verklaart de wijziging?" hint="Kies één bericht.">{chatLines.map(line=><Pick key={line.id} className="fp-chip" on={message===line.id} onClick={()=>setMessage(line.id)}>{line.time} {line.who} · {line.text}</Pick>)}</ChoiceGroup>}
    ]} submitLabel="Delen vastleggen" busy={busy} solved={solved} onSubmit={()=>onSolve({setting,opened,message})}/>
  </aside>;
}

function ReportCase({
  person,
  setPerson,
  documentId,
  setDocumentId,
  cause,
  setCause,
  intent,
  setIntent,
  evidence,
  setEvidence,
  solved,
  busy,
  onSolve,
}: {
  person: string;
  setPerson: (value: string) => void;
  documentId: string;
  setDocumentId: (value: string) => void;
  cause: string;
  setCause: (value: string) => void;
  intent: string;
  setIntent: (value: string) => void;
  evidence: string[];
  setEvidence: (value: string[] | ((current: string[]) => string[])) => void;
  solved: boolean;
  busy: boolean;
  onSolve: (payload: unknown) => void;
}) {
  function toggle(id:string){setEvidence(current=>current.includes(id)?current.filter(item=>item!==id):[...current,id]);}
  const choice=(label:string,title:string,value:string,set:(id:string)=>void,items:{id:string;label:string}[])=>({
    label,summary:items.find(item=>item.id===value)?.label??"",filled:Boolean(value),
    content:<ChoiceGroup title={title} hint="Kies één op basis van het bewijs.">{items.map(item=><Pick key={item.id} className="fp-chip" on={value===item.id} onClick={()=>set(item.id)}>{item.label}</Pick>)}</ChoiceGroup>
  });
  return <aside className="fp-side eth-guided-side">
    <p className="in-note">Trek pas een conclusie als de bronnen het aantonen. Een camera alleen bewijst niet wie een document deelde.</p>
    <QuestionStepper steps={[
      choice("Persoon","Wie wijzigde de deling?",person,setPerson,people.map(item=>({id:item.id,label:item.name}))),
      choice("Document","Welk document kwam buiten de organisatie?",documentId,setDocumentId,documents),
      choice("Oorzaak","Hoe kwam het document beschikbaar?",cause,setCause,causes),
      choice("Opzet","Wat blijkt over de bedoeling?",intent,setIntent,intents),
      {label:"Bewijs",summary:proof.filter(item=>evidence.includes(item.id)).map(item=>item.label).join(" · "),filled:evidence.length>0,content:<ChoiceGroup title="Welke bronnen onderbouwen dit rapport?" hint="Kies meerdere bewijsstukken. Tik opnieuw om een keuze te verwijderen.">{proof.map(item=><Pick key={item.id} many className="fp-chip" on={evidence.includes(item.id)} onClick={()=>toggle(item.id)}>{item.label}</Pick>)}</ChoiceGroup>}
    ]} submitLabel="Rapport vastleggen" busy={busy} solved={solved} onSubmit={()=>onSolve({person,document:documentId,cause,intent,evidence})}/>
  </aside>;
}
