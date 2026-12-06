import test from "node:test";
import assert from "node:assert/strict";
import {createWorld} from "../src/sim/world.js";
import {createPerception,OBSERVATION_PERIOD,MEMORY_TICKS} from "../src/sim/perception.js";
import {SpatialGrid} from "../src/core/spatial.js";
const wall={id:"w",kind:"structure",x:45,z:20,width:10,depth:60};
const scenario=(terrain=[])=>({schemaVersion:1,width:200,depth:200,perception:true,terrain,squads:[{id:"b",side:"blue",x:20,z:50,count:1},{id:"r",side:"red",x:90,z:50,count:1}]});
test("opaque terrain prevents initial contact and projected enemy metadata",()=>{
 const w=createWorld(scenario([wall]));const s=w.snapshotFor("blue");
 assert.equal(s.contacts.length,0);assert.deepEqual(s.actors.map(a=>a.side),["blue"]);assert.deepEqual(s.squads.map(q=>q.id),["b"]);
 assert.equal(w.snapshot().actors.length,2);assert.throws(()=>w.snapshotFor("unknown"));
});
test("clear sight produces sampled contact without enemy orders or anchor",()=>{
 const w=createWorld(scenario());w.command({type:"move",squadId:"r",x:130,z:60});
 const s=w.snapshotFor("blue");assert.equal(s.contacts.length,1);assert.equal(s.contacts[0].visible,true);assert.equal(s.contacts[0].x,90);
 assert.equal("squadId" in s.contacts[0],false);assert.equal("target" in s.contacts[0],false);
 s.contacts[0].x=-5;assert.equal(w.snapshotFor("blue").contacts[0].x,90);
});
test("lost contacts retain only last observed coordinates and expire",()=>{
 const grid=new SpatialGrid(),b={id:"b",side:"blue",x:0,z:0},r={id:"r",side:"red",x:10,z:0},p=createPerception([],50);
 const actors=[b,r];grid.rebuild(actors);p.sample(0,actors,grid);
 r.x=100;grid.rebuild(actors);p.sample(OBSERVATION_PERIOD,actors,grid);
 assert.deepEqual(p.contacts("blue"),[{id:"r",side:"red",x:10,z:0,lastSeenTick:0,visible:false}]);
 p.sample(MEMORY_TICKS+1,actors,grid);assert.equal(p.contacts("blue").length,0);
});
test("perspective reads do not advance knowledge, world, or clock",()=>{
 const a=createWorld(scenario()),b=createWorld(scenario());
 for(const w of [a,b])w.command({type:"move",squadId:"r",x:140,z:50});
 for(let i=0;i<300;i++){a.step();b.step();a.snapshotFor("blue");a.snapshotFor("red");}
 assert.deepEqual(a.snapshot(),b.snapshot());assert.deepEqual(a.snapshotFor("blue"),b.snapshotFor("blue"));
});
test("legacy movement fixtures have no automatically activated knowledge cost",()=>{
 const w=createWorld({...scenario(),perception:false});assert.deepEqual(w.snapshotFor("blue").contacts,[]);
});
