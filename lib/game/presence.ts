export const PRESENCE_GAP_MS = 12_000;
export const PRESENCE_ONLINE_MS = 20_000;
export const PRESENCE_UNSTABLE_MS = 45_000;

export type Presence = "online" | "unstable" | "offline";

export function presenceOf(lastSeenAt: number | null, now: number): Presence {
  if (lastSeenAt === null || !Number.isFinite(lastSeenAt)) return "offline";
  const age = now - lastSeenAt;
  if (age <= PRESENCE_ONLINE_MS) return "online";
  if (age <= PRESENCE_UNSTABLE_MS) return "unstable";
  return "offline";
}

export function thinking(presence: Presence, status: string, activityAgeSec: number) {
  return presence === "online" && status === "playing" && activityAgeSec >= 120;
}

export function attentionReason(sessionStatus: string, team: {status:string;office:boolean;presence:Presence;activityAgeSec:number;support?:{kind:string;request:{acknowledgedAt:number|null}|null}|null}) {
  if (team.status !== "playing" || (sessionStatus !== "live" && sessionStatus !== "paused")) return null;
  if (team.support?.request && team.support.request.acknowledgedAt === null) return "help" as const;
  if (sessionStatus !== "live") return null;
  if (team.presence !== "online") return "connection" as const;
  if (!team.office && team.support?.kind === "task" && thinking(team.presence,team.status,team.activityAgeSec)) return "thinking" as const;
  return null;
}
