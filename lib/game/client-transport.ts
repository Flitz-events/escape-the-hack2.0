import type { PlaySnapshot } from "../types";
import { prologueComplete, pulseComplete } from "./awareness";

export const writePaths = ["solve","story","hint","rescue","breach","origin","pulse","decision","eval","ack"] as const;
export type WritePath=typeof writePaths[number];
export type QueuedAction={path:WritePath;body:unknown;sessionId?:string};

export function isWritePath(value:unknown):value is WritePath {
  return typeof value==="string"&&(writePaths as readonly string[]).includes(value);
}

/** Serialize device requests so an older poll can never overwrite its own newer write. */
export function createTransportGate(){
  let tail:Promise<unknown>=Promise.resolve();
  return {run<T>(work:()=>Promise<T>):Promise<T>{
    const result=tail.then(work);
    tail=result.catch(()=>undefined);
    return result;
  }};
}

export function readQueuedActions(raw:string|null,code:string):QueuedAction[] {
  try {
    const values=JSON.parse(raw??"[]") as unknown;
    if(!Array.isArray(values))return [];
    return values.flatMap((item:unknown)=>{
      if(!item||typeof item!=="object")return [];
      const row=item as Record<string,unknown>;
      const legacyPrefix="/api/play/"+code+"/";
      const path=typeof row.path==="string"?row.path:typeof row.url==="string"&&row.url.startsWith(legacyPrefix)?row.url.slice(legacyPrefix.length):"";
      if(!isWritePath(path)||!("body" in row))return [];
      return [{path,body:row.body,...(typeof row.sessionId==="string"?{sessionId:row.sessionId}:{})}];
    }).slice(0,32);
  } catch{return [];}
}
export function enqueueAction(items:QueuedAction[],item:QueuedAction){
  const identical=items.some(existing=>existing.path===item.path&&existing.sessionId===item.sessionId&&JSON.stringify(existing.body)===JSON.stringify(item.body));
  return identical?items:[...items,item];
}
export function transientStatus(status:number){return status===408||status===429||status>=500;}
export function retryWaitMs(header:string|null,now=Date.now()){
  const seconds=header?.trim()&&/^\d+$/.test(header.trim())?Number(header):0;
  if(seconds>0)return Math.min(60_000,Math.max(2500,seconds*1000));
  const parsed=header?Date.parse(header):NaN;
  return Number.isFinite(parsed)&&parsed>now?Math.min(60_000,Math.max(2500,parsed-now)):2500;
}

export function submissionKey(path:string,body:unknown){
  const data=body&&typeof body==="object"?body as Record<string,unknown>:{};
  return path==="solve"?String(data.puzzleId??""):path==="story"?(data.social?"social":data.backup?"backup":String(data.finale??"")):"";
}
export function belongsToSession(item:QueuedAction,snap:PlaySnapshot){return !item.sessionId||item.sessionId===snap.session.id;}
export function confirmedBySnapshot(item:QueuedAction,snap:PlaySnapshot):boolean {
  if(!belongsToSession(item,snap))return false;
  const data=item.body&&typeof item.body==="object"?item.body as Record<string,unknown>:{};
  const puzzle=snap.puzzles.find(p=>p.id===data.puzzleId);
  switch(item.path){
    case "solve":return Boolean(puzzle?.solved);
    case "hint":return Boolean(puzzle&&typeof data.level==="number"&&puzzle.hintLevel>=data.level);
    case "rescue":return Boolean(puzzle?.coach.length);
    case "breach":return snap.phase==="crisis";
    case "story":return typeof data.scene==="string"?snap.story.scenes.includes(data.scene)&&snap.story.replay!==data.scene:typeof data.finale==="string"?snap.story.finale.includes(data.finale):data.social?Boolean(snap.story.social):data.backup?Boolean(snap.story.backup):false;
    case "origin":return data.scene==="skip"||data.scene==="hours"?prologueComplete(snap.awareness):typeof data.scene==="string"&&snap.awareness.prologue.includes(data.scene);
    case "pulse":return (data.when==="before"||data.when==="after")&&pulseComplete(snap.awareness.pulse?.[data.when]);
    case "decision":return snap.awareness.decisions.some(record=>record.id===data.id);
    case "eval":return snap.awareness.evals.some(record=>record.id===data.id);
    case "ack":return typeof data.eventId==="string"&&!snap.events.some(event=>event.id===data.eventId);
  }
}

/** Server time is authoritative. A delayed response may not roll back a display. */
export function currentSnapshot(previous:PlaySnapshot|null,next:PlaySnapshot){
  return !previous||previous.session.id!==next.session.id||next.serverNow>=previous.serverNow;
}
