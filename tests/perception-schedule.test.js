import test from "node:test";
import assert from "node:assert/strict";
import {createPerception,OBSERVATION_PERIOD,MEMORY_TICKS} from "../src/sim/perception.js";
import {SpatialGrid} from "../src/core/spatial.js";
import {createWorld} from "../src/sim/world.js";
const b={id:"b",side:"blue",x:0,z:10,alive:true},r={id:"r",side:"red",x:100,z:10,alive:true};
test("staggered sample refreshes on assigned phase, memory does not follow unobserved motion",()=>{
 const p=createPerception([],50,null,{staggered:true}),grid=new SpatialGrid();
 const actors=[{...b},{...r}];grid.rebuild(actors);p.sample(0,actors,grid);assert.equal(p.contacts("blue").length,0);
 actors[1].x=20;
 for(let t=1;t<4;t++){grid.rebuild(actors);p.sample(t,actors,grid);assert.equal(p.contacts("blue").length,0);}
 p.sample(4,actors,grid);assert.equal(p.contacts("blue")[0].x,20);
 actors[1].x=100;grid.rebuild(actors);
 for(let t=5;t<=8;t++)p.sample(t,actors,grid);
 assert.equal(p.contacts("blue")[0].x,20);assert.equal(p.contacts("blue")[0].visible,false);
 p.sample(4+MEMORY_TICKS+1,actors,grid);assert.equal(p.contacts("blue").length,0);
});
test("dead observer keeps stable phase slots for surviving roster",()=>{
 const p=createPerception([],50,null,{staggered:true}),grid=new SpatialGrid();
 const actors=[{...b,alive:false},{...b,id:"b2",x:10},{...r}];grid.rebuild(actors);p.sample(0,actors,grid);
 actors[2].x=20;grid.rebuild(actors);p.sample(1,actors,grid);
 assert.equal(p.contacts("blue")[0].lastSeenTick,1);
});
test("stationary contact sets converge, repeated staggered worlds are deterministic",()=>{
 const scenario={schemaVersion:1,width:200,depth:200,perception:true,perceptionMode:"staggered",squads:[{id:"b",side:"blue",x:20,z:50,count:8},{id:"r",side:"red",x:90,z:50,count:8}]};
 const a=createWorld(scenario),b=createWorld(scenario),full=createWorld({...scenario,perceptionMode:"synchronized"});
 for(let i=0;i<20;i++){a.step();b.step();full.step();}
 assert.deepEqual(a.snapshotFor("blue"),b.snapshotFor("blue"));
 const coords=w=>w.snapshotFor("blue").contacts.filter(c=>c.visible).map(c=>c.x+"/"+c.z).sort();
 assert.deepEqual(coords(a),coords(full));
});
