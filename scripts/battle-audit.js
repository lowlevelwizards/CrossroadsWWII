import {performance} from "node:perf_hooks";
import {createWorld} from "../src/sim/world.js";
import {ruralField} from "../src/world/scenario.js";
// Scripted test inputs exercise the actual command interface. This is not a
// recommended real-world tactic, nor a measure of human playability.
function run(seed,mode){
 const w=createWorld(ruralField(seed)),initial=w.snapshot();
 if(mode==="scripted"){
  const zones=initial.battle.zones;
  const friendly=initial.squads.filter(q=>q.side==="blue").sort((a,b)=>a.z-b.z);
  friendly.forEach((q,i)=>{const z=zones[Math.floor(i/2)];w.command({type:"move",squadId:q.id,x:z.x,z:z.z+(i%2?10:-10)});});
 }
 let final=initial,steps=0;const start=performance.now();
 for(;steps<12000;steps++){
  w.step();
  if(steps%20===19){final=w.snapshot();if(final.battle.result)break;}
 }
 final=w.snapshot();const ms=performance.now()-start;
 const sides=Object.fromEntries(["blue","red"].map(side=>[side,{active:final.actors.filter(a=>a.side===side&&a.alive).length,casualties:final.actors.filter(a=>a.side===side&&!a.alive).length,blocked:final.squads.filter(q=>q.side===side&&q.status==="blocked").map(q=>({id:q.id,reason:q.reason}))}]));
 const summary={seed,mode,actors:initial.actors.length,ticks:final.tick,seconds:final.seconds,wallMs:Math.round(ms),msPerTick:ms/Math.max(1,final.tick),result:final.battle.result,scores:final.battle.scores,engagements:w.combatHistory().length,sides};
 console.log(JSON.stringify(summary));
 if(!summary.result||(mode==="unattended"&&summary.result.winner!=="red"))process.exitCode=1;
 return summary;
}
run(1939,"unattended");
for(const seed of [1939,1940,1941])run(seed,"scripted");
