import "server-only";
import { chapters } from "./content";
import type { Team } from "../types";

export type GameEvent = {
  id: string;
  title: string;
  body: string;
  tone: "alert" | "message" | "glitch";
};

const catalog: (GameEvent & {
  puzzle?: string;
  chapterDone?: number;
  chapter?: number;
  underSec?: number;
  aboveSec?: number;
})[] = [
  {
    id: "kade-30",
    title: "KADE",
    body: "Nog dertig minuten. Blijf de sporen stap voor stap volgen.",
    tone: "alert",
    underSec: 1800,
    aboveSec: 600,
  },
  {
    id: "kade-10",
    title: "KADE",
    body: "Tien minuten. Ik sta nog in de laatste deur.",
    tone: "alert",
    underSec: 600,
    aboveSec: 300,
  },
  {
    id: "kade-finale",
    title: "KADE",
    body: "Laatste deur. Als die openblijft, kom ik terug.",
    tone: "alert",
    chapter: 6,
  },
  {
    id: "veil-msg",
    title: "Bericht van KADE",
    body: "De planning was openbaar. Het dok ook. Jullie leverancier nam de rest voor zijn rekening.",
    tone: "message",
    chapterDone: 2,
  },
  {
    id: "interference",
    title: "Netwerkstoring",
    body: "Het netwerk hapert terwijl jullie hem afsluiten. De kaart blijft bruikbaar.",
    tone: "glitch",
    chapter: 3,
  },
  {
    id: "payload",
    title: "Volgende aanval dreigt",
    body: "KADE maakt zich klaar om bestanden opnieuw te vergrendelen. Stop de verdachte toegang via de laatste afsluitprocedure.",
    tone: "alert",
    chapterDone: 4,
  },
  {
    id: "five-min",
    title: "Laatste venster",
    body: "Nog minder dan vijf minuten. Gebruik de hulp bij jullie huidige opdracht als dat nodig is.",
    tone: "alert",
    underSec: 300,
  },
];

function chapterDone(team: Team, id: number) {
  const chapter = chapters.find((item) => item.id === id);
  return !!chapter && chapter.puzzles.every((puzzle) => team.solved.includes(puzzle));
}

export function pendingEvents(team: Team, chapterId: number, remainingSec: number) {
  if (team.status === "ready") return [];
  if (team.breachOffsetSec === null && team.solved.length === 0) return [];
  return catalog.filter((event) => {
    if (team.eventsSeen.includes(event.id)) return false;
    if (event.aboveSec && remainingSec <= event.aboveSec) return false;
    if (event.puzzle && !team.solved.includes(event.puzzle)) return false;
    if (event.chapterDone && !chapterDone(team, event.chapterDone)) return false;
    if (event.chapter && chapterId < event.chapter) return false;
    if (event.underSec && (remainingSec <= 0 || remainingSec > event.underSec)) return false;
    if (event.underSec && team.status !== "playing") return false;
    return true;
  });
}
