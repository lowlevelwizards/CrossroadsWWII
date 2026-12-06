// Stable slots are physical targets, not rendered decorations.
// W1a uses a fixed orientation; rotated/column formations are subsequent work.
export function formationSlots(count){
  const rows=Math.ceil(count/4);
  return Array.from({length:count},(_,i)=>{
    const row=Math.floor(i/4),cols=Math.min(4,count-row*4);
    return {dx:(i%4-(cols-1)/2)*3,dz:(row-(rows-1)/2)*3};
  });
}
export const formationClearance=slots=>Math.max(...slots.map(s=>Math.hypot(s.dx,s.dz)))+0.5;
