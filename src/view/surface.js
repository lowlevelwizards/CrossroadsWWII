// Shared metric terrain triangles; color is cosmetic, height is authoritative.
const colors={open:"9ea581",field:"b4ae79",woodland:"687d53",orchard:"81915e",road:"c6b99a",water:"78979a"};
const rgb=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);
export function* surfaceTriangles(e,terrain){
 const patches=terrain.filter(r=>Object.hasOwn(colors,r.kind)).sort((a,b)=>Number(a.kind==="road")-Number(b.kind==="road"));
 for(let j=0;j<e.nz;j++)for(let i=0;i<e.nx;i++){
  const point=(a,b)=>[a*e.dx,e.vertex(a,b),b*e.dz];
  const a=point(i,j),b=point(i+1,j),c=point(i,j+1),d=point(i+1,j+1);
  for(const vertices of [[a,b,c],[d,c,b]]){
   const x=vertices.reduce((n,v)=>n+v[0],0)/3,z=vertices.reduce((n,v)=>n+v[2],0)/3;
   let color=colors.open;
   for(const r of patches)if(x>=r.x&&x<=r.x+r.width&&z>=r.z&&z<=r.z+r.depth)color=colors[r.kind];
   const [p,q,r]=vertices,u=q.map((v,k)=>v-p[k]),v=r.map((v,k)=>v-p[k]);
   const nx=u[1]*v[2]-u[2]*v[1],ny=u[2]*v[0]-u[0]*v[2],nz=u[0]*v[1]-u[1]*v[0],sign=ny<0?-1:1;
   const shade=Math.max(.65,Math.min(1.08,.94+sign*(-nx*.45+nz*.28)/Math.hypot(nx,ny,nz)));
   yield {vertices,color:rgb(color),shade};
  }
 }
}
export function surfaceBuffer(e,terrain){
 if(!e)return new Float32Array();
 const data=new Float32Array(e.nx*e.nz*6*7);let i=0;
 for(const t of surfaceTriangles(e,terrain))for(const v of t.vertices){data.set([...v,t.shade,...t.color],i);i+=7;}
 return data;
}
