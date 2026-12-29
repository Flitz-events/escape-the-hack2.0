"use client";

import { useEffect, useRef, useState } from "react";
import { boardEvidence, boardQuestions, reconChoices } from "@/lib/game/footprint";
import { asSector } from "@/lib/game/sector";
import { useSector } from "./SectorSkin";
import { reorderChoices } from "@/lib/game/archive-guide";
import { QuestionStepper } from "./QuestionStepper";
import { setUniqueAssignment } from "@/lib/game/guided-ui";
import { TaskCue, TaskReadiness } from "./puzzles/ui";
import { useClearDraft, useDraft } from "./footprint/draft";

export { ArchivePuzzle } from "./footprint/ArchiveDesk";

const hotspots = [
  { id: "sign", label: "Bord" },
  { id: "plan", label: "Planning" },
  { id: "badge", label: "Toegangspas" },
  { id: "lanyard", label: "Keycord" },
  { id: "mug", label: "Mok" },
  { id: "plant", label: "Plant" },
] as const;

export function PhotoPuzzle({
  solved,
  busy,
  onSolve,
}: {
  solved: boolean;
  busy: boolean;
  onSolve: (payload: unknown) => void;
}) {
  const clearDraft=useClearDraft();
  const [spots, setSpots] = useDraft<string[]>("ch1-login", []);
  const [zoom, setZoom] = useState(1);
  const lens = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (solved) clearDraft("ch1-login");
  }, [solved]);
  useEffect(() => {
    const node = lens.current;
    if (!node) return;
    if (zoom === 1) { node.scrollTo({left:0,top:0}); return; }
    node.scrollLeft = (node.scrollWidth - node.clientWidth) * 0.42;
    node.scrollTop = (node.scrollHeight - node.clientHeight) * 0.72;
  }, [zoom]);

  function toggle(id: string) {
    setSpots((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  return (
    <div className="fp fp-photo">
      <TaskCue id="ch1-login" />
      <div className="fp-photo-workspace">
        <div className="fp-tools" role="group" aria-label="Foto vergroten of verkleinen">
          <button className="btn" type="button" aria-label="Verkleinen" disabled={zoom === 1} onClick={() => setZoom((value) => Math.max(1, Number((value - 0.6).toFixed(2))))}>−</button>
          <span>{Math.round(zoom * 100)}%</span>
          <button className="btn" type="button" aria-label="Vergroten" disabled={zoom >= 4} onClick={() => setZoom((value) => Math.min(4, Number((value + 0.6).toFixed(2))))}>+</button>
          <button className="btn" type="button" onClick={() => setZoom(1)}>Reset</button>
        </div>
        <p className="eth-photo-tip">Vergroot de foto met + om kleine tekst te lezen. Veeg om rond te kijken. Tik op voorwerpen om ze te markeren.</p>
        <div className="fp-lens" data-zoom={zoom >= 1.55 ? "in" : "out"} ref={lens}>
        <div className="fp-shot" style={{ width: `${zoom * 100}%`, aspectRatio: "16 / 9" }}>
          <button className={`fp-hot sign${spots.includes("sign") ? " on" : ""}`} type="button" aria-pressed={spots.includes("sign")} onClick={() => toggle("sign")}>
            <span className="fp-fine">DOKZAAL</span>
          </button>
          <button className={`fp-hot plan${spots.includes("plan") ? " on" : ""}`} type="button" aria-pressed={spots.includes("plan")} onClick={() => toggle("plan")}>
            <span className="fp-fine"><b>Nexora Day</b><i>07:30 crew</i><i>Helix vloer</i></span>
          </button>
          <button className={`fp-hot badge${spots.includes("badge") ? " on" : ""}`} type="button" aria-pressed={spots.includes("badge")} onClick={() => toggle("badge")}>
            <span className="fp-fine"><small>NEXORA</small><b>J. VALE</b><em>4418</em></span>
          </button>
          <button className={`fp-hot lanyard${spots.includes("lanyard") ? " on" : ""}`} type="button" aria-pressed={spots.includes("lanyard")} onClick={() => toggle("lanyard")}>
            <span className="fp-fine">HELIX</span>
          </button>
          <button className={`fp-hot mug${spots.includes("mug") ? " on" : ""}`} type="button" aria-pressed={spots.includes("mug")} onClick={() => toggle("mug")} aria-label="Mok" />
          <button className={`fp-hot plant${spots.includes("plant") ? " on" : ""}`} type="button" aria-pressed={spots.includes("plant")} onClick={() => toggle("plant")} aria-label="Plant" />
        </div>
      </div>
      </div>
      <aside className="fp-side">
        <p className="kicker" aria-live="polite">{spots.length} gemarkeerd</p>
        {hotspots.filter(spot=>spots.includes(spot.id)).map((spot) => (
          <button key={spot.id} className={`fp-slot${spots.includes(spot.id) ? " filled" : ""}`} type="button" aria-pressed={spots.includes(spot.id)} onClick={() => toggle(spot.id)}>
            <strong>{spot.label}</strong>
            <small>{spots.includes(spot.id) ? "gemarkeerd" : "open"}</small>
          </button>
        ))}
        <details className="eth-photo-access"><summary>Alternatieve bediening</summary>{hotspots.map(spot=><button type="button" key={spot.id} className="btn" aria-pressed={spots.includes(spot.id)} onClick={()=>toggle(spot.id)}>{spot.label}{spots.includes(spot.id)?" ✓":""}</button>)}</details>
        <TaskReadiness ready={spots.length > 0} missing="Tik een detail in de foto om het te bewaren." />
        <button className="btn btn-mint" type="button" disabled={busy || solved || spots.length === 0} onClick={() => onSolve({ spots })}>
          Details vastleggen
        </button>
      </aside>
    </div>
  );
}

export function BoardPuzzle({
  solved,
  busy,
  onSolve,
}: {
  solved: boolean;
  busy: boolean;
  onSolve: (payload: unknown) => void;
}) {
  const sector = useSector();
  const clearDraft=useClearDraft();
  const [links, setLinks] = useDraft<Record<string, string>>("ch1-nodes", {});
  useEffect(() => {
    if (solved) clearDraft("ch1-nodes");
  }, [solved]);

  const options = reorderChoices(boardEvidence,[5,2,0,6,4,1,3]);
  return <section className="eth-guided-work" aria-label="Onderzoeksbord">
    <header className="eth-guided-intro"><h2>Welk bewijs past bij iedere vraag?</h2><p>Kies per vraag één bewijsstuk. Elk bewijsstuk kan maar één keer worden gekoppeld. Bekijk aan het eind jullie bord.</p></header>
    <div className="eth-guided-scroll">
      <QuestionStepper steps={boardQuestions.map(question => ({
        label:asSector(sector,question.label),
        summary:asSector(sector,boardEvidence.find(item=>item.id===links[question.id])?.label ?? ""),
        filled:Boolean(links[question.id]),
        content:<div className="eth-mail-grid">{options.map(item=>{
          const other=boardQuestions.find(q=>q.id!==question.id && links[q.id]===item.id);
          return <button key={item.id} className={`eth-proof-pick${links[question.id]===item.id?" on":""}`} type="button" aria-pressed={links[question.id]===item.id} onClick={()=>setLinks(current=>setUniqueAssignment(current,question.id,item.id))}><b>{asSector(sector,item.label)}</b>{other&&<small>Al gebruikt bij een andere vraag; opnieuw kiezen verplaatst de koppeling.</small>}</button>;
        })}</div>
      }))} submitLabel="Bord controleren" busy={busy} solved={solved} onSubmit={()=>onSolve({links})}/>
    </div>
  </section>;
}

export function ReconPuzzle({
  solved,
  busy,
  onSolve,
}: {
  solved: boolean;
  busy: boolean;
  onSolve: (payload: unknown) => void;
}) {
  const sector = useSector();
  const clearDraft=useClearDraft();
  const [file, setFile] = useDraft<{ event: string; name: string; step: string }>("ch1-ports", { event: "", name: "", step: "" });
  useEffect(() => {
    if (solved) clearDraft("ch1-ports");
  }, [solved]);
  const fields = [
    {key:"event" as const,label:"Welk evenement?",options:reorderChoices(reconChoices.event,[1,0,2])},
    {key:"name" as const,label:"Welke naam kon KADE gebruiken?",options:reorderChoices(reconChoices.name,[2,1,0])},
    {key:"step" as const,label:"Wat kon hij daarmee doen?",options:reorderChoices(reconChoices.step,[0,2,1])},
  ];
  return <section className="eth-guided-work" aria-label="recon-nexora.zip onderzoeken">
    <header className="eth-guided-intro"><h2>Reconstrueer wat KADE te weten kwam</h2><p>Vul de drie ontbrekende gegevens in zijn onderzoekersbestand in. Gebruik de informatie uit de eerdere opdrachten.</p></header>
    <div className="eth-guided-scroll">
      <QuestionStepper steps={fields.map(field=>({
        label:field.label,
        summary:asSector(sector,field.options.find(item=>item.id===file[field.key])?.label ?? ""),
        filled:Boolean(file[field.key]),
        content:<div className="eth-mail-question"><div className="eth-evidence-note"><b>recon-nexora.zip · notes.txt</b><small>Vooronderzoek (recon) · verzameling bestanden (zip)</small><span>{field.key==="event"?"Gezocht: evenement":field.key==="name"?"Gezocht: vertrouwde naam":"Gezocht: volgende stap"}</span><small>{file[field.key]?asSector(sector,field.options.find(item=>item.id===file[field.key])?.label ?? ""):"Nog niet ingevuld"}</small></div><div className="eth-mail-grid">{field.options.map(option=><button key={option.id} className={`eth-proof-pick${file[field.key]===option.id?" on":""}`} type="button" aria-pressed={file[field.key]===option.id} onClick={()=>setFile(current=>({...current,[field.key]:option.id}))}><b>{asSector(sector,option.label)}</b></button>)}</div></div>
      }))} submitLabel="Reconstructie vastleggen" busy={busy} solved={solved} onSubmit={()=>onSolve(file)}/>
    </div>
  </section>;
}
