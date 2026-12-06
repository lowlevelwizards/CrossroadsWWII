// Authored formation tree and delegated game movement orders. No position authority.
const levels={company:2,platoon:1};
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function createCommandHierarchy(definitions,squads){
 if(!Array.isArray(definitions))throw Error("Invalid formations");
 const groups=new Map(),parent=new Map();
 for(const d of definitions){
  if(!d||typeof d.id!=="string"||!d.id||groups.has(d.id)||squads.has(d.id)||!Object.hasOwn(levels,d.level)||!["blue","red"].includes(d.side)||typeof d.label!=="string"||!Array.isArray(d.children)||!d.children.length)throw Error("Invalid formation");
  groups.set(d.id,{id:d.id,label:d.label,level:d.level,side:d.side,children:[...d.children],order:null});
 }
 for(const g of groups.values())for(const id of g.children){
  const child=groups.get(id)??squads.get(id);
  if(!child||child.side!==g.side||parent.has(id)||(g.level==="company"?child.level!=="platoon":!squads.has(id)))throw Error("Invalid formation membership");
  parent.set(id,g.id);
 }
 function leaves(id){const g=groups.get(id);return g?g.children.flatMap(leaves):squads.has(id)?[id]:[];}
 function delegate(id,x,z,width,depth,tick){
  const g=groups.get(id);if(!g)return [];
  const active=leaves(id).map(k=>squads.get(k)).filter(s=>!["incapacitated","embarked"].includes(s.status));
  if(!active.length)return [];
  // Deterministic display-scale spacing across the destination, not a physical route.
  const orders=active.map((s,i)=>({type:"move",squadId:s.id,x:clamp(x,0,width),z:clamp(z+(i-(active.length-1)/2)*8,0,depth),source:"formation",formationId:id}));
  g.order={tick,x,z,children:orders.map(c=>c.squadId)};
  return orders;
 }
 function snapshot(){
  return [...groups.values()].map(g=>{
   const members=leaves(g.id).map(id=>squads.get(id)),active=members.filter(s=>s.status!=="incapacitated"),positions=active.length?active:members;
   const order=g.order;
   const counts={moving:0,arrived:0,blocked:0,overridden:0,incapacitated:0};
   if(order)for(const id of order.children){const s=squads.get(id);if(s.status==="incapacitated")counts.incapacitated++;else if(s.orderFormation!==g.id||s.orderTick!==order.tick)counts.overridden++;else if(Object.hasOwn(counts,s.status))counts[s.status]++;}
   return {id:g.id,label:g.label,level:g.level,side:g.side,children:[...g.children],squadIds:members.map(s=>s.id),x:positions.reduce((n,s)=>n+s.x,0)/positions.length,z:positions.reduce((n,s)=>n+s.z,0)/positions.length,active:active.reduce((n,s)=>n+s.members.filter(a=>a.alive).length,0),order:order?{x:order.x,z:order.z,tick:order.tick,counts}:null};
  });
 }
 return {has:id=>groups.has(id),leaves,delegate,snapshot};
}
