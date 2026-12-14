import mongoose from "mongoose";
import Category from "../models/Category.js";
import AppError from "../utils/AppError.js";
const found=v=>{if(!v)throw new AppError("Category was not found",404,"CATEGORY_NOT_FOUND");return v;};
const escapeRegex=v=>v.replace(/[.*+?^$|(){}[\]\\]/g,"\\$&");
export const createCategoryService=({categoryModel=Category}={})=>{
 const list=async(filters,includeInactive=false)=>{
  const query={};
  if(!includeInactive||filters.status==="active")query.isActive=true;else if(filters.status==="inactive")query.isActive=false;
  if(filters.search){const term=escapeRegex(filters.search);query.$or=[{name:{$regex:term,$options:"i"}},{description:{$regex:term,$options:"i"}}];}
  const sort=filters.sort==="name"?{name:1}:filters.sort==="oldest"?{createdAt:1}:filters.sort==="newest"?{createdAt:-1}:{sortOrder:1,name:1};
  return categoryModel.find(query).sort(sort);
 };
 const getById=async(id,includeInactive=false)=>{
  if(!mongoose.isValidObjectId(id))throw new AppError("The supplied category identifier is invalid",400,"INVALID_IDENTIFIER");
  const category=found(await categoryModel.findById(id));
  if(!includeInactive&&!category.isActive)throw new AppError("Category was not found",404,"CATEGORY_NOT_FOUND");
  return category;
 };
 const create=async(input,actor)=>categoryModel.create({...input,createdBy:actor._id??actor.id});
 const update=async(id,input)=>{
  if(!mongoose.isValidObjectId(id))throw new AppError("The supplied category identifier is invalid",400,"INVALID_IDENTIFIER");
  const category=found(await categoryModel.findById(id));
  for(const field of ["name","description","color","icon","sortOrder","isActive"])if(Object.hasOwn(input,field))category[field]=input[field];
  await category.save();return category;
 };
 const remove=async(id)=>{
  if(!mongoose.isValidObjectId(id))throw new AppError("The supplied category identifier is invalid",400,"INVALID_IDENTIFIER");
  const category=found(await categoryModel.findById(id));
  if(!category.isActive)throw new AppError("Category is already inactive",409,"CATEGORY_ALREADY_INACTIVE");
  category.isActive=false;await category.save();return category;
 };
 return Object.freeze({list,getById,create,update,remove});
};
export default createCategoryService();