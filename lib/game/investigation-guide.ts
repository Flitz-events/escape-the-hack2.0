import { chapters, puzzleCues } from "./content";
import type { Beat } from "./story";

export const missionGoals: Record<number,string> = {
  1: "Achterhaal wat KADE over Nexora wist.",
  2: "Ontdek hoe het vertrouwen in een leverancier werd misbruikt.",
  3: "Achterhaal welke verbinding verdacht is en maak het netwerk veilig.",
  4: "Onderzoek welke bestanden veilig teruggezet kunnen worden.",
  5: "Reconstrueer hoe de bedrijfsinformatie buiten Nexora terechtkwam.",
  6: "Sluit de ongewenste toegang en controleer het herstel.",
};

export function investigationCue(beat: Beat, puzzle?: {title:string; brief:string}) {
  if (beat.kind === "puzzle") {
    const key = beat.puzzleId === "ch6-seals" ? "seals" : beat.puzzleId === "ch6-shutdown" ? "shutdown" : beat.puzzleId;
    const cue = puzzleCues[key];
    return { key: beat.puzzleId, title:puzzle?.title ?? "Huidige opdracht", action:cue?.action ?? "Volg de opdracht", text:cue?.text ?? puzzle?.brief ?? "Bekijk de onderdelen op het scherm." };
  }
  if (beat.kind === "finale") {
    const cue = puzzleCues[beat.step];
    return { key:beat.step, title:beat.step==="access"?"Sessie onderzoeken":beat.step==="revoke"?"Toegang intrekken":"Herstel controleren", ...cue };
  }
  if (beat.kind === "social") return {key:"social",title:"Openbare sporen",action:"Kies vijf sporen",text:"Bekijk alle berichten. Kies de vijf die bruikbare informatie over Nexora bevatten en bevestig je keuze."};
  if (beat.kind === "backup") return {key:"backup",title:"Back-up controleren",action:"Vergelijk de kopieën",text:"Open de informatie bij de drie kopieën. Kies de kopie die veilig lijkt en bevestig je keuze."};
  return null;
}

export function investigationProgress(done:number,current:number) {
  return chapters.map(chapter=>({
    id:chapter.id, title:chapter.title,
    state: chapter.id<=done ? "afgerond" as const : chapter.id===current ? "nu" as const : "volgt" as const,
  }));
}


// Een advies, geen nieuwe opdracht of automatische hint. Het team beslist zelf.
export function shouldOfferHelp({running, offline, busy, activityAgeSec, rejected}: {
  running:boolean; offline:boolean; busy:boolean; activityAgeSec?:number; rejected:boolean;
}) {
  return running && !offline && !busy && (rejected || (activityAgeSec ?? 0) >= 120);
}
