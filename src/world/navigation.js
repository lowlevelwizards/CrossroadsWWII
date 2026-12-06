// Conservative rectangular terrain routing, in meters. One geometry predicate
// for planning and physical checks. Closed rectangles include their edges.
export function inside(p,b,pad=0){return p.x>=b.x-pad&&p.x<=b.x+b.width+pad&&p.z>=b.z-pad&&p.z<=b.z+b.depth+pad;}
export function intersects(a,b,r,pad=0){
  let lo=0,hi=1;
  for(const [k,min,max] of [["x",r.x-pad,r.x+r.width+pad],["z",r.z-pad,r.z+r.depth+pad]]){
    const d=b[k]-a[k];
    if(Math.abs(d)<1e-12){if(a[k]<min||a[k]>max)return false;continue;}
    const p=(min-a[k])/d,q=(max-a[k])/d;
    lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q));
    if(lo>hi)return false;
  }
  return true;
}
export function validateTerrain(items,width,depth){
  if(!Array.isArray(items))throw new Error("Invalid terrain");
  const ids=new Set();
  return items.map(r=>{
    if(!r||typeof r.id!=="string"||ids.has(r.id)||![r.x,r.z,r.width,r.depth].every(Number.isFinite)||r.width<=0||r.depth<=0||r.x<0||r.z<0||r.x+r.width>width||r.z+r.depth>depth)throw new Error("Invalid terrain rectangle");
    ids.add(r.id);return {id:r.id,x:r.x,z:r.z,width:r.width,depth:r.depth,...(r.kind!==undefined?{kind:r.kind}:{})};
  });
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// Visibility graph of clearance-expanded corners; deterministic tie order.
// This is the small authored-field implementation, not regional pathfinding.
export function planRoute(start,goal,terrain,width,depth,pad){
  const valid=p=>p.x>=0&&p.x<=width&&p.z>=0&&p.z<=depth&&!terrain.some(r=>inside(p,r,pad));
  const clear=(a,b)=>!terrain.some(r=>intersects(a,b,r,pad));
  if(!valid(start)||!valid(goal))return null;
  if(clear(start,goal))return [{...goal}];
  const nodes=[{x:start.x,z:start.z},{x:goal.x,z:goal.z}];
  for(const r of terrain){
    const p=pad+0.05;
    for(const x of [r.x-p,r.x+r.width+p])for(const z of [r.z-p,r.z+r.depth+p]){
      const v={x,z};if(valid(v))nodes.push(v);
    }
  }
  const n=nodes.length,dist=Array(n).fill(Infinity),prev=Array(n).fill(-1),done=Array(n).fill(false);
  dist[0]=0;
  for(let pass=0;pass<n;pass++){
    let i=-1;for(let j=0;j<n;j++)if(!done[j]&&(i<0||dist[j]<dist[i]))i=j;
    if(i<0||!Number.isFinite(dist[i]))break;
    if(i===1){const route=[];for(let j=1;j!==0;j=prev[j])route.unshift(nodes[j]);return route;}
    done[i]=true;
    for(let j=0;j<n;j++)if(!done[j]&&clear(nodes[i],nodes[j])){
      const next=dist[i]+distance(nodes[i],nodes[j]);if(next<dist[j]){dist[j]=next;prev[j]=i;}
    }
  }
  return null;
}
