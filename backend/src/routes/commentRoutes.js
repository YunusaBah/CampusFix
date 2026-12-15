import { Router } from "express";
import commentController from "../controllers/commentController.js";
import authenticate from "../middleware/authMiddleware.js";
import validateRequest from "../middleware/validateRequest.js";
import validateQuery from "../middleware/validateQuery.js";
import validateParams from "../middleware/validateParams.js";
import {
  createCommentSchema,
  updateCommentSchema,
  commentIssueParamsSchema,
  commentParamsSchema,
  commentQuerySchema,
} from "../validators/commentValidator.js";

const router = Router();

// Authentication is attached only to declared endpoints. This allows unknown
// API paths to reach the application's standard 404 handler instead of
// returning an authentication error from a router-wide middleware.
router.route("/issues/:issueId/comments")
  .all(authenticate, validateParams(commentIssueParamsSchema))
  .get(validateQuery(commentQuerySchema), commentController.listByIssue)
  .post(validateRequest(createCommentSchema), commentController.create);

// A comment can be edited or deleted by its author or an administrator.
router.route("/comments/:id")
  .all(authenticate, validateParams(commentParamsSchema))
  .patch(validateRequest(updateCommentSchema), commentController.update)
  .delete(commentController.remove);

export default router;
