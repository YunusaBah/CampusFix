import test,{before,after} from "node:test";
import assert from "node:assert/strict";
import app from "../src/app.js";
let server,baseUrl;
before(async()=>{
  server=app.listen(0);
  await new Promise((resolve,reject)=>{server.once("listening",resolve);server.once("error",reject);});
  baseUrl=`http://127.0.0.1:${server.address().port}`;
});
after(async()=>{
  if(server) await new Promise((resolve,reject)=>server.close((error)=>error?reject(error):resolve()));
});
test("issue image upload requires authentication before processing bytes",async()=>{
  const response=await fetch(`${baseUrl}/api/v1/issues/65f000000000000000000010/image`,{method:"POST",headers:{"Content-Type":"image/png"},body:Buffer.from([137,80,78,71])});
  const body=await response.json();
  assert.equal(response.status,401);
  assert.equal(body.code,"AUTHENTICATION_REQUIRED");
});
test("issue image removal requires authentication",async()=>{
  const response=await fetch(`${baseUrl}/api/v1/issues/65f000000000000000000010/image`,{method:"DELETE"});
  const body=await response.json();
  assert.equal(response.status,401);
  assert.equal(body.code,"AUTHENTICATION_REQUIRED");
});
