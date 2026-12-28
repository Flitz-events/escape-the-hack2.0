// These checks describe completion only, never the correctness of the answer.
export function firstMissingStep(filled:boolean[]) {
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
