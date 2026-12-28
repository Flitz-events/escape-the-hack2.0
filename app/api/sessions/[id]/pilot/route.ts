import { NextResponse } from "next/server";
import { getSession, listPilotFeedback, storePilotFeedback } from "@/lib/db/store";
import { pilotCsv, pilotReport, pilotTasksCsv } from "@/lib/game/pilot";
import { settle } from "@/lib/game/snapshot";
import { adminGuard } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const PRIVATE = { "Cache-Control": "private, no-store" };
type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: Context) {
  const denied = await adminGuard();
  if (denied) return denied;
  const { id } = await context.params;
  const found = await getSession(id);
  if (!found) return NextResponse.json({ error: "Sessie niet gevonden." }, { status: 404, headers: PRIVATE });
  const teams = await settle(found.session, found.teams, Date.now());
  const report = pilotReport(found.session, teams, await listPilotFeedback(id));
  const format=new URL(request.url).searchParams.get("format");
  if(format==="tasks") return new Response(pilotTasksCsv(report),{headers:{...PRIVATE,"Content-Type":"text/csv; charset=utf-8","Content-Disposition":'attachment; filename="pilot-opdrachten.csv"'}});
  if (format === "csv") {
    return new Response(pilotCsv(report), { headers: { ...PRIVATE, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="pilot-resultaten.csv"' } });
  }
  return NextResponse.json(report, { headers: PRIVATE });
}

export async function POST(request: Request, context: Context) {
  const denied = await adminGuard();
  if (denied) return denied;
  const { id } = await context.params;
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body) || !("teamId" in body) || typeof body.teamId !== "string" || !("feedback" in body)) {
    return NextResponse.json({ error: "Ongeldige invoer." }, { status: 400, headers: PRIVATE });
  }
  const result = await storePilotFeedback(id, body.teamId, body.feedback);
  return NextResponse.json(result, { status: "error" in result ? 400 : 200, headers: PRIVATE });
}
