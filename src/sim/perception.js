import {visibleBetween} from "../world/terrain.js";
export const OBSERVATION_PERIOD=4; // 5 Hz at 20 simulation ticks/s
export const MEMORY_TICKS=600; // 30 simulated seconds
const SIDES=["blue","red"];
export function createPerception(terrain,range=250,elevation=null){
 if(!Number.isFinite(range)||range<=0)throw new RangeError("Sight range");
 const knowledge=new Map(SIDES.map(s=>[s,new Map()]));
 let sampledTick=-1;
 function sample(tick,actors,grid){
  sampledTick=tick;
  for(const side of SIDES){
   const seen=knowledge.get(side);
   for(const [id,contact] of seen)if(tick-contact.lastSeenTick>MEMORY_TICKS)seen.delete(id);
   for(const observer of actors){
    if(observer.side!==side||observer.alive===false)continue;
    for(const enemy of grid.within(observer.x,observer.z,range)){
     if(enemy.side===side||enemy.alive===false||seen.get(enemy.id)?.lastSeenTick===tick)continue;
     if(visibleBetween(observer,enemy,terrain,range,elevation)){
      // Copy the sampled location. Never retain a live actor reference.
      seen.set(enemy.id,{id:enemy.id,side:enemy.side,x:enemy.x,z:enemy.z,lastSeenTick:tick});
     }
    }
   }
  }
 }
 return {
  sample,
  contacts(side){
   if(!knowledge.has(side))throw new Error("Unknown perspective");
   return [...knowledge.get(side).values()].map(c=>({...c,visible:c.lastSeenTick===sampledTick}));
  },
  get sampledTick(){return sampledTick;}
 };
}
// This projection is a presentation boundary, not server-side anti-cheat.
export function playerProjection(snapshot,side,contacts){
 if(!SIDES.includes(side))throw new Error("Unknown perspective");
 const actors=snapshot.actors.filter(a=>a.side===side);
 const squads=snapshot.squads.filter(s=>s.side===side);
 // No opposing unit roster, order, formation anchor, future movement, or state.
 return {...snapshot,actors,squads,formations:(snapshot.formations??[]).filter(g=>g.side===side),contacts:contacts.map(({id,...c})=>({...c})),perspective:side};
}
