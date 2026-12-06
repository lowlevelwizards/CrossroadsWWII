import {SpatialGrid} from "../core/spatial.js";
// Read-only positions captured before any squad steps. Steering is a preference,
// never a collision gate or an owner of orders, routes, or positions.
export function trafficFrame(actors){
 const grid=new SpatialGrid(4);
 grid.rebuild(actors.map(({id,squadId,x,z})=>({id,squadId,x,z})));
 return grid;
}
export function passingTarget(actor,slot,heading,grid){
 const fx=Math.sin(heading),fz=Math.cos(heading),rx=fz,rz=-fx;
 const slotError=Math.hypot(slot.x-actor.x,slot.z-actor.z);
 // Never allow avoidance to drag a member farther and farther off its formation.
 if(slotError>1.2)return null;
 let nearest=Infinity,side=0;
 for(const n of grid.within(actor.x,actor.z,2.4)){
   if(n.squadId===actor.squadId)continue;
   const dx=n.x-actor.x,dz=n.z-actor.z,forward=dx*fx+dz*fz,lateral=dx*rx+dz*rz;
   if(forward<-.3||forward>2.4||Math.abs(lateral)>1.15)continue;
   const d=dx*dx+dz*dz;
   if(d<nearest){
     nearest=d;
     // Oncoming actors choose their own right when directly aligned.
     side=Math.abs(lateral)<.15?1:-Math.sign(lateral);
   }
 }
 if(!side)return null;
 return {x:slot.x+rx*side*.85,z:slot.z+rz*side*.85};
}
