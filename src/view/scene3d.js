import {miniatureParts} from "./miniatures.js";
// Presentation-only metric boxes. Input is a redacted player snapshot.
// x,y,z denote world coordinates; y is height.
const rgb=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);
const box=(x,y,z,w,h,d,color,heading=0)=>[x,y,z,w,h,d,...rgb(color),heading];
export function staticInstances(s){
 const result=[box(s.width/2,-.16,s.depth/2,s.width,.3,s.depth,"9ea581")];
 const colors={field:"b4ae79",woodland:"687d53",orchard:"81915e",road:"c6b99a",water:"78979a",open:"9ea581"};
 const kind=r=>r.kind??(r.id==="pond"?"water":"structure");
 const patches=s.terrain.filter(r=>Object.hasOwn(colors,kind(r))).sort((a,b)=>Number(kind(a)==="road")-Number(kind(b)==="road"));
 patches.forEach((r,i)=>{
  const k=kind(r);result.push(box(r.x+r.width/2,.01+i*.003,r.z+r.depth/2,r.width,.015,r.depth,colors[k]));
  if(k==="woodland"||k==="orchard"){
   const spacing=k==="woodland"?14:20;
   for(let x=r.x+spacing/2;x<r.x+r.width;x+=spacing)for(let z=r.z+spacing/2;z<r.z+r.depth;z+=spacing){
    result.push(box(x,1.2,z,.65,2.4,.65,"6b5840"),box(x,3.5,z,5.2,3.8,5.2,"4e6842"));
   }
  }
 });
 for(const r of s.terrain.filter(r=>!patches.includes(r))){
  const h=kind(r)==="wall"?1.4:4.5,x=r.x+r.width/2,z=r.z+r.depth/2;
  result.push(box(x,h/2,z,r.width,h,r.depth,"a4947d"));
  if(kind(r)!=="wall")result.push(box(x,h+.25,z,r.width+.6,.5,r.depth+.6,"786b59"));
 }
 return result;
}
export function actorInstances(s,poses=new Map(),view=null){
 const result=[],squads=new Map(s.squads.map(q=>[q.id,q]));
 for(const a of s.actors){
  if(a.side!==s.perspective||a.alive===false)continue;
  if(view){const p=view.project(a.x,a.z);if(view.scale<2.2||p.x<-30||p.x>view.width+30||p.y<-40||p.y>view.height+40)continue;}
  const q=squads.get(a.squadId),h=q?.heading??0,c=Math.cos(h),n=Math.sin(h);
  const local=(x,y,z,w,ht,d,color)=>result.push(box(a.x+x*c+z*n,y,a.z-x*n+z*c,w,ht,d,color,h));
  for(const p of miniatureParts(poses.get(a.id),q?.leaderId===a.id))local(p.x,p.y,p.z,p.w,p.h,p.d,p.color);
 }
 return result;
}
// Shared camera's affine projection expressed in shader clip coordinates.
export function clipBasis(view){
 const o=view.project(0,0,0),a=view.project(1,0,0),b=view.project(0,0,1),c=view.project(0,1,0);
 return {origin:[2*o.x/view.width-1,1-2*o.y/view.height],
  x:[2*(a.x-o.x)/view.width,-2*(a.y-o.y)/view.height],
  y:[2*(b.x-o.x)/view.width,-2*(b.y-o.y)/view.height],
  z:[2*(c.x-o.x)/view.width,-2*(c.y-o.y)/view.height]};
}
