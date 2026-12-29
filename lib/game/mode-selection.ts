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
