import {random} from "../core/random.js";
// District plots reserve road corridors, objective clearings and spawn bands.
// Generated rectangles are real semantic terrain; no visual-only obstacles.
export function generateDistrict(seed){
 if(!Number.isInteger(seed))throw new RangeError("District seed");
 const terrain=[
  {id:"trunk-north",kind:"road",x:490,z:0,width:20,depth:1000},
  ...[250,500,750].map((z,i)=>({id:"cross-road-"+i,kind:"road",x:0,z:z-9,width:1000,depth:18}))
 ];
 const kinds=["field","woodland","orchard","field","woodland","field","water","orchard"];
 const shift=Math.floor(random(seed,0,0,90)*kinds.length);
 let i=0;
 for(const x of [300,535])for(const z of [45,300,550,800]){
  const k=kinds[(i+shift)%kinds.length],a=random(seed,i,0,1),b=random(seed,i,0,2);
  const width=90+Math.floor(a*30),depth=75+Math.floor(b*35);
  terrain.push({id:"plot-"+i,kind:k,x:x+4+Math.floor(b*8),z:z+4+Math.floor(a*8),width,depth});
  // Alternate small farm buildings, separated from the patch and road.
  if(i%2===0)terrain.push({id:"farm-"+i,kind:"structure",x:x+118,z:z+121,width:20+Math.floor(b*9),depth:19+Math.floor(a*5)});
  i++;
 }
 return terrain;
}
