// These checks describe completion only, never the correctness of the answer.
export function firstMissingStep(filled:readonly boolean[]) {
  const index=filled.findIndex(value=>!value);
  return index<0?filled.length:index;
}
export function setUniqueAssignment(current:Record<string,string>,slot:string,value:string) {
  const next={...current};
  if(!value){delete next[slot];return next;}
  for(const key of Object.keys(next))if(next[key]===value)delete next[key];
  next[slot]=value;
  return next;
}
export function setUniqueSlot(current:(string|null)[],index:number,value:string) {
  return current.map((item,i)=>i===index?(value||null):value&&item===value?null:item);
}
export function routeComplete(path:string[],start:string,end:string) {
  return path.length>=2&&path[0]===start&&path.at(-1)===end;
}
export function nextCameraFrame(ids:readonly string[],current:string,delta:number) {
  if(!ids.length)return null;
  const index=ids.indexOf(current);
  return index<0?ids[0]:ids[((index+delta)%ids.length+ids.length)%ids.length];
}

export function toggleCameraSelection(current:string[],cameraIds:readonly string[],id:string) {
  if(!cameraIds.includes(id))return current;
  const other=current.filter(item=>!cameraIds.includes(item));
  return current.includes(id)?other:[...other,id];
}

/** The primary action represents navigation, not grading. Missing choices
 * lead back to the first open question instead of a disabled submit action. */
export function questionStepAction(index: number, filled: readonly boolean[]) {
  const count = filled.filter(Boolean).length;
  const total = filled.length;
  if (index >= total) {
    return count === total
      ? { kind: "submit" as const, count, enabled: total > 0 }
      : { kind: "missing" as const, count, enabled: true };
  }
  return {
    kind: index === total - 1 ? "review" as const : "next" as const,
    count, enabled: filled[index] === true,
  };
}

/** A secondary review must remain distinct from the final question's primary action. */
export function questionReviewLabel(index:number,filled:readonly boolean[]) {
  const action=questionStepAction(index,filled);
  if(index>=filled.length || action.count===0 || (action.kind==="review"&&action.enabled))return null;
  return action.kind==="review"?"Bekijk ingevulde antwoorden":"Bekijk jullie keuzes";
}
