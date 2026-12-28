import type { Session, Team } from "../types";
import { inOffice } from "../time";
import { includesTraining, pendingStoryDecision, prologueComplete, pulseComplete } from "./awareness";
import { puzzles } from "./content";
import { investigationCue } from "./investigation-guide";
import { emptyStory, nextBeat, speech } from "./story";

export type SupportRequest = { task: string; id: string; requestedAt: number; acknowledgedAt: number | null };
export type SupportStatus = { task: string; label: string; kind: "office" | "scene" | "training" | "task"; request: SupportRequest | null };

export function supportStatus(session: Session, team: Team): SupportStatus | null {
  if (team.status !== "playing" || session.status === "draft" || session.status === "ended") return null;
  const story = team.story ?? emptyStory();
  const target = (task:string, label:string, kind:SupportStatus["kind"]):SupportStatus => ({ task,label,kind,request:story.support?.task === task ? story.support : null });
  if (inOffice(team)) {
    if (includesTraining(session.mode) && !prologueComplete(team.awareness)) {
      if (team.awareness.prologue.length===0 && !pulseComplete(team.awareness?.pulse?.before)) return target("office-pulse","Startmeting","training");
      return target("office-origin","Proloog","scene");
    }
    return target("office","Briefing / kantooronderzoek","office");
  }
  const gate = pendingStoryDecision(session.mode,story.scenes,team.awareness);
  if (gate) return target("decision:"+gate,"Trainingskeuze","training");
  const beat = nextBeat(story,team.solved,team.phishReported);
  if (beat.kind === "transmission" || beat.kind === "discovery") return target("scene:"+beat.id,speech(beat.id,team.phishReported)?.title ?? "Briefing","scene");
  const cue = investigationCue(beat,beat.kind === "puzzle" ? puzzles.find(p => p.id === beat.puzzleId) : undefined);
  return cue ? target(cue.key,cue.title,"task") : null;
}
