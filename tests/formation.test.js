import test from "node:test";
import assert from "node:assert/strict";
import {formationSlots,formationClearance,slotPoint,headingToward} from "../src/sim/formation.js";
import {createWorld} from "../src/sim/world.js";
import {intersects} from "../src/world/navigation.js";
const gap=[{id:"north",x:40,z:0,width:20,depth:46},{id:"south",x:40,z:54,width:20,depth:46}];
const fixture={schemaVersion:1,width:100,depth:100,terrain:gap,squads:[{id:"a",side:"blue",x:15,z:50,count:8}]};
test("compact envelope is smaller for eight soldiers; heading wraps smoothly",()=>{
 assert.ok(formationClearance(formationSlots(8,"compact"))<formationClearance(formationSlots(8)));
 const p=slotPoint({x:0,z:0},{dx:0,dz:2},Math.PI/2);assert.ok(Math.abs(p.x-2)<1e-9);
 assert.ok(Math.abs(headingToward(3.1,-3.1,0.03)-3.13)<1e-9);
});
test("compact passage, physical bounded strides, and automatic spread recovery",()=>{
 const w=createWorld(fixture);w.command({type:"move",squadId:"a",x:85,z:50});
 let previous=w.snapshot(),sawCompact=false;
 for(let i=0;i<1800;i++){
  w.step();const s=w.snapshot(),q=s.squads[0];sawCompact ||= q.mode==="compact";
  s.actors.forEach((a,j)=>{assert.ok(Math.hypot(a.x-previous.actors[j].x,a.z-previous.actors[j].z)<=3.5/20+1e-8);for(const r of gap)assert.equal(intersects(previous.actors[j],a,r,.25),false);});
  previous=s;if(q.status==="arrived")break;
 }
 assert.ok(sawCompact);assert.equal(previous.squads[0].status,"arrived");assert.equal(previous.squads[0].mode,"spread");
 assert.equal(previous.squads[0].x,85);
});
test("order replacement during a turn preserves actors and authored target",()=>{
 const w=createWorld(fixture);w.command({type:"move",squadId:"a",x:85,z:50});for(let i=0;i<15;i++)w.step();
 const prev=w.snapshot();w.command({type:"move",squadId:"a",x:20,z:20});assert.deepEqual(w.snapshot(),prev);
 for(let i=0;i<1600;i++)w.step();const q=w.snapshot().squads[0];assert.equal(q.status,"arrived");assert.equal(q.x,20);assert.equal(q.z,20);assert.equal(w.history().length,2);
});
test("repeated same-seed commands including constrained route produce identical state",()=>{
 const a=createWorld(fixture),b=createWorld(fixture);
 for(const w of [a,b])w.command({type:"move",squadId:"a",x:85,z:50});
 for(let i=0;i<1200;i++){a.step();b.step();}
 assert.deepEqual(a.snapshot(),b.snapshot());
});
