import {generateDistrict} from "./district.js";
import {random} from "../core/random.js";
export function trainingField(seed=1939,squadsPerSide=6){
  if(!Number.isInteger(seed)||!Number.isInteger(squadsPerSide)||squadsPerSide<1||squadsPerSide>500)throw new RangeError("fixture parameters");
  const squads=[];
  for(let side=0;side<2;side++)for(let i=0;i<squadsPerSide;i++){
    const id=(side===0?"blue":"red")+"-"+(i+1);
    const x=(side===0?140:860)+(random(seed,i,side,1)-0.5)*20;
    const z=50+900*(i+0.5)/squadsPerSide;
    squads.push({id,side:side===0?"blue":"red",x,z,count:8});
  }
  return {schemaVersion:1,id:"training-field",seed,width:1000,depth:1000,squads};
}

// Fictional obstacle course. Geometry is physical, not merely decoration.
export function movementField(seed=1939){return {...trainingField(seed),id:"movement-field",terrain:[{id:"farm-west",x:360,z:200,width:100,depth:170},{id:"farm-east",x:580,z:590,width:120,depth:170},{id:"pond",x:440,z:430,width:100,depth:100}]};}

// Fictional agricultural district. W1 fixtures remain unchanged for regressions.
export function ruralField(seed=1939){const base=trainingField(seed);return {...base,squads:base.squads.map(s=>({...s,x:s.side==="blue"?220:780})),id:"rural-field",formations:["blue","red"].flatMap(side=>[
 {id:side+"-p1",side,label:"1st platoon",level:"platoon",children:[1,2,3].map(n=>side+"-"+n)},
 {id:side+"-p2",side,label:"2nd platoon",level:"platoon",children:[4,5,6].map(n=>side+"-"+n)},
 {id:side+"-company",side,label:"Company",level:"company",children:[side+"-p1",side+"-p2"]}
 ]),perception:true,combat:true,humanBehavior:true,opposition:true,scoreTarget:90,objectives:[
 {id:"north",label:"North crossroads",x:500,z:250,radius:35},
 {id:"center",label:"Main junction",x:500,z:500,radius:35},
 {id:"south",label:"South road",x:500,z:750,radius:35}
 ],terrain:[
 {id:"north-fields",kind:"field",x:210,z:70,width:245,depth:110},
 {id:"south-fields",kind:"field",x:210,z:700,width:250,depth:190},
 {id:"north-woods",kind:"woodland",x:540,z:60,width:170,depth:190},
 {id:"south-woods",kind:"woodland",x:620,z:730,width:150,depth:160},
 {id:"orchard",kind:"orchard",x:310,z:340,width:115,depth:100},
 {id:"west-road",kind:"road",x:0,z:480,width:1000,depth:18},
 {id:"north-road",kind:"road",x:490,z:0,width:18,depth:1000},
 {id:"farm-west",kind:"structure",x:400,z:390,width:32,depth:24},
 {id:"farm-east",kind:"structure",x:560,z:550,width:40,depth:25},
 {id:"pond",kind:"water",x:690,z:360,width:70,depth:100}
 ]};}

export function generatedField(seed=1939){return {...ruralField(seed),id:"generated-district",terrain:generateDistrict(seed),hills:[{x:175,z:400,radius:125,height:17+random(seed,1,1,91)*4},{x:835,z:650,radius:125,height:17+random(seed,2,1,91)*4}]};}

export function transportField(seed=1939){return {...movementField(seed),id:"transport-field",squads:[{id:"blue-1",side:"blue",x:220,z:230,count:8},{id:"blue-2",side:"blue",x:220,z:285,count:4}],vehicles:[{id:"blue-truck",type:"truck",side:"blue",x:220,z:236},{id:"blue-utility",type:"utility",side:"blue",x:220,z:291}]};}

export function logisticsField(seed=1939){const base=transportField(seed);return {...base,id:"logistics-field",logistics:true,vehicles:base.vehicles.map((v,i)=>({...v,energy:i?.65:.35,condition:i?.9:.55})),depots:[{id:"blue-base",side:"blue",x:220,z:260,radius:36,energy:1.5,parts:.8},{id:"blue-forward",side:"blue",x:650,z:260,radius:30,energy:.7,parts:.3}]};}
