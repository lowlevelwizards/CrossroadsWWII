import test from "node:test";
import assert from "node:assert/strict";
import {createWorld} from "../src/sim/world.js";
import {UNITS,unitDefinition} from "../src/world/catalog.js";
import {intersects} from "../src/world/navigation.js";
const fixture=()=>({schemaVersion:1,width:200,depth:200,squads:[{id:"b",side:"blue",x:30,z:30,count:8}],vehicles:[{id:"v",type:"truck",side:"blue",x:30,z:36},{id:"r",type:"utility",side:"red",x:170,z:170}],terrain:[{id:"wall",kind:"structure",x:70,z:20,width:25,depth:60}]});
test("catalog is immutable and unknown or wrong-kind archetypes reject",()=>{
 assert.ok(Object.isFrozen(UNITS)&&Object.isFrozen(UNITS.truck));assert.equal(unitDefinition("truck","vehicle").seats,8);assert.throws(()=>unitDefinition("truck","infantry"));
 assert.throws(()=>createWorld({...fixture(),combat:true}));
});
test("vehicle movement uses bounded turn/stride, footprint and actual arrival",()=>{
 const w=createWorld(fixture());w.command({type:"vehicle-move",vehicleId:"v",x:130,z:36});
 let prev=w.snapshot().vehicles[0],detour=false;
 for(let i=0;i<1200;i++){w.step();const v=w.snapshot().vehicles[0];assert.ok(Math.hypot(v.x-prev.x,v.z-prev.z)<=8/20+1e-8);assert.equal(intersects(prev,v,fixture().terrain[0],Math.hypot(v.width,v.length)/2+.2),false);detour ||= Math.abs(v.z-36)>10;prev=v;if(v.status==="arrived")break;}
 assert.ok(detour);assert.equal(prev.status,"arrived");assert.ok(Math.abs(prev.x-130)<1e-9);
 w.command({type:"vehicle-move",vehicleId:"v",x:0,z:0});w.step();assert.equal(w.snapshot().vehicles[0].status,"blocked");
});
test("board/ride/disembark preserve individual and crew identity; mounted squads cannot walk",()=>{
 const w=createWorld(fixture()),initial=w.snapshot(),ids=initial.actors.map(a=>a.id);
 w.command({type:"board",vehicleId:"v",squadId:"b"});assert.deepEqual(w.snapshot(),initial);w.step();
 assert.equal(w.snapshot().squads[0].status,"embarked");assert.equal(w.snapshot().vehicles[0].passengerCount,8);
 assert.equal(w.command({type:"move",squadId:"b",x:40,z:40}),false);
 w.command({type:"vehicle-move",vehicleId:"v",x:50,z:120});for(let i=0;i<800;i++)w.step();
 const s=w.snapshot();assert.equal(s.vehicles[0].status,"arrived");assert.ok(s.actors.every(a=>a.x===s.vehicles[0].x&&a.z===s.vehicles[0].z));
 w.command({type:"disembark",vehicleId:"v",squadId:"b"});w.step();
 const end=w.snapshot();assert.deepEqual(end.actors.map(a=>a.id),ids);assert.deepEqual(end.vehicles[0].crew,initial.vehicles[0].crew);assert.equal(end.vehicles[0].passengerCount,0);assert.equal(end.squads[0].status,"idle");
 assert.ok(end.actors.every(a=>a.vehicleId===null));
});
test("enemy transport private state is redacted and snapshots detached",()=>{
 const w=createWorld(fixture());const p=w.snapshotFor("blue");assert.equal(p.vehicles.length,1);p.vehicles[0].crew[0].id="bad";assert.notEqual(w.snapshotFor("blue").vehicles[0].crew[0].id,"bad");
 w.command({type:"board",vehicleId:"r",squadId:"b"});w.step();assert.equal(w.history().at(-1).reason,"invalid-passenger");
});

test("boarding failure is atomic when outside range, over capacity or moving",()=>{
 const f=fixture();f.squads.push({id:"other",side:"blue",x:35,z:36,count:4});
 const w=createWorld(f);
 w.command({type:"board",vehicleId:"r",squadId:"b"});w.step();assert.equal(w.history().at(-1).reason,"invalid-passenger");
 w.command({type:"board",vehicleId:"v",squadId:"b"});w.step();
 w.command({type:"board",vehicleId:"v",squadId:"other"});w.step();assert.equal(w.history().at(-1).reason,"capacity");
 w.command({type:"vehicle-move",vehicleId:"v",x:50,z:100});w.step();
 w.command({type:"disembark",vehicleId:"v",squadId:"b"});w.step();assert.equal(w.history().at(-1).reason,"vehicle-moving");
 assert.equal(w.snapshot().vehicles[0].passengerCount,8);
 const far=createWorld({...fixture(),squads:[{id:"b",side:"blue",x:150,z:150,count:8}]});
 far.command({type:"board",vehicleId:"v",squadId:"b"});far.step();assert.equal(far.history().at(-1).reason,"not-in-boarding-area");assert.equal(far.snapshot().vehicles[0].passengerCount,0);
});
test("blocked disembark leaves the roster aboard",()=>{
 const w=createWorld({schemaVersion:1,width:25,depth:25,squads:[{id:"b",side:"blue",x:12.5,z:12.5,count:8}],vehicles:[{id:"v",type:"truck",side:"blue",x:12.5,z:12.5}],terrain:[]});
 // After loading, move to a corner at the legal vehicle boundary. A narrow
 // map alone is not enough to block all exits; this fixture uses a small box.
 w.command({type:"board",vehicleId:"v",squadId:"b"});w.step();
 assert.equal(w.snapshot().squads[0].status,"embarked");
 const f={schemaVersion:1,width:20,depth:20,squads:[{id:"b",side:"blue",x:10,z:10,count:8}],vehicles:[{id:"v",type:"truck",side:"blue",x:10,z:10}]};
 const narrow=createWorld(f);narrow.command({type:"board",vehicleId:"v",squadId:"b"});narrow.step();
 narrow.command({type:"disembark",vehicleId:"v",squadId:"b"});narrow.step();
 assert.equal(narrow.history().at(-1).reason,"no-clear-disembark");assert.equal(narrow.snapshot().vehicles[0].passengerCount,8);
});
