import test from "node:test";
import assert from "node:assert/strict";
import {createWorld} from "../src/sim/world.js";
import {makeBehavior,updateBehavior,isRecovering,behaviorSpeed} from "../src/sim/behavior.js";
const fixture={schemaVersion:1,width:1000,depth:1000,humanBehavior:true,squads:[{id:"b",side:"blue",x:20,z:40,count:1}]};
test("movement fatigue increases and explicit regroup restores readiness without teleporting",()=>{
 const w=createWorld(fixture);w.command({type:"move",squadId:"b",x:700,z:40});
 for(let i=0;i<1200;i++)w.step();const before=w.snapshot();assert.ok(before.squads[0].fatigue>0);
 assert.equal(w.command({type:"regroup",squadId:"b"}),true);w.step();const rest=w.snapshot();
 assert.equal(rest.squads[0].status,"regrouping");assert.equal(rest.squads[0].target,null);assert.deepEqual(rest.actors,before.actors);
 for(let i=0;i<400;i++)w.step();assert.ok(w.snapshot().squads[0].fatigue<before.squads[0].fatigue);
 assert.deepEqual(w.snapshot().actors,rest.actors);
 w.command({type:"move",squadId:"b",x:300,z:40});for(let i=0;i<4000;i++)w.step();assert.equal(w.snapshot().squads[0].status,"arrived");
});
test("pressure pause is bounded, keeps intent, and cannot continually reset itself",()=>{
 const s={behavior:makeBehavior(),suppression:.9,engaged:true,status:"moving",phase:"travel",target:{x:80,z:30},route:[{x:80,z:30}]};s.behavior.cohesion=.5;
 updateBehavior(s,20);assert.ok(isRecovering(s,20));assert.equal(isRecovering(s,80),false);
 for(let t=40;t<=240;t+=20)updateBehavior(s,t);
 assert.equal(s.behavior.pauseUntil,80);assert.deepEqual(s.target,{x:80,z:30});assert.ok(behaviorSpeed(s)<1);
});
test("behavior snapshots and outcomes are deterministic",()=>{
 const a=createWorld(fixture),b=createWorld(fixture);
 for(const w of [a,b])w.command({type:"move",squadId:"b",x:250,z:40});
 for(let i=0;i<1000;i++){a.step();b.step();}
 assert.deepEqual(a.snapshot(),b.snapshot());
});
