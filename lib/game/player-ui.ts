/** Client presentation only — never changes game progression, scores or hints. */
export type ReadingSize = "normal" | "large";

export function readingSize(value: string | null): ReadingSize {
  return value === "large" ? "large" : "normal";
}

export function missionIndicators(done: number, current: number) {
  return Array.from({ length: 6 }, (_, index) => {
    const id = index + 1;
    return { id, state: id <= done ? "done" : id === current ? "current" : "next" } as const;
  });
}

export function clockTone(remaining: number) {
  return remaining < 120 ? "late" : remaining < 600 ? "warn" : "normal";
}

/** A pasted team code may contain spaces or printed separators. Do not repair
 * other characters or silently truncate an invalid code. */
export function normalizeTeamCode(value: string) {
  return value.toUpperCase().replace(/[\s-]+/g, "");
}

export function validTeamCode(value: string) {
  return /^[A-Z0-9]{4,12}$/.test(normalizeTeamCode(value));
}
