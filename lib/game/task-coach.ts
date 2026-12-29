import type { GameMode } from "./awareness";
import { chapters } from "./content";

/** Free instructions about the interface and approach, not the answer key. */
export const taskSteps: Record<string, readonly string[]> = {
  "ch1-bays": ["Kies een vraag op het onderzoeksbord. Open een bericht uit de bronnen.", "Lees de informatie en kies Koppel aan dossier als die past. Herhaal voor de zes vragen.", "Controleer jullie zes koppelingen en kies Verbanden indienen."],
  "ch1-login": ["Vergroot de foto met + en bekijk de details.", "Tik de plekken met informatie aan. Tik nog eens om een markering te wissen.", "Kies Details vastleggen."],
  "ch1-nodes": ["Lees één vraag en zoek het bewijsstuk dat daar bij past.", "Tik het passende bewijsstuk aan en kies Volgende vraag. Herhaal voor alle vragen.", "Kies Bord controleren."],
  "ch1-ports": ["Gebruik de informatie die jullie al hebben verzameld.", "Kies het evenement, de naam en de volgende stap, één vraag tegelijk.", "Kies Reconstructie vastleggen."],
  "ch2-acrostic": ["Vergelijk het volledige afzenderadres van de berichten met het bekende adres uit het contract.", "Open het verdachte bericht en tik Dit bericht aanwijzen. Kies rechts minstens twee bewijsbronnen.", "Controleer de antwoorden en kies Conclusie vastleggen."],
  "ch2-meta": ["Open de vergelijking van de bijlagen.", "Tik de relevante verschillen in de nieuwe bijlage aan. Controleer rechts wat gemarkeerd is.", "Kies Verschillen opslaan."],
  "ch2-timeline": ["Open Tijdlijn en lees de tijdstippen in de nachtlog.", "Kies precies drie relevante kaarten, van vroeg naar laat. Niet alle logregels horen bij het incident. Tik opnieuw om een gekozen kaart weg te halen.", "Kies Keten vastleggen."],
  "ch2-trace": ["Lees het nachtlog en kijk welke job daadwerkelijk vertrok.", "Kies één export en minstens twee bewijsregels.", "Kies Spoor bevestigen."],
  "ch3-logic": ["Bekijk de accounts en hun verbindingen. Vergelijk tijdstip, afzender en bestemming.", "Kies één sessie en minstens twee aanwijzingen in het onderzoek.", "Kies Conclusie vastleggen."],
  "ch3-path": ["Lees de sprongen in de log, van werkstation naar kluis.", "Tik de verbindingen aan op de kaart of met de knoppen. Een stap terug kan altijd.", "Kies Route vastleggen."],
  "ch3-boot": ["Open de maatregelen en lees wat elke maatregel doet.", "Kies wat de verdachte verbinding tegenhoudt zonder bewijs of back-ups te verliezen.", "Kies Maatregelen uitvoeren."],
  "ch3-cables": ["Lees het schema en kies per kabel de bijbehorende poort.", "Kies daarna de startvolgorde: kijk waarop ieder systeem wacht.", "Kies Verbindingen herstellen."],
  "ch4-symbols": ["Open bestanden en lees wat nog beschikbaar is.", "Markeer welke bestanden niet leesbaar zijn.", "Kies Schade vastleggen onderaan. Bekijk markeringen als je je keuze wilt controleren."],
  "ch4-sequence": ["Bekijk de rij getallen. Vergelijk telkens twee getallen naast elkaar.", "Vul de volgende waarde in of gebruik de cijferknoppen.", "Kies Controle vastzetten."],
  "ch4-rotor": ["Bekijk het patroon op de cassette en kies de ontbrekende vorm.", "Bekijk het eerder gevonden routebewijs bij Bewijs in de bovenbalk. Gebruik het voor de instelling van de draaischijf.", "Kies Protocol bevestigen."],
  "ch4-backup": ["Lees de drie rapporten naast elkaar.", "Vergelijk tijd, toegang en controle. Kies de kopie die veilig lijkt.", "Kies Deze kopie gebruiken."],
  "ch4-decode": ["Kies het herstelpunt en tik Integriteit en herstel aan.", "Open de herstelde toegangslog en kies de bijbehorende leverancierspas.", "Kies Spoor vastleggen."],
  "ch5-camera": ["Open de beelden per camera en vergelijk de twee momenten.", "Kies bij iedere camera één relevant fragment met Dit beeld bewaren. Een andere keuze vervangt de vorige.", "Kies Beelden vastleggen."],
  "ch5-places": ["Vergelijk de tijdlijn, camerabeelden en verklaringen.", "Beantwoord één vraag tegelijk over de plaatsen en de pasregistratie.", "Controleer jullie antwoorden en kies Plekken vastleggen."],
  "ch5-share": ["Lees de deelgeschiedenis en de chat.", "Beantwoord de drie vragen over de wijziging, de opening van het document en het bijbehorende chatbericht.", "Controleer jullie antwoorden en kies Delen vastleggen."],
  "ch5-accuse": ["Lees het document en de deelgeschiedenis.", "Beantwoord de vragen over persoon, document, oorzaak en opzet. Kies ook de bewijsstukken.", "Controleer jullie antwoorden en kies Rapport vastleggen."],
  "ch6-seals": ["Bekijk de vondsten die jullie al hebben verzameld.", "Tik een bewijsstuk aan en plaats het bij het passende systeem. Slepen mag ook.", "Kies Systemen vastzetten."],
  "ch6-shutdown": ["Denk terug aan de volgorde van de missies.", "Tik een bewijsstuk aan en plaats het op de juiste plek in de afsluitvolgorde.", "Kies Bevestig afsluiten."],
  access: ["Open de sessiegegevens en vergelijk het gedrag.", "Kies één sessie en minstens twee aanwijzingen.", "Kies Sessie vastleggen."],
  revoke: ["Lees de gevolgen van het intrekken van de gekozen sessie.", "Tik Ik trek deze sessie in.", "Kies Lijn verbreken."],
  "backup-check": ["Bekijk de herstelcontroles en vergelijk ze met de veilige set.", "Vink af wat klopt. Controleer ook de nog open verbinding.", "Kies Controle vastleggen."],
  backup: ["Lees de gegevens van alle kopieën.", "Vergelijk welke kopie veilig lijkt.", "Kies Deze back-up terugzetten."],
  social: ["Lees alle openbare berichten.", "Kies vijf berichten met bruikbare informatie over Nexora.", "Bevestig jullie keuze."],
};

/** Plain-language definitions for the current task, never answer values. */
export const taskTerms: Record<string, readonly { term: string; meaning: string }[]> = {
  "ch1-login": [{term:"Keycord",meaning:"Een draagkoord voor bijvoorbeeld een toegangspas."}],
  "ch1-ports": [{term:"Reconstructie",meaning:"Met de verzamelde informatie terughalen wat er gebeurd kan zijn."}],
  "ch2-acrostic": [{term:"Afzender",meaning:"De naam én het e-mailadres waarmee een bericht binnenkomt."}],
  "ch2-meta": [{term:"Bestandstype",meaning:"Het soort bestand, vaak herkenbaar aan de letters na de laatste punt in de naam."}],
  "ch2-trace": [{term:"Export",meaning:"Gegevens die vanuit een systeem naar een bestand of andere plek worden gestuurd."}],
  "ch3-logic": [{term:"Sessie",meaning:"Een periode waarin een account met een systeem verbonden is."},{term:"Verkeerslog",meaning:"Een overzicht van verbindingen en hun tijdstippen."}],
  "ch3-path": [{term:"Authenticatielog",meaning:"Registratie van pogingen en controles om toegang te krijgen."}],
  "ch3-boot": [{term:"Isoleren",meaning:"Een verbinding of systeem apart zetten zodat het probleem zich niet verder verspreidt."}],
  "ch3-cables": [{term:"Patchkast",meaning:"Een plek waar netwerkverbindingen samenkomen."}],
  "ch4-symbols": [{term:"Versleuteling",meaning:"Gegevens zijn zonder de juiste toegang niet normaal leesbaar."}],
  "ch4-rotor": [{term:"Token",meaning:"Een bewijsstuk dat jullie bij een eerdere opdracht hebben verdiend. Bekijk Bewijs in de bovenbalk."}],
  "ch4-backup": [{term:"Back-up",meaning:"Een reservekopie waarmee je gegevens kunt herstellen."}],
  "ch4-decode": [{term:"Integriteit",meaning:"Controleren of gegevens volledig en ongewijzigd zijn."}],
  "ch5-camera": [{term:"Still",meaning:"Eén stilstaand beeld uit een cameraopname."}],
  "ch5-accuse": [{term:"Opzet",meaning:"Of iemand iets bewust deed; baseer dit op bewijs, niet op een vermoeden."}],
  access: [{term:"Sessie",meaning:"Een periode waarin een account met een systeem verbonden is."}],
  revoke: [{term:"Intrekken",meaning:"De bestaande toegang ongeldig maken."}],
  "ch6-seals": [{term:"Zegel / token",meaning:"Een bewijsstuk dat jullie bij een eerdere opdracht hebben verdiend."}],
  "backup-check": [{term:"Herstelcontrole",meaning:"Nagaan of gegevens en systemen veilig gebruikt kunnen worden."}],
};

export function showFirstStep(mode: GameMode, level: number) {
  return mode !== "escape" || level > 0;
}

/** Clamp a local reading cursor; navigating instructions is not a game action. */
export function moveGuideStep(current: number, delta: number, count: number) {
  return Math.min(Math.max(0, count - 1), Math.max(0, current + delta));
}

export const teamPrompts: Record<number, string> = {
  1: "Eén leest de bron hardop, een ander zoekt de passende vraag; samen beslissen.",
  2: "Laat één persoon de mail lezen en een ander het contract of de log vergelijken.",
  3: "Eén volgt de kaart; een ander leest de logregels in volgorde.",
  4: "Eén leest het handboek of rapport; een ander bedient de herstelconsole.",
  5: "Verdeel de beelden, verklaringen en deelgeschiedenis. Bespreek welke feiten echt iets bewijzen.",
  6: "Leg de vondsten en het eindplan hardop naast elkaar voordat iemand bevestigt.",
};

const finaleTasks = ["access", "revoke", "ch6-seals", "backup-check", "ch6-shutdown"];

export function taskPosition(mission: number, key: string): { index: number; total: number } | null {
  const keys: readonly string[] = mission === 6 ? finaleTasks : [...(chapters.find(c => c.id === mission)?.puzzles ?? []), ...(mission === 4 ? ["backup"] : [])];
  const index = keys.indexOf(key);
  return index < 0 ? null : { index: index + 1, total: keys.length };
}

/** Per-task coaching timing; default profiles retain early help for novice teams. */
type CoachTimes = readonly [number,number,number];
const coachOverrides: Record<string,Partial<Record<GameMode,CoachTimes>>> = {
  "ch1-bays": {escape:[90,180,360]},
  "ch3-path": {eenvoudig:[20,40,60]},
  "ch6-seals": {escape:[60,120,240]},
};
export function coachTiming(mode:GameMode,taskKey?:string):CoachTimes {
  return (taskKey&&coachOverrides[taskKey]?.[mode])|| (mode==="eenvoudig"?[20,40,60]:mode==="escape"?[60,120,360]:[30,60,180]);
}
export function coachLevel(mode: GameMode, seconds: number, rejections: number, taskKey?:string): 0 | 1 | 2 | 3 {
  const [first, second,third] = coachTiming(mode,taskKey);
  if(seconds>=third)return 3;
  if (rejections >= 2 || seconds >= second) return 2;
  if (rejections >= 1 || seconds >= first) return 1;
  return 0;
}

export function countRejection(previous: { key: string; count: number } | null, key: string) {
  return { key, count: previous?.key === key ? previous.count + 1 : 1 };
}


/** Short outcome lessons; displayed only after the server accepts the task. */
export const taskLearning: Record<string,string> = {
  "ch1-bays":"Losse openbare berichten kunnen samen gevoelige informatie prijsgeven.",
  "ch1-login":"Controleer bedrijfsfoto’s op passen, planningen en andere herkenbare details.",
  "ch1-nodes":"Combineer informatie uit verschillende bronnen voordat je een conclusie trekt.",
  "ch1-ports":"Met bekende bedrijfsinformatie kan een vervalst bericht overtuigend lijken.",
  "ch2-acrostic":"Controleer het volledige afzenderadres via een bekend contact.",
  "ch2-meta":"Vergelijk onverwachte bestanden met de versie die je al kent.",
  "ch2-timeline":"Een tijdlijn helpt om te begrijpen wat er gebeurde.",
  "ch2-trace":"Registraties helpen vaststellen of bedrijfsinformatie echt is verstuurd.",
  "ch3-logic":"Een bekend account kan worden misbruikt. Controleer het gedrag.",
  "ch3-path":"Verbindingen tussen systemen helpen de omvang van een incident te bepalen.",
  "ch3-boot":"Beperk de dreiging zonder bewijs te vernietigen.",
  "ch3-cables":"Herstel alleen noodzakelijke verbindingen en controleer afhankelijkheden.",
  "ch4-symbols":"Breng eerst in kaart welke gegevens niet meer toegankelijk zijn.",
  "ch4-sequence":"Controleer de informatie voordat je een herstelstap uitvoert.",
  "ch4-rotor":"Verifieer de herstelgegevens met eerder verzameld bewijs.",
  "ch4-backup":"De nieuwste reservekopie is niet vanzelfsprekend de veiligste.",
  "ch4-decode":"Controleer na herstel of informatie volledig en betrouwbaar is.",
  "ch5-camera":"Verzamel feiten uit verschillende bronnen en bewaar relevant bewijs.",
  "ch5-places":"Een registratie of pas bewijst niet automatisch wie iets gedaan heeft.",
  "ch5-share":"Controleer wie toegang heeft tot gedeelde documenten.",
  "ch5-accuse":"Maak onderscheid tussen een fout en bewuste medewerking.",
  access:"Analyseer een verdachte verbinding voordat je die beëindigt.",
  revoke:"Trek ongewenste toegang in via de afgesproken procedure.",
  "ch6-seals":"Controleer of alle afzonderlijke systemen weer veilig zijn.",
  "backup-check":"Controleer ook na herstel of de ongewenste toegang echt weg is.",
  "ch6-shutdown":"Rond herstel pas af nadat alle noodzakelijke controles zijn uitgevoerd.",
  backup:"Gebruik geen onbekende herstelsoftware zonder verificatie.",
  social:"Ook gewone sociale-mediaberichten kunnen gevoelige bedrijfsdetails bevatten.",
};

/** Why this action matters and where to look. Deliberately never reveals answer values. */
export const taskContext: Record<string,{where:string;why:string}> = {
  "ch1-bays":{where:"Bronnen",why:"Ontdek welke openbare informatie een aanvaller kan gebruiken."},
  "ch1-login":{where:"Bewijsfoto",why:"Een bedrijfsfoto kan onbedoeld vertrouwelijke informatie tonen."},
  "ch1-nodes":{where:"Onderzoeksbord",why:"Een conclusie is sterker als verschillende bronnen elkaar ondersteunen."},
  "ch1-ports":{where:"Reconstructie",why:"Begrijp hoe openbare informatie gebruikt kan worden om vertrouwen te winnen."},
  "ch2-acrostic":{where:"Postvak en contract",why:"Een bekende naam alleen bewijst niet dat een mail echt is."},
  "ch2-meta":{where:"Bijlagevergelijking",why:"Een onverwacht bestand kan een risico zijn."},
  "ch2-timeline":{where:"Tijdlijn",why:"De volgorde van gebeurtenissen helpt het incident te begrijpen."},
  "ch2-trace":{where:"Nachtlog",why:"Controleer of informatie daadwerkelijk is verstuurd."},
  "ch3-logic":{where:"Accounts en verbindingen",why:"Het gedrag van een account kan afwijken van normaal gebruik."},
  "ch3-path":{where:"Netwerkkaart en log",why:"Bepaal welke systemen geraakt kunnen zijn."},
  "ch3-boot":{where:"Maatregelen",why:"Stop verspreiding en behoud bewijs voor onderzoek."},
  "ch3-cables":{where:"Kabelschema",why:"Systemen veilig herstellen vraagt de juiste verbindingen en volgorde."},
  "ch4-symbols":{where:"Bestanden",why:"Breng de schade in kaart voordat je begint te herstellen."},
  "ch4-sequence":{where:"Getallenrij",why:"Controleer gegevens voordat je een herstelstap uitvoert."},
  "ch4-rotor":{where:"Cassette en Bewijs",why:"Controleer herstelgegevens aan de hand van eerdere vondsten."},
  "ch4-backup":{where:"Kopierapporten",why:"Een herstelkopie moet betrouwbaar zijn."},
  "ch4-decode":{where:"Herstelconsole",why:"Na herstel moet je controleren of gegevens nog kloppen."},
  "ch5-camera":{where:"Cameraoverzicht",why:"Relevant beeldmateriaal kan een onderzoek ondersteunen."},
  "ch5-places":{where:"Tijdlijn en verklaringen",why:"Een registratie is niet automatisch bewijs tegen een persoon."},
  "ch5-share":{where:"Deelgeschiedenis en chat",why:"Achterhaal wie toegang kreeg tot bedrijfsinformatie."},
  "ch5-accuse":{where:"Document en dossier",why:"Baseer conclusies over personen op feiten."},
  "ch6-seals":{where:"Eerder verzameld bewijs",why:"Verzeker je ervan dat alle systemen veilig zijn."},
  "ch6-shutdown":{where:"Afsluitplan",why:"Rond het incident pas af als de controles zijn uitgevoerd."},
  access:{where:"Sessiegegevens",why:"Controleer verdachte toegang voordat je ingrijpt."},
  revoke:{where:"Toegang intrekken",why:"Zorg dat ongewenste toegang niet meer gebruikt kan worden."},
  "backup-check":{where:"Herstelcontroles",why:"Herstelde bestanden betekenen nog niet dat het hele incident voorbij is."},
  backup:{where:"Kopierapporten",why:"Vergelijk de betrouwbaarheid van herstelopties."},
  social:{where:"Openbare berichten",why:"Losse posts kunnen samen gevoelige informatie opleveren."},
};
