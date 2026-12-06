// Fictional normalized game resources. No real vehicle fuel or repair specifications.
const valid=n=>Number.isFinite(n)&&n>=0;
export function createLogistics(defs,width,depth,solid,inside){
 if(!Array.isArray(defs))throw Error("Invalid depots");
 const depots=new Map();
 for(const d of defs){
  if(!d||typeof d.id!=="string"||!d.id||depots.has(d.id)||!["blue","red"].includes(d.side)||![d.x,d.z,d.radius,d.energy,d.parts].every(valid)||d.radius<=0||d.x-d.radius<0||d.x+d.radius>width||d.z-d.radius<0||d.z+d.radius>depth||solid.some(r=>inside(d,r)))throw Error("Invalid depot");
  depots.set(d.id,{id:d.id,side:d.side,x:d.x,z:d.z,radius:d.radius,energy:d.energy,parts:d.parts});
 }
 return {
  command(v,id,type){
   const d=depots.get(id);
   if(!d||d.side!==v.side)return "invalid-depot";
   if(Math.hypot(v.x-d.x,v.z-d.z)>d.radius)return "outside-service-area";
   if(v.status==="moving"||v.speed>0)return "vehicle-moving";
   if(type==="load-supplies"){
    let remaining=Math.max(0,v.type.cargoCapacity-v.cargo.energy-v.cargo.parts);
    if(remaining<=1e-9)return "cargo-full";
    // Allocate available storage between resources, then use any spare space.
    let energy=Math.min(remaining/2,d.energy),parts=Math.min(remaining/2,d.parts);
    remaining-=energy+parts;
    const extraEnergy=Math.min(remaining,d.energy-energy);energy+=extraEnergy;remaining-=extraEnergy;
    parts+=Math.min(remaining,d.parts-parts);
    if(energy+parts<=1e-9)return "depot-empty";
    v.cargo.energy+=energy;v.cargo.parts+=parts;
    d.energy=Math.max(0,d.energy-energy);d.parts=Math.max(0,d.parts-parts);return null;
   }
   if(type==="unload-supplies"){
    if(v.cargo.energy+v.cargo.parts<=1e-9)return "cargo-empty";
    d.energy+=v.cargo.energy;d.parts+=v.cargo.parts;v.cargo.energy=0;v.cargo.parts=0;return null;
   }
   if(type!=="service")return "invalid-logistics-command";
   const energy=Math.min(1-v.energy,d.energy),parts=Math.min(1-v.condition,d.parts);
   if(energy<=1e-9&&parts<=1e-9)return "nothing-to-service";
   v.energy=Math.min(1,v.energy+energy);v.condition=Math.min(1,v.condition+parts);
   d.energy=Math.max(0,d.energy-energy);d.parts=Math.max(0,d.parts-parts);
   if(v.status==="disabled"&&v.crew[0].available&&v.energy>1e-9&&v.condition>0){v.status="idle";v.reason=null;v.target=null;}
   return null;
  },
  has:id=>depots.has(id),
  snapshot:()=>[...depots.values()].map(d=>({...d}))
 };
}
