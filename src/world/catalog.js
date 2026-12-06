// Immutable fictional gameplay archetypes, not historical technical specifications.
const unit=(id,label,kind,extra)=>Object.freeze({id,label,kind,...extra});
export const UNITS=Object.freeze({
 infantry:unit("infantry","Infantry squad","infantry",{members:8}),
 truck:unit("truck","Transport truck","vehicle",{width:2.4,length:5.6,height:2.5,crew:2,seats:8,cargoCapacity:.8,speed:8,turnRate:.9}),
 utility:unit("utility","Utility carrier","vehicle",{width:1.9,length:3.6,height:1.8,crew:1,seats:4,cargoCapacity:.25,speed:7,turnRate:1.2})
});
export function unitDefinition(id,kind){
 const d=Object.hasOwn(UNITS,id)?UNITS[id]:null;
 if(!d||d.kind!==kind)throw Error("Invalid unit archetype: "+id);
 return d;
}
