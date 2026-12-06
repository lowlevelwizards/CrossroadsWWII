// The camera changes presentation only. Shared marker generation and hit tests.
export function detailLevel(view){return view.oblique&&view.scale>=2.2?"individual":view.scale>=.85?"squad":"formation";}
export function formationMarkers(s,view,selected=null){
 const level=detailLevel(view);
 const vehicleMarkers=(s.vehicles??[]).map(v=>{const p=view.project(v.x,v.z);return {id:v.id,ids:[],label:v.type==="truck"?"Truck":"Utility",x:p.x,y:p.y,active:v.passengerCount,selected:v.id===selected,pressure:0,vehicle:true};});
 if(level==="individual")return vehicleMarkers;
 const squads=s.squads.filter(q=>q.active>0&&!q.vehicleId),byId=new Map(squads.map(q=>[q.id,q]));
 const used=new Set(),markers=[];
 function add(q,ids,label){const p=view.project(q.x,q.z);markers.push({id:q.id,ids,label,x:p.x,y:p.y,active:q.active,selected:q.id===selected||ids.includes(selected),pressure:Math.max(0,...ids.map(id=>byId.get(id)?.suppression??0))});ids.forEach(id=>used.add(id));}
 if(level==="formation"){
  // Never hide widely separated subunits behind a misleading centroid.
  const groups=(s.formations??[]).filter(g=>g.level==="platoon").sort((a,b)=>a.id.localeCompare(b.id));
  for(const g of groups){
   const ids=g.squadIds.filter(id=>byId.has(id));if(ids.length<2||ids.some(id=>used.has(id)))continue;
   const p=view.project(g.x,g.z);
   if(ids.every(id=>{const q=byId.get(id),v=view.project(q.x,q.z);return Math.hypot(v.x-p.x,v.y-p.y)<=27;}))add(g,ids,g.label.replace(" platoon"," PLT"));
  }
 }
 for(const q of squads)if(!used.has(q.id))add(q,[q.id],q.id.replace(/^blue-/,"S"));
 const selectedGroup=s.formations?.find(g=>g.id===selected);
 if(selectedGroup)for(const m of markers)if(m.ids.some(id=>selectedGroup.squadIds.includes(id)))m.selected=true;
 return [...markers,...vehicleMarkers];
}
export function markerHit(markers,x,y){
 let best=null,d=Infinity;
 for(const m of markers){const q=Math.hypot(m.x-x,m.y-y);if(q<=16&&q<d){d=q;best=m;}}
 return best?.id??null;
}
export function contactMarkers(contacts,view){
 if(detailLevel(view)==="individual")return contacts.map(c=>({...view.project(c.x,c.z),visible:c.visible,count:1}));
 const cells=new Map();
 for(const c of contacts){const p=view.project(c.x,c.z),key=Math.floor(p.x/18)+"/"+Math.floor(p.y/18)+"/"+Number(c.visible);let a=cells.get(key);if(!a){a={x:0,y:0,visible:c.visible,count:0};cells.set(key,a);}a.x+=p.x;a.y+=p.y;a.count++;}
 return [...cells.values()].map(c=>({...c,x:c.x/c.count,y:c.y/c.count}));
}
