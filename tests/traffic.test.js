import test from "node:test";
import assert from "node:assert/strict";
import {createWorld} from "../src/sim/world.js";
import {passingTarget,trafficFrame} from "../src/sim/traffic.js";
import {intersects} from "../src/world/navigation.js";
test("traffic snapshot is immutable; symmetric head-on traffic prefers opposite passing sides",()=>{
 const a={id:"a",squadId:"a",x:0,z:0},b={id:"b",squadId:"b",x:0,z:1};
 const grid=trafficFrame([a,b]);b.x=100;
 const ap=passingTarget(a,{x:0,z:.15},0,grid);
 const bp=passingTarget({id:"b",squadId:"b",x:0,z:1},{x:0,z:.85},Math.PI,grid);
 assert.ok(ap.x>0);assert.ok(bp.x<0);
 assert.equal(passingTarget(a,{x:0,z:5},0,grid),null);
});
const headOn={schemaVersion:1,width:100,depth:100,squads:[{id:"a",side:"blue",x:10,z:50,count:1},{id:"b",side:"blue",x:90,z:50,count:1}]};
test("head-on friendly traffic makes a legal lateral deviation and both orders finish deterministically",()=>{
 const a=createWorld(headOn),b=createWorld(headOn);
 for(const w of [a,b]){w.command({type:"move",squadId:"a",x:90,z:50});w.command({type:"move",squadId:"b",x:10,z:50});}
 let prev=a.snapshot(),lateral=0;
 for(let i=0;i<1200;i++){a.step();b.step();const s=a.snapshot();
  s.actors.forEach((p,j)=>{lateral=Math.max(lateral,Math.abs(p.z-50));assert.ok(Math.hypot(p.x-prev.actors[j].x,p.z-prev.actors[j].z)<=3.5/20+1e-8);});
  prev=s;if(s.squads.every(q=>q.status==="arrived"))break;
 }
 assert.ok(lateral>.1);assert.ok(prev.squads.every(q=>q.status==="arrived"));assert.deepEqual(a.snapshot(),b.snapshot());assert.equal(prev.actors[0].z,50);assert.equal(prev.actors[1].z,50);
});
test("crowded destination never creates a hard friendly-body deadlock",()=>{
 const w=createWorld(headOn);
 for(const id of ["a","b"])w.command({type:"move",squadId:id,x:50,z:50});
 for(let i=0;i<800;i++)w.step();
 assert.ok(w.snapshot().squads.every(q=>q.status==="arrived"));
});
test("soft traffic never authorizes a stride through solid terrain",()=>{
 const terrain=[{id:"wall",x:10,z:50.6,width:80,depth:8}];
 // Single member has a .5m route envelope, making the direct center route legal.
 const w=createWorld({...headOn,terrain});
 w.command({type:"move",squadId:"a",x:90,z:50});w.command({type:"move",squadId:"b",x:10,z:50});
 let prev=w.snapshot();
 for(let i=0;i<1200;i++){w.step();const s=w.snapshot();s.actors.forEach((a,j)=>assert.equal(intersects(prev.actors[j],a,terrain[0],.25),false));prev=s;if(s.squads.every(q=>q.status==="arrived"))break;}
 assert.ok(prev.squads.every(q=>q.status==="arrived"));
});
