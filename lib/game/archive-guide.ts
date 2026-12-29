import { claims, sources } from "./footprint";

export type ArchivePin = { id: string; claim: string };

/** Use every existing source, in a mixed order unrelated to question order. */
const mixed = ["news-week","helix-floor","coffee-post","mara-lead","vale-card","dock-shot","quarter-post","helix-card","run-post","adler-table","thanks-post","berg-vrij","pass-post"];
export function archiveSources() {
  const ordered = mixed.flatMap(id=>sources.filter(source=>source.id===id));
  return [...ordered,...sources.filter(source=>!mixed.includes(source.id))];
}

export function linkArchiveSource(pins: ArchivePin[], claim: string, id: string) {
  if (!claims.some(q=>q.id===claim) || !sources.some(source=>source.id===id)) return pins;
  if (pins.some(pin=>pin.id===id && pin.claim!==claim)) return pins;
  return [...pins.filter(pin=>pin.claim!==claim),{id,claim}];
}

export function unlinkArchiveSource(pins: ArchivePin[], claim: string) {
  return pins.filter(pin=>pin.claim!==claim);
}

export function archiveFilled(pins: ArchivePin[]) {
  return claims.filter(q=>pins.some(pin=>pin.claim===q.id)).length;
}

export const archiveQuestions: Record<(typeof claims)[number]["id"],string> = {
  who: "Wie leidt Nexora Day? Welke bron vertelt dat?",
  where: "Welke evenementenfoto hoort bij het locatieonderzoek? Zoek de foto van de opbouw, niet het draaiboek.",
  vendor: "Welk bedrijfsbericht vertelt welke partner helpt met de opbouw?",
  leak: "Wie deelde te veel informatie? Zoek het bericht waarin interne details zichtbaar zijn.",
  trust: "Waarom is een e-mail namens een partner geloofwaardig? Zoek de openbare partnervermelding.",
  public: "Welk bericht is expliciet voor iedereen openbaar, maar bevat geen bedrijfsinformatie?",
};

// Stable interface order, with exactly the same choices as the existing puzzles.
export function reorderChoices<T>(items: readonly T[], order: readonly number[]) {
  return order.length===items.length && new Set(order).size===items.length && order.every(i=>i>=0 && i<items.length) ? order.map(i=>items[i]) : [...items];
}
