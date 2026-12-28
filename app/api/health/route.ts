import { NextResponse } from "next/server";
import { sql } from "@/lib/db/sql";
import { storageReadiness } from "@/lib/db/readiness";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const result = await storageReadiness(sql);
  return NextResponse.json(result, {
    status: result.ok ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
