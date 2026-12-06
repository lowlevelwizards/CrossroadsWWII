import {createClock} from "./core/clock.js";
import {ruralField,generatedField,transportField,logisticsField} from "./world/scenario.js";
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
const groupPanel=document.querySelector("#formations"),vehiclePanel=document.querySelector("#vehicles"),transportActions=document.querySelector("#transport-actions"),serviceActions=document.querySelector("#service-actions"),depotPanel=document.querySelector("#depots");
const allButtons=()=>[...squadPanel.children,...groupPanel.children,...vehiclePanel.children];
function select(id){transportFeedback="";selected=id;for(const b of allButtons())b.setAttribute("aria-pressed",String(b.dataset.id===id));status.textContent="Selected. Choose a destination.";}
function rebuildRoster(){
 groupPanel.replaceChildren();squadPanel.replaceChildren();vehiclePanel.replaceChildren();
 const roster=world.snapshotFor("blue");
 for(const g of roster.formations){
 const b=document.createElement("button");b.textContent=g.label;b.dataset.id=g.id;b.setAttribute("aria-pressed","false");b.onclick=()=>select(g.id);groupPanel.append(b);
}
for(const s of roster.squads.filter(s=>s.side==="blue")){
 const b=document.createElement("button");b.textContent="Squad "+s.id.split("-")[1];b.dataset.id=s.id;b.setAttribute("aria-pressed","false");b.onclick=()=>select(s.id);squadPanel.append(b);
}
for(const v of roster.vehicles){
 const b=document.createElement("button");b.textContent=v.label;b.dataset.id=v.id;b.setAttribute("aria-pressed","false");b.onclick=()=>select(v.id);vehiclePanel.append(b);
 }
 vehiclePanel.hidden=roster.vehicles.length===0;transportActions.hidden=vehiclePanel.hidden;
 groupPanel.hidden=roster.formations.length===0;
 serviceActions.hidden=!roster.depots.length;depotPanel.hidden=serviceActions.hidden;
 document.querySelector("#scenario-guide").textContent=vehiclePanel.hidden?"Occupy and hold marked objectives. First side to 90 points wins.":"Select infantry to board or disembark. Select a vehicle to move it.";
 document.querySelector("#transport-lab").textContent=vehiclePanel.hidden?"Transport lab":"Return to battle";
 document.querySelector("#logistics-lab").hidden=scenario.id==="logistics-field";
 if(scenario.id==="logistics-field")document.querySelector("#scenario-guide").textContent="Select a vehicle, move to a friendly depot and use Service. Depot stock is finite.";
}
rebuildRoster();
pause.onclick=()=>{paused=!paused;pause.textContent=paused?"Resume":"Pause";};
speedButton.onclick=()=>{speed=speed===4?1:speed*2;speedButton.textContent=speed+"×";};
viewButton.onclick=()=>{mode=mode==="map"?"miniature":"map";viewButton.textContent=mode==="map"?"Miniature view":"Map view";viewButton.setAttribute("aria-pressed",String(mode==="miniature"));};
const clampZoom=v=>Math.max(1,Math.min(40,v));
document.querySelector("#zoom-in").onclick=()=>{zoom=clampZoom(zoom*1.6);};
document.querySelector("#zoom-out").onclick=()=>{zoom=clampZoom(zoom/1.6);if(zoom===1)center={x:500,z:500};};
document.querySelector("#focus").onclick=()=>{const s=world.snapshotFor("blue"),q=[...s.squads,...s.formations,...s.vehicles].find(q=>q.id===selected);if(q){center={x:q.x,z:q.z};zoom=q.level==="company"?5:q.level==="platoon"?9:20;}else{center={x:500,z:500};zoom=1;}};
function resetEncounter(){transportPending=null;transportFeedback="";elevation=createElevation(scenario.width,scenario.depth,scenario.hills??[]);world=createWorld(scenario);glView?.reset();clock.reset();rebuildRoster();last=null;selected=null;paused=false;ended=false;speed=1;center={x:500,z:500};zoom=1;pause.textContent="Pause";speedButton.textContent="1×";for(const b of allButtons())b.setAttribute("aria-pressed","false");status.textContent="Reset. Select a formation.";document.querySelector("#field-name").textContent=scenario.id==="generated-district"?"Generated district · "+scenario.seed:scenario.id==="transport-field"?"Transport lab":scenario.id==="logistics-field"?"Logistics lab":"Rural encounter";}
document.querySelector("#reset").onclick=resetEncounter;
document.querySelector("#transport-lab").onclick=()=>{scenario=scenario.vehicles?.length?ruralField():transportField();resetEncounter();};
document.querySelector("#logistics-lab").onclick=()=>{scenario=logisticsField();resetEncounter();};
document.querySelector("#new-field").onclick=()=>{scenario=generatedField(scenario.seed+1);resetEncounter();};
document.querySelector("#regroup").onclick=()=>{
 const s=world.snapshotFor("blue"),g=s.formations.find(g=>g.id===selected),ids=g?.squadIds??(selected?[selected]:[]);
 for(const id of ids)world.command({type:"regroup",squadId:id});
};
document.querySelector("#board").onclick=()=>{
 const s=world.snapshotFor("blue"),q=s.squads.find(q=>q.id===selected);if(!q||q.vehicleId){transportFeedback="Select a squad on foot first.";status.textContent=transportFeedback;return;}
 const v=s.vehicles.filter(v=>v.seats-v.passengerCount>=q.active&&v.status!=="moving").sort((a,b)=>Math.hypot(a.x-q.x,a.z-q.z)-Math.hypot(b.x-q.x,b.z-q.z))[0];
 if(!v){transportFeedback="No available transport.";status.textContent=transportFeedback;return;}
 world.command({type:"board",vehicleId:v.id,squadId:q.id});transportPending={squadId:q.id,vehicleId:v.id,type:"board",tick:s.tick};
};
document.querySelector("#disembark").onclick=()=>{
 const s=world.snapshotFor("blue"),q=s.squads.find(q=>q.id===selected);
 if(!q?.vehicleId){transportFeedback="Select an embarked squad first.";status.textContent=transportFeedback;return;}
 world.command({type:"disembark",vehicleId:q.vehicleId,squadId:q.id});transportPending={squadId:q.id,vehicleId:q.vehicleId,type:"disembark",tick:s.tick};
};
function depotAction(type){
 const s=world.snapshotFor("blue"),v=s.vehicles.find(v=>v.id===selected);
 if(!v)return;
 const d=s.depots.filter(d=>Math.hypot(v.x-d.x,v.z-d.z)<=d.radius).sort((a,b)=>Math.hypot(v.x-a.x,v.z-a.z)-Math.hypot(v.x-b.x,v.z-b.z))[0];
 if(!d){transportFeedback="Outside service area";return;}
 if(world.command({type,vehicleId:v.id,depotId:d.id}))transportPending={vehicleId:v.id,type,depotId:d.id,tick:s.tick};
}
document.querySelector("#service").onclick=()=>depotAction("service");
document.querySelector("#load-supplies").onclick=()=>depotAction("load-supplies");
document.querySelector("#unload-supplies").onclick=()=>depotAction("unload-supplies");
let transportPending=null,transportFeedback="";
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
 const snapshot=world.snapshotFor("blue");
 const marker=markerHit(formationMarkers(snapshot,v.projection,selected),px,py);
 if(marker){select(marker);return;}
 const hit=detailLevel(v.projection)==="individual"?world.nearby(x,z,Math.max(2,8/v.projection.scale)).filter(a=>a.side==="blue").sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0]:null;
 if(hit){select(hit.squadId);return;}
 const g=snapshot.formations.find(g=>g.id===selected),vehicle=snapshot.vehicles.find(v=>v.id===selected);
 if(selected&&world.command(vehicle?{type:"vehicle-move",vehicleId:selected,x,z}:g?{type:"formation-move",formationId:selected,x,z}:{type:"move",squadId:selected,x,z}))status.textContent=selected+" · destination assigned";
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
 const q=s.squads.find(q=>q.id===selected),g=s.formations.find(g=>g.id===selected),vehicle=s.vehicles.find(v=>v.id===selected);
 if(transportPending&&s.tick>transportPending.tick){
  const event=world.history().findLast(e=>e.type===transportPending.type&&e.squadId===transportPending.squadId&&e.depotId===transportPending.depotId&&e.vehicleId===transportPending.vehicleId&&e.tick>transportPending.tick);
  if(event){transportFeedback=event.accepted?(event.type==="board"?"Boarded":event.type==="service"?"Serviced":event.type==="load-supplies"?"Cargo loaded":event.type==="unload-supplies"?"Cargo unloaded":"Disembarked"):(event.type==="service"?"Service: ":"Transport: ")+event.reason;transportPending=null;}
 }
 if(!transportActions.hidden){document.querySelector("#board").disabled=!q||!!q.vehicleId||!!transportPending;document.querySelector("#disembark").disabled=!q?.vehicleId||!!transportPending;}
 if(!serviceActions.hidden){
  const busy=!vehicle||vehicle.status==="moving"||!!transportPending;
  document.querySelector("#service").disabled=busy;
  document.querySelector("#load-supplies").disabled=busy||vehicle.cargo.energy+vehicle.cargo.parts>=vehicle.cargoCapacity-1e-9;
  document.querySelector("#unload-supplies").disabled=busy||vehicle.cargo.energy+vehicle.cargo.parts<=1e-9;
  const summary=s.depots.map(d=>(d.id==="blue-base"?"Base":"Forward depot")+" · energy "+Math.round(d.energy*100)+" · parts "+Math.round(d.parts*100)).join(" | ");
  if(depotPanel.textContent!==summary)depotPanel.textContent=summary;
 }
 if(vehicle){const next=vehicle.label+" · "+vehicle.status+" · "+vehicle.passengerCount+"/"+vehicle.seats+" passengers · "+vehicle.crew.filter(c=>c.available).length+"/"+vehicle.crew.length+" crew"+(s.depots.length?" · energy "+Math.round(vehicle.energy*100)+"% · condition "+Math.round(vehicle.condition*100)+"% · cargo "+Math.round((vehicle.cargo.energy+vehicle.cargo.parts)*100)+"/"+Math.round(vehicle.cargoCapacity*100):"")+(vehicle.reason?" · "+vehicle.reason:"")+(transportFeedback?" · "+transportFeedback:"");if(status.textContent!==next)status.textContent=next;}

 if(g&&!s.battle?.result){const c=g.order?.counts;const next=g.label+" · "+g.active+" active"+(c?" · "+c.arrived+" arrived / "+c.moving+" moving / "+c.blocked+" blocked / "+c.overridden+" overridden / "+c.incapacitated+" lost":" · choose destination");if(status.textContent!==next)status.textContent=next;}
 if(q&&!s.battle?.result){const next=q.id+" · "+q.status+" · "+q.mode+(q.status==="moving"?" / "+q.phase:"")+(q.reason?" ("+q.reason+")":"")+" · "+q.active+" active · morale "+Math.round(q.morale*100)+"% · pressure "+Math.round(q.suppression*100)+"% · cohesion "+Math.round(q.cohesion*100)+"% · fatigue "+Math.round(q.fatigue*100)+"%"+(q.recovering?" · recovering":"")+(q.vehicleId?" · aboard "+q.vehicleId:"")+(transportFeedback?" · "+transportFeedback:"");if(status.textContent!==next)status.textContent=next;}
 if(s.battle){
  const b=s.battle,result=b.result;ended=Boolean(result);
  const label=result?(result.winner==="draw"?"Draw":result.winner==="blue"?"Victory":"Defeat")+" · "+(result.reason==="objective-score"?"Objective score":"Force exhausted"):
    "Blue "+b.scores.blue+" / "+b.scoreTarget+" · Red "+b.scores.red+" / "+b.scoreTarget;
  if(battlePanel.textContent!==label)battlePanel.textContent=label;
  battlePanel.dataset.result=result?.winner??"";
  if(result&&status.textContent!=="Encounter complete. Reset to play again.")status.textContent="Encounter complete. Reset to play again.";
 }
 if(!s.battle){const label=s.depots.length?"Logistics lab · finite supplies":"Transport lab · no combat";if(battlePanel.textContent!==label)battlePanel.textContent=label;battlePanel.dataset.result="";}
 stats.textContent=s.actors.filter(a=>a.alive).length+" active · "+s.contacts.filter(c=>c.visible).length+" contacts · "+s.seconds.toFixed(1)+" s · "+timing.dropped.toFixed(2)+" s dropped";
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
