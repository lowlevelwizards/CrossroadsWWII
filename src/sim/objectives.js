// Public game scoring, distinct from private observation and combat.
export const OBJECTIVE_PERIOD=20;
const sides=["blue","red"];
export function createObjectives(definitions,width,depth,scoreTarget=90){
 if(!Array.isArray(definitions)||!definitions.length||!Number.isInteger(scoreTarget)||scoreTarget<=0)throw Error("Invalid objectives");
 const ids=new Set();
 const zones=definitions.map(d=>{
  if(!d||typeof d.id!=="string"||ids.has(d.id)||typeof d.label!=="string"||![d.x,d.z,d.radius].every(Number.isFinite)||d.radius<=0||d.x-d.radius<0||d.z-d.radius<0||d.x+d.radius>width||d.z+d.radius>depth)throw Error("Invalid objective");
  ids.add(d.id);return {id:d.id,label:d.label,x:d.x,z:d.z,radius:d.radius,owner:null,claimant:null,progress:0,contested:false};
 });
 const scores={blue:0,red:0};let result=null;
 return {
  update(tick,actors){
   if(result)return;
   const active=actors.filter(a=>a.alive!==false);
   for(const zone of zones){
    const present=new Set(active.filter(a=>(a.x-zone.x)**2+(a.z-zone.z)**2<=zone.radius**2).map(a=>a.side));
    zone.contested=present.size>1;
    const side=present.size===1?[...present][0]:null;
    if(!side||side===zone.owner){zone.claimant=null;zone.progress=0;}
    else{
     if(zone.claimant!==side){zone.claimant=side;zone.progress=0;}
     zone.progress++;
     if(zone.progress>=6){zone.owner=side;zone.claimant=null;zone.progress=0;}
    }
    // No passive scoring from empty or contested territory.
    if(side&&zone.owner===side)scores[side]++;
   }
   const survivors=sides.filter(side=>active.some(a=>a.side===side));
   if(survivors.length<2)result={winner:survivors[0]??"draw",reason:"force-exhausted",tick};
   else if(sides.some(s=>scores[s]>=scoreTarget)){
    result={winner:scores.blue===scores.red?"draw":scores.blue>scores.red?"blue":"red",reason:"objective-score",tick};
   }
  },
  snapshot(){return {zones:zones.map(z=>({...z})),scores:{...scores},scoreTarget,result:result&&{...result}};},
  get ended(){return result!==null;}
 };
}
