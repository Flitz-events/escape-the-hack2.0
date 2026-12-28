export const OFFICE_PHISH_ATTACHMENT = { name: "Dokzaal-indeling.pdf", meta: "PDF · 186 kB" } as const;

export const officeTasks = [
  { id: "astra", app: "Outlook", title: "Lees de e-mail van Astra Logistics", clues: ["astra"] },
  { id: "doc-plan", app: "Downloads", title: "Bekijk de interne planning", clues: ["doc-plan"] },
  { id: "vendor-helix", app: "CRM", title: "Controleer Helix Events", clues: ["mail-helix", "vendor-helix", "doc-contract"] },
  { id: "agenda-event", app: "Agenda", title: "Bekijk Nexora Day", clues: ["agenda-event"] },
] as const;

export const PHISH_AFTER_MS = 3 * 60 * 1000;

export function officeProgress(seen: string[]) {
  return officeTasks.map(task=>({...task, done: task.clues.some(id=>seen.includes(id))}));
}
export function phishReady(seen: string[]) {
  return officeProgress(seen).filter(task=>task.done).length>=3;
}
export function phishDue(startedAt: number, now: number) {
  return now - startedAt >= PHISH_AFTER_MS;
}
