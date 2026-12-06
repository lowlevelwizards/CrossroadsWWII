import test from "node:test";
import assert from "node:assert/strict";
import {generatedField} from "../src/world/scenario.js";
import {generateDistrict} from "../src/world/district.js";
import {createWorld} from "../src/sim/world.js";
import {inside,planRoute} from "../src/world/navigation.js";
import {terrainProfile} from "../src/world/terrain.js";
import {formationSlots,formationClearance} from "../src/sim/formation.js";
test("districts reproduce the same seed, vary across seeds and preserve semantic families",()=>{
 const a=generateDistrict(1939);assert.deepEqual(a,generateDistrict(1939));assert.notDeepEqual(a,generateDistrict(1940));
 assert.equal(a.length,16);for(const k of ["field","woodland","orchard","water","structure","road"])assert.ok(a.some(r=>r.kind===k));
 assert.throws(()=>generateDistrict(NaN));
});
test("generated districts preserve spawn clearance and routes to every objective",()=>{
 for(const seed of [1939,1940,1941,1942,1943]){
  const s=generatedField(seed),solid=s.terrain.filter(r=>terrainProfile(r).solid);
  assert.doesNotThrow(()=>createWorld(s));
  for(const q of s.squads){
   const pad=formationClearance(formationSlots(q.count));
   assert.ok(solid.every(r=>!inside(q,r,pad)));
   for(const o of s.objectives)assert.ok(planRoute(q,o,solid,s.width,s.depth,pad));
  }
  for(const r of s.terrain)assert.ok(r.x>=0&&r.z>=0&&r.x+r.width<=s.width&&r.z+r.depth<=s.depth);
 }
});
