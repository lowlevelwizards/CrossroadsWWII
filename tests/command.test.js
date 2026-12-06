import test from "node:test";
import assert from "node:assert/strict";
import {createWorld} from "../src/sim/world.js";
const fixture=()=>({schemaVersion:1,width:200,depth:200,squads:[{id:"b1",side:"blue",x:20,z:30,count:1},{id:"b2",side:"blue",x:20,z:50,count:1},{id:"r1",side:"red",x:180,z:90,count:1}],formations:[{id:"p",side:"blue",label:"1 Platoon",level:"platoon",children:["b1","b2"]},{id:"c",side:"blue",label:"Company",level:"company",children:["p"]},{id:"rp",side:"red",label:"Enemy",level:"platoon",children:["r1"]}]});
test("formation orders are tick-bound, delegate to stable children, and report actual arrival",()=>{
 const w=createWorld(fixture()),before=w.snapshot();
 assert.equal(w.command({type:"formation-move",formationId:"c",x:80,z:80}),true);assert.deepEqual(w.snapshot(),before);
 w.step();let s=w.snapshot();assert.equal(s.squads[0].target.z,76);assert.equal(s.squads[1].target.z,84);
 assert.equal(s.formations.find(g=>g.id==="c").order.counts.moving,2);
 for(let i=0;i<1000;i++)w.step();s=w.snapshot();assert.equal(s.formations.find(g=>g.id==="c").order.counts.arrived,2);assert.equal(w.history().filter(e=>e.source==="formation").length,2);
});
test("direct child override is visible and does not silently reissue group intent",()=>{
 const w=createWorld(fixture());w.command({type:"formation-move",formationId:"c",x:80,z:80});w.step();
 w.command({type:"move",squadId:"b1",x:30,z:30});w.step();
 assert.equal(w.snapshot().formations.find(g=>g.id==="c").order.counts.overridden,1);
 assert.equal(w.snapshot().squads[0].target.x,30);
});
test("formation projection reveals own hierarchy only; returned arrays detached",()=>{
 const w=createWorld(fixture());const s=w.snapshotFor("blue");assert.equal(s.formations.length,2);
 s.formations[0].squadIds.length=0;assert.equal(w.snapshotFor("blue").formations[0].squadIds.length,2);
 assert.equal(w.command({type:"formation-move",formationId:"missing",x:30,z:30}),false);
});
test("invalid duplicate, cross-side and incorrect-level memberships reject",()=>{
 const f=fixture();f.formations[0].children.push("r1");assert.throws(()=>createWorld(f));
 const g=fixture();g.formations[1].children=["b1"];assert.throws(()=>createWorld(g));
 const h=fixture();h.formations[0].children.push("b1");assert.throws(()=>createWorld(h));
});
