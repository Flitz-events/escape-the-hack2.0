import { chapters, puzzles } from "./content";
import { emptyStory, nextBeat } from "./story";
import { completedChapters } from "../scoring";
import { csvCell } from "../csv";
import type { Session, Team } from "../types";

export type PilotFeedback = {
  enjoyment: number;
  clarity: number;
  blockedMission: number | null;
  blockedTask?: string | null;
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
  ["scroll", "Scrollen / knoppen buiten beeld"],
  ["audio", "Stem of geluid niet hoorbaar"],
  ["video", "Video niet afspeelbaar"],
  ["other", "Anders"],
] as const;

export function parseMilestones(value: unknown): number[] | null {
  if (!Array.isArray(value) || value.length > chapters.length) return null;
  if (!value.every((n, i) => typeof n === "number" && Number.isSafeInteger(n) && n >= 0 && (i === 0 || n >= value[i - 1]))) return null;
  return [...value];
}

// Exacte taken zoals deelnemers ze in het spel tegenkomen. Geen oplossingen.
export const PILOT_TASKS = [
  ...puzzles.filter(p => p.chapterId < 6).map(p=>({id:p.id,mission:p.chapterId,title:p.title,graded:true})),
  {id:"access",mission:6,title:"Sessie onderzoeken",graded:false},
  {id:"revoke",mission:6,title:"Toegang intrekken",graded:false},
  {id:"ch6-seals",mission:6,title:"Vastzetten",graded:true},
  {id:"backup-check",mission:6,title:"Herstel controleren",graded:false},
  {id:"ch6-shutdown",mission:6,title:"Afsluiten",graded:true},
];
type TaskSignal = { wrong:number; help:number };
export type PilotTiming = { milestones: number[]; advances: number; signals?: Record<string,TaskSignal> };
const knownTasks = new Set(PILOT_TASKS.map(t=>t.id));

export function parseTiming(value: unknown): PilotTiming | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  const milestones = parseMilestones(row.milestones);
  if (!milestones || typeof row.advances !== "number" || !Number.isSafeInteger(row.advances) || row.advances < 0) return null;
  const result: PilotTiming = { milestones, advances: row.advances };
  // Geen veld betekent: deze sessie is gestart vóór taakmeting. Nooit invullen met verzonnen nullen.
  if (row.signals && typeof row.signals==="object" && !Array.isArray(row.signals)) {
    const signals: Record<string,TaskSignal> = {};
    let valid=true;
    for (const [id, value] of Object.entries(row.signals)) {
      if (!knownTasks.has(id) || !value || typeof value!=="object" || Array.isArray(value)) { valid=false;break; }
      const {wrong,help}=value as TaskSignal;
      if (!Number.isSafeInteger(wrong) || wrong<0 || !Number.isSafeInteger(help) || help<0) { valid=false;break; }
      signals[id]={wrong,help};
    }
    if (valid) result.signals=signals;
  }
  return result;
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
  return { ...valid, milestones: [...valid.milestones, elapsed], advances };
}

export function addTaskSignal(timing: PilotTiming | null | undefined, task: string, kind: "wrong"|"help") {
  const valid=parseTiming(timing);
  if (!valid?.signals || !knownTasks.has(task)) return timing;
  if (kind==="wrong" && !PILOT_TASKS.some(t=>t.id===task && t.graded)) return timing;
  const previous=valid.signals[task] ?? {wrong:0,help:0};
  return {...valid,signals:{...valid.signals,[task]:{...previous,[kind]:Math.min(Number.MAX_SAFE_INTEGER,previous[kind]+1)}}};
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
  if (row.blockedTask !== undefined && row.blockedTask !== null && (typeof row.blockedTask !== "string" || !PILOT_TASKS.some(task=>task.id===row.blockedTask && task.mission===row.blockedMission))) return null;
  if (typeof row.barrier !== "string" || !BARRIERS.some(([id]) => id === row.barrier)) return null;
  if (typeof row.note !== "string" || row.note.trim().length > 250) return null;
  return { enjoyment: row.enjoyment, clarity: row.clarity, blockedMission: row.blockedMission as number | null, ...(row.blockedTask !== undefined ? {blockedTask:row.blockedTask as string|null} : {}), barrier: row.barrier, note: row.note.trim() };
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
      signalTracked: timing?.signals !== undefined,
      feedbackAllowed: feedbackAllowed(team),
      feedback: feedbackAllowed(team) ? feedback[team.id] ?? null : null,
    };
  });
  const finished = rows.filter(row => row.feedbackAllowed);
  const responses = finished.flatMap(row => row.feedback ? [row.feedback] : []);
  const reached = finished.filter(row => row.finaleReached).length;
  const tracked = finished.filter(row => row.advances !== null);
  const signalTeams = all.flatMap(t=>{
    const timing=parseTiming(t.missionTimes);
    return timing?.signals!==undefined && timing.milestones.length===completedChapters(t.solved) && t.breachOffsetSec!=null ? [{team:t,signals:timing.signals}] : [];
  });
  const taskReached = (team:Team,id:string) => {
    if(team.breachOffsetSec==null)return false;
    const story=team.story??emptyStory();
    if(team.solved.includes(id)||story.finale.includes(id))return true;
    const beat=nextBeat(story,team.solved,team.phishReported);
    return beat.kind==="puzzle"&&beat.puzzleId===id || beat.kind==="finale"&&beat.step===id;
  };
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
    taskTrackingTeams:signalTeams.length,
    tasks:PILOT_TASKS.map(task=>{
      const measured=signalTeams.filter(t=>taskReached(t.team,task.id)||Boolean(t.signals[task.id]));
      const signals=measured.map(t=>t.signals[task.id]);
      return {
        ...task,
        reached:all.filter(t=>taskReached(t,task.id)||Boolean(parseTiming(t.missionTimes)?.signals?.[task.id])).length,
        measured:measured.length,
        withHints: all.filter(t=>(t.hints[task.id]??0)>0 || (t.instructorHints[task.id]??0)>0).length,
        wrongAttempts: task.graded && measured.length ? signals.reduce((sum,v)=>sum+(v?.wrong??0),0) : null,
        helpRequests: measured.length ? signals.reduce((sum,v)=>sum+(v?.help??0),0) : null,
        helpTeams: measured.length ? signals.filter(v=>(v?.help??0)>0).length : null,
        reportedBlockers: responses.filter(r=>r.blockedTask===task.id).length,
      };
    }),
    teams: rows,
  };
}

export type PilotReport = ReturnType<typeof pilotReport>;

export function pilotCsv(report: PilotReport) {
  const header = ["team", "status", "crisis_gestart", "finale_bereikt", "missies_afgerond", "opdrachten", "hints", "instructeurhints", "handmatige_doorzettingen", ...chapters.map(ch => `missie_${ch.id}_seconden`), "plezier_1_10", "begrijpelijkheid_1_10", "knelpunt_missie", "knelpunt_opdracht", "knelpunt", "opmerking"];
  const rows = report.teams.map(team => [
    team.name, team.status, team.crisis ? "ja" : "nee", team.finaleReached ? "ja" : "nee", team.missionsDone, team.solved, team.hints, team.instructorHints, team.advances ?? "",
    ...team.durations.map(n => n ?? ""), team.feedback?.enjoyment ?? "", team.feedback?.clarity ?? "", team.feedback?.blockedMission ?? "", PILOT_TASKS.find(t=>t.id===team.feedback?.blockedTask)?.title ?? "",
    BARRIERS.find(([id]) => id === team.feedback?.barrier)?.[1] ?? "", team.feedback?.note ?? "",
  ]);
  return "\uFEFF" + [header, ...rows].map(row => row.map(csvCell).join(";")).join("\r\n");
}

export function pilotTasksCsv(report: PilotReport) {
  const rows = [
    ["missie","opdracht","teams_bereikt","teams_gemeten","teams_met_hints","foutieve_controles","hulpvragen","teams_met_hulpvraag","gemeld_knelpunt","teams_met_taakmeting"],
    ...report.tasks.map(t=>[t.mission,t.title,t.reached,t.measured,t.withHints,t.wrongAttempts??"",t.helpRequests??"",t.helpTeams??"",t.reportedBlockers,report.taskTrackingTeams]),
  ];
  return "\uFEFF" + rows.map(row=>row.map(csvCell).join(";")).join("\r\n");
}
