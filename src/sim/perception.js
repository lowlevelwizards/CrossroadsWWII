import {visibleBetween} from "../world/terrain.js";
import {SpatialGrid} from "../core/spatial.js";
export const OBSERVATION_PERIOD=4; // 5 Hz per observer at 20 simulation ticks/s
export const MEMORY_TICKS=600;
export const STAGGER_THRESHOLD=256;
const SIDES=["blue","red"];
export function createPerception(terrain,range=250,elevation=null,{staggered=false}={}){
 if(!Number.isFinite(range)||range<=0)throw new RangeError("Sight range");
 const knowledge=new Map(SIDES.map(s=>[s,new Map()]));
 const targets=new Map(SIDES.map(s=>[s,new SpatialGrid(128)]));
 let sampledTick=-1;
 function sample(tick,actors,grid){
  sampledTick=tick;
  if(staggered)for(const side of SIDES)targets.get(side).rebuild(actors.filter(a=>a.side!==side&&a.alive!==false));
  for(const side of SIDES){
   const seen=knowledge.get(side),index=staggered?targets.get(side):grid;
   for(const [id,contact] of seen)if(tick-contact.lastSeenTick>MEMORY_TICKS)seen.delete(id);
   let phaseIndex=0;
   for(const observer of actors){
    if(observer.side!==side)continue;
    // Phase is based on the persistent roster, never the changing live set.
    const phase=phaseIndex++%OBSERVATION_PERIOD;
    if(observer.alive===false||(staggered&&tick!==0&&tick%OBSERVATION_PERIOD!==phase))continue;
    for(const enemy of index.within(observer.x,observer.z,range)){
     if(enemy.side===side||enemy.alive===false||seen.get(enemy.id)?.lastSeenTick===tick)continue;
     if(visibleBetween(observer,enemy,terrain,range,elevation)){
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
   return [...knowledge.get(side).values()].map(c=>({...c,visible:staggered?sampledTick-c.lastSeenTick<OBSERVATION_PERIOD:c.lastSeenTick===sampledTick}));
  },
  get sampledTick(){return sampledTick;}
 };
}
// Presentation boundary, not server-side anti-cheat.
export function playerProjection(snapshot,side,contacts){
 if(!SIDES.includes(side))throw new Error("Unknown perspective");
 const actors=snapshot.actors.filter(a=>a.side===side);
 const squads=snapshot.squads.filter(s=>s.side===side);
 return {...snapshot,actors,squads,depots:(snapshot.depots??[]).filter(d=>d.side===side),vehicles:(snapshot.vehicles??[]).filter(v=>v.side===side),formations:(snapshot.formations??[]).filter(g=>g.side===side),contacts:contacts.map(({id,...c})=>({...c})),perspective:side};
}
