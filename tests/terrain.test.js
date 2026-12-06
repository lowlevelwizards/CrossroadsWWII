import test from "node:test";
import assert from "node:assert/strict";
import {terrainProfile,movementFactor,coverAt,visibleBetween,clipRect} from "../src/world/terrain.js";
import {createWorld} from "../src/sim/world.js";
const woods={id:"w",kind:"woodland",x:40,z:10,width:40,depth:80};
test("terrain semantics distinguish movement, cover, and optics",()=>{
 assert.equal(terrainProfile(woods).solid,false);assert.ok(movementFactor({x:50,z:50},[woods])<1);assert.ok(coverAt({x:50,z:50},[woods])>0);
 assert.equal(terrainProfile({}).solid,true);assert.equal(terrainProfile({kind:"water"}).opacity,0);
 assert.throws(()=>terrainProfile({kind:"unknown"}));
});
test("exact clipping, woodland attenuation, solid occlusion and clear water",()=>{
 const a={x:10,z:50},b={x:90,z:50};
 assert.deepEqual(clipRect(a,b,woods),{lo:.375,hi:.875});
 assert.equal(visibleBetween(a,b,[woods],100),false);assert.equal(visibleBetween(a,b,[woods],200),true);
 assert.equal(visibleBetween(a,b,[{...woods,kind:"structure"}],200),false);
 assert.equal(visibleBetween(a,b,[{...woods,kind:"water"}],200),true);
});
test("passable terrain affects physical movement without becoming an obstacle",()=>{
 const make=terrain=>createWorld({schemaVersion:1,width:150,depth:100,terrain,squads:[{id:"a",side:"blue",x:10,z:50,count:1}]});
 const a=make([]),b=make([woods]);for(const w of [a,b])w.command({type:"move",squadId:"a",x:120,z:50});
 for(let i=0;i<450;i++){a.step();b.step();}
 assert.ok(a.snapshot().actors[0].x>b.snapshot().actors[0].x);
 for(let i=0;i<900;i++)b.step();assert.equal(b.snapshot().squads[0].status,"arrived");assert.equal(b.snapshot().actors[0].x,120);
});
