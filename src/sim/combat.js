import {random} from "../core/random.js";
import {coverAt,visibleBetween} from "../world/terrain.js";
// Fictional game tuning. This is abstract squad-level pressure, not ballistics.
export const COMBAT_PERIOD=20;
const clamp=v=>Math.max(0,Math.min(1,v));
const hash=id=>{let n=2166136261;for(const c of id)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const living=s=>s.members.filter(a=>a.alive!==false);
export function readiness(s){
 const active=living(s).length,fraction=active/s.members.length;
 const leaderLost=s.members[0].alive===false;
 return {active,leaderId:living(s)[0]?.id??null,morale:clamp(.2+.8*fraction-.5*s.suppression-(leaderLost?.1:0)-(s.behavior?.fatigue??0)*.12-(1-(s.behavior?.cohesion??1))*.15)};
}
export const movementReadiness=s=>s.suppression>=.6?.55:s.suppression>=.3?.8:1;
// Proposals read a single pre-resolution frame; outcomes apply simultaneously.
export function resolveCombat({tick,seed,squads,actors,terrain,perception,elevation=null}){
 const byId=new Map(actors.map(a=>[a.id,a]));
 const contacts=new Map(["blue","red"].map(side=>[side,perception.contacts(side).filter(c=>c.visible)]));
 const proposals=[];
 for(const s of squads){
  const members=living(s),r=readiness(s);if(!members.length)continue;
  const candidates=contacts.get(s.side).filter(c=>byId.get(c.id)?.alive!==false&&members.some(a=>visibleBetween(a,c,terrain,180,elevation)));
  candidates.sort((a,b)=>distance(s,a)-distance(s,b)||a.id.localeCompare(b.id));
  const contact=candidates[0];if(!contact)continue;
  const target=byId.get(contact.id);if(!target||target.side===s.side)continue;
  const cover=coverAt(target,terrain),power=(members.length/s.members.length)*r.morale*(1-.5*s.suppression);
  const chance=(s.behavior?.fatigue!==undefined?.10:.22)*power*(1-cover);
  proposals.push({tick,attacker:s.id,target:target.id,targetSquad:target.squadId,pressure:(s.behavior?.fatigue!==undefined?.23:.16)*power*(1-.5*cover),casualty:random(seed,hash(s.id),tick,1)<chance});
 }
 const pressure=new Map(),casualties=new Set();
 for(const p of proposals){
  pressure.set(p.targetSquad,(pressure.get(p.targetSquad)??0)+p.pressure);
  if(p.casualty)casualties.add(p.target);
 }
 for(const s of squads){
  s.suppression=clamp(s.suppression-(s.behavior&&s.status==="regrouping"?.09:.045)+(pressure.get(s.id)??0));
  s.engaged=proposals.some(p=>p.attacker===s.id)||pressure.has(s.id);
 }
 for(const id of casualties){const a=byId.get(id);a.alive=false;a.casualtyTick=tick;}
 return proposals.map(p=>({...p}));
}
