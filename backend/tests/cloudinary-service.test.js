import test from "node:test";
import assert from "node:assert/strict";
import {createCloudinaryService,createCloudinarySignature,detectImageType} from "../src/services/cloudinaryService.js";
import AppError from "../src/utils/AppError.js";

const config={CLOUDINARY_CLOUD_NAME:"campusfix-test",CLOUDINARY_API_KEY:"api-key",CLOUDINARY_API_SECRET:"api-secret"};
const png=Buffer.from([137,80,78,71,13,10,26,10,0]);

test("Cloudinary signatures are independent of parameter insertion order",()=>{
  assert.equal(createCloudinarySignature({timestamp:123,folder:"campusfix/issues"},"secret"),createCloudinarySignature({folder:"campusfix/issues",timestamp:123},"secret"));
});
test("image detection accepts JPEG, PNG and WebP signatures only",()=>{
  assert.equal(detectImageType(Buffer.from([255,216,255,0])),"image/jpeg");
  assert.equal(detectImageType(png),"image/png");
  assert.equal(detectImageType(Buffer.from("RIFF0000WEBP")),"image/webp");
  assert.equal(detectImageType(Buffer.from("<svg/>")),null);
});
test("upload signs Cloudinary request and returns its HTTPS asset reference",async()=>{
  let request;
  const service=createCloudinaryService({configuration:config,now:()=>123,createId:()=>"12345678-1234-4234-8234-123456789abc",fetchImpl:async(url,options)=>{
    request={url,options};
    return {ok:true,json:async()=>({public_id:"campusfix/issues/test",secure_url:"https://res.cloudinary.com/campusfix-test/image/upload/test.png"})};
  }});
  const asset=await service.uploadImage({buffer:png,mimeType:"image/png",issueId:"65f000000000000000000010"});
  assert.equal(asset.publicId,"campusfix/issues/test");
  assert.equal(request.url,"https://api.cloudinary.com/v1_1/campusfix-test/image/upload");
  assert.equal(request.options.body.get("api_key"),"api-key");
  assert.equal(request.options.body.get("timestamp"),"123");
  assert.ok(request.options.body.get("signature"));
});
test("upload rejects a mismatched file signature before making a network request",async()=>{
  let called=false;
  const service=createCloudinaryService({configuration:config,fetchImpl:async()=>{called=true;}});
  await assert.rejects(()=>service.uploadImage({buffer:Buffer.from("<svg/>"),mimeType:"image/png",issueId:"65f000000000000000000010"}),(e)=>e instanceof AppError&&e.code==="UNSUPPORTED_IMAGE_TYPE");
  assert.equal(called,false);
});
test("operations fail closed when Cloudinary credentials are missing",async()=>{
  const service=createCloudinaryService({configuration:{},fetchImpl:async()=>{throw new Error("unexpected");}});
  await assert.rejects(()=>service.uploadImage({buffer:png,mimeType:"image/png",issueId:"65f000000000000000000010"}),(e)=>e instanceof AppError&&e.statusCode===503);
});
test("delete signs the stored public ID and cache invalidation flag",async()=>{
  let body;
  const service=createCloudinaryService({configuration:config,now:()=>456,fetchImpl:async(_url,options)=>{body=options.body;return {ok:true,json:async()=>({result:"ok"})};}});
  const result=await service.deleteAsset("campusfix/issues/test");
  assert.equal(result.result,"ok");
  assert.equal(body.get("public_id"),"campusfix/issues/test");
  assert.equal(body.get("invalidate"),"true");
  assert.ok(body.get("signature"));
});
