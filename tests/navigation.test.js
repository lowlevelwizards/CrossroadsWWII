import test from "node:test";
import assert from "node:assert/strict";
import {inside,intersects,planRoute} from "../src/world/navigation.js";
import {formationSlots,formationClearance} from "../src/sim/formation.js";
import {createWorld} from "../src/sim/world.js";
const rect={id:"barn",x:40,z:30,width:20,depth:40};
const fixture=()=>({schemaVersion:1,width:100,depth:100,terrain:[rect],squads:[{id:"blue",side:"blue",x:10,z:50,count:8}]});
test("closed geometry catches crossings, touching and zero-length segments",()=>{
  assert.equal(intersects({x:0,z:50},{x:100,z:50},rect),true);
  assert.equal(intersects({x:0,z:30},{x:100,z:30},rect),true);
  assert.equal(intersects({x:0,z:29},{x:100,z:29},rect),false);
  assert.equal(intersects({x:50,z:50},{x:50,z:50},rect),true);
});
test("deterministic detours retain clearance",()=>{
  const a={x:10,z:50},b={x:90,z:50},pad=formationClearance(formationSlots(8));
  const route=planRoute(a,b,[rect],100,100,pad);
  assert.ok(route.length>1);assert.deepEqual(route,planRoute(a,b,[rect],100,100,pad));assert.deepEqual(route.at(-1),b);
  let prev=a;for(const p of route){assert.equal(intersects(prev,p,rect,pad),false);prev=p;}
});
test("actual soldiers arrive without crossing obstacle, speed or identity violations",()=>{
  const w=createWorld(fixture());w.command({type:"move",squadId:"blue",x:90,z:50});
  let prior=w.snapshot(),maxStep=3.5/20+1e-8;
  for(let i=0;i<1600;i++){
    w.step();const s=w.snapshot();
    s.actors.forEach((a,j)=>{assert.equal(a.id,prior.actors[j].id);assert.equal(intersects(prior.actors[j],a,rect,0.25),false);assert.ok(Math.hypot(a.x-prior.actors[j].x,a.z-prior.actors[j].z)<=maxStep);});
    prior=s;if(s.squads[0].status==="arrived")break;
  }
  assert.equal(prior.squads[0].status,"arrived");assert.equal(prior.squads[0].x,90);assert.equal(prior.squads[0].target,null);
  assert.equal(w.history().length,1);
});
test("blocked destination retains authored goal, then new command recovers",()=>{
  const w=createWorld(fixture());w.command({type:"move",squadId:"blue",x:50,z:50});w.step();
  const s=w.snapshot().squads[0];assert.equal(s.status,"blocked");assert.equal(s.reason,"no-clear-route");assert.deepEqual(s.target,{x:50,z:50});
  w.command({type:"move",squadId:"blue",x:20,z:50});for(let i=0;i<120;i++)w.step();
  assert.equal(w.snapshot().squads[0].status,"arrived");
});
test("no route through a map-spanning obstacle and invalid spawn rejected",()=>{
  const wall={id:"wall",x:40,z:0,width:20,depth:100};
  assert.equal(planRoute({x:10,z:50},{x:90,z:50},[wall],100,100,5),null);
  assert.throws(()=>createWorld({...fixture(),squads:[{id:"a",side:"blue",x:50,z:50,count:8}]}));
});
test("incomplete rows are centered and route snapshots are detached",()=>{
  assert.equal(formationSlots(5).at(-1).dx,0);
  const w=createWorld(fixture());w.command({type:"move",squadId:"blue",x:90,z:50});w.step();const s=w.snapshot();s.squads[0].route[0].x=-999;s.terrain[0].x=-999;
  assert.notEqual(w.snapshot().squads[0].route[0].x,-999);assert.equal(w.snapshot().terrain[0].x,40);
});
