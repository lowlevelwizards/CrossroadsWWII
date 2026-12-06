import test from "node:test";
import assert from "node:assert/strict";
import {staticInstances,actorInstances,clipBasis} from "../src/view/scene3d.js";
import {cameraProjection} from "../src/view/camera.js";
test("3D uses shared ground projection at multiple zoom levels",()=>{
 for(const zoom of [1,20]){
  const v=cameraProjection({width:700,height:420,worldWidth:1000,worldDepth:1000,center:{x:400,z:500},zoom,mode:"miniature"});
  const b=clipBasis(v),p=v.project(413,512,1.6);
  for(let i=0;i<2;i++){const value=b.origin[i]+413*b.x[i]+1.6*b.y[i]+512*b.z[i];assert.ok(Math.abs(value-(i===0?2*p.x/v.width-1:1-2*p.y/v.height))<1e-9);}
 }
});
test("3D mesh instances expose only living own actors and not remembered contacts",()=>{
 const s={perspective:"blue",squads:[{id:"b",heading:1}],actors:[{side:"blue",squadId:"b",x:10,z:20,alive:true},{side:"blue",squadId:"b",x:30,z:30,alive:false},{side:"red",squadId:"r",x:90,z:90,alive:true}],contacts:[{side:"red",x:80,z:80,visible:false}]};
 const instances=actorInstances(s);assert.equal(instances.length,7);assert.ok(instances.every(a=>a.length===10&&a.every(Number.isFinite)&&Math.abs(a[0]-10)<1&&Math.abs(a[2]-20)<1));
});
test("terrain instances follow actual rectangular footprint and deterministic appearance",()=>{
 const s={width:100,depth:100,terrain:[{id:"barn",kind:"structure",x:10,z:20,width:8,depth:12}]};
 const a=staticInstances(s);assert.deepEqual(a,staticInstances(s));assert.deepEqual(a[1].slice(0,6),[14,2.25,26,8,4.5,12]);
});
