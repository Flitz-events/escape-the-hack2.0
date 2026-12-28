"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { draftKey, draftPrefix } from "@/lib/game/draft-key";

const DraftScope = createContext("preview");
export function TeamDraftProvider({scope,children}:{scope:string;children:ReactNode}) {
  return <DraftScope.Provider value={scope}>{children}</DraftScope.Provider>;
}
export function useTeamScope(){return useContext(DraftScope);}
export function useTeamDraft<T>(area:string,id:string,initial:T) {
  const scope=useContext(DraftScope);
  const key=draftKey(scope,area,id);
  const [value,setValue]=useState<T>(initial);
  const [loaded,setLoaded]=useState("");
  useEffect(()=>{
    try {
      const raw=localStorage.getItem(key);
      setValue(raw===null?initial:JSON.parse(raw) as T);
    } catch {setValue(initial);}
    setLoaded(key);
    // Initial value is a default, not a dependency (many callers pass literals).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[key]);
  useEffect(()=>{
    if(loaded!==key)return;
    try{localStorage.setItem(key,JSON.stringify(value));}catch{/* optional device cache */}
  },[key,loaded,value]);
  return [value,setValue] as const;
}
export function useClearTeamDraft(area:string) {
  const scope=useContext(DraftScope);
  return useCallback((id:string)=>{
    const prefix=draftPrefix(scope,area);
    try{
      for(const key of Object.keys(localStorage)) {
        const name=key.slice(prefix.length);
        if(key.startsWith(prefix)&&(name===id||name.startsWith(id+"-")))localStorage.removeItem(key);
      }
    }catch{/* server progress is authoritative */}
  },[scope,area]);
}
