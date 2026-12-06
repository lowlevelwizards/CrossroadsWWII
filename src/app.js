import {createClock} from "./core/clock.js";
import {movementField} from "./world/scenario.js";
import {createWorld} from "./sim/world.js";
const canvas=document.querySelector("#map"),ctx=canvas.getContext("2d"),stats=document.querySelector("#stats"),status=document.querySelector("#status"),squadPanel=document.querySelector("#squads");
const clock=createClock();
let world=createWorld(movementField()),selected=null,speed=1,paused=false,last=null;
const pause=document.querySelector("#pause"),speedButton=document.querySelector("#speed");
function select(id){selected=id;for(const b of squadPanel.children)b.setAttribute("aria-pressed",String(b.dataset.id===id));status.textContent=id+" selected. Choose a destination.";}
for(const s of world.snapshot().squads.filter(s=>s.side==="blue")){
  const b=document.createElement("button");b.textContent="Squad "+s.id.split("-")[1];b.dataset.id=s.id;b.setAttribute("aria-pressed","false");b.onclick=()=>select(s.id);squadPanel.append(b);
}
pause.onclick=()=>{paused=!paused;pause.textContent=paused?"Resume":"Pause";};
speedButton.onclick=()=>{speed=speed===4?1:speed*2;speedButton.textContent=speed+"×";};
document.querySelector("#reset").onclick=()=>{world=createWorld(movementField());clock.reset();last=null;selected=null;paused=false;speed=1;pause.textContent="Pause";speedButton.textContent="1×";for(const b of squadPanel.children)b.setAttribute("aria-pressed","false");status.textContent="Reset. Select a squad.";};
function viewport(){const r=canvas.getBoundingClientRect(),size=Math.min(r.width,r.height),dpr=Math.min(devicePixelRatio||1,2);const w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}return {r,size,dpr,offsetX:(r.width-size)/2,offsetZ:(r.height-size)/2};}
canvas.onclick=e=>{
  const {r,size,offsetX,offsetZ}=viewport(),x=(e.clientX-r.left-offsetX)/size*1000,z=(e.clientY-r.top-offsetZ)/size*1000;
  if(x<0||x>1000||z<0||z>1000)return;
  const hit=world.nearby(x,z,Math.max(10,12/size*1000)).filter(a=>a.side==="blue").sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];
  if(hit){select(hit.squadId);return;}
  if(selected&&world.command({type:"move",squadId:selected,x,z}))status.textContent=selected+" · destination assigned";
};
function draw(s){
  const {size,dpr,offsetX,offsetZ}=viewport(),scale=size*dpr/1000;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.setTransform(scale,0,0,scale,offsetX*dpr,offsetZ*dpr);
  ctx.fillStyle="#a1a484";ctx.fillRect(0,0,1000,1000);
  ctx.strokeStyle="#83896f";ctx.lineWidth=1;
  for(let i=100;i<1000;i+=100){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,1000);ctx.moveTo(0,i);ctx.lineTo(1000,i);ctx.stroke();}
  for(const r of s.terrain){ctx.fillStyle="#6c715c";ctx.fillRect(r.x,r.z,r.width,r.depth);ctx.strokeStyle="#414d3f";ctx.strokeRect(r.x,r.z,r.width,r.depth);}
  for(const q of s.squads){if(q.target){ctx.strokeStyle=q.status==="blocked"?"#a24f35":q.id===selected?"#fff":"#576d7a";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(q.x,q.z);for(const p of q.route)ctx.lineTo(p.x,p.z);ctx.stroke();ctx.strokeRect(q.target.x-5,q.target.z-5,10,10);}}
  for(const a of s.actors){ctx.fillStyle=a.side==="blue"?"#375f81":"#98574c";ctx.beginPath();ctx.arc(a.x,a.z,3.5,0,Math.PI*2);ctx.fill();if(a.squadId===selected){ctx.strokeStyle="#fff";ctx.lineWidth=1.4;ctx.stroke();}}
  for(const q of s.squads){ctx.fillStyle=q.side==="blue"?"#263e54":"#643a35";ctx.font="13px system-ui";ctx.fillText(q.id,q.x+10,q.z-8);ctx.strokeStyle=q.side==="blue"?"#263e54":"#643a35";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(q.x,q.z);ctx.lineTo(q.x+Math.sin(q.heading)*10,q.z+Math.cos(q.heading)*10);ctx.stroke();}
}
function frame(t){
  const dt=last===null?0:(t-last)/1000;last=t;
  const timing=clock.advance(dt,paused?0:speed,()=>world.step()),s=world.snapshot();
  draw(s);const q=s.squads.find(q=>q.id===selected);if(q&&q.status!=="idle")status.textContent=q.id+" · "+q.status+" · "+q.mode+(q.status==="moving"?" / "+q.phase:"")+(q.reason?" ("+q.reason+")":"");stats.textContent=s.actors.length+" soldiers · "+s.seconds.toFixed(1)+" s · "+timing.dropped.toFixed(2)+" s dropped";
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
