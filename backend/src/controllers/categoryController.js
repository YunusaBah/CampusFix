import categoryService from "../services/categoryService.js";
import {sendSuccess} from "../utils/apiResponse.js";
export const createCategoryController=(service=categoryService)=>({
 list:async(req,res)=>sendSuccess(res,{message:"Categories retrieved successfully",data:{categories:await service.list(req.validatedQuery,req.user.role==="admin")}}),
 getById:async(req,res)=>sendSuccess(res,{message:"Category retrieved successfully",data:{category:await service.getById(req.validatedParams.id,req.user.role==="admin")}}),
 create:async(req,res)=>sendSuccess(res,{statusCode:201,message:"Category created successfully",data:{category:await service.create(req.body,req.user)}}),
 update:async(req,res)=>sendSuccess(res,{message:"Category updated successfully",data:{category:await service.update(req.validatedParams.id,req.body)}}),
 remove:async(req,res)=>sendSuccess(res,{message:"Category deactivated successfully",data:{category:await service.remove(req.validatedParams.id)}}),
});
export default createCategoryController();