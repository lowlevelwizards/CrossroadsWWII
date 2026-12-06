// Metric heightfield. The same piecewise-planar triangles own ground height,
// slope, optical intersection and mesh vertices. No renderer-only hills.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function createElevation(width,depth,hills=[]){
 if(!Array.isArray(hills)||hills.length>32)throw Error("Invalid hills");
 const spec=hills.map(h=>{
  if(!h||![h.x,h.z,h.radius,h.height].every(Number.isFinite)||h.radius<10||h.height<0||h.height>h.radius*.18||h.x<0||h.x>width||h.z<0||h.z>depth)throw Error("Invalid hill");
  return {x:h.x,z:h.z,radius:h.radius,height:h.height};
 });
 if(!spec.length)return null;
 const nx=Math.ceil(width/10),nz=Math.ceil(depth/10),dx=width/nx,dz=depth/nz,stride=nx+1;
 if(!Number.isSafeInteger(nx)||!Number.isSafeInteger(nz)||nx<1||nz<1||stride*(nz+1)>1000000)throw Error("Elevation grid exceeds budget");
 const heights=new Float64Array(stride*(nz+1));
 const vertex=(i,j)=>heights[j*stride+i];
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  let y=0;for(const h of spec){const r2=((i*dx-h.x)**2+(j*dz-h.z)**2)/h.radius**2;if(r2<1)y+=h.height*(1-r2)**2;}
  heights[j*stride+i]=y;
 }
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const a=vertex(i,j),b=vertex(i+1,j),c=vertex(i,j+1),d=vertex(i+1,j+1);
  if(Math.max(Math.hypot((b-a)/dx,(c-a)/dz),Math.hypot((d-c)/dx,(d-b)/dz))>.45)throw Error("Elevation exceeds supported slope");
 }
 function height(x,z){
  const u=clamp(x/dx,0,nx),v=clamp(z/dz,0,nz),i=Math.min(nx-1,Math.floor(u)),j=Math.min(nz-1,Math.floor(v)),a=u-i,b=v-j;
  const h00=vertex(i,j),h10=vertex(i+1,j),h01=vertex(i,j+1),h11=vertex(i+1,j+1);
  return a+b<=1?h00+(h10-h00)*a+(h01-h00)*b:h11+(h01-h11)*(1-a)+(h10-h11)*(1-b);
 }
 // Every triangle boundary lies on one of these three grid-line families.
 // Between consecutive crossings both terrain and sight line are affine.
 function occludes(a,b,eye=1.6){
  const ay=height(a.x,a.z)+eye,by=height(b.x,b.z)+eye, cuts=[0,1];
  function crossings(u,v){if(Math.abs(v-u)<1e-12)return;for(let k=Math.floor(Math.min(u,v))+1;k<Math.max(u,v);k++)cuts.push((k-u)/(v-u));}
  crossings(a.x/dx,b.x/dx);crossings(a.z/dz,b.z/dz);crossings(a.x/dx+a.z/dz,b.x/dx+b.z/dz);
  return cuts.some(t=>height(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t)>=ay+(by-ay)*t-1e-8);
 }
 function speed(a,b){
  const d=Math.hypot(b.x-a.x,b.z-a.z);if(d<1e-9)return 1;
  const t=Math.min(1,2/d),slope=(height(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t)-height(a.x,a.z))/(d*t);
  return 1/(1+Math.abs(slope)*(slope>0?2.5:1.0));
 }
 return {width,depth,nx,nz,dx,dz,vertex,height,occludes,speed,spec:()=>spec.map(h=>({...h}))};
}
