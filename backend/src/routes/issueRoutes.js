import { Router } from "express";
import issueController from "../controllers/issueController.js";
import authenticate from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/authorizeRoles.js";
import validateRequest from "../middleware/validateRequest.js";
import validateQuery from "../middleware/validateQuery.js";
import validateParams from "../middleware/validateParams.js";
import { createIssueSchema, updateIssueSchema, updateIssueStatusSchema, assignIssueSchema, issueParamsSchema, issueQuerySchema } from "../validators/issueValidator.js";

const router = Router();
router.use(authenticate);

router.route("/")
  .post(authorizeRoles("student"), validateRequest(createIssueSchema), issueController.create)
  .get(validateQuery(issueQuerySchema), issueController.list);

// Keep this named route before /:id so it is not interpreted as an issue identifier.
router.get("/assignment-workload", authorizeRoles("admin"), issueController.assignmentWorkload);

router.route("/:id")
  .all(validateParams(issueParamsSchema))
  .get(issueController.getById)
  .put(validateRequest(updateIssueSchema), issueController.update)
  .delete(issueController.remove);

router.patch("/:id/assign", authorizeRoles("admin"), validateParams(issueParamsSchema), validateRequest(assignIssueSchema), issueController.assign);
router.patch("/:id/status", authorizeRoles("admin", "maintenance"), validateParams(issueParamsSchema), validateRequest(updateIssueStatusSchema), issueController.updateStatus);

export default router;
