import test from "node:test";
import assert from "node:assert/strict";
import {createIssueImageService} from "../src/services/issueImageService.js";
import AppError from "../src/utils/AppError.js";

const owner={_id:"65f000000000000000000001",role:"student"};
const admin={_id:"65f000000000000000000002",role:"admin"};
const stranger={_id:"65f000000000000000000003",role:"student"};
const issueId="65f000000000000000000010";
const png=Buffer.from([137,80,78,71,13,10,26,10,0]);
const makeIssue=(extra={})=>({_id:issueId,reportedBy:owner._id,status:"pending",image:null,save:async function(){return this;},...extra});

test("owner can upload an image to their pending issue",async()=>{
  const issue=makeIssue();
  const service=createIssueImageService({issueModel:{findById:async()=>issue},imageStorage:{uploadImage:async()=>({url:"https://res.cloudinary.com/demo/image/upload/a.png",publicId:"asset-a"}),deleteAsset:async()=>{}}});
  await service.upload(issueId,{buffer:png,contentType:"image/png"},owner);
  assert.equal(issue.image.publicId,"asset-a");
});
test("another student cannot upload an image to an issue they do not own",async()=>{
  const service=createIssueImageService({issueModel:{findById:async()=>makeIssue()}});
  await assert.rejects(()=>service.upload(issueId,{buffer:png,contentType:"image/png"},stranger),(e)=>e instanceof AppError&&e.statusCode===403);
});
test("student cannot change image after issue review begins",async()=>{
  const service=createIssueImageService({issueModel:{findById:async()=>makeIssue({status:"under_review"})}});
  await assert.rejects(()=>service.upload(issueId,{buffer:png,contentType:"image/png"},owner),(e)=>e instanceof AppError&&e.statusCode===403);
});
test("administrator may manage an image on an issue in any workflow state",async()=>{
  const issue=makeIssue({status:"resolved"});
  const service=createIssueImageService({issueModel:{findById:async()=>issue},imageStorage:{uploadImage:async()=>({url:"https://res.cloudinary.com/demo/a.png",publicId:"admin-asset"}),deleteAsset:async()=>{}}});
  await service.upload(issueId,{buffer:png,contentType:"image/png"},admin);
  assert.equal(issue.image.publicId,"admin-asset");
});
test("upload rejects a declared MIME type that does not match the bytes",async()=>{
  const service=createIssueImageService({issueModel:{findById:async()=>makeIssue()}});
  await assert.rejects(()=>service.upload(issueId,{buffer:png,contentType:"image/jpeg"},owner),(e)=>e instanceof AppError&&e.code==="UNSUPPORTED_IMAGE_TYPE");
});
test("replacement persists the new asset before deleting the old asset",async()=>{
  const events=[];
  const issue=makeIssue({image:{url:"https://res.cloudinary.com/demo/old.png",publicId:"old"}});
  issue.save=async function(){events.push("save");return this;};
  const service=createIssueImageService({issueModel:{findById:async()=>issue},imageStorage:{uploadImage:async()=>{events.push("upload");return {url:"https://res.cloudinary.com/demo/new.png",publicId:"new"};},deleteAsset:async(id)=>events.push("delete:"+id)}});
  await service.upload(issueId,{buffer:png,contentType:"image/png"},owner);
  assert.deepEqual(events,["upload","save","delete:old"]);
});
test("failed database save removes the new orphaned Cloudinary asset",async()=>{
  const deleted=[];
  const issue=makeIssue({save:async()=>{throw new Error("database write failed");}});
  const service=createIssueImageService({issueModel:{findById:async()=>issue},imageStorage:{uploadImage:async()=>({url:"https://res.cloudinary.com/demo/new.png",publicId:"new"}),deleteAsset:async(id)=>deleted.push(id)}});
  await assert.rejects(()=>service.upload(issueId,{buffer:png,contentType:"image/png"},owner),/database write failed/);
  assert.deepEqual(deleted,["new"]);
});
test("remove clears the database reference before deleting the Cloudinary asset",async()=>{
  const events=[];
  const issue=makeIssue({image:{url:"https://res.cloudinary.com/demo/old.png",publicId:"old"}});
  issue.save=async function(){events.push("save");return this;};
  const service=createIssueImageService({issueModel:{findById:async()=>issue},imageStorage:{deleteAsset:async(id)=>events.push("delete:"+id)}});
  await service.remove(issueId,owner);
  assert.equal(issue.image,null);
  assert.deepEqual(events,["save","delete:old"]);
});
test("invalid issue IDs and missing issues are rejected",async()=>{
  const service=createIssueImageService({issueModel:{findById:async()=>null}});
  await assert.rejects(()=>service.remove("bad",owner),(e)=>e instanceof AppError&&e.code==="INVALID_IDENTIFIER");
  await assert.rejects(()=>service.remove(issueId,owner),(e)=>e instanceof AppError&&e.statusCode===404);
});
