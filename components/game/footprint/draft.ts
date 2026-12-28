"use client";
import {useTeamDraft,useClearTeamDraft} from "../TeamDraft";
export function useDraft<T>(id:string,initial:T){return useTeamDraft("m1",id,initial);}
export function useClearDraft(){return useClearTeamDraft("m1");}
