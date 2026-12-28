import "server-only";
import type { Sql } from "./sql";

export const SESSION_COLS = `id, name, duration_sec, hint_penalty, hint_penalty_sec, status, started_at, pause_started_at, paused_ms, time_adjust_sec, created_at, ended_at, mode, sector, client_name, event_date`;
export const TEAM_COLS = `id, session_id, name, code, status, solved_json, hints_json, instructor_hints_json, inventory_json, events_seen_json, penalty_sec, fails, finished_at, updated_at, last_progress_at, last_seen_at, breach_offset_sec, phish_reported, story_json, awareness_json, time_adjust_sec, coach_json, mission_times_json`;

export type StorageReadiness =
  | { ok: true; storage: "ready"; schema: "ready" }
  | { ok: false; storage: "not_ready"; error: string }
  | { ok: false; storage: "ready"; schema: "not_ready"; error: string };

// Validate required tables and columns without reading any participant data.
export async function storageReadiness(connect: () => Promise<Sql>): Promise<StorageReadiness> {
  let db: Sql;
  try {
    db = await connect();
    await db.get("SELECT 1 AS ok");
  } catch {
    return { ok: false, storage: "not_ready", error: "Opslag is niet bereikbaar." };
  }
  try {
    await db.all(`SELECT ${SESSION_COLS} FROM sessions WHERE 1=0`);
    await db.all(`SELECT ${TEAM_COLS} FROM teams WHERE 1=0`);
    await db.all("SELECT id, session_id, request_key, targets_json, seconds, actor, reason, created_at FROM time_adjustments WHERE 1=0");
    await db.all("SELECT team_id, session_id, feedback_json FROM pilot_feedback WHERE 1=0");
  } catch {
    return { ok: false, storage: "ready", schema: "not_ready", error: "Databaseschema niet gereed." };
  }
  return { ok: true, storage: "ready", schema: "ready" };
}
