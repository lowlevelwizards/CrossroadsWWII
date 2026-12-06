import {performance} from "node:perf_hooks";
import {createWorld} from "../src/sim/world.js";
import {trainingField,movementField} from "../src/world/scenario.js";
function run(name,scenario,goal,limit){
 const w=createWorld(scenario),s=w.snapshot();for(const q of s.squads){const p=goal(q);w.command({type:"move",squadId:q.id,...p});}
 const start=performance.now();let steps=0,final=s;
 for(;steps<limit;steps++){w.step();if(steps%20===0){final=w.snapshot();if(final.squads.every(q=>q.status==="arrived"||q.status==="blocked"))break;}}
 final=w.snapshot();
 const counts={};for(const q of final.squads)counts[q.status]=(counts[q.status]??0)+1;
 console.log(JSON.stringify({name,actors:s.actors.length,squads:s.squads.length,steps:final.tick,simSeconds:final.seconds,wallMs:Math.round(performance.now()-start),counts,blocked:final.squads.filter(q=>q.status==="blocked").map(q=>({id:q.id,reason:q.reason}))}));
 if(counts.blocked||counts.moving)process.exitCode=1;
}
run("96-person crossing",trainingField(),q=>({x:1000-q.x,z:q.z}),6200);
run("96-person obstacle course",movementField(),q=>({x:1000-q.x,z:q.z}),7200);
run("256-person open crossing",trainingField(1939,16),q=>({x:1000-q.x,z:q.z}),6200);
