const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function cameraProjection({width,height,worldWidth,worldDepth,center,zoom=1,mode="map",elevation=null}){
 const oblique=mode==="miniature",angle=oblique?Math.PI/4:0,c=Math.cos(angle),s=Math.sin(angle),tilt=oblique?.62:1;
 const spanX=worldWidth*Math.abs(c)+worldDepth*Math.abs(s);
 const spanY=(worldWidth*Math.abs(s)+worldDepth*Math.abs(c))*tilt;
 const scale=Math.min(width/spanX,height/spanY)*.96*clamp(zoom,1,40);
 const origin={x:width/2,y:height/2};
 function projectAbsolute(x,z,h=0){
   const dx=x-center.x,dz=z-center.z;
   return {x:origin.x+(dx*c-dz*s)*scale,y:origin.y+((dx*s+dz*c)*tilt-h*(oblique?.78:0))*scale};
  }
 function flatGround(x,y){
   const u=(x-origin.x)/scale,v=(y-origin.y)/(scale*tilt);
   return {x:center.x+u*c+v*s,z:center.z-u*s+v*c};
  }
 return {scale,oblique,width,height,elevation,projectAbsolute,flatGround,
  project(x,z,h=0){return projectAbsolute(x,z,h+(elevation?.height(x,z)??0));},
  ground(x,y){
   if(!oblique||!elevation)return flatGround(x,y);
   // Slope validation guarantees contraction for this orthographic tilt.
   let p=flatGround(x,y);
   for(let i=0;i<48;i++)p=flatGround(x,y+elevation.height(p.x,p.z)*.78*scale);
   return p;
  }
 };
}
export function panCenter(center,projection,dx,dy,worldWidth,worldDepth){
 const a=projection.flatGround(0,0),b=projection.flatGround(dx,dy);
 return {x:clamp(center.x+a.x-b.x,0,worldWidth),z:clamp(center.z+a.z-b.z,0,worldDepth)};
}
