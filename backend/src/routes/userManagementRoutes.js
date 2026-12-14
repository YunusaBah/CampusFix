import { Router } from "express";
import userManagementController from "../controllers/userManagementController.js";
import authenticate from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/authorizeRoles.js";
import validateRequest from "../middleware/validateRequest.js";
import validateQuery from "../middleware/validateQuery.js";
import validateParams from "../middleware/validateParams.js";
import { updateManagedUserSchema, userParamsSchema, userQuerySchema } from "../validators/userValidator.js";
const router = Router();
router.use(authenticate, authorizeRoles("admin"));
router.get("/", validateQuery(userQuerySchema), userManagementController.list);
router.route("/:id").all(validateParams(userParamsSchema))
  .get(userManagementController.getById)
  .patch(validateRequest(updateManagedUserSchema), userManagementController.update);
export default router;
