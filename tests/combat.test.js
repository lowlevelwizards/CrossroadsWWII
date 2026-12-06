import test from "node:test";
import assert from "node:assert/strict";
import {createWorld} from "../src/sim/world.js";
import {readiness,movementReadiness} from "../src/sim/combat.js";
const scenario={schemaVersion:1,id:"test",seed:1939,width:200,depth:200,perception:true,combat:true,squads:[{id:"b",side:"blue",x:30,z:80,count:8},{id:"r",side:"red",x:100,z:80,count:8}]};
test("abstract opposing engagements are deterministic, simultaneous and retain casualty identities",()=>{
 const a=createWorld(scenario),b=createWorld(scenario),ids=a.snapshot().actors.map(x=>x.id);
 for(let i=0;i<3000;i++){a.step();b.step();}
 assert.deepEqual(a.snapshot(),b.snapshot());assert.deepEqual(a.combatHistory(),b.combatHistory());
 const events=a.combatHistory();assert.equal(events[0].tick,20);assert.ok(events.some(e=>e.tick===20&&e.attacker==="b"));assert.ok(events.some(e=>e.tick===20&&e.attacker==="r"));
 const s=a.snapshot();assert.deepEqual(s.actors.map(x=>x.id),ids);assert.ok(s.actors.some(x=>!x.alive));assert.ok(s.actors.filter(x=>!x.alive).every(x=>Number.isInteger(x.casualtyTick)));
 assert.ok(s.squads.every(x=>x.morale>=0&&x.morale<=1&&x.suppression>=0&&x.suppression<=1));
});
test("solid occlusion prevents engagement; movement-only scenarios remain unchanged",()=>{
 const terrain=[{id:"w",kind:"structure",x:60,z:0,width:10,depth:200}];
 const a=createWorld({...scenario,terrain}),b=createWorld({...scenario,combat:false});
 for(let i=0;i<400;i++){a.step();b.step();}
 assert.equal(a.combatHistory().length,0);assert.equal(b.combatHistory().length,0);
 assert.ok(a.snapshot().actors.every(x=>x.alive));
});
test("player projection never leaks opposing casualty or morale state or internal contact IDs",()=>{
 const w=createWorld(scenario);for(let i=0;i<100;i++)w.step();
 const s=w.snapshotFor("blue");assert.ok(s.actors.every(a=>a.side==="blue"));assert.ok(s.squads.every(q=>q.side==="blue"));
 assert.ok(s.contacts.every(c=>!("id" in c)&&!("alive" in c)&&!("morale" in c)&&!("squadId" in c)));
});
test("loss of leader reduces morale, successor retains stable identity, pressure slows movement",()=>{
 const s={members:[{id:"one",alive:true},{id:"two",alive:true}],suppression:0};
 assert.equal(readiness(s).leaderId,"one");const before=readiness(s).morale;
 s.members[0].alive=false;s.suppression=.7;
 assert.equal(readiness(s).leaderId,"two");assert.ok(readiness(s).morale<before);assert.ok(movementReadiness(s)<1);
});
test("casualties stay at their physical position after a new movement command",()=>{
 const w=createWorld(scenario);for(let i=0;i<1600;i++)w.step();
 const old=w.snapshot().actors.filter(a=>!a.alive);assert.ok(old.length);
 w.command({type:"move",squadId:"b",x:20,z:20});w.command({type:"move",squadId:"r",x:180,z:170});for(let i=0;i<500;i++)w.step();
 const end=new Map(w.snapshot().actors.map(a=>[a.id,a]));
 for(const a of old){assert.equal(end.get(a.id).x,a.x);assert.equal(end.get(a.id).z,a.z);}
});
