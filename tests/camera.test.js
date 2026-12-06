import test from "node:test";
import assert from "node:assert/strict";
import {cameraProjection,panCenter} from "../src/view/camera.js";
for(const mode of ["map","miniature"])test(mode+" projection round-trip, including non-square viewport and zoom",()=>{
 const view=cameraProjection({width:723,height:349,worldWidth:1000,worldDepth:700,center:{x:200,z:400},zoom:9,mode});
 for(const [x,z] of [[0,0],[200,400],[999,699],[345,543]]){const screen=view.project(x,z),p=view.ground(screen.x,screen.y);assert.ok(Math.abs(p.x-x)<1e-9);assert.ok(Math.abs(p.z-z)<1e-9);}
 const c=panCenter({x:200,z:400},view,40,-20,1000,700);
 const moved=cameraProjection({width:723,height:349,worldWidth:1000,worldDepth:700,center:c,zoom:9,mode});
 const p1=view.project(200,400),p2=moved.project(200,400);assert.ok(Math.abs(p2.x-p1.x-40)<1e-9);assert.ok(Math.abs(p2.y-p1.y+20)<1e-9);
});
test("oblique height moves objects up without altering ground conversion",()=>{
 const view=cameraProjection({width:500,height:500,worldWidth:1000,worldDepth:1000,center:{x:500,z:500},zoom:20,mode:"miniature"});
 const foot=view.project(500,500),head=view.project(500,500,1.7);assert.equal(foot.x,head.x);assert.ok(head.y<foot.y);
});
