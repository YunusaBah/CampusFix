import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Category from "../src/models/Category.js";
test("category generates a normalized slug and defaults",async()=>{
 const doc=new Category({name:"Water & Plumbing",createdBy:new mongoose.Types.ObjectId()});await doc.validate();
 assert.equal(doc.slug,"water-plumbing");assert.equal(doc.isActive,true);assert.equal(doc.color,"#64748b");assert.equal(doc.sortOrder,0);
});
test("category validates required fields and color",async()=>{
 const doc=new Category({name:"x",color:"red"});await assert.rejects(doc.validate(),e=>Boolean(e.errors.name&&e.errors.createdBy&&e.errors.color));
});
test("category indexes enforce unique slugs and active ordering",()=>{
 const indexes=Category.schema.indexes();assert.ok(indexes.some(([k,o])=>k.slug===1&&o.unique));assert.ok(indexes.some(([k])=>k.isActive===1&&k.sortOrder===1));
});