import {DT} from "../core/clock.js";
import {unitDefinition} from "../world/catalog.js";
import {inside,intersects,planRoute} from "../world/navigation.js";
import {headingToward,slotPoint,formationClearance} from "./formation.js";
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const finite=Number.isFinite;
const segDistance=(a,b,p)=>{
 const dx=b.x-a.x,dz=b.z-a.z,d=dx*dx+dz*dz;
 const t=d?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/d)):0;
 return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz);
};
export function createVehicles(defs,{width,depth,solid,localSpeed,squads,logistics=null}){
 if(!Array.isArray(defs))throw Error("Invalid vehicles");
 const vehicles=new Map();
 const edge=(p,pad)=>p.x>=pad&&p.z>=pad&&p.x<=width-pad&&p.z<=depth-pad;
 const valid=(p,pad)=>edge(p,pad)&&!solid.some(r=>inside(p,r,pad));
 function occupied(v,a,b,pad){return [...vehicles.values()].some(other=>other!==v&&segDistance(a,b,other)<=pad+other.pad);}
 for(const d of defs){
  if(!d||typeof d.id!=="string"||!d.id||vehicles.has(d.id)||squads.has(d.id)||!["blue","red"].includes(d.side)||![d.x,d.z,d.heading??0].every(finite))throw Error("Invalid vehicle");
  const type=unitDefinition(d.type,"vehicle"),pad=Math.hypot(type.width,type.length)/2+.2;
  const energy=d.energy??1,condition=d.condition??1,unavailable=d.crewUnavailable??[];
  if(![energy,condition].every(n=>finite(n)&&n>=0&&n<=1)||!Array.isArray(unavailable)||unavailable.some(i=>!Number.isInteger(i)||i<0||i>=type.crew))throw Error("Invalid vehicle readiness");
  const v={energy,condition,cargo:{energy:0,parts:0},id:d.id,side:d.side,type,x:d.x,z:d.z,heading:d.heading??0,pad,status:"idle",reason:null,target:null,route:[],speed:0,passengers:new Set(),crew:Array.from({length:type.crew},(_,i)=>({id:d.id+"/crew/"+i,role:i?"crew":"driver",available:!unavailable.includes(i)}))};
  if(!valid(v,pad)||occupied(v,v,v,pad))throw Error("Vehicle spawns in blocked terrain");
  vehicles.set(v.id,v);
 }
 function stop(v,status,reason=null){v.speed=0;v.status=status;v.reason=reason;v.route=[];if(status==="arrived")v.target=null;}
 function sync(v){for(const id of v.passengers){const s=squads.get(id);s.x=v.x;s.z=v.z;s.heading=v.heading;for(const a of s.members)if(a.alive){a.x=v.x;a.z=v.z;}}}
 function command(c){
  const v=vehicles.get(c.vehicleId);if(!v)return "unknown-vehicle";
  if(["service","load-supplies","unload-supplies"].includes(c.type))return logistics?logistics.command(v,c.depotId,c.type):"logistics-disabled";
  if(c.type==="vehicle-move"){
   const failure=!v.crew[0].available?"no-driver":v.condition<=0?"condition-depleted":logistics&&v.energy<=1e-9?"energy-depleted":null;
   if(failure){stop(v,"disabled",failure);return failure;}
   v.target={x:c.x,z:c.z};
   const p=v.pad,shift=a=>({x:a.x-p,z:a.z-p});
   const route=valid(v,p)&&valid(v.target,p)?planRoute(shift(v),shift(v.target),solid.map(r=>({...r,x:r.x-p,z:r.z-p})),width-2*p,depth-2*p,p):null;
   if(!route){stop(v,"blocked","no-clear-route");return v.reason;}
   v.route=route.map(a=>({x:a.x+p,z:a.z+p}));v.status="moving";v.reason=null;return null;
  }
  const s=squads.get(c.squadId);
  if(!s||s.side!==v.side)return "invalid-passenger";
  if(v.status==="moving"||v.speed>0)return "vehicle-moving";
  if(c.type==="board"){
   if(!["idle","arrived","regrouping","blocked"].includes(s.status)||s.vehicleId)return "squad-unavailable";
   const active=s.members.filter(a=>a.alive);
   const used=[...v.passengers].reduce((n,id)=>n+squads.get(id).members.filter(a=>a.alive).length,0);
   if(!active.length||used+active.length>v.type.seats)return "capacity";
   if(active.some(a=>distance(a,v)>10||solid.some(r=>intersects(a,v,r,.25))))return "not-in-boarding-area";
   v.passengers.add(s.id);s.vehicleId=v.id;s.status="embarked";s.phase="idle";s.route=[];s.target=null;s.reason=null;s.orderFormation=null;sync(v);return null;
  }
  if(c.type==="disembark"){
   if(s.vehicleId!==v.id||!v.passengers.has(s.id))return "not-aboard";
   const pad=formationClearance(s.slots),r=v.pad+pad+1;
   for(let i=0;i<8;i++){
    const angle=v.heading+Math.PI/2+i*Math.PI/4,center={x:v.x+Math.sin(angle)*r,z:v.z+Math.cos(angle)*r};
    if(!valid(center,pad)||occupied(v,center,center,pad))continue;
    const slots=s.slots.map(slot=>slotPoint(center,slot,v.heading));
    if(slots.some(p=>!valid(p,.25)||solid.some(b=>intersects(v,p,b,.25))))continue;
    if([...squads.values()].some(q=>q!==s&&!q.vehicleId&&q.members.some(a=>a.alive&&slots.some(p=>distance(a,p)<.7))))continue;
    v.passengers.delete(s.id);s.vehicleId=null;s.x=center.x;s.z=center.z;s.heading=v.heading;s.status="idle";s.phase="idle";s.reason=null;
    s.members.forEach((a,j)=>{if(a.alive)Object.assign(a,slots[j]);});return null;
   }
   return "no-clear-disembark";
  }
  return "invalid-command";
 }
 function step(){
  for(const v of vehicles.values()){
   if(v.status!=="moving")continue;
   const p=v.route[0];if(!p){stop(v,"arrived");continue;}
   const d=distance(v,p);
   if(d<1e-8){v.route.shift();v.speed=0;if(!v.route.length)stop(v,"arrived");continue;}
   const desired=Math.atan2(p.x-v.x,p.z-v.z);
   v.heading=headingToward(v.heading,desired,DT*v.type.turnRate);
   if(Math.abs(Math.atan2(Math.sin(desired-v.heading),Math.cos(desired-v.heading)))>1e-8){v.speed=0;sync(v);continue;}
   const speed=v.type.speed*localSpeed(v,p)*(logistics?(.45+.55*v.condition):1),travel=Math.min(d,speed*DT,logistics?v.energy/.002:Infinity),next=travel===d?p:{x:v.x+(p.x-v.x)/d*travel,z:v.z+(p.z-v.z)/d*travel};
   if(!valid(next,v.pad)||solid.some(r=>intersects(v,next,r,v.pad))||occupied(v,v,next,v.pad)){stop(v,"blocked","physical-obstruction");continue;}
   v.x=next.x;v.z=next.z;v.speed=travel/DT;sync(v);
   if(logistics){v.energy=Math.max(0,v.energy-travel*.002);if(v.energy<1e-9)v.energy=0;}
   if(logistics&&v.energy===0&&travel<d){stop(v,"disabled","energy-depleted");continue;}
   if(travel===d){v.route.shift();v.speed=0;if(!v.route.length)stop(v,"arrived");}
  }
 }
 return {has:id=>vehicles.has(id),command,step,snapshot:()=>[...vehicles.values()].map(v=>({id:v.id,side:v.side,type:v.type.id,label:v.type.label,x:v.x,z:v.z,heading:v.heading,width:v.type.width,length:v.type.length,height:v.type.height,energy:v.energy,condition:v.condition,cargo:{...v.cargo},cargoCapacity:v.type.cargoCapacity,seats:v.type.seats,crew:v.crew.map(c=>({...c})),passengerIds:[...v.passengers],passengerCount:[...v.passengers].reduce((n,id)=>n+squads.get(id).members.filter(a=>a.alive).length,0),speed:v.speed,status:v.status,reason:v.reason,target:v.target&&{...v.target},route:v.route.map(p=>({...p}))}))};
}
