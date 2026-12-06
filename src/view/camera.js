const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function cameraProjection({width,height,worldWidth,worldDepth,center,zoom=1,mode="map"}){
 const oblique=mode==="miniature",angle=oblique?Math.PI/4:0,c=Math.cos(angle),s=Math.sin(angle),tilt=oblique?.62:1;
 const spanX=worldWidth*Math.abs(c)+worldDepth*Math.abs(s);
 const spanY=(worldWidth*Math.abs(s)+worldDepth*Math.abs(c))*tilt;
 const scale=Math.min(width/spanX,height/spanY)*.96*clamp(zoom,1,40);
 const origin={x:width/2,y:height/2};
 return {
  scale,oblique,width,height,
  project(x,z,h=0){
   const dx=x-center.x,dz=z-center.z;
   return {x:origin.x+(dx*c-dz*s)*scale,y:origin.y+((dx*s+dz*c)*tilt-h*(oblique?.78:0))*scale};
  },
  ground(x,y){
   const u=(x-origin.x)/scale,v=(y-origin.y)/(scale*tilt);
   return {x:center.x+u*c+v*s,z:center.z-u*s+v*c};
  }
 };
}
export function panCenter(center,projection,dx,dy,worldWidth,worldDepth){
 const a=projection.ground(0,0),b=projection.ground(dx,dy);
 return {x:clamp(center.x+a.x-b.x,0,worldWidth),z:clamp(center.z+a.z-b.z,0,worldDepth)};
}
