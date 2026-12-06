import test from "node:test";
import assert from "node:assert/strict";
import {createElevation} from "../src/world/elevation.js";
import {cameraProjection} from "../src/view/camera.js";
import {clipBasis,actorInstances} from "../src/view/scene3d.js";
import {surfaceBuffer} from "../src/view/surface.js";
const e=createElevation(200,200,[{x:100,z:100,radius:80,height:14}]);
test("mesh vertices match authoritative height exactly",()=>{
 const data=surfaceBuffer(e,[]);assert.equal(data.length,e.nx*e.nz*6*7);
 for(let i=0;i<data.length;i+=7)assert.ok(Math.abs(data[i+1]-e.height(data[i],data[i+2]))<1e-5);
});
test("elevated ground picking round trips at multiple zoom levels and map mode",()=>{
 for(const mode of ["map","miniature"])for(const zoom of [1,25]){
  const v=cameraProjection({width:700,height:420,worldWidth:200,worldDepth:200,center:{x:100,z:100},zoom,mode,elevation:e});
  for(const [x,z] of [[100,100],[77,89],[0,0],[180,120]]){
   const p=v.project(x,z),q=v.ground(p.x,p.y);assert.ok(Math.hypot(q.x-x,q.z-z)<1e-6);
   const b=clipBasis(v);assert.ok(Math.abs(b.origin[1]+x*b.x[1]+e.height(x,z)*b.y[1]+z*b.z[1]-(1-2*p.y/v.height))<1e-8);
  }
 }
});
test("actor mesh root and tactical marker share surface elevation",()=>{
 const s={perspective:"blue",actors:[{id:"a",squadId:"s",side:"blue",x:100,z:100,alive:true}],squads:[{id:"s",heading:0}]};
 const flat=actorInstances(s),raised=actorInstances(s,new Map(),null,e);
 assert.equal(flat.length,raised.length);for(let i=0;i<flat.length;i++)assert.ok(Math.abs(raised[i][1]-flat[i][1]-14)<1e-9);
});
