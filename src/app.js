import {createClock} from "./core/clock.js";
import {ruralField,generatedField} from "./world/scenario.js";
import {createElevation} from "./world/elevation.js";
import {createWorld} from "./sim/world.js";
import {cameraProjection,panCenter} from "./view/camera.js";
import {createWebGLView} from "./view/webgl.js";
import {formationMarkers,markerHit,detailLevel} from "./view/readability.js";
import {drawField} from "./view/field.js";
const canvas=document.querySelector("#map"),ctx=canvas.getContext("2d"),stats=document.querySelector("#stats"),status=document.querySelector("#status"),squadPanel=document.querySelector("#squads");
const glCanvas=document.querySelector("#scene3d"),viewNote=document.querySelector("#view-note");
let glView=null,glUnavailable=false;
const clock=createClock(),battlePanel=document.querySelector("#battle");
let scenario=ruralField(),elevation=null,world=createWorld(scenario),selected=null,speed=1,paused=false,last=null,ended=false;
let center={x:500,z:500},zoom=1,mode="map",gesture=null;
const pause=document.querySelector("#pause"),speedButton=document.querySelector("#speed"),viewButton=document.querySelector("#view");
const groupPanel=document.querySelector("#formations");
function select(id){selected=id;for(const b of [...squadPanel.children,...groupPanel.children])b.setAttribute("aria-pressed",String(b.dataset.id===id));status.textContent="Selected. Choose a destination.";}
for(const g of world.snapshotFor("blue").formations){
 const b=document.createElement("button");b.textContent=g.label;b.dataset.id=g.id;b.setAttribute("aria-pressed","false");b.onclick=()=>select(g.id);groupPanel.append(b);
}
for(const s of world.snapshotFor("blue").squads.filter(s=>s.side==="blue")){
 const b=document.createElement("button");b.textContent="Squad "+s.id.split("-")[1];b.dataset.id=s.id;b.setAttribute("aria-pressed","false");b.onclick=()=>select(s.id);squadPanel.append(b);
}
pause.onclick=()=>{paused=!paused;pause.textContent=paused?"Resume":"Pause";};
speedButton.onclick=()=>{speed=speed===4?1:speed*2;speedButton.textContent=speed+"×";};
viewButton.onclick=()=>{mode=mode==="map"?"miniature":"map";viewButton.textContent=mode==="map"?"Miniature view":"Map view";viewButton.setAttribute("aria-pressed",String(mode==="miniature"));};
const clampZoom=v=>Math.max(1,Math.min(40,v));
document.querySelector("#zoom-in").onclick=()=>{zoom=clampZoom(zoom*1.6);};
document.querySelector("#zoom-out").onclick=()=>{zoom=clampZoom(zoom/1.6);if(zoom===1)center={x:500,z:500};};
document.querySelector("#focus").onclick=()=>{const s=world.snapshotFor("blue"),q=[...s.squads,...s.formations].find(q=>q.id===selected);if(q){center={x:q.x,z:q.z};zoom=q.level==="company"?5:q.level==="platoon"?9:20;}else{center={x:500,z:500};zoom=1;}};
function resetEncounter(){elevation=createElevation(scenario.width,scenario.depth,scenario.hills??[]);world=createWorld(scenario);glView?.reset();clock.reset();last=null;selected=null;paused=false;ended=false;speed=1;center={x:500,z:500};zoom=1;pause.textContent="Pause";speedButton.textContent="1×";for(const b of [...squadPanel.children,...groupPanel.children])b.setAttribute("aria-pressed","false");status.textContent="Reset. Select a formation.";document.querySelector("#field-name").textContent=scenario.id==="generated-district"?"Generated district · "+scenario.seed:"Rural encounter";}
document.querySelector("#reset").onclick=resetEncounter;
document.querySelector("#new-field").onclick=()=>{scenario=generatedField(scenario.seed+1);resetEncounter();};
document.querySelector("#regroup").onclick=()=>{
 const s=world.snapshotFor("blue"),g=s.formations.find(g=>g.id===selected),ids=g?.squadIds??(selected?[selected]:[]);
 for(const id of ids)world.command({type:"regroup",squadId:id});
};
function viewport(){
 const width=canvas.clientWidth,height=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
 if(!width||!height)return null;
 const w=Math.round(width*dpr),h=Math.round(height*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 return {dpr,projection:cameraProjection({width,height,worldWidth:1000,worldDepth:1000,center,zoom,mode,elevation})};
}
function issueAt(e){
 const v=viewport();if(!v)return;
 const r=canvas.getBoundingClientRect(),{x,z}=v.projection.ground(e.clientX-r.left-canvas.clientLeft,e.clientY-r.top-canvas.clientTop);
 if(x<0||x>1000||z<0||z>1000)return;
 const px=e.clientX-r.left-canvas.clientLeft,py=e.clientY-r.top-canvas.clientTop;
 const marker=markerHit(formationMarkers(world.snapshotFor("blue"),v.projection,selected),px,py);
 if(marker){select(marker);return;}
 const hit=detailLevel(v.projection)==="individual"?world.nearby(x,z,Math.max(2,8/v.projection.scale)).filter(a=>a.side==="blue").sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0]:null;
 if(hit){select(hit.squadId);return;}
 const g=world.snapshotFor("blue").formations.find(g=>g.id===selected);
 if(selected&&world.command(g?{type:"formation-move",formationId:selected,x,z}:{type:"move",squadId:selected,x,z}))status.textContent=selected+" · destination assigned";
}
canvas.onpointerdown=e=>{if(gesture||e.button!==0)return;gesture={id:e.pointerId,startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId);};
canvas.onpointermove=e=>{
 if(!gesture||gesture.id!==e.pointerId)return;
 if(!gesture.moved&&Math.hypot(e.clientX-gesture.startX,e.clientY-gesture.startY)<6)return;
 const v=viewport();if(!v)return;
 center=panCenter(center,v.projection,e.clientX-gesture.x,e.clientY-gesture.y,1000,1000);
 gesture.x=e.clientX;gesture.y=e.clientY;gesture.moved=true;
};
canvas.onpointerup=e=>{if(!gesture||gesture.id!==e.pointerId)return;const moved=gesture.moved;gesture=null;if(!moved)issueAt(e);};
canvas.onpointercancel=canvas.onlostpointercapture=()=>{gesture=null;};
canvas.addEventListener("wheel",e=>{e.preventDefault();zoom=clampZoom(zoom*(e.deltaY<0?1.2:1/1.2));if(zoom===1)center={x:500,z:500};},{passive:false});
function frame(t){
 const dt=last===null?0:(t-last)/1000;last=t;
 const timing=clock.advance(dt,paused||ended?0:speed,()=>world.step()),s=world.snapshotFor("blue"),v=viewport();
 if(v){
  let active3d=false;
  if(mode==="miniature"&&!glUnavailable){
   try{glView??=createWebGLView(glCanvas);active3d=Boolean(glView?.draw(v.projection,s,v.dpr));if(!glView)glUnavailable=true;}
   catch(error){console.warn("3D fallback",error);glUnavailable=true;}
  }
  glCanvas.hidden=!active3d;canvas.classList.toggle("overlay",active3d);
  const note=active3d?"3D · WebGL2":mode==="miniature"?"Miniature · software fallback":"Map";
  if(viewNote.textContent!==note)viewNote.textContent=note;
  ctx.setTransform(v.dpr,0,0,v.dpr,0,0);drawField(ctx,v.projection,s,selected,active3d);
 }
 const q=s.squads.find(q=>q.id===selected),g=s.formations.find(g=>g.id===selected);
 if(g&&!s.battle?.result){const c=g.order?.counts;const next=g.label+" · "+g.active+" active"+(c?" · "+c.arrived+" arrived / "+c.moving+" moving / "+c.blocked+" blocked / "+c.overridden+" overridden / "+c.incapacitated+" lost":" · choose destination");if(status.textContent!==next)status.textContent=next;}
 if(q&&!s.battle?.result){const next=q.id+" · "+q.status+" · "+q.mode+(q.status==="moving"?" / "+q.phase:"")+(q.reason?" ("+q.reason+")":"")+" · "+q.active+" active · morale "+Math.round(q.morale*100)+"% · pressure "+Math.round(q.suppression*100)+"% · cohesion "+Math.round(q.cohesion*100)+"% · fatigue "+Math.round(q.fatigue*100)+"%"+(q.recovering?" · recovering":"");if(status.textContent!==next)status.textContent=next;}
 if(s.battle){
  const b=s.battle,result=b.result;ended=Boolean(result);
  const label=result?(result.winner==="draw"?"Draw":result.winner==="blue"?"Victory":"Defeat")+" · "+(result.reason==="objective-score"?"Objective score":"Force exhausted"):
    "Blue "+b.scores.blue+" / "+b.scoreTarget+" · Red "+b.scores.red+" / "+b.scoreTarget;
  if(battlePanel.textContent!==label)battlePanel.textContent=label;
  battlePanel.dataset.result=result?.winner??"";
  if(result&&status.textContent!=="Encounter complete. Reset to play again.")status.textContent="Encounter complete. Reset to play again.";
 }
 stats.textContent=s.actors.filter(a=>a.alive).length+" active · "+s.contacts.filter(c=>c.visible).length+" contacts · "+s.seconds.toFixed(1)+" s · "+timing.dropped.toFixed(2)+" s dropped";
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
