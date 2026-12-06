// Objective-driven test opponent. No enemy positions or omniscient combat inputs.
export function oppositionOrders(tick,ownSquads,zones){
 if(tick!==1&&tick%100!==0)return [];
 const ordered=ownSquads.filter(q=>q.status!=="incapacitated").sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 return ordered.flatMap((q,i)=>{
  if(q.status!=="idle"&&q.status!=="blocked")return [];
  if(!zones.length)return [];
  const alternate=q.status==="blocked"?Math.floor(tick/100):0;
  const zone=zones[(i+alternate)%zones.length];
  const offset=((Math.floor(i/zones.length)%3)-1)*Math.min(10,zone.radius/3);
  return [{type:"move",squadId:q.id,x:zone.x,z:zone.z+offset,source:"opposition"}];
 });
}
