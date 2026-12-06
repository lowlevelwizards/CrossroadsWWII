import {performance} from "node:perf_hooks";
import {createWorld} from "../src/sim/world.js";
import {trainingField} from "../src/world/scenario.js";
for(const n of [16,64])for(const perceptionMode of ["synchronized","staggered"]){
 const base=trainingField(1939,n),scenario={...base,perception:true,perceptionMode,combat:true,humanBehavior:true,squads:base.squads.map(s=>({...s,x:s.side==="blue"?420:580}))};
 const w=createWorld(scenario),initial=w.snapshot();
 for(const s of initial.squads)w.command({type:"move",squadId:s.id,x:s.side==="blue"?470:530,z:s.z});
 for(let i=0;i<20;i++)w.step();
 const times=[];
 for(let i=0;i<120;i++){const start=performance.now();w.step();times.push(performance.now()-start);}
 const sorted=[...times].sort((a,b)=>a-b),end=w.snapshot();
 console.log(JSON.stringify({workload:"active battlefield",perceptionMode,actors:initial.actors.length,squads:initial.squads.length,ticks:times.length,msPerTick:times.reduce((a,b)=>a+b,0)/times.length,p95Ms:sorted[Math.ceil(sorted.length*.95)-1],maxMs:sorted.at(-1),engagements:w.combatHistory().length,active:end.actors.filter(a=>a.alive).length}));
 if(!times.every(Number.isFinite)||end.tick!==140||w.combatHistory().length===0)process.exitCode=1;
}
