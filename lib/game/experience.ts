import type { Speech, StoryState } from "./story";

export const missionPresentation = [
  { id:1, tool:"Openbare bronnen", verb:"Zoeken", mark:"◎", visual:"/news/nexora-day.jpg" },
  { id:2, tool:"Leveranciersarchief", verb:"Vergelijken", mark:"✉", visual:"/m2/helix.jpg" },
  { id:3, tool:"Netwerkkaart", verb:"Verbinden", mark:"⌘", visual:"" },
  { id:4, tool:"Herstelconsole", verb:"Herstellen", mark:"▣", visual:"" },
  { id:5, tool:"Camerabewijs en dossiers", verb:"Onderzoeken", mark:"◉", visual:"" },
  { id:6, tool:"Noodkern", verb:"Afsluiten", mark:"✓", visual:"" },
] as const;

export function missionPresentationFor(id:number) {
  return missionPresentation.find(item=>item.id===id) ?? missionPresentation[0];
}

/** Select a compact excerpt; the complete original recording and transcript stay available. */
export function transmissionExcerpt(scene:Pick<Speech,"id"|"lines">) {
  if(scene.lines.length<=3 || scene.id==="incident") return scene.lines;
  // Mission briefings and discoveries already have a factual NarrativeCue.
  if(/^[md][1-6]$/.test(scene.id)) return scene.lines.slice(-1);
  // Mid-mission KADE interruptions do not have a NarrativeCue. Preserve the opening and closing beats.
  return [scene.lines[0],...scene.lines.slice(-2)];
}

/** A completion marker must be derived from a newer server snapshot, not an accepted retry. */
export function confirmedTaskAdvance(key:string, before:{solved:number;story:StoryState}, after:{solved:number;story:StoryState}) {
  if(key.startsWith("ch"))return after.solved>before.solved;
  if(key==="social" || key==="backup")return !before.story[key]&&after.story[key];
  return ["access","revoke","backup-check"].includes(key)&&!before.story.finale.includes(key)&&after.story.finale.includes(key);
}
