import {actorInstances,vehicleInstances,contactShadowInstances,staticInstances,clipBasis} from "./scene3d.js";
import {createPoseSampler} from "./miniatures.js";
import {surfaceBuffer} from "./surface.js";
const VS=`#version 300 es
precision highp float;
layout(location=0) in vec3 vertex;
layout(location=1) in float shade;
layout(location=2) in vec3 offset;
layout(location=3) in vec3 size;
layout(location=4) in vec3 color;
layout(location=5) in float heading;
uniform vec2 origin,axisX,axisY,axisZ;
uniform float depthScale;
out vec3 tint;
void main(){
 vec3 p=vertex*size;float c=cos(heading),s=sin(heading);
 p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+offset;
 vec2 xy=origin+axisX*p.x+axisY*p.y+axisZ*p.z;
 float depth=-(.55*(p.x+p.z)+.62*p.y)*depthScale;
 gl_Position=vec4(xy,depth,1.0);
 tint=mix(color*shade*vec3(1.04,1.01,.93),vec3(.72,.75,.65),.06);
}`;
const FS=`#version 300 es
precision mediump float;
in vec3 tint;out vec4 outColor;
void main(){outColor=vec4(tint,1.0);}`;
function cube(){
 const faces=[
 [[-.5,.5,-.5],[.5,.5,-.5],[.5,.5,.5],[-.5,.5,.5],1],
 [[-.5,-.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,-.5,-.5],.58],
 [[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],.72],
 [[.5,-.5,-.5],[.5,-.5,.5],[.5,.5,.5],[.5,.5,-.5],.82],
 [[.5,-.5,.5],[-.5,-.5,.5],[-.5,.5,.5],[.5,.5,.5],.88],
 [[-.5,-.5,.5],[-.5,-.5,-.5],[-.5,.5,-.5],[-.5,.5,.5],.68]];
 return new Float32Array(faces.flatMap(f=>[0,1,2,0,2,3].flatMap(i=>[...f[i],f[4]])));
}
export function createWebGLView(canvas){
 const gl=canvas.getContext("webgl2",{alpha:false,antialias:true});if(!gl)return null;
 function shader(type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;}
 const program=gl.createProgram(),vs=shader(gl.VERTEX_SHADER,VS),fs=shader(gl.FRAGMENT_SHADER,FS);
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
 gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const mesh=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,mesh);gl.bufferData(gl.ARRAY_BUFFER,cube(),gl.STATIC_DRAW);
 function batch(){
  const instances=gl.createBuffer(),vao=gl.createVertexArray();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,mesh);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,16,0);
  gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,1,gl.FLOAT,false,16,12);
  gl.bindBuffer(gl.ARRAY_BUFFER,instances);
  for(const [index,count,offset] of [[2,3,0],[3,3,12],[4,3,24],[5,1,36]]){gl.enableVertexAttribArray(index);gl.vertexAttribPointer(index,count,gl.FLOAT,false,40,offset);gl.vertexAttribDivisor(index,1);}
  let count=0;
  return {upload(rows,usage){const data=new Float32Array(rows.flat());count=rows.length;gl.bindBuffer(gl.ARRAY_BUFFER,instances);gl.bufferData(gl.ARRAY_BUFFER,data,usage);},draw(){if(count){gl.bindVertexArray(vao);gl.drawArraysInstanced(gl.TRIANGLES,0,36,count);}}};
 }
 const fixed=batch(),moving=batch();
 const groundVao=gl.createVertexArray(),groundBuffer=gl.createBuffer();let groundCount=0;
 gl.bindVertexArray(groundVao);gl.bindBuffer(gl.ARRAY_BUFFER,groundBuffer);
 for(const [i,n,o] of [[0,3,0],[1,1,12],[4,3,16]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,28,o);}
 function drawGround(){if(!groundCount)return;gl.bindVertexArray(groundVao);gl.vertexAttrib3f(2,0,0,0);gl.vertexAttrib3f(3,1,1,1);gl.vertexAttrib1f(5,0);gl.drawArrays(gl.TRIANGLES,0,groundCount);}
 const uniforms=Object.fromEntries(["origin","axisX","axisY","axisZ","depthScale"].map(k=>[k,gl.getUniformLocation(program,k)]));
 let key=null;const poses=createPoseSampler();
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 return {
  reset(){poses.reset();},
  draw(view,s,dpr){
   if(gl.isContextLost())return false;
   const w=Math.round(view.width*dpr),h=Math.round(view.height*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
   gl.viewport(0,0,w,h);gl.clearColor(.24,.29,.25,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.useProgram(program);
   const a=clipBasis(view);gl.uniform2fv(uniforms.origin,a.origin);gl.uniform2fv(uniforms.axisX,a.x);gl.uniform2fv(uniforms.axisY,a.y);gl.uniform2fv(uniforms.axisZ,a.z);gl.uniform1f(uniforms.depthScale,1/(s.width+s.depth+100));
   const next=JSON.stringify([s.width,s.depth,s.terrain,s.hills]);if(key!==next){fixed.upload(staticInstances(s,view.elevation),gl.STATIC_DRAW);const ground=surfaceBuffer(view.elevation,s.terrain);groundCount=ground.length/7;gl.bindBuffer(gl.ARRAY_BUFFER,groundBuffer);gl.bufferData(gl.ARRAY_BUFFER,ground,gl.STATIC_DRAW);key=next;}
   moving.upload([...contactShadowInstances(s,view),...actorInstances(s,poses.sample(s),view),...vehicleInstances(s,view)],gl.DYNAMIC_DRAW);
   drawGround();fixed.draw();moving.draw();
   return true;
  }
 };
}
