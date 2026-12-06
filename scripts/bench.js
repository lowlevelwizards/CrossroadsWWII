import {performance} from "node:perf_hooks";
import {trainingField} from "../src/world/scenario.js";
import {createWorld} from "../src/sim/world.js";
for(const n of [6,64,256]){
  const world=createWorld(trainingField(1939,n)),s=world.snapshot();
  for(const q of s.squads)world.command({type:"move",squadId:q.id,x:500,z:q.z});
  for(let i=0;i<30;i++)world.step();
  const start=performance.now();
  for(let i=0;i<200;i++){world.step();world.nearby(500,500,50);}
  console.log(JSON.stringify({actors:s.actors.length,ticks:200,msPerTick:(performance.now()-start)/200}));
}
