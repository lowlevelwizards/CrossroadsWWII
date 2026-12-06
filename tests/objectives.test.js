import test from "node:test";
import assert from "node:assert/strict";
import {createWorld} from "../src/sim/world.js";
import {createObjectives} from "../src/sim/objectives.js";
import {oppositionOrders} from "../src/sim/opposition.js";
import {ruralField} from "../src/world/scenario.js";
const zone={id:"a",label:"Crossroads",x:50,z:50,radius:12};
const b={id:"b",side:"blue",x:50,z:50,alive:true},r={id:"r",side:"red",x:90,z:90,alive:true};
test("capture takes six uncontested samples; empty and contested zones do not score",()=>{
 const o=createObjectives([zone],100,100,30);
 for(let i=1;i<=5;i++)o.update(i*20,[b,r]);
 assert.equal(o.snapshot().zones[0].owner,null);o.update(120,[b,r]);assert.equal(o.snapshot().zones[0].owner,"blue");assert.equal(o.snapshot().scores.blue,1);
 o.update(140,[{...b,x:80},r]);assert.equal(o.snapshot().scores.blue,1);
 o.update(160,[b,{...r,x:50,z:50}]);assert.equal(o.snapshot().zones[0].contested,true);assert.equal(o.snapshot().scores.blue,1);
 for(let i=0;i<6;i++)o.update(180+i*20,[{...b,x:80},{...r,x:50,z:50}]);
 assert.equal(o.snapshot().zones[0].owner,"red");assert.equal(o.snapshot().scores.red,1);
});
test("objective victory is final and stops authoritative world time",()=>{
 const w=createWorld({schemaVersion:1,width:100,depth:100,objectives:[zone],scoreTarget:3,squads:[{id:"b",side:"blue",x:50,z:50,count:1},{id:"r",side:"red",x:90,z:90,count:1}]});
 for(let i=0;i<500;i++)w.step();const s=w.snapshot();assert.deepEqual(s.battle.result,{winner:"blue",reason:"objective-score",tick:160});
 w.step();assert.deepEqual(w.snapshot(),s);assert.equal(w.command({type:"move",squadId:"b",x:40,z:40}),false);
});
test("out of action individuals neither contest nor score; mutual exhaustion is draw",()=>{
 const o=createObjectives([zone],100,100,20);o.update(20,[{...b,alive:false},{...r,alive:false}]);
 assert.equal(o.snapshot().result.winner,"draw");assert.equal(o.snapshot().scores.blue,0);
});
test("opposition only issues bounded objective orders for eligible own squads",()=>{
 const q=[{id:"r1",status:"idle"},{id:"r2",status:"moving"},{id:"r3",status:"incapacitated"}];
 assert.deepEqual(oppositionOrders(2,q,[zone]),[]);const orders=oppositionOrders(1,q,[zone]);assert.equal(orders.length,1);assert.equal(orders[0].squadId,"r1");
 assert.ok(Math.hypot(orders[0].x-zone.x,orders[0].z-zone.z)<zone.radius);
});
test("rural encounter produces opponent orders and a deterministic unattended defeat",()=>{
 const a=createWorld(ruralField()),b=createWorld(ruralField());
 for(let i=0;i<10000;i++){a.step();b.step();if(a.snapshot().battle.result)break;}
 assert.deepEqual(a.snapshot(),b.snapshot());assert.ok(a.history().some(e=>e.source==="opposition"));
 assert.equal(a.snapshot().battle.result?.winner,"red");assert.ok(a.snapshotFor("blue").squads.every(q=>q.side==="blue"));
});
