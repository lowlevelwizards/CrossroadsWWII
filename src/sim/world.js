import {DT} from "../core/clock.js";
import {SpatialGrid} from "../core/spatial.js";
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const finite=Number.isFinite;
export function createWorld(scenario){
  if(scenario.schemaVersion!==1||!finite(scenario.width)||!finite(scenario.depth)||scenario.width<20||scenario.depth<20||!Array.isArray(scenario.squads))throw new Error("Invalid scenario");
  const {width,depth}=scenario,actors=[],squads=new Map(),queue=[],events=[];
  const grid=new SpatialGrid();
  for(const s of scenario.squads){
    if(typeof s.id!=="string"||squads.has(s.id)||!["blue","red"].includes(s.side)||!finite(s.x)||!finite(s.z)||!Number.isInteger(s.count)||s.count<1||s.count>32)throw new Error("Invalid squad");
    const squad={id:s.id,side:s.side,x:clamp(s.x,0,width),z:clamp(s.z,0,depth),target:null,members:[]};
    for(let i=0;i<s.count;i++){
      const dx=(i%4-1.5)*3,dz=(Math.floor(i/4)-(Math.ceil(s.count/4)-1)/2)*3;
      const a={id:s.id+"/"+i,squadId:s.id,side:s.side,dx,dz,x:clamp(squad.x+dx,0,width),z:clamp(squad.z+dz,0,depth)};
      actors.push(a);squad.members.push(a);
    }
    squads.set(s.id,squad);
  }
  grid.rebuild(actors);
  let tick=0;
  function move(p,x,z,speed){
    const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz),travel=speed*DT;
    if(d<=travel){p.x=x;p.z=z;return true;}
    p.x+=dx/d*travel;p.z+=dz/d*travel;return false;
  }
  return {
    command(c){
      if(c?.type!=="move"||!squads.has(c.squadId)||!finite(c.x)||!finite(c.z)||c.x<0||c.x>width||c.z<0||c.z>depth)return false;
      queue.push({type:"move",squadId:c.squadId,x:c.x,z:c.z});return true;
    },
    step(){
      tick++;
      for(const c of queue.splice(0)){squads.get(c.squadId).target={x:c.x,z:c.z};events.push({tick,...c});}
      for(const s of squads.values()){
        if(s.target&&move(s,s.target.x,s.target.z,3))s.target=null;
        for(const a of s.members)move(a,clamp(s.x+a.dx,0,width),clamp(s.z+a.dz,0,depth),3.5);
      }
      grid.rebuild(actors);
    },
    snapshot(){return {tick,seconds:tick*DT,width,depth,actors:actors.map(({id,squadId,side,x,z})=>({id,squadId,side,x,z})),squads:[...squads.values()].map(({id,side,x,z,target})=>({id,side,x,z,target:target&&{...target}}))};},
    nearby(x,z,r){return grid.within(x,z,r).map(a=>({id:a.id,squadId:a.squadId,side:a.side,x:a.x,z:a.z}));},
    history(){return events.map(e=>({...e}));}
  };
}
