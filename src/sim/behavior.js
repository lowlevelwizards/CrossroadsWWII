// Fictional game parameters, independent of historical combat performance.
const clamp=v=>Math.max(0,Math.min(1,v));
export const HUMAN_PERIOD=20;
export const makeBehavior=()=>({fatigue:0,cohesion:1,pauseUntil:0,nextPause:0});
export function updateBehavior(s,tick){
 const b=s.behavior;if(!b)return;
 const traveling=s.status==="moving"&&s.phase==="travel"&&tick>=b.pauseUntil;
 const regroup=s.status==="regrouping";
 b.fatigue=clamp(b.fatigue+(traveling?.003:regroup?-.035:-.012)+(s.engaged?.004:0));
 b.cohesion=clamp(b.cohesion+(s.suppression>.45?-.025:regroup?.065:.014)-(b.fatigue>.7?.01:0));
 if(s.status==="moving"&&s.suppression>=.65&&b.cohesion<.65&&tick>=b.nextPause){
  b.pauseUntil=tick+60;b.nextPause=tick+240;
 }
}
export function behaviorSpeed(s){
 const b=s.behavior;return b?Math.max(.55,1-.25*b.fatigue-.20*(1-b.cohesion)):1;
}
export function isRecovering(s,tick){return Boolean(s.behavior&&tick<s.behavior.pauseUntil);}
export function behaviorSnapshot(s,tick){
 const b=s.behavior;return b?{fatigue:b.fatigue,cohesion:b.cohesion,recovering:isRecovering(s,tick)}:{fatigue:0,cohesion:1,recovering:false};
}
