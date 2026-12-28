import { NextResponse } from "next/server";
import { requestSupport } from "@/lib/game/actions";
import { playSnapshot } from "@/lib/game/snapshot";
import { guardPlay, unknownCode } from "@/lib/play-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  const limited = guardPlay(code,"write");
  if (limited) return limited;
  const body = await request.json().catch(() => null);
  if (!body || (body.action !== "request" && body.action !== "cancel") || typeof body.task !== "string" || body.task.length > 100 || (body.action === "cancel" && (typeof body.id !== "string" || body.id.length > 100))) return NextResponse.json({ok:false,error:"Ongeldige hulpvraag."},{status:400});
  const result = await requestSupport(code,body.task,body.action,body.id);
  if ("error" in result && result.error === "Code niet herkend.") return unknownCode();
  const snapshot = await playSnapshot(code);
  if ("error" in result) return NextResponse.json({ok:false,error:result.error,snapshot},{status:400});
  return NextResponse.json(snapshot);
}
