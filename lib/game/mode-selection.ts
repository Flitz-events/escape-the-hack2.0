import type { GameMode } from "./awareness";

// Presentation only: keep the existing persisted/API values so older sessions
// and player-side training, scoring and guidance keep their original behavior.
export const SESSION_MAIN_MODES = ["escape", "awareness", "nis2"] as const;
export type SessionMainMode = (typeof SESSION_MAIN_MODES)[number];
export type AwarenessLevel = "standaard" | "eenvoudig";

export function mainMode(mode: GameMode): SessionMainMode {
  return mode === "eenvoudig" ? "awareness" : mode;
}
export function awarenessLevel(mode: GameMode): AwarenessLevel {
  return mode === "eenvoudig" ? "eenvoudig" : "standaard";
}
export function selectMainMode(current: GameMode, next: SessionMainMode): GameMode {
  return next === "awareness" && current === "eenvoudig" ? "eenvoudig" : next;
}
export function selectAwarenessLevel(level: AwarenessLevel): GameMode {
  return level === "eenvoudig" ? "eenvoudig" : "awareness";
}
export function effectiveHintPenalty(mode: GameMode, requested: boolean): boolean {
  return mode !== "eenvoudig" && requested;
}
export const PILOT_MODE_PRESET = { mode: "eenvoudig", duration: 60, hintPenalty: false } as const;

export const MAIN_MODE_LABEL: Record<SessionMainMode, string> = {
  escape: "Escape Room",
  awareness: "Cyber Awareness",
  nis2: "NIS2 Training Experience",
};
export function sessionModeLabel(mode: GameMode): string {
  return mainMode(mode) === "awareness"
    ? `Cyber Awareness · ${awarenessLevel(mode) === "eenvoudig" ? "Eenvoudig" : "Standaard"}`
    : MAIN_MODE_LABEL[mainMode(mode)];
}

/** Instructor-facing comparison, based on the existing player flow. Duration is planning advice. */
export const MODE_COMPARISON: ReadonlyArray<{ label: string; values: Record<SessionMainMode, string> }> = [
  { label: "Doel", values: { escape: "Samenwerken, spanning en plezier", awareness: "Cyberrisico’s herkennen en veilig handelen", nis2: "Incidentrespons, verantwoordelijkheden en NIS2-leerdoelen" } },
  { label: "Voor wie?", values: { escape: "Bedrijfsuitjes en teambuilding", awareness: "Alle medewerkers, ook zonder IT-kennis", nis2: "Teams die cybersecurity en incidentprocedures willen verdiepen" } },
  { label: "In het spel", values: { escape: "6 missies met puzzels en een eindscore", awareness: "Dezelfde 6 missies, briefing, proloog en 3 trainingskeuzes", nis2: "Alles uit Awareness + extra eindevaluatie" } },
  { label: "Meting en resultaat", values: { escape: "Teamscore en klassement", awareness: "Teamscore, 4 vragen vóór en na, trainingsrapport", nis2: "Teamscore, voor- en nameting, eindevaluatie en NIS2-gerichte nabespreking" } },
  { label: "Geplande duur", values: { escape: "Ca. 60 min", awareness: "Ca. 60 min (pilotadvies)", nis2: "Ca. 75 min incl. nabespreking" } },
];
