// Stable member slots, local x lateral / local z forward. No rendering state.
export function formationSlots(count,mode="spread"){
  const columns=mode==="compact"?2:4, spacing=mode==="compact"?1.25:3;
  const rows=Math.ceil(count/columns);
  return Array.from({length:count},(_,i)=>{
    const row=Math.floor(i/columns),cols=Math.min(columns,count-row*columns);
    return {dx:(i%columns-(cols-1)/2)*spacing,dz:(row-(rows-1)/2)*spacing};
  });
}
// Conservative circular envelope across all headings; extra body/stride margin.
export const formationClearance=slots=>Math.max(...slots.map(s=>Math.hypot(s.dx,s.dz)))+0.5;
export function slotPoint(center,slot,heading){
  const c=Math.cos(heading),s=Math.sin(heading);
  return {x:center.x+slot.dx*c+slot.dz*s,z:center.z-slot.dx*s+slot.dz*c};
}
export function headingToward(current,desired,maxTurn){
  const delta=Math.atan2(Math.sin(desired-current),Math.cos(desired-current));
  return current+Math.sign(delta)*Math.min(Math.abs(delta),maxTurn);
}
export function formationPlan(center,goal,count,currentMode,terrain,width,depth,planRoute,inside){
  const modes=currentMode==="spread"?["spread","compact"]:["compact","spread"];
  for(const mode of modes){
    const slots=formationSlots(count,mode),pad=formationClearance(slots);
    const route=planRoute(center,goal,terrain,width,depth,pad);
    if(!route)continue;
    // A mode transition must fit the larger envelope at the current position.
    const transitionPad=Math.max(pad,formationClearance(formationSlots(count,currentMode)));
    if(mode!==currentMode&&terrain.some(r=>inside(center,r,transitionPad)))continue;
    return {mode,slots,pad,route};
  }
  return null;
}
