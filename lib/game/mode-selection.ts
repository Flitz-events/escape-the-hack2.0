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

/** Instructor-facing comparison of the existing player flow. */
export const MODE_COMPARISON: ReadonlyArray<{ label: string; values: Record<SessionMainMode, boolean> }> = [
  { label: "Zes hoofdmissies", values: { escape: true, awareness: true, nis2: true } },
  { label: "Filmische proloog", values: { escape: false, awareness: true, nis2: true } },
  { label: "Kennismeting vooraf", values: { escape: false, awareness: true, nis2: true } },
  { label: "Drie extra trainingskeuzes tijdens het spel", values: { escape: false, awareness: true, nis2: true } },
  { label: "Kennismeting achteraf", values: { escape: false, awareness: true, nis2: true } },
  { label: "Trainingsrapport", values: { escape: false, awareness: true, nis2: true } },
  { label: "Extra eindevaluatie", values: { escape: false, awareness: false, nis2: true } },
  { label: "NIS2-gerichte nabespreking", values: { escape: false, awareness: false, nis2: true } },
];

/** Suggested planning times, not fixed game-clock durations. */
export const MODE_EXPLANATION: Record<SessionMainMode, { purpose: string; description: string; duration: string }> = {
  escape: {
    purpose: "Spelen en samenwerken",
    description: "Voor bedrijfsuitjes en teambuilding. De nadruk ligt op spanning, samenwerking, puzzels en plezier. Geen extra trainingsvragen of formele evaluatie.",
    duration: "Circa 60 minuten",
  },
  awareness: {
    purpose: "Spelen én leren",
    description: "Voor alle medewerkers, ook zonder IT-kennis. Leer cyberrisico’s herkennen en veilig handelen. Met drie extra keuzes, een meting vóór en na het spel en een trainingsrapport.",
    duration: "Circa 60 minuten (pilotadvies)",
  },
  nis2: {
    purpose: "Spelen, leren én verdiepen",
    description: "Alles uit Cyber Awareness, met een extra eindevaluatie en gerichte nabespreking over incidentrespons, verantwoordelijkheden, meldprocedures, leveranciersrisico’s, continuïteit en gecontroleerd herstel.",
    duration: "Circa 75 minuten inclusief nabespreking",
  },
};
