import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir} from "node:fs/promises";
import {setTimeout as delay} from "node:timers/promises";
import {chromium} from "playwright";
const server=spawn(process.execPath,["scripts/serve.js"],{stdio:"inherit"});
const url="http://127.0.0.1:8080/";
let browser;
try{
 let ready=false;
 for(let i=0;i<60;i++){
  try{ready=(await fetch(url)).ok;}catch{}
  if(ready)break;await delay(250);
 }
 assert.ok(ready,"local server started");
 browser=await chromium.launch({headless:true,args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 await mkdir("artifacts/browser",{recursive:true});
 for(const [label,viewport] of [["desktop",{width:1200,height:820}],["compact",{width:390,height:844}]]){
  const page=await browser.newPage({viewport,deviceScaleFactor:1,hasTouch:label==="compact"});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.goto(url,{waitUntil:"networkidle"});
  await page.getByRole("button",{name:"Pause",exact:true}).click();
  const map=page.locator("#map"),bounds=await map.boundingBox();
  assert.ok(bounds&&bounds.width>100&&bounds.height>100);
  const marker=await map.evaluate(c=>{const scale=Math.min(c.clientWidth,c.clientHeight)/1000*.96;return {x:c.clientWidth/2+(220-500)*scale+c.clientLeft,y:c.clientHeight/2+(125-500)*scale+c.clientTop};});
  await map.click({position:marker});
  await page.waitForFunction(()=>document.querySelector("#squads button[data-id=blue-1]").getAttribute("aria-pressed")==="true");
  await page.getByRole("button",{name:"1st platoon",exact:true}).click();
  await map.click({position:{x:bounds.width/2,y:bounds.height/2}});
  await page.getByRole("button",{name:"Resume",exact:true}).click();
  await page.waitForFunction(()=>document.querySelector("#status").textContent.includes("3 moving"));
  await page.getByRole("button",{name:"Pause",exact:true}).click();
  await page.getByRole("button",{name:"Miniature view",exact:true}).click();
  await page.waitForFunction(()=>document.querySelector("#view-note").textContent==="3D · WebGL2");
  await page.getByRole("button",{name:"Focus",exact:true}).click();
  await page.waitForFunction(()=>!document.querySelector("#scene3d").hidden);
  const gl=await page.locator("#scene3d").evaluate(c=>{
   const g=c.getContext("webgl2");return {width:c.width,height:c.height,lost:g.isContextLost(),error:g.getError()};
  });
  assert.ok(gl.width>0&&gl.height>0&&!gl.lost);assert.equal(gl.error,0);
  await page.screenshot({path:"artifacts/browser/"+label+"-3d.png",fullPage:true});
  await page.getByRole("button",{name:"Squad 1",exact:true}).click();
  await page.getByRole("button",{name:"Focus",exact:true}).click();
  await page.getByRole("button",{name:"Zoom in",exact:true}).click();
  await delay(150);
  await page.screenshot({path:"artifacts/browser/"+label+"-miniatures.png",fullPage:true});
  await page.getByRole("button",{name:"1st platoon",exact:true}).click();
  await page.getByRole("button",{name:"Map view",exact:true}).click();
  await page.waitForFunction(()=>document.querySelector("#scene3d").hidden);
  await page.getByRole("button",{name:"Regroup",exact:true}).click();
  await page.getByRole("button",{name:"Resume",exact:true}).click();
  await page.waitForFunction(()=>document.querySelector("#status").textContent.includes("3 overridden"));
  await page.getByRole("button",{name:"New field",exact:true}).click();
  await page.waitForFunction(()=>document.querySelector("#field-name").textContent==="Generated district · 1940");
  await page.getByRole("button",{name:"Reset",exact:true}).click();
  assert.equal(await page.locator("#field-name").textContent(),"Generated district · 1940");
  await page.getByRole("button",{name:"Miniature view",exact:true}).click();
  await page.waitForFunction(()=>document.querySelector("#view-note").textContent==="3D · WebGL2");
  await delay(200);
  assert.equal(await page.locator("#scene3d").evaluate(c=>c.getContext("webgl2").getError()),0);
  await page.screenshot({path:"artifacts/browser/"+label+"-elevation.png",fullPage:true});
  await page.getByRole("button",{name:"Transport lab",exact:true}).click();
  await page.getByRole("button",{name:"Squad 1",exact:true}).click();
  await page.getByRole("button",{name:"Board nearest",exact:true}).click();
  await page.waitForFunction(()=>document.querySelector("#status").textContent.includes("embarked"));
  await page.getByRole("button",{name:"Transport truck",exact:true}).click();
  await page.waitForFunction(()=>document.querySelector("#status").textContent.includes("8/8 passengers"));
  await page.getByRole("button",{name:"Focus",exact:true}).click();
  await page.screenshot({path:"artifacts/browser/"+label+"-transport.png",fullPage:true});
  await page.getByRole("button",{name:"Squad 1",exact:true}).click();
  await page.getByRole("button",{name:"Disembark",exact:true}).click();
  await page.waitForFunction(()=>document.querySelector("#status").textContent.includes("Disembarked"));
  await page.getByRole("button",{name:"Transport truck",exact:true}).click();
  await page.waitForFunction(()=>document.querySelector("#status").textContent.includes("0/8 passengers"));
  await page.getByRole("button",{name:"Return to battle",exact:true}).click();
  await page.waitForFunction(()=>document.querySelector("#field-name").textContent==="Rural encounter");
  assert.equal(await page.locator("#transport-actions").isVisible(),false);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({viewport:label,webgl:gl,groupCommand:"passed",regroup:"passed",fallbackMap:"passed",pageErrors:errors.length}));
  await page.close();
 }
}finally{await browser?.close();server.kill();}
