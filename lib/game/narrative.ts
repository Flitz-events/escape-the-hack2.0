import type { StoryState } from "./story";

/** Narrative presentation only. All findings are unlocked by server story state,
 * never by rendering a page, opening a dossier or requesting a hint. */
export const CASE_OBJECTIVE = "Hoe kwam de vertrouwelijke planning voor Nexora Day buiten Nexora terecht, en hoe kunnen jullie de dreiging veilig stoppen?";
export const CASE_REFERENCE = "planning-nexora-day.xlsx";

export const caseChapters = [
  { id:1, label:"Digitale voetafdruk", question:"Hoe wist KADE zo veel over Nexora?", purpose:"Achterhaal welke informatie van buitenaf zichtbaar was.", finding:"Openbare informatie over mensen, het evenement en de leverancier kon worden gecombineerd.", next:"Een bekende leverancier maakte een bericht geloofwaardig. Onderzoek nu die communicatie." },
  { id:2, label:"Vertrouwen misbruikt", question:"Hoe werd vertrouwen in een leverancier misbruikt?", purpose:"Vergelijk de eerdere nachtmail, bijlagen en beschikbare registraties. Die eerdere mail staat los van de mail die jullie op kantoor kregen.", finding:"De leveranciersidentiteit was vervalst. De registraties wijzen ook op ongeautoriseerde toegang van vóór de huidige mail.", next:"Volg de sporen in het netwerk; een verdachte e-mail verklaart nog niet het hele incident." },
  { id:3, label:"Netwerk onderzoeken", question:"Hoe ver kwam de dreiging in het netwerk?", purpose:"Onderzoek de verdachte verbinding en beperk verdere verspreiding.", finding:"De verdachte netwerkroute is geïsoleerd. Dat is niet hetzelfde als het definitief intrekken van alle actieve toegang.", next:"De bestanden zijn nog vergrendeld. Herstel ze zonder de dreiging terug te brengen." },
  { id:4, label:"Veilig herstellen", question:"Hoe krijgen jullie de bestanden veilig terug?", purpose:"Vergelijk de herstelmogelijkheden. Een onbekende hersteltool zonder betrouwbare herkomst biedt geen zekerheid.", finding:"Een gecontroleerde back-up is bevestigd en belangrijke bestanden zijn hersteld. De herstelde registraties geven een nieuw spoor.", next:"Onderzoek wie toegang had en hoe de vertrouwelijke planning buiten Nexora terechtkwam." },
  { id:5, label:"Het menselijke spoor", question:"Hoe kwam de interne planning bij een externe partij terecht?", purpose:"Vergelijk documenten, toegangsregistraties en verklaringen. Trek geen conclusie over opzet zonder bewijs.", finding:"De planning werd onbedoeld te ruim gedeeld. De bewijzen wijzen niet op bewuste medewerking aan KADE.", next:"De resterende toegang moet nog definitief worden ingetrokken. Gebruik de verzamelde bewijsstukken." },
  { id:6, label:"Incident beëindigen", question:"Hoe sluiten jullie de resterende dreiging veilig af?", purpose:"Gebruik de eerdere ontdekkingen om de resterende toegang te beëindigen en het herstel te controleren.", finding:"De resterende toegang is ingetrokken en het gecontroleerde herstel is bevestigd.", next:"Bespreek wat jullie op de eigen werkvloer anders zouden doen." },
] as const;

export type CaseOutcome = "completed" | "failed" | null;
export function caseProgress(story: Pick<StoryState,"scenes">, outcome: CaseOutcome, mission: number) {
  return caseChapters.map(chapter => {
    const confirmed = chapter.id === 6 ? outcome === "completed" : story.scenes.includes("d"+chapter.id);
    // Only confirmed narrative facts may enter the team dossier.
    return {
      id:chapter.id, label:chapter.label, question:chapter.question,
      status:confirmed ? "confirmed" as const : !outcome && chapter.id === mission ? "current" as const : "open" as const,
      finding:confirmed ? chapter.finding : null,
    };
  });
}

export function sceneContext(id: string) {
  const match=/^([md])([1-6])$/.exec(id);
  if (!match) return null;
  const chapter=caseChapters.find(item=>item.id===Number(match[2]));
  if (!chapter || (match[1]==="d"&&chapter.id===6)) return null;
  return {chapter, discovery:match[1]==="d"};
}

export function incidentChoice(reported: boolean) {
  return reported ? {
    title:"Jullie hebben de phishingpoging gemeld",
    detail:"De bijlage bleef dicht. Daarmee voorkwamen jullie een nieuwe risicovolle handeling. KADE had echter al vóór deze mail toegang: die eerdere dreiging moet nog worden gestopt.",
  } : {
    title:"Jullie hebben de verdachte bijlage geopend",
    detail:"Het meegestuurde bestand bleek onbetrouwbaar. De opening was een nieuwe risicovolle handeling; de registraties wijzen ook op een eerder begonnen incident.",
  };
}

const NORA_INTRO = [
  "Beveiligingsincident bevestigd.",
  "Ik ben NORA, de digitale noodassistent van Nexora.",
  "Meerdere systemen zijn gecompromitteerd.",
  "Ik heb een geïsoleerde onderzoeksomgeving beschikbaar gemaakt.",
  "Jullie opdracht is om de aanval te reconstrueren, de resterende toegang te stoppen en de systemen veilig te herstellen.",
  "De beschikbare crisistijd staat in beeld. De klok start pas wanneer jullie op Onderzoek starten drukken.",
] as const;
const NORA_REPORTED = [...NORA_INTRO, "Goed gedaan: jullie hebben het verdachte bericht gemeld. De eerder begonnen dreiging bestaat nog.", "Ik heb een eerste spoor. Zoek uit wat KADE vóór dit incident over Nexora wist."];
const NORA_OPENED = [...NORA_INTRO, "Controleer voortaan het volledige afzenderadres en verifieer onverwachte bijlagen via een bekend contact.", "Ik heb een eerste spoor. Zoek uit wat KADE vóór dit incident over Nexora wist."];
export function noraIncidentLines(reported: boolean): readonly string[] {
  return reported ? NORA_REPORTED : NORA_OPENED;
}

export const maraMidpoint = "De verdachte route is geïsoleerd, maar onze bestanden zijn nog niet veilig terug. Zonder de planning en de contracten kunnen we de voorbereidingen voor Nexora Day niet zorgvuldig hervatten. Controleer het herstel voordat jullie verdergaan.";
export function maraEnding(outcome: Exclude<CaseOutcome,null>, confirmed: number) {
  if(outcome==="completed") return "Bedankt, onderzoeksteam. We weten nu niet alleen hoe het incident ontstond, maar ook hoe we de resterende toegang hebben gestopt. Met de gecontroleerde bestanden kunnen we de voorbereidingen voor Nexora Day veilig hervatten. Laten we de lessen meenemen naar onze eigen werkvloer.";
  if(confirmed===0) return "Het onderzoek kon niet volledig worden afgerond. We mogen nog niet aannemen dat de systemen veilig zijn. Bedankt voor jullie inzet. We dragen de beschikbare informatie over aan het incidentteam.";
  return "Het incident is nog niet volledig beëindigd. Jullie hebben belangrijke sporen bevestigd; die blijven bewaard. We dragen die informatie over aan het incidentteam en hervatten de bedrijfsvoering pas na een gecontroleerd herstel.";
}
