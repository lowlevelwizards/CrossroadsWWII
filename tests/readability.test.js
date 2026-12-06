import test from "node:test";
import assert from "node:assert/strict";
import {formationMarkers,contactMarkers,markerHit,detailLevel} from "../src/view/readability.js";
const s={squads:[{id:"blue-1",x:10,z:20,active:8,suppression:.2},{id:"blue-2",x:20,z:20,active:7,suppression:.7}],formations:[{id:"p",label:"1st platoon",level:"platoon",squadIds:["blue-1","blue-2"],x:15,z:20,active:15}]};
const view=(scale,oblique=true)=>({scale,oblique,project:(x,z)=>({x:x*scale,y:z*scale})});
test("scale markers aggregate only compact formations and match selection hits",()=>{
 const m=formationMarkers(s,view(.5),"blue-1");assert.equal(m.length,1);assert.equal(m[0].id,"p");assert.equal(m[0].selected,true);assert.equal(m[0].pressure,.7);assert.equal(markerHit(m,m[0].x,m[0].y),"p");
 const split={...s,squads:[s.squads[0],{...s.squads[1],x:300}]};assert.equal(formationMarkers(split,view(.5)).length,2);
 assert.equal(formationMarkers(s,view(1)).length,2);assert.equal(detailLevel(view(3)),"individual");assert.deepEqual(formationMarkers(s,view(3)),[]);
});
test("contact grouping never merges observed and remembered contacts",()=>{
 const c=[{x:10,z:10,visible:true},{x:11,z:10,visible:true},{x:10,z:10,visible:false}];
 const m=contactMarkers(c,view(.5));assert.equal(m.length,2);assert.equal(m.find(a=>a.visible).count,2);assert.equal(m.find(a=>!a.visible).count,1);
});
