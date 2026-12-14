import test,{before,after} from "node:test";
import assert from "node:assert/strict";
import app from "../src/app.js";
let server,baseUrl;
before(async()=>{server=app.listen(0);await new Promise((resolve,reject)=>{server.once("listening",resolve);server.once("error",reject);});baseUrl="http://127.0.0.1:"+server.address().port;});
after(async()=>{if(server)await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));});
test("category catalogue requires authentication",async()=>{const r=await fetch(baseUrl+"/api/v1/categories"),b=await r.json();assert.equal(r.status,401);assert.equal(b.code,"AUTHENTICATION_REQUIRED");});
test("category creation requires authentication before validation",async()=>{const r=await fetch(baseUrl+"/api/v1/categories",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"}),b=await r.json();assert.equal(r.status,401);assert.equal(b.code,"AUTHENTICATION_REQUIRED");});