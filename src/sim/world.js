import {DT} from "../core/clock.js";
import {SpatialGrid} from "../core/spatial.js";
import {inside,intersects,validateTerrain,planRoute} from "../world/navigation.js";
import {formationSlots,formationClearance} from "./formation.js";
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const finite=Number.isFinite;
export function createWorld(scenario){
  if(scenario.schemaVersion!==1||!finite(scenario.width)||!finite(scenario.depth)||scenario.width<20||scenario.depth<20||!Array.isArray(scenario.squads))throw new Error("Invalid scenario");
  const {width,depth}=scenario,actors=[],squads=new Map(),queue=[],events=[];
  const terrain=validateTerrain(scenario.terrain??[],width,depth),grid=new SpatialGrid();
  for(const s of scenario.squads){
    if(typeof s.id!=="string"||squads.has(s.id)||!["blue","red"].includes(s.side)||!finite(s.x)||!finite(s.z)||!Number.isInteger(s.count)||s.count<1||s.count>32)throw new Error("Invalid squad");
    const slots=formationSlots(s.count),pad=formationClearance(slots);
    const squad={id:s.id,side:s.side,x:clamp(s.x,0,width),z:clamp(s.z,0,depth),target:null,route:[],status:"idle",reason:null,pad,members:[]};
    if(terrain.some(r=>inside(squad,r,pad)))throw new Error("Formation spawns in blocked terrain");
    for(let i=0;i<s.count;i++){
      const {dx,dz}=slots[i];
      const a={id:s.id+"/"+i,squadId:s.id,side:s.side,dx,dz,x:clamp(squad.x+dx,0,width),z:clamp(squad.z+dz,0,depth)};
      actors.push(a);squad.members.push(a);
    }
    squads.set(s.id,squad);
  }
  grid.rebuild(actors);
  let tick=0;
  function move(p,x,z,speed,pad){
    const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz),travel=speed*DT;
    const next=d<=travel?{x,z}:{x:p.x+dx/d*travel,z:p.z+dz/d*travel};
    if(terrain.some(r=>intersects(p,next,r,pad)))return "blocked";
    p.x=next.x;p.z=next.z;return d<=travel?"arrived":"moving";
  }
  function block(s,reason){s.status="blocked";s.reason=reason;s.route=[];}
  return {
    command(c){
      if(c?.type!=="move"||!squads.has(c.squadId)||!finite(c.x)||!finite(c.z)||c.x<0||c.x>width||c.z<0||c.z>depth)return false;
      queue.push({type:"move",squadId:c.squadId,x:c.x,z:c.z});return true;
    },
    step(){
      tick++;
      for(const c of queue.splice(0)){
        const s=squads.get(c.squadId);s.target={x:c.x,z:c.z};s.reason=null;
        const route=planRoute(s,s.target,terrain,width,depth,s.pad);
        if(route){s.route=route;s.status="moving";}else block(s,"no-clear-route");
        events.push({tick,...c});
      }
      for(const s of squads.values()){
        if(s.status==="moving"&&s.route.length){
          const p=s.route[0],result=move(s,p.x,p.z,3,s.pad);
          if(result==="blocked")block(s,"route-obstructed");else if(result==="arrived")s.route.shift();
        }
        let settled=true;
        for(const a of s.members){
          const result=move(a,clamp(s.x+a.dx,0,width),clamp(s.z+a.dz,0,depth),3.5,0.25);
          if(result!=="arrived")settled=false;
          if(result==="blocked"&&s.status==="moving")block(s,"member-obstructed");
        }
        if(s.status==="moving"&&!s.route.length&&settled){s.target=null;s.status="arrived";}
      }
      grid.rebuild(actors);
    },
    snapshot(){return {tick,seconds:tick*DT,width,depth,terrain:terrain.map(r=>({...r})),actors:actors.map(({id,squadId,side,x,z})=>({id,squadId,side,x,z})),squads:[...squads.values()].map(({id,side,x,z,target,route,status,reason})=>({id,side,x,z,target:target&&{...target},route:route.map(p=>({...p})),status,reason}))};},
    nearby(x,z,r){return grid.within(x,z,r).map(a=>({id:a.id,squadId:a.squadId,side:a.side,x:a.x,z:a.z}));},
    history(){return events.map(e=>({...e}));}
  };
}
