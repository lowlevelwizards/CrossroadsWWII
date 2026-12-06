import test from "node:test";
import assert from "node:assert/strict";
import {createPoseSampler,miniatureParts} from "../src/view/miniatures.js";
const snap=(tick,x,suppression=0)=>({tick,squads:[{id:"s",suppression}],actors:[{id:"a",squadId:"s",x,z:10,alive:true}]});
test("locomotion follows sampled displacement, not render cadence",()=>{
 const p=createPoseSampler(),initial=snap(0,0);p.sample(initial);
 const s=snap(20,2),a={...p.sample(s).get("a")};assert.ok(a.walking>0);
 assert.deepEqual(p.sample(s).get("a"),a);assert.equal(s.actors[0].x,2);
 const idle=p.sample(snap(40,2)).get("a");assert.equal(idle.walking,0);assert.equal(idle.phase,a.phase);
 p.reset();assert.equal(p.sample(snap(0,8)).get("a").walking,0);
});
test("pressure lowers posture without moving the actor root; parts stay bounded",()=>{
 const sampler=createPoseSampler();sampler.sample(snap(0,0));
 const p=sampler.sample(snap(20,0,1)).get("a");assert.ok(p.duck>0);
 const plain=miniatureParts(),low=miniatureParts(p);
 assert.ok(Math.max(...low.map(v=>v.y+v.h/2))<Math.max(...plain.map(v=>v.y+v.h/2)));
 assert.ok(low.every(v=>[v.x,v.y,v.z,v.w,v.h,v.d].every(Number.isFinite)&&v.y-v.h/2>=-.01));
});
