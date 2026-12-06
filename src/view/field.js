import {formationMarkers,contactMarkers,detailLevel} from "./readability.js";
import {surfaceTriangles} from "./surface.js";
// Diagnostic orthographic software projection. No physics or movement ownership.
// All coordinates are meters except minimum screen-space icon sizes.
function path(ctx,points){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));}
function poly(ctx,points,color){path(ctx,points);ctx.closePath();ctx.fillStyle=color;ctx.fill();}
function line(ctx,points,color,width=1){path(ctx,points);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
const surfaceCache=new WeakMap();
function surfaceFor(e,terrain){let value=surfaceCache.get(e);if(!value){value=[...surfaceTriangles(e,terrain)];surfaceCache.set(e,value);}return value;}
const team=a=>a.side==="blue"?"#365d7b":"#99584a";
export function drawField(ctx,view,s,selected,overlayOnly=false){
 const selectedIds=new Set(s.formations?.find(g=>g.id===selected)?.squadIds??[selected]);
 const p=(x,z,h)=>view.project(x,z,h),quad=(x,z,w,d,h=0)=>[p(x,z,h),p(x+w,z,h),p(x+w,z+d,h),p(x,z+d,h)];
 ctx.clearRect(0,0,view.width,view.height);
 if(!overlayOnly)poly(ctx,quad(0,0,s.width,s.depth),"#9ea581");
 const kind=r=>r.kind??(r.id==="pond"?"water":"structure");
 const colors={field:"#b4ae79",woodland:"#687d53",orchard:"#81915e",road:"#c6b99a",open:"#9ea581",water:"#78979a",wall:"#777563",structure:"#aa9274"};
 const patches=s.terrain.filter(r=>["open","field","woodland","orchard","road","water"].includes(kind(r))).sort((a,b)=>Number(kind(a)==="road")-Number(kind(b)==="road"));
 if(!overlayOnly&&view.elevation){
  for(const t of surfaceFor(view.elevation,s.terrain)){
   if(!view.oblique&&!t.vertices.some(v=>v[1]>0))continue;
   const vertices=t.vertices.map(v=>p(v[0],v[2]));
   if(vertices.every(v=>v.x<0)||vertices.every(v=>v.y<0)||vertices.every(v=>v.x>view.width)||vertices.every(v=>v.y>view.height))continue;
   const color="rgb("+t.color.map(c=>Math.round(Math.min(1,c*t.shade)*255)).join(",")+")";poly(ctx,vertices,color);
  }
 }
 if(!overlayOnly)for(const r of patches){
  if(!view.elevation||!view.oblique)poly(ctx,quad(r.x,r.z,r.width,r.depth),colors[kind(r)]);
  if(kind(r)==="woodland"||kind(r)==="orchard"){
   const spacing=kind(r)==="woodland"?14:20;
   for(let x=r.x+spacing/2;x<r.x+r.width;x+=spacing)for(let z=r.z+spacing/2;z<r.z+r.depth;z+=spacing){
    const c=p(x,z);ctx.fillStyle="#465e40";ctx.beginPath();ctx.arc(c.x,c.y,Math.max(1,Math.min(5,view.scale*3)),0,Math.PI*2);ctx.fill();
   }
  }
 }
 if(!overlayOnly)for(let i=100;i<s.width;i+=100)line(ctx,[p(i,0),p(i,s.depth)],"#7c896d",.65);
 if(!overlayOnly)for(let i=100;i<s.depth;i+=100)line(ctx,[p(0,i),p(s.width,i)],"#7c896d",.65);
 for(const q of [...s.squads,...(s.vehicles??[])]){
  if(!q.target)continue;
  const color=q.status==="blocked"?"#af4937":selectedIds.has(q.id)?"#fff":"#687b7b";
  line(ctx,[p(q.x,q.z),...q.route.map(r=>p(r.x,r.z))],color,selectedIds.has(q.id)?2:1);
  const t=p(q.target.x,q.target.z);ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.strokeRect(t.x-5,t.y-5,10,10);
 }
 for(const z of s.battle?.zones??[]){
  const c=p(z.x,z.z),rim=Array.from({length:33},(_,i)=>p(z.x+Math.cos(i*Math.PI/16)*z.radius,z.z+Math.sin(i*Math.PI/16)*z.radius));
  const color=z.contested?"#e4be6c":z.owner==="blue"?"#365d7b":z.owner==="red"?"#99584a":"#eae4c9";
  ctx.save();ctx.globalAlpha=.16;poly(ctx,rim,color);ctx.restore();line(ctx,rim,color,2);
  ctx.font="bold 12px system-ui";ctx.textAlign="center";ctx.fillStyle="#26342a";ctx.fillText(z.label,c.x,c.y-5);
  if(z.claimant){ctx.fillStyle=color;ctx.fillRect(c.x-18,c.y+3,36*z.progress/6,3);}
 }
 for(const d of s.depots??[]){
  const c=p(d.x,d.z),rim=Array.from({length:33},(_,i)=>p(d.x+Math.cos(i*Math.PI/16)*d.radius,d.z+Math.sin(i*Math.PI/16)*d.radius));
  ctx.save();ctx.globalAlpha=.16;poly(ctx,rim,"#658a80");ctx.restore();ctx.save();ctx.setLineDash([5,3]);line(ctx,rim,"#38645e",1.5);ctx.restore();
  ctx.fillStyle="#294c45";ctx.font="bold 11px system-ui";ctx.textAlign="center";ctx.fillText(d.id==="blue-base"?"BASE":"DEPOT",c.x,c.y-16);
 }
 const objects=[];
 if(!overlayOnly)for(const r of s.terrain){
  if(patches.includes(r))continue;
  const h=view.oblique?5:0;
  const floor=quad(r.x,r.z,r.width,r.depth),top=quad(r.x,r.z,r.width,r.depth,h);
  if(!h){poly(ctx,floor,colors[kind(r)]??"#777563");continue;}
  // Approximate depth ordering for a deliberately simple software renderer.
  objects.push({depth:Math.max(...floor.map(v=>v.y)),paint(){
   poly(ctx,[floor[1],floor[2],top[2],top[1]],"#7d7360");
   poly(ctx,[floor[2],floor[3],top[3],top[2]],"#91816d");
   poly(ctx,top,"#aa9274");line(ctx,[top[0],top[1],top[2],top[3],top[0]],"#756a58",1);
  }});
 }
 const close=detailLevel(view)==="individual";
 const headings=new Map(s.squads.map(q=>[q.id,q.heading]));
 if(close)for(const a of s.actors){
  if(a.vehicleId)continue;
  const foot=p(a.x,a.z);if(foot.x < -30||foot.y < -40||foot.x>view.width+30||foot.y>view.height+40)continue;
  objects.push({depth:foot.y,paint(){
   const chosen=selectedIds.has(a.squadId);
   if(a.alive===false){ctx.strokeStyle="#565e50";ctx.lineWidth=1.3;line(ctx,[{x:foot.x-3,y:foot.y-3},{x:foot.x+3,y:foot.y+3}],"#565e50",1.3);line(ctx,[{x:foot.x-3,y:foot.y+3},{x:foot.x+3,y:foot.y-3}],"#565e50",1.3);return;}
   if(overlayOnly&&close){if(chosen){ctx.strokeStyle="#fff";ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(foot.x,foot.y,4,2,0,0,Math.PI*2);ctx.stroke();}return;}
   if(!close){
    ctx.beginPath();ctx.arc(foot.x,foot.y,chosen?2.8:2.1,0,Math.PI*2);ctx.fillStyle=team(a);ctx.fill();
    if(chosen){ctx.strokeStyle="#fff";ctx.lineWidth=1;ctx.stroke();}
    return;
   }
   const scale=view.scale,bodyW=Math.max(3,scale*.65),headW=Math.max(3,scale*.5);
   ctx.fillStyle="#27342b44";ctx.beginPath();ctx.ellipse(foot.x+1,foot.y+1,bodyW*.8,bodyW*.33,0,0,Math.PI*2);ctx.fill();
   if(chosen){ctx.strokeStyle="#fff";ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(foot.x,foot.y,bodyW,bodyW*.48,0,0,Math.PI*2);ctx.stroke();}
   const chest=p(a.x,a.z,1.02),head=p(a.x,a.z,1.65);
   // Chunky stylized body/helmet; exact physical footprint stays simulation-owned.
   ctx.fillStyle="#4a4e3c";ctx.fillRect(foot.x-bodyW*.36,chest.y,bodyW*.72,Math.max(2,foot.y-chest.y));
   ctx.fillStyle=a.side==="blue"?"#65765a":"#81735e";ctx.fillRect(chest.x-bodyW/2,chest.y-bodyW*.65,bodyW,bodyW*.85);
   ctx.fillStyle=team(a);ctx.fillRect(chest.x-bodyW/2,chest.y-bodyW*.5,bodyW,.8);
   ctx.fillStyle="#424e3b";ctx.beginPath();ctx.arc(head.x,head.y,headW*.56,0,Math.PI*2);ctx.fill();
   const h=headings.get(a.squadId)??0;const front=p(a.x+Math.sin(h)*.95,a.z+Math.cos(h)*.95,1.05);
   line(ctx,[chest,front],"#30362d",Math.max(1,scale*.12));
  }});
 }
 for(const c of contactMarkers(s.contacts??[],view)){
  const a=c;
  if(a.x<0||a.y<0||a.x>view.width||a.y>view.height)continue;
  objects.push({depth:a.y,paint(){
   ctx.save();ctx.globalAlpha=c.visible?1:.45;ctx.strokeStyle="#a45243";ctx.fillStyle="#a45243";ctx.lineWidth=1.2;
   ctx.beginPath();ctx.arc(a.x,a.y,c.visible?3:4,0,Math.PI*2);
   if(c.visible)ctx.fill();else{ctx.setLineDash([2,2]);ctx.stroke();}
   if(c.count>1){ctx.font="10px system-ui";ctx.fillText(String(c.count),a.x+6,a.y-4);}
   ctx.restore();
  }});
 }
 objects.sort((a,b)=>a.depth-b.depth);for(const o of objects)o.paint();
 for(const m of formationMarkers(s,view,selected)){
  if(m.x<-25||m.y<-25||m.x>view.width+25||m.y>view.height+25)continue;
  ctx.save();ctx.translate(m.x,m.y);ctx.fillStyle="#365d7b";ctx.strokeStyle=m.selected?"#fff":"#223948";ctx.lineWidth=m.selected?2:1;
  if(close&&m.vehicle){ctx.fillStyle="#365d7b";ctx.font="bold 11px system-ui";ctx.textAlign="center";ctx.fillText(m.label,0,-Math.max(18,view.scale*2));if(m.selected){ctx.strokeStyle="#fff";ctx.strokeRect(-15,-8,30,16);}ctx.restore();continue;}
  ctx.fillRect(-13,-8,26,16);ctx.strokeRect(-13,-8,26,16);
  ctx.strokeStyle="#e3e9df";if(m.vehicle){ctx.strokeRect(-8,-4,16,8);ctx.fillStyle="#e3e9df";ctx.fillRect(-7,4,4,2);ctx.fillRect(3,4,4,2);}else{line(ctx,[{x:-9,y:-5},{x:9,y:5}],"#e3e9df",1);line(ctx,[{x:-9,y:5},{x:9,y:-5}],"#e3e9df",1);}
  ctx.textAlign="center";ctx.font="bold 10px system-ui";ctx.fillStyle="#26342a";ctx.fillText(m.label,0,-12);ctx.fillText(String(m.active),0,20);
  if(m.pressure>.3){ctx.fillStyle=m.pressure>.6?"#c17246":"#d6ba68";ctx.fillRect(-13,9,26*m.pressure,3);}
  ctx.restore();
 }
 if(close)for(const q of s.squads){
  if(q.vehicleId)continue;
  const a=p(q.x,q.z),b=p(q.x+Math.sin(q.heading)*9,q.z+Math.cos(q.heading)*9);
  if(a.x < -80||a.y < -80||a.x>view.width+80||a.y>view.height+80)continue;
  if(!close||selectedIds.has(q.id)){
   line(ctx,[a,b],team(q),1.3);ctx.font="11px system-ui";ctx.textAlign="center";ctx.fillStyle="#253429";ctx.fillText(q.id+(q.suppression>=.6?" · pinned":q.engaged?" · contact":""),a.x,a.y-11);
  }
 }
}
