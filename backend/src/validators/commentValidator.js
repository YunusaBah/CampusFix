import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "A valid resource identifier is required");

export const createCommentSchema = z.object({
  body: z.string().trim().min(2).max(2000),
}).strict();

export const updateCommentSchema = z.object({
  body: z.string().trim().min(2).max(2000),
}).strict();

export const commentIssueParamsSchema = z.object({ issueId: objectId }).strict();
export const commentParamsSchema = z.object({ id: objectId }).strict();

export const commentQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.enum(["oldest", "newest"]).default("oldest"),
}).strict();
