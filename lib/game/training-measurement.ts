import { PULSE, includesTraining, type GameMode, type AwarenessState } from "./awareness";

export type TeamMeasurement = {
  before: number | null;
  after: number | null;
  total: number;
};
export type GroupMeasurement = {
  teams: number;
  paired: number;
  beforeComplete: number;
  afterComplete: number;
  beforePercent: number | null;
  afterPercent: number | null;
  items: { id: string; prompt: string; before: number; after: number }[];
};

function complete(map: Record<string,string> | undefined) {
  return PULSE.every(item => item.choices.some(choice => choice.id === map?.[item.id]));
}
function preferred(map: Record<string,string> | undefined) {
  return complete(map) ? PULSE.filter(item=>map?.[item.id]===item.preferred).length : null;
}

export function teamMeasurement(mode: GameMode, awareness: AwarenessState): TeamMeasurement | null {
  if(!includesTraining(mode))return null;
  return {before:preferred(awareness.pulse?.before),after:preferred(awareness.pulse?.after),total:PULSE.length};
}

export function groupMeasurement(mode: GameMode, states: AwarenessState[]): GroupMeasurement | null {
  if(!includesTraining(mode))return null;
  const before=states.filter(state=>complete(state.pulse?.before));
  const after=states.filter(state=>complete(state.pulse?.after));
  const paired=states.filter(state=>complete(state.pulse?.before)&&complete(state.pulse?.after));
  const items=PULSE.map(item=>({id:item.id,prompt:item.prompt,before:paired.filter(state=>state.pulse.before[item.id]===item.preferred).length,after:paired.filter(state=>state.pulse.after[item.id]===item.preferred).length}));
  const denominator=paired.length*PULSE.length;
  return {teams:states.length,paired:paired.length,beforeComplete:before.length,afterComplete:after.length,
    beforePercent:denominator?Math.round(items.reduce((sum,item)=>sum+item.before,0)/denominator*100):null,
    afterPercent:denominator?Math.round(items.reduce((sum,item)=>sum+item.after,0)/denominator*100):null,items};
}
