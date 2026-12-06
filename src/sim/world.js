import {trafficFrame,passingTarget} from "./traffic.js";
import {terrainProfile,movementFactor} from "../world/terrain.js";
import {createPerception,playerProjection,OBSERVATION_PERIOD,STAGGER_THRESHOLD} from "./perception.js";
import {resolveCombat,COMBAT_PERIOD,readiness,movementReadiness,living} from "./combat.js";
import {createObjectives,OBJECTIVE_PERIOD} from "./objectives.js";
import {oppositionOrders} from "./opposition.js";
import {createCommandHierarchy} from "./command.js";
import {makeBehavior,updateBehavior,behaviorSpeed,isRecovering,behaviorSnapshot,HUMAN_PERIOD} from "./behavior.js";
import {createElevation} from "../world/elevation.js";
import {createLogistics} from "./logistics.js";
import {createVehicles} from "./vehicles.js";
import {unitDefinition} from "../world/catalog.js";
import {DT} from "../core/clock.js";
import {SpatialGrid} from "../core/spatial.js";
import {inside,intersects,validateTerrain,planRoute} from "../world/navigation.js";
import {formationSlots,formationClearance,formationPlan,slotPoint,headingToward} from "./formation.js";
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const finite=Number.isFinite, distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function createWorld(scenario){
  if(scenario.schemaVersion!==1||!finite(scenario.width)||!finite(scenario.depth)||scenario.width<20||scenario.depth<20||!Array.isArray(scenario.squads))throw new Error("Invalid scenario");
  const {width,depth}=scenario,actors=[],squads=new Map(),queue=[],events=[],combatEvents=[];
  const terrain=validateTerrain(scenario.terrain??[],width,depth),solid=terrain.filter(r=>terrainProfile(r).solid),soft=terrain.filter(r=>!terrainProfile(r).solid),grid=new SpatialGrid();
  const elevation=createElevation(width,depth,scenario.hills??[]);
  const localSpeed=(p,to)=>movementFactor(p,soft)*(elevation?.speed(p,to)??1);
  const bounded=p=>({x:clamp(p.x,0,width),z:clamp(p.z,0,depth)});
  for(const s of scenario.squads){
    if(typeof s.id!=="string"||squads.has(s.id)||!["blue","red"].includes(s.side)||!finite(s.x)||!finite(s.z)||!Number.isInteger(s.count)||s.count<1||s.count>32)throw new Error("Invalid squad");
    const type=unitDefinition(s.type??"infantry","infantry");
    const slots=formationSlots(s.count),pad=formationClearance(slots);
    const squad={id:s.id,side:s.side,type:type.id,vehicleId:null,x:clamp(s.x,0,width),z:clamp(s.z,0,depth),heading:0,mode:"spread",phase:"idle",target:null,route:[],status:"idle",reason:null,pad,slots,members:[],suppression:0,engaged:false,orderFormation:null,orderTick:null,behavior:scenario.humanBehavior===true?makeBehavior():null};
    if(solid.some(r=>inside(squad,r,pad)))throw new Error("Formation spawns in blocked terrain");
    for(let i=0;i<s.count;i++){
      const a={id:s.id+"/"+i,squadId:s.id,side:s.side,alive:true,casualtyTick:null,...bounded(slotPoint(squad,slots[i],0))};
      actors.push(a);squad.members.push(a);
    }
    squads.set(s.id,squad);
  }
  if(scenario.vehicles?.length&&(scenario.combat||scenario.perception||scenario.objectives||scenario.opposition))throw Error("Vehicles currently supported in transport lab only");
  const logistics=scenario.logistics===true?createLogistics(scenario.depots??[],width,depth,solid,inside):null;
  const vehicles=createVehicles(scenario.vehicles??[],{width,depth,solid,localSpeed,squads,logistics});
  const hierarchy=createCommandHierarchy(scenario.formations??[],squads);
  grid.rebuild(actors);
  const staggered=scenario.perceptionMode==="staggered"||(scenario.perceptionMode!=="synchronized"&&actors.length>=STAGGER_THRESHOLD);
  const perception=(scenario.perception===true||scenario.combat===true)?createPerception(terrain,250,elevation,{staggered}):null;
  perception?.sample(0,actors,grid);
  const combatEnabled=scenario.combat===true;
  const seed=Number.isInteger(scenario.seed)?scenario.seed:1939;
  const objectives=scenario.objectives?createObjectives(scenario.objectives,width,depth,scenario.scoreTarget):null;
  let tick=0;
  function move(p,x,z,speed,pad){
    const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz),travel=speed*DT*localSpeed(p,{x,z});
    if(d===0)return "arrived";
    const next=d<=travel?{x,z}:{x:p.x+dx/d*travel,z:p.z+dz/d*travel};
    if(solid.some(r=>intersects(p,next,r,pad)))return "blocked";
    p.x=next.x;p.z=next.z;return d<=travel?"arrived":"moving";
  }
  function block(s,reason){s.status="blocked";s.phase="blocked";s.reason=reason;s.route=[];}
  function adopt(s,mode,slots,pad){s.mode=mode;s.slots=slots;s.pad=pad;}
  function settle(s,traffic=null){
    let settled=true;
    for(let i=0;i<s.members.length;i++){
      const a=s.members[i];if(!a.alive)continue;
      const speed=3.5*movementReadiness(s)*behaviorSpeed(s),p=bounded(slotPoint(s,s.slots[i],s.heading));
      const preference=traffic&&passingTarget(a,p,s.heading,traffic);
      let result;
      if(preference){
        const v=bounded(preference);
        result=move(a,v.x,v.z,speed,0.25);
        if(result==="blocked")result=move(a,p.x,p.z,speed,0.25);
        else result="moving"; // reaching a temporary passing point is not slot arrival
      }else result=move(a,p.x,p.z,speed,0.25);
      if(result==="blocked"){block(s,"member-obstructed");return false;}
      if(result!=="arrived")settled=false;
    }
    return settled;
  }
  function run(s,traffic){
    if(s.status!=="moving"||isRecovering(s,tick))return;
    if(s.phase==="reform"){
      if(settle(s))s.phase=s.route.length?"turn":"finish";
      return;
    }
    if(s.phase==="turn"){
      const p=s.route[0];
      if(!p){s.phase="finish";return;}
      const desired=distance(s,p)<1e-8?s.heading:Math.atan2(p.x-s.x,p.z-s.z);
      s.heading=headingToward(s.heading,desired,DT*1.2);
      const aligned=Math.abs(Math.atan2(Math.sin(desired-s.heading),Math.cos(desired-s.heading)))<1e-8;
      if(settle(s)&&aligned)s.phase="travel";
      return;
    }
    if(s.phase==="travel"){
      const p=s.route[0];
      if(!p){s.phase="finish";return;}
      const factor=localSpeed(s,p);
      const slowest=living(s).reduce((f,a)=>Math.min(f,localSpeed(a,{x:a.x+p.x-s.x,z:a.z+p.z-s.z})),factor);
      const result=move(s,p.x,p.z,3*movementReadiness(s)*behaviorSpeed(s)*slowest/factor,s.pad);
      if(result==="blocked"){block(s,"route-obstructed");return;}
      const roomForPassing=!solid.some(r=>inside(s,r,s.pad+2));
      if(!settle(s,result==="arrived"||!roomForPassing?null:traffic)&&s.status==="blocked")return;
      if(result==="arrived"){s.route.shift();s.phase="reform";}
      return;
    }
    if(s.phase==="finish"){
      if(!settle(s))return;
      // Regain spread only where all headings and the transition envelope fit.
      if(s.mode==="compact"){
        const slots=formationSlots(s.members.length),pad=formationClearance(slots);
        if(!solid.some(r=>inside(s,r,Math.max(pad,s.pad)))&&s.x>=pad&&s.z>=pad&&s.x<=width-pad&&s.z<=depth-pad){
          adopt(s,"spread",slots,pad);s.phase="reform";return;
        }
      }
      s.target=null;s.status="arrived";s.phase="idle";
    }
  }
  const snapshot=()=>({depots:logistics?.snapshot()??[],vehicles:vehicles.snapshot(),hills:elevation?.spec()??[],formations:hierarchy.snapshot(),battle:objectives?.snapshot()??null,tick,seconds:tick*DT,width,depth,terrain:terrain.map(r=>({...r})),actors:actors.map(({id,squadId,side,x,z,alive,casualtyTick})=>({id,squadId,side,x,z,alive,casualtyTick,...(scenario.vehicles?.length?{vehicleId:squads.get(squadId).vehicleId}:{})})),squads:[...squads.values()].map(s=>({id:s.id,side:s.side,type:s.type,vehicleId:s.vehicleId,x:s.x,z:s.z,heading:s.heading,mode:s.mode,phase:s.phase,target:s.target&&{...s.target},route:s.route.map(p=>({...p})),status:s.status,reason:s.reason,suppression:s.suppression,engaged:s.engaged,...readiness(s),...behaviorSnapshot(s,tick)}))});
  return {
    command(c){
      if(objectives?.ended)return false;
      if(["vehicle-move","board","disembark","service","load-supplies","unload-supplies"].includes(c?.type)){
        if(!vehicles.has(c.vehicleId)||(c.type==="vehicle-move"?(!finite(c.x)||!finite(c.z)||c.x<0||c.x>width||c.z<0||c.z>depth):["service","load-supplies","unload-supplies"].includes(c.type)?!logistics?.has(c.depotId):!squads.has(c.squadId)))return false;
        queue.push(c.type==="vehicle-move"?{type:c.type,vehicleId:c.vehicleId,x:c.x,z:c.z}:["service","load-supplies","unload-supplies"].includes(c.type)?{type:c.type,vehicleId:c.vehicleId,depotId:c.depotId}:{type:c.type,vehicleId:c.vehicleId,squadId:c.squadId});return true;
      }
      if(c?.type==="regroup"){
        if(!squads.has(c.squadId)||["incapacitated","embarked"].includes(squads.get(c.squadId).status))return false;
        queue.push({type:"regroup",squadId:c.squadId});return true;
      }
      if(c?.type==="formation-move"){
        if(!hierarchy.has(c.formationId)||!finite(c.x)||!finite(c.z)||c.x<0||c.x>width||c.z<0||c.z>depth)return false;
        queue.push({type:c.type,formationId:c.formationId,x:c.x,z:c.z});return true;
      }
      if(c?.type!=="move"||!squads.has(c.squadId)||["incapacitated","embarked"].includes(squads.get(c.squadId).status)||!finite(c.x)||!finite(c.z)||c.x<0||c.x>width||c.z<0||c.z>depth)return false;
      queue.push({type:"move",squadId:c.squadId,x:c.x,z:c.z});return true;
    },
    step(){
      if(objectives?.ended)return;
      tick++;
      if(scenario.opposition===true&&objectives){
        queue.push(...oppositionOrders(tick,[...squads.values()].filter(s=>s.side==="red"),objectives.snapshot().zones));
      }
      const orders=queue.splice(0);
      for(const input of orders){
        if(["vehicle-move","board","disembark","service","load-supplies","unload-supplies"].includes(input.type)){const reason=vehicles.command(input);events.push({tick,...input,accepted:reason===null,reason});continue;}
        const delegated=input.type==="formation-move"?hierarchy.delegate(input.formationId,input.x,input.z,width,depth,tick):[input];
        if(input.type==="formation-move")events.push({tick,...input});
        for(const c of delegated){
        const s=squads.get(c.squadId);if(["incapacitated","embarked"].includes(s.status))continue;
        if(c.type==="regroup"){
          s.target=null;s.route=[];s.status="regrouping";s.phase="idle";s.reason=null;s.orderFormation=null;s.orderTick=tick;
          if(s.behavior)s.behavior.pauseUntil=0;
          events.push({tick,...c});continue;
        }
        s.target={x:c.x,z:c.z};s.reason=null;s.orderFormation=c.formationId??null;s.orderTick=tick;
        // Superseding an order never teleports or overwrites individual positions.
        const plan=formationPlan(s,s.target,s.members.length,s.mode,solid,width,depth,planRoute,inside);
        if(plan){adopt(s,plan.mode,plan.slots,plan.pad);s.route=plan.route;s.status="moving";s.phase="reform";}
        else block(s,"no-clear-route");
        events.push({tick,...c});
        }
      }
      const traffic=[...squads.values()].some(s=>s.status==="moving"&&s.phase==="travel")?trafficFrame(scenario.vehicles?.length?actors.filter(a=>a.alive&&!squads.get(a.squadId).vehicleId):combatEnabled?actors.filter(a=>a.alive):actors):null;
      for(const s of squads.values())run(s,traffic);
      vehicles.step();
      grid.rebuild(scenario.vehicles?.length?actors.filter(a=>a.alive&&!squads.get(a.squadId).vehicleId):combatEnabled?actors.filter(a=>a.alive):actors);
      if(perception&&(staggered||tick%OBSERVATION_PERIOD===0))perception.sample(tick,actors,grid);
      if(combatEnabled&&tick%COMBAT_PERIOD===0){
        combatEvents.push(...resolveCombat({tick,seed,squads:[...squads.values()],actors,terrain,perception,elevation}));
        for(const s of squads.values())if(!living(s).length){s.status="incapacitated";s.phase="blocked";s.reason="no-active-members";s.route=[];}
        grid.rebuild(actors.filter(a=>a.alive));
      }
      if(tick%HUMAN_PERIOD===0)for(const s of squads.values())if(s.behavior&&s.status!=="incapacitated")updateBehavior(s,tick);
      if(objectives&&tick%OBJECTIVE_PERIOD===0)objectives.update(tick,actors);
    },
    snapshot,
    snapshotFor(side){return playerProjection(snapshot(),side,perception?.contacts(side)??[]);},
    nearby(x,z,r){return grid.within(x,z,r).map(a=>({id:a.id,squadId:a.squadId,side:a.side,x:a.x,z:a.z}));},
    history(){return events.map(e=>({...e}));},
    combatHistory(){return combatEvents.map(e=>({...e}));}
  };
}
