import { chapters } from "./content";
import { completedChapters } from "../scoring";
import { csvCell } from "../csv";
import type { Session, Team } from "../types";

export type PilotFeedback = {
  enjoyment: number;
  clarity: number;
  blockedMission: number | null;
  barrier: string;
  note: string;
};
export const BARRIERS = [
  ["", "Geen knelpunt aangegeven"],
  ["task", "Opdracht niet duidelijk"],
  ["technical", "Te technische inhoud"],
  ["reading", "Te veel informatie"],
  ["controls", "Bediening op tablet"],
  ["time", "Tijdsdruk"],
  ["connection", "Verbinding of geluid"],
  ["other", "Anders"],
] as const;

export function parseMilestones(value: unknown): number[] | null {
  if (!Array.isArray(value) || value.length > chapters.length) return null;
  if (!value.every((n, i) => typeof n === "number" && Number.isSafeInteger(n) && n >= 0 && (i === 0 || n >= value[i - 1]))) return null;
  return [...value];
}

export type PilotTiming = { milestones: number[]; advances: number };

export function parseTiming(value: unknown): PilotTiming | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  const milestones = parseMilestones(row.milestones);
  if (!milestones || typeof row.advances !== "number" || !Number.isSafeInteger(row.advances) || row.advances < 0) return null;
  return { milestones, advances: row.advances };
}

/** Checkpoints are cumulative crisis seconds at completion of each chapter's
 * last puzzle. No historical data is extrapolated. Instructor advances are
 * counted separately so a completed route is not mistaken for independent play. */
export function addMilestone(timing: PilotTiming | null | undefined, previous: number, done: number, elapsed: number, advanced = false): PilotTiming | null {
  const valid = parseTiming(timing);
  if (!valid || valid.milestones.length !== previous || !Number.isSafeInteger(elapsed) || elapsed < (valid.milestones.at(-1) ?? 0)) return null;
  const advances = valid.advances + (advanced ? 1 : 0);
  if (done === previous) return { ...valid, advances };
  if (done !== previous + 1 || done > chapters.length) return null;
  return { milestones: [...valid.milestones, elapsed], advances };
}

export function durations(timing: unknown): (number | null)[] {
  const valid = parseTiming(timing)?.milestones;
  return chapters.map((_, i) => valid && i < valid.length ? valid[i] - (valid[i - 1] ?? 0) : null);
}

export function parseFeedback(value: unknown): PilotFeedback | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  const rating = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 10;
  if (!rating(row.enjoyment) || !rating(row.clarity)) return null;
  if (row.blockedMission !== null && !(typeof row.blockedMission === "number" && Number.isInteger(row.blockedMission) && row.blockedMission >= 1 && row.blockedMission <= chapters.length)) return null;
  if (typeof row.barrier !== "string" || !BARRIERS.some(([id]) => id === row.barrier)) return null;
  if (typeof row.note !== "string" || row.note.trim().length > 250) return null;
  return { enjoyment: row.enjoyment, clarity: row.clarity, blockedMission: row.blockedMission as number | null, barrier: row.barrier, note: row.note.trim() };
}

export function feedbackAllowed(team: Team) {
  return team.code !== "DEMO" && team.breachOffsetSec !== null && team.breachOffsetSec !== undefined && (team.status === "completed" || team.status === "failed");
}

function avg(values: number[]) {
  return values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length * 10) / 10 : null;
}

export function pilotReport(session: Session, teams: Team[], feedback: Record<string, PilotFeedback>) {
  const all = teams.filter(team => team.code !== "DEMO");
  const rows = all.map(team => {
    const missionsDone = completedChapters(team.solved);
    const parsed = parseTiming(team.missionTimes);
    const timing = parsed?.milestones.length === missionsDone ? parsed : null;
    return {
      id: team.id,
      name: team.name,
      status: team.status,
      crisis: team.breachOffsetSec !== null && team.breachOffsetSec !== undefined,
      finaleReached: team.status === "completed" || team.story?.scenes.includes("m6") === true,
      missionsDone,
      solved: team.solved.length,
      hints: Object.values(team.hints).reduce((a, b) => a + b, 0),
      instructorHints: Object.values(team.instructorHints).reduce((a, b) => a + b, 0),
      durations: durations(timing),
      advances: timing?.advances ?? null,
      feedbackAllowed: feedbackAllowed(team),
      feedback: feedbackAllowed(team) ? feedback[team.id] ?? null : null,
    };
  });
  const finished = rows.filter(row => row.feedbackAllowed);
  const responses = finished.flatMap(row => row.feedback ? [row.feedback] : []);
  const reached = finished.filter(row => row.finaleReached).length;
  const tracked = finished.filter(row => row.advances !== null);
  const reachedWithoutAdvance = tracked.filter(row => row.finaleReached && row.advances === 0).length;
  return {
    session: { id: session.id, name: session.name, status: session.status, mode: session.mode },
    counts: { registered: rows.length, started: rows.filter(row => row.crisis).length, finished: finished.length, reached, tracked: tracked.length, reachedWithoutAdvance, responses: responses.length },
    finalePercent: finished.length ? Math.round(reached / finished.length * 100) : null,
    independentFinalePercent: tracked.length ? Math.round(reachedWithoutAdvance / tracked.length * 100) : null,
    enjoyment: avg(responses.map(row => row.enjoyment)),
    clarity: avg(responses.map(row => row.clarity)),
    missions: chapters.map((chapter, i) => {
      const measured = rows.map(row => row.durations[i]).filter((n): n is number => n !== null);
      const started = rows.filter(row => row.crisis && row.missionsDone >= i);
      return {
        id: chapter.id, title: chapter.title, reached: started.length,
        completed: rows.filter(row => row.missionsDone > i).length,
        measured: measured.length, meanSec: avg(measured),
        withHints: all.filter(team => chapter.puzzles.some(id => (team.hints[id] ?? 0) > 0 || (team.instructorHints[id] ?? 0) > 0)).length,
        reportedBlockers: responses.filter(row => row.blockedMission === chapter.id).length,
      };
    }),
    teams: rows,
  };
}

export type PilotReport = ReturnType<typeof pilotReport>;

export function pilotCsv(report: PilotReport) {
  const header = ["team", "status", "crisis_gestart", "finale_bereikt", "missies_afgerond", "opdrachten", "hints", "instructeurhints", "handmatige_doorzettingen", ...chapters.map(ch => `missie_${ch.id}_seconden`), "plezier_1_10", "begrijpelijkheid_1_10", "knelpunt_missie", "knelpunt", "opmerking"];
  const rows = report.teams.map(team => [
    team.name, team.status, team.crisis ? "ja" : "nee", team.finaleReached ? "ja" : "nee", team.missionsDone, team.solved, team.hints, team.instructorHints, team.advances ?? "",
    ...team.durations.map(n => n ?? ""), team.feedback?.enjoyment ?? "", team.feedback?.clarity ?? "", team.feedback?.blockedMission ?? "",
    BARRIERS.find(([id]) => id === team.feedback?.barrier)?.[1] ?? "", team.feedback?.note ?? "",
  ]);
  return "\uFEFF" + [header, ...rows].map(row => row.map(csvCell).join(";")).join("\r\n");
}
