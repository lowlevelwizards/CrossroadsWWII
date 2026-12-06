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
