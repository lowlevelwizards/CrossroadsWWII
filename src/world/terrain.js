import {inside} from "./navigation.js";
// Semantic terrain is independent of appearance. Values are provisional game
// tuning, not historical measurement. Legacy untyped rectangles remain solid.
const profile=(speed,cover,opacity,solid)=>Object.freeze({speed,cover,opacity,solid});
export const TERRAIN=Object.freeze({
 open:profile(1,0,0,false),road:profile(1,0,0,false),
 field:profile(.86,.12,.08,false),woodland:profile(.65,.35,1.5,false),
 orchard:profile(.82,.22,.55,false),structure:profile(0,.65,Infinity,true),
 water:profile(0,0,0,true),wall:profile(0,.5,Infinity,true)
});
export function terrainType(r){return r.kind??"structure";}
export function terrainProfile(r){const kind=terrainType(r),p=Object.hasOwn(TERRAIN,kind)?TERRAIN[kind]:null;if(!p)throw new Error("Unknown terrain kind: "+r.kind);return p;}
export function movementFactor(point,terrain){
 let f=1;for(const r of terrain)if(inside(point,r))f=Math.min(f,terrainProfile(r).speed);
 return f;
}
export function coverAt(point,terrain){
 let cover=0;for(const r of terrain)if(inside(point,r)&&!terrainProfile(r).solid)cover=Math.max(cover,terrainProfile(r).cover);
 return cover;
}
// Exact segment interval through a closed rectangle (normalized t).
export function clipRect(a,b,r){
 let lo=0,hi=1;
 for(const [k,min,max] of [["x",r.x,r.x+r.width],["z",r.z,r.z+r.depth]]){
  const d=b[k]-a[k];
  if(Math.abs(d)<1e-12){if(a[k]<min||a[k]>max)return null;continue;}
  const u=(min-a[k])/d,v=(max-a[k])/d;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));
  if(lo>hi)return null;
 }
 return {lo,hi};
}
export function visibleBetween(a,b,terrain,range=250,elevation=null){
 const distance=Math.hypot(a.x-b.x,a.z-b.z);if(distance>range||elevation?.occludes(a,b))return false;
 let optical=distance;
 for(const r of terrain){
  const opacity=terrainProfile(r).opacity;if(!opacity)continue;
  const span=clipRect(a,b,r);if(!span)continue;
  if(opacity===Infinity)return false;
  optical+=distance*(span.hi-span.lo)*opacity;
  if(optical>range)return false;
 }
 return true;
}
