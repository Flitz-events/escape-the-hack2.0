import type { GameMode } from "./awareness";
import { chapters } from "./content";

/** Free instructions about the interface and approach, not the answer key. */
export const taskSteps: Record<string, readonly string[]> = {
  "ch1-bays": ["Lees de vraag bovenaan. Open een bericht uit de beschikbare bronnen.", "Lees de informatie en kies Bron koppelen als die past. Herhaal voor de zes vragen.", "Controleer jullie zes koppelingen en kies Verbanden indienen."],
  "ch1-login": ["Vergroot de foto met + en bekijk de details.", "Tik de plekken met informatie aan. Tik nog eens om een markering te wissen.", "Kies Details vastleggen."],
  "ch1-nodes": ["Lees één vraag en zoek het bewijsstuk dat daar bij past.", "Tik het bewijsstuk en daarna de vraag aan. Herhaal voor alle vragen.", "Kies Bord controleren."],
  "ch1-ports": ["Gebruik de informatie die jullie al hebben verzameld.", "Kies het evenement, de naam en de volgende stap.", "Kies Reconstructie vastleggen."],
  "ch2-acrostic": ["Open Post en vergelijk de afzender met het tabblad Dossier.", "Wijs een bericht aan en leg minstens twee bewijsbronnen vast.", "Open Opdracht / dossier openen en kies Conclusie vastleggen."],
  "ch2-meta": ["Open de vergelijking van de bijlagen.", "Lees wat verschilt; vink de risico's aan in de opdracht.", "Kies Verschillen vastleggen."],
  "ch2-timeline": ["Open Tijdlijn en lees de tijdstippen in de nachtlog.", "Tik drie kaarten aan van vroeg naar laat. Tik opnieuw om een gekozen kaart weg te halen.", "Kies Keten vastleggen."],
  "ch2-trace": ["Lees het nachtlog en kijk welke job daadwerkelijk vertrok.", "Kies één export en minstens twee bewijsregels.", "Kies Spoor bevestigen."],
  "ch3-logic": ["Bekijk de verkeerslog. Vergelijk tijdstip, afzender en bestemming.", "Kies één sessie en minstens twee aanwijzingen in het onderzoek.", "Kies Conclusie vastleggen."],
  "ch3-path": ["Lees de sprongen in de log, van werkstation naar kluis.", "Tik de verbindingen aan op de kaart of met de knoppen. Een stap terug kan altijd.", "Kies Route vastleggen."],
  "ch3-boot": ["Open de maatregelen en lees wat elke maatregel doet.", "Kies wat de verdachte verbinding tegenhoudt zonder bewijs of back-ups te verliezen.", "Kies Maatregelen uitvoeren."],
  "ch3-cables": ["Lees het schema en kies per kabel de bijbehorende poort.", "Kies daarna de startvolgorde: kijk waarop ieder systeem wacht.", "Kies Verbindingen herstellen."],
  "ch4-symbols": ["Open bestanden en lees wat nog beschikbaar is.", "Markeer welke bestanden niet leesbaar zijn.", "Open Schade controleren en kies Schade vastleggen."],
  "ch4-sequence": ["Bekijk de rij getallen. Vergelijk telkens twee getallen naast elkaar.", "Vul de volgende waarde in met de cijferknoppen.", "Kies Controle vastzetten."],
  "ch4-rotor": ["Bekijk het patroon op de cassette en kies de ontbrekende vorm.", "Gebruik jullie routetoken in de inventaris om de rotorstand te kiezen.", "Kies Protocol bevestigen."],
  "ch4-backup": ["Open de rapporten van de drie back-ups.", "Vergelijk tijd, toegang en controle. Kies de kopie die veilig lijkt.", "Kies Deze kopie gebruiken."],
  "ch4-decode": ["Kies het herstelpunt en tik Integriteit en herstel aan.", "Open de herstelde toegangslog en kies de bijbehorende leverancierspas.", "Kies Spoor vastleggen."],
  "ch5-camera": ["Open de beelden per camera en vergelijk de twee momenten.", "Kies bij iedere camera één relevant fragment. Vergelijk in de kantine wat er blijft liggen.", "Kies Beelden vastleggen."],
  "ch5-places": ["Vergelijk de tijdlijn, camerabeelden en verklaringen.", "Koppel elke persoon aan een plek. Beantwoord ook de vraag over de pasregistratie.", "Kies Plekken vastleggen."],
  "ch5-share": ["Lees de deelgeschiedenis en de chat.", "Kies de wijziging, de opening en het bericht dat daarbij hoort.", "Kies Delen vastleggen."],
  "ch5-accuse": ["Lees het document en de deelgeschiedenis.", "Kies persoon, document, oorzaak en opzet. Kies bewijs dat het delen aantoont.", "Kies Rapport vastleggen."],
  "ch6-seals": ["Bekijk de vondsten die jullie al hebben verzameld.", "Tik een token aan en daarna het systeem waar het bij hoort.", "Kies Systemen vastzetten."],
  "ch6-shutdown": ["Denk terug aan de volgorde van de missies.", "Tik een vondst en plaats die bij de passende stap.", "Kies Bevestig afsluiten."],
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
  return mode === "eenvoudig" || level > 0;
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

export function coachLevel(mode: GameMode, seconds: number, rejections: number): 0 | 1 | 2 {
  const [first, second] = mode === "eenvoudig" ? [45, 90] : mode === "escape" ? [120, 240] : [75, 150];
  if (rejections >= 2 || seconds >= second) return 2;
  if (rejections >= 1 || seconds >= first) return 1;
  return 0;
}

export function countRejection(previous: { key: string; count: number } | null, key: string) {
  return { key, count: previous?.key === key ? previous.count + 1 : 1 };
}
