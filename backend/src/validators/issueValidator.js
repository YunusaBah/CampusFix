import { z } from "zod";
import { ISSUE_PRIORITIES, ISSUE_STATUSES } from "../models/Issue.js";

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "A valid resource ID is required");
const dateOnlySchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the YYYY-MM-DD date format")
  .refine((value) => {
    const parsed = new Date(value + "T00:00:00.000Z");
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }, "Provide a valid calendar date");

const issueFields = {
  title: z.string().trim().min(5).max(120),
  description: z.string().trim().min(20).max(5000),
  category: objectIdSchema,
  location: z.string().trim().min(2).max(160),
  priority: z.enum(ISSUE_PRIORITIES),
};

export const createIssueSchema = z.object(issueFields).strict();
export const updateIssueSchema = z.object({
  title: issueFields.title.optional(),
  description: issueFields.description.optional(),
  category: issueFields.category.optional(),
  location: issueFields.location.optional(),
  priority: issueFields.priority.optional(),
}).strict().refine((value) => Object.keys(value).length > 0, { message: "At least one editable issue field must be provided" });
export const updateIssueStatusSchema = z.object({
  status: z.enum(ISSUE_STATUSES),
  note: z.string().trim().max(1000).optional().default(""),
}).strict().superRefine((value, context) => {
  if (["resolved", "rejected"].includes(value.status) && value.note.length < 10) {
    context.addIssue({ code: "custom", path: ["note"], message: "Provide at least 10 characters explaining the resolution or rejection" });
  }
});
export const assignIssueSchema = z.object({
  assignedTo: objectIdSchema,
  note: z.string().trim().max(500).optional().default(""),
}).strict();
export const issueParamsSchema = z.object({ id: objectIdSchema }).strict();
export const issueQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z.enum(ISSUE_STATUSES).optional(),
  priority: z.enum(ISSUE_PRIORITIES).optional(),
  category: objectIdSchema.optional(),
  search: z.string().trim().min(1).max(100).optional(),
  dateFrom: dateOnlySchema.optional(),
  dateTo: dateOnlySchema.optional(),
  // Keep legacy sort values working while supporting explicit field/direction.
  sort: z.enum(["newest", "oldest"]).default("newest"),
  sortBy: z.enum(["createdAt", "updatedAt", "priority", "ticketNumber"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional(),
}).strict().superRefine((value, context) => {
  if (value.dateFrom && value.dateTo && value.dateFrom > value.dateTo) {
    context.addIssue({ code: "custom", path: ["dateTo"], message: "dateTo must be on or after dateFrom" });
  }
});
