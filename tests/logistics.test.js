import test from "node:test";
import assert from "node:assert/strict";
import {createWorld} from "../src/sim/world.js";
const fixture=()=>({schemaVersion:1,width:200,depth:200,logistics:true,squads:[{id:"b",side:"blue",x:30,z:30,count:1}],vehicles:[{id:"v",type:"truck",side:"blue",x:30,z:40,energy:.02,condition:.6}],depots:[{id:"d",side:"blue",x:30,z:40,radius:20,energy:.5,parts:.2},{id:"r",side:"red",x:100,z:100,radius:10,energy:1,parts:1}]});
test("service is tick-bound, finite and conserved, red depots are private",()=>{
 const w=createWorld(fixture()),before=w.snapshot();
 assert.equal(w.command({type:"service",vehicleId:"v",depotId:"d"}),true);assert.deepEqual(w.snapshot(),before);w.step();
 const s=w.snapshot();assert.ok(Math.abs(s.vehicles[0].energy-.52)<1e-9);assert.ok(Math.abs(s.vehicles[0].condition-.8)<1e-9);
 assert.equal(s.depots[0].energy,0);assert.equal(s.depots[0].parts,0);assert.equal(w.snapshotFor("blue").depots.length,1);
 w.command({type:"service",vehicleId:"v",depotId:"d"});w.step();assert.equal(w.history().at(-1).reason,"nothing-to-service");
 w.command({type:"service",vehicleId:"v",depotId:"r"});w.step();assert.equal(w.history().at(-1).reason,"invalid-depot");
});
test("energy exhaustion stops exactly without teleporting, service allows a fresh order",()=>{
 const w=createWorld(fixture());w.command({type:"vehicle-move",vehicleId:"v",x:150,z:40});
 for(let i=0;i<1000;i++)w.step();
 let v=w.snapshot().vehicles[0];assert.equal(v.status,"disabled");assert.equal(v.reason,"energy-depleted");assert.equal(v.energy,0);assert.ok(v.x<50&&v.x>30);
 const x=v.x;w.step();assert.equal(w.snapshot().vehicles[0].x,x);
 w.command({type:"service",vehicleId:"v",depotId:"d"});w.step();v=w.snapshot().vehicles[0];assert.equal(v.status,"idle");assert.ok(v.energy>0);assert.equal(v.target,null);
 w.command({type:"vehicle-move",vehicleId:"v",x:60,z:40});for(let i=0;i<500;i++)w.step();assert.equal(w.snapshot().vehicles[0].status,"arrived");
});
test("service rejects moving or distant vehicles; condition and energy bounds validated",()=>{
 const w=createWorld(fixture());w.command({type:"vehicle-move",vehicleId:"v",x:100,z:40});w.command({type:"service",vehicleId:"v",depotId:"d"});w.step();
 assert.equal(w.history().at(-1).reason,"vehicle-moving");
 const f=fixture();f.vehicles[0].x=80;const a=createWorld(f);a.command({type:"service",vehicleId:"v",depotId:"d"});a.step();assert.equal(a.history().at(-1).reason,"outside-service-area");
 assert.throws(()=>createWorld({...f,vehicles:[{...f.vehicles[0],energy:2}]}));
});
test("crew availability is persistent and disabled vehicle cannot accept motion",()=>{
 const f=fixture();f.vehicles[0].crewUnavailable=[0];const w=createWorld(f);
 const c=w.snapshot().vehicles[0].crew;assert.equal(c[0].available,false);
 w.command({type:"vehicle-move",vehicleId:"v",x:100,z:40});w.step();assert.equal(w.history().at(-1).reason,"no-driver");assert.deepEqual(w.snapshot().vehicles[0].crew,c);
});

test("a depot shuttle conserves cargo, rejects excess and transfers resources only at destination",()=>{
 const f=fixture();f.vehicles[0].energy=1;f.vehicles[0].condition=1;f.depots=[{id:"a",side:"blue",x:30,z:40,radius:12,energy:.6,parts:.6},{id:"b",side:"blue",x:100,z:40,radius:12,energy:0,parts:0}];
 const w=createWorld(f);
 const total=s=>s.depots.reduce((n,d)=>n+d.energy+d.parts,0)+s.vehicles.reduce((n,v)=>n+v.cargo.energy+v.cargo.parts,0);
 w.command({type:"load-supplies",vehicleId:"v",depotId:"a"});w.step();let s=w.snapshot();
 assert.ok(Math.abs(s.vehicles[0].cargo.energy+s.vehicles[0].cargo.parts-.8)<1e-9);assert.ok(Math.abs(total(s)-1.2)<1e-9);
 w.command({type:"load-supplies",vehicleId:"v",depotId:"a"});w.step();assert.equal(w.history().at(-1).reason,"cargo-full");
 w.command({type:"unload-supplies",vehicleId:"v",depotId:"b"});w.step();assert.equal(w.history().at(-1).reason,"outside-service-area");
 w.command({type:"vehicle-move",vehicleId:"v",x:100,z:40});for(let i=0;i<500;i++)w.step();assert.equal(w.snapshot().vehicles[0].status,"arrived");
 w.command({type:"unload-supplies",vehicleId:"v",depotId:"b"});w.step();s=w.snapshot();
 assert.deepEqual(s.vehicles[0].cargo,{energy:0,parts:0});assert.ok(Math.abs(s.depots[1].energy-.4)<1e-9);assert.ok(Math.abs(s.depots[1].parts-.4)<1e-9);assert.ok(Math.abs(total(s)-1.2)<1e-9);
 s.vehicles[0].cargo.energy=9;assert.equal(w.snapshot().vehicles[0].cargo.energy,0);
});
