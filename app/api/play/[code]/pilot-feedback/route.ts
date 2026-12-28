import { NextResponse } from "next/server";
import { playerPilotStatus, submitPlayerPilotFeedback } from "@/lib/db/store";
import { playSnapshot } from "@/lib/game/snapshot";
import { guardPlay, unknownCode } from "@/lib/play-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const PRIVATE = {"Cache-Control":"private, no-store"};
type Context = {params:Promise<{code:string}>};

export async function GET(_request:Request, context:Context) {
  const {code}=await context.params;
  const limited=guardPlay(code,"read");
  if(limited)return limited;
  if(!await playSnapshot(code))return unknownCode();
  const status=await playerPilotStatus(code);
  if(!status)return unknownCode();
  return NextResponse.json(status,{headers:PRIVATE});
}
export async function POST(request:Request, context:Context) {
  const {code}=await context.params;
  const limited=guardPlay(code,"write");
  if(limited)return limited;
  if(!await playSnapshot(code))return unknownCode();
  const body:unknown=await request.json().catch(()=>null);
  const result=await submitPlayerPilotFeedback(code,body);
  if("error" in result && result.error==="Code niet herkend.")return unknownCode();
  return NextResponse.json(result,{status:"error" in result?400:200,headers:PRIVATE});
}
