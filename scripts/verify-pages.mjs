import {execFileSync} from "node:child_process";
const root="https://lowlevelwizards.github.io/CrossroadsWWII/";
const sha=execFileSync("git",["rev-parse","FETCH_HEAD"],{encoding:"utf8"}).trim();
for(const path of ["index.html","src/app.js"]){
 const expected=execFileSync("git",["show",sha+":"+path]);
 const response=await fetch(new URL(path,root),{cache:"no-store",signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error("Pages "+path+" HTTP "+response.status);
 const actual=Buffer.from(await response.arrayBuffer());
 if(!expected.equals(actual))throw Error("Pages "+path+" does not match main "+sha);
}
console.log("Verified public Pages index and application bytes against main "+sha);
