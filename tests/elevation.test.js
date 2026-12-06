import test from "node:test";
import assert from "node:assert/strict";
import {createElevation} from "../src/world/elevation.js";
import {visibleBetween} from "../src/world/terrain.js";
import {createWorld} from "../src/sim/world.js";
const hills=[{x:100,z:100,radius:80,height:14}];
test("triangle height is deterministic, bounded, continuous and flat off hill",()=>{
 const e=createElevation(200,200,hills);
 assert.equal(e.height(100,100),14);assert.equal(e.height(0,0),0);
 assert.equal(e.height(105,105),(e.vertex(11,10)+e.vertex(10,11))/2);
 assert.ok(Math.abs(e.height(105,105-1e-6)-e.height(105,105+1e-6))<1e-5);
 assert.throws(()=>createElevation(200,200,[{...hills[0],height:100}]));
 assert.equal(createElevation(200,200,[]),null);
});
test("ridge blocks optical truth on both sides; nearby unobstructed observations remain",()=>{
 const e=createElevation(200,200,hills),a={x:30,z:100},b={x:170,z:100};
 assert.equal(e.occludes(a,b),true);assert.equal(e.occludes(b,a),true);
 assert.equal(visibleBetween(a,b,[],250,e),false);assert.equal(visibleBetween(a,b,[],250),true);
 assert.equal(e.occludes({x:100,z:100},{x:105,z:100}),false);
});
test("slope slows movement without replacing destination or actor identity",()=>{
 const scenario={schemaVersion:1,width:200,depth:200,squads:[{id:"b",side:"blue",x:40,z:100,count:1}]};
 const a=createWorld(scenario),b=createWorld({...scenario,hills});
 for(const w of [a,b])w.command({type:"move",squadId:"b",x:160,z:100});
 for(let i=0;i<500;i++){a.step();b.step();}
 assert.ok(a.snapshot().actors[0].x>b.snapshot().actors[0].x);
 for(let i=0;i<1800;i++)b.step();
 const s=b.snapshot();assert.equal(s.squads[0].status,"arrived");assert.equal(s.actors[0].x,160);assert.equal(s.actors[0].id,"b/0");
 s.hills[0].height=0;assert.equal(b.snapshot().hills[0].height,14);
});
test("simulation knowledge uses elevation occlusion without camera involvement",()=>{
 const s={schemaVersion:1,width:200,depth:200,perception:true,squads:[{id:"b",side:"blue",x:30,z:100,count:1},{id:"r",side:"red",x:170,z:100,count:1}]};
 assert.equal(createWorld(s).snapshotFor("blue").contacts.length,1);
 assert.equal(createWorld({...s,hills}).snapshotFor("blue").contacts.length,0);
});
