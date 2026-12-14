import {z} from "zod";
const id=z.string().regex(/^[a-f\d]{24}$/i,"A valid category identifier is required");
const fields={name:z.string().trim().min(2).max(60),description:z.string().trim().max(300).optional().default(""),color:z.string().regex(/^#[0-9a-fA-F]{6}$/).optional().default("#64748b"),icon:z.string().trim().min(1).max(50).optional().default("tag"),sortOrder:z.number().int().min(0).max(10000).optional().default(0)};
export const createCategorySchema=z.object(fields).strict();
export const updateCategorySchema=z.object({name:fields.name.optional(),description:z.string().trim().max(300).optional(),color:z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),icon:z.string().trim().min(1).max(50).optional(),sortOrder:z.number().int().min(0).max(10000).optional(),isActive:z.boolean().optional()}).strict().refine(v=>Object.keys(v).length>0,{message:"At least one category field must be provided"});
export const categoryParamsSchema=z.object({id}).strict();
export const categoryQuerySchema=z.object({search:z.string().trim().max(100).optional(),status:z.enum(["active","inactive","all"]).default("active"),sort:z.enum(["name","oldest","newest","custom"]).default("custom")}).strict();