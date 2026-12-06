import test from "node:test";
import assert from "node:assert/strict";
import {staticInstances} from "../src/view/scene3d.js";
test("woodland and field detailing is stable, finite and contained in terrain footprint",()=>{
 const s={width:100,depth:100,terrain:[{id:"f",kind:"field",x:5,z:10,width:40,depth:20},{id:"w",kind:"woodland",x:50,z:40,width:40,depth:40}]};
 const a=staticInstances(s);assert.deepEqual(a,staticInstances(s));assert.ok(a.length>8);assert.ok(a.every(v=>v.length===10&&v.every(Number.isFinite)));
 for(const v of a.slice(1))assert.ok(s.terrain.some(r=>v[0]>=r.x&&v[0]<=r.x+r.width&&v[2]>=r.z&&v[2]<=r.z+r.depth));
});
