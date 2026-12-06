// Heroic miniature proportions, cosmetic only. Derived from the original
// Crossroads profile/scale concepts and Fieldwork silhouette-first language.
export const MINIATURE=Object.freeze({height:1.85,shoulderWidth:.78,headWidth:.57,bootWidth:.27});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function createPoseSampler(){
 const entries=new Map();let lastTick=-1;
 return {
  reset(){entries.clear();lastTick=-1;},
  sample(snapshot){
   if(snapshot.tick<lastTick){entries.clear();lastTick=-1;}
   if(snapshot.tick===lastTick)return entries;
   const elapsed=Math.max(.05,(snapshot.tick-lastTick)*.05),squads=new Map(snapshot.squads.map(q=>[q.id,q]));
   const next=new Map();
   for(const a of snapshot.actors){
    if(!a.alive||a.vehicleId)continue;
    const prior=entries.get(a.id),q=squads.get(a.squadId),distance=prior?Math.hypot(a.x-prior.x,a.z-prior.z):0;
    const phase=(prior?.phase??0)+distance*2*Math.PI/1.35;
    const walking=distance>1e-5?clamp(distance/elapsed/2.2,0,1):0;
    const heading=q?.heading??0;
    const dx=prior?a.x-prior.x:0,dz=prior?a.z-prior.z:0;
    const lateral=distance>1e-5?clamp((dx*Math.cos(heading)-dz*Math.sin(heading))/distance,-1,1):0;
    const forward=distance>1e-5?clamp((dx*Math.sin(heading)+dz*Math.cos(heading))/distance,-1,1):0;
    const desired=clamp((q?.suppression??0)*.21+(q?.recovering?.08:0),0,.29);
    const duck=prior?prior.duck+(desired-prior.duck)*Math.min(1,elapsed/.24):desired;
    next.set(a.id,{x:a.x,z:a.z,phase:phase%(2*Math.PI),walking,duck,lateral,forward});
   }
   entries.clear();for(const [id,p] of next)entries.set(id,p);lastTick=snapshot.tick;return entries;
  }
 };
}
export function miniatureParts(pose={},leader=false){
 const stride=Math.sin(pose.phase??0)*.18*(pose.walking??0);
 const forward=pose.forward??1,lateral=pose.lateral??0;
 const sway=Math.sin(pose.phase??0)*.025*(pose.walking??0);
 const duck=pose.duck??0,bob=Math.abs(Math.sin(pose.phase??0))*.035*(pose.walking??0);
 const torso=.98-duck+bob;
 const parts=[];
 const add=(x,y,z,w,h,d,color)=>parts.push({x,y,z,w,h,d,color});
 for(const side of [-1,1]){
  const step=side*stride;
  add(side*.16+step*lateral,.11,step*forward+.06,.27,.22,.42,"433b32");
  add(side*.16+step*lateral*.65,.38-duck*.3,step*forward*.65,.25,.47,.28,"585d47");
  add(side*.16+step*lateral*.25,.63-duck*.55,step*forward*.25,.29,.30,.32,"65705a");
 }
 add(0,torso-.25,0,.64,.24,.46,"53624d");
 add(sway,torso,0,.72,.55,.48,"748267");
 add(sway,torso+.26,.035,.31,.08,.29,"53624d");
 add(0,torso-.14,.27,.69,.09,.10,"594b3c");
 add(sway,torso-.04,-.33,.53,.38,.27,"8a8064");
 add(sway-.20,torso-.13,.28,.16,.20,.13,"72654b");add(sway+.20,torso-.13,.28,.16,.20,.13,"72654b");
 for(const side of [-1,1]){
  add(side*.38,torso+.03,side*stride*forward*.4,.23,.36,.32,"6c7b60");
  add(side*.35,torso-.13,.14+side*stride*forward*.3,.20,.22,.36,"748267");
  add(side*.32,torso-.14,.32+side*stride*.3,.16,.15,.16,"c3a183");
 }
 add(sway,torso+.43,.015,.49,.35,.44,"c3a183");
 add(sway,torso+.61,0,.64,.18,.57,"495844");
 add(sway,torso+.72,-.015,.50,.15,.45,"56654d");
 if(leader)add(0,torso+.16,-.49,.19,.20,.10,"b9ad8b");
 return parts;
}
