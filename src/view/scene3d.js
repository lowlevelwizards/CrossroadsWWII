import {random} from "../core/random.js";
import {miniatureParts} from "./miniatures.js";
// Presentation-only metric boxes. Input is a redacted player snapshot.
// x,y,z denote world coordinates; y is height.
const rgb=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);
const box=(x,y,z,w,h,d,color,heading=0)=>[x,y,z,w,h,d,...rgb(color),heading];
export function staticInstances(s,elevation=null){
 const result=elevation?[]:[box(s.width/2,-.16,s.depth/2,s.width,.3,s.depth,"9ea581")];
 const colors={field:"b4ae79",woodland:"687d53",orchard:"81915e",road:"c6b99a",water:"78979a",open:"9ea581"};
 const kind=r=>r.kind??(r.id==="pond"?"water":"structure");
 const patches=s.terrain.filter(r=>Object.hasOwn(colors,kind(r))).sort((a,b)=>Number(kind(a)==="road")-Number(kind(b)==="road"));
 patches.forEach((r,i)=>{
  const k=kind(r);if(!elevation)result.push(box(r.x+r.width/2,.01+i*.003,r.z+r.depth/2,r.width,.015,r.depth,colors[k]));
  if(k==="field"){
   const along=r.width>=r.depth;
   for(let t=5;t<(along?r.depth:r.width)-3;t+=8){
    result.push(along?box(r.x+r.width/2,.09+i*.003,r.z+t,r.width-2,.025,1.1,"a39b65"):box(r.x+t,.09+i*.003,r.z+r.depth/2,1.1,.025,r.depth-2,"a39b65"));
   }
  }
  if(k==="woodland"||k==="orchard"){
   const spacing=k==="woodland"?14:20;
   for(let x=r.x+spacing/2;x<r.x+r.width;x+=spacing)for(let z=r.z+spacing/2;z<r.z+r.depth;z+=spacing){
    const a=random(1939,Math.floor(x),Math.floor(z),1),b=random(1939,Math.floor(x),Math.floor(z),2);
    const dx=k==="woodland"?(a-.5)*4:0,dz=k==="woodland"?(b-.5)*4:0,h=3.8+a*1.8;
    const foliage=["4e6842","596e45","63754b"][Math.floor(b*3)];
    result.push(box(x+dx,1.25,z+dz,.7,2.5,.7,"6b5840"),box(x+dx,h*.62,z+dz,4.8+a,2.8,4.8+a,foliage,.12+b*.5),box(x+dx,h*.96,z+dz,3.3+a,1.9,3.3+a,foliage,.12+b*.5));
   }
  }
 });
 for(const r of s.terrain.filter(r=>!patches.includes(r))){
  const h=kind(r)==="wall"?1.4:4.5,x=r.x+r.width/2,z=r.z+r.depth/2;
  result.push(box(x,h/2,z,r.width,h,r.depth,"a4947d"));
  if(kind(r)!=="wall"){
   // Stepped roof silhouette, within the authored footprint. Cosmetic only.
   const longX=r.width>=r.depth;
   for(let i=0;i<4;i++){const f=1-i*.21;result.push(box(x,h+.24+i*.42,z,longX?r.width:r.width*f,.48,longX?r.depth*f:r.depth, i%2?"756757":"82715e"));}
  }else result.push(box(x,h+.08,z,r.width,.16,r.depth,"918575"));
 }
 return result;
}
export function contactShadowInstances(s,view){
 if(!view||view.scale<2.2)return [];
 const rows=[];
 for(const a of s.actors){
  if(!a.alive||a.vehicleId||a.side!==s.perspective)continue;
  const p=view.project(a.x,a.z);if(p.x<-20||p.y<-20||p.x>view.width+20||p.y>view.height+20)continue;
  const y=view.elevation?.height(a.x,a.z)??0;
  // Grounded stylized contact mark, not a physical cast shadow.
  rows.push(box(a.x+.12,y+.025,a.z+.10,.72,.025,.58,"58604b",.2));
 }
 return rows;
}
export function vehicleInstances(s,view){
 if(!view?.oblique||view.scale<2.2)return [];
 const rows=[];
 for(const v of s.vehicles??[]){
  if(v.side!==s.perspective)continue;
  const p=view.project(v.x,v.z);if(p.x<-80||p.y<-80||p.x>view.width+80||p.y>view.height+80)continue;
  const c=Math.cos(v.heading),n=Math.sin(v.heading),base=view.elevation?.height(v.x,v.z)??0;
  const add=(x,y,z,w,h,d,color)=>rows.push(box(v.x+x*c+z*n,base+y,v.z-x*n+z*c,w,h,d,color,v.heading));
  const w=v.width,l=v.length,h=v.height;
  add(0,h*.25,0,w*.9,h*.22,l*.96,"4f5143");
  add(0,h*.51,l*.26,w*.9,h*.3,l*.37,"6b765c");
  add(0,h*.77,l*.17,w*.85,h*.24,l*.27,"596b55");
  add(0,h*.78,l*.31,w*.70,h*.17,.12,"879991");
  add(0,h*.48,-l*.22,w*.86,h*.3,l*.48,"7c8064");
  if(v.type==="truck")add(0,h*.82,-l*.22,w*.93,h*.34,l*.48,v.condition<.5?"777965":"8d9075");
  for(const side of [-1,1])for(const end of [-1,1])add(side*w*.46,h*.21,end*l*.31,w*.23,h*.4,h*.4,"3d4037");
 }
 return rows;
}
export function actorInstances(s,poses=new Map(),view=null,elevation=view?.elevation??null){
 const result=[],squads=new Map(s.squads.map(q=>[q.id,q]));
 for(const a of s.actors){
  if(a.side!==s.perspective||a.alive===false||a.vehicleId)continue;
  if(view){const p=view.project(a.x,a.z);if(view.scale<2.2||p.x<-30||p.x>view.width+30||p.y<-40||p.y>view.height+40)continue;}
  const q=squads.get(a.squadId),h=q?.heading??0,c=Math.cos(h),n=Math.sin(h);
  const local=(x,y,z,w,ht,d,color)=>result.push(box(a.x+x*c+z*n,y+(elevation?.height(a.x,a.z)??0),a.z-x*n+z*c,w,ht,d,color,h));
  for(const p of miniatureParts(poses.get(a.id),q?.leaderId===a.id))local(p.x,p.y,p.z,p.w,p.h,p.d,p.color);
 }
 return result;
}
// Shared camera's affine projection expressed in shader clip coordinates.
export function clipBasis(view){
 const p=view.projectAbsolute??view.project,o=p(0,0,0),a=p(1,0,0),b=p(0,0,1),c=p(0,1,0);
 return {origin:[2*o.x/view.width-1,1-2*o.y/view.height],
  x:[2*(a.x-o.x)/view.width,-2*(a.y-o.y)/view.height],
  y:[2*(b.x-o.x)/view.width,-2*(b.y-o.y)/view.height],
  z:[2*(c.x-o.x)/view.width,-2*(c.y-o.y)/view.height]};
}
