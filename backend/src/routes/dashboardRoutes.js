import { Router } from "express";
import dashboardController from "../controllers/dashboardController.js";
import authenticate from "../middleware/authMiddleware.js";

const router = Router();

// The service derives the data scope from req.user; clients cannot request
// another user's dashboard by supplying a user ID or role in query parameters.
router.get("/", authenticate, dashboardController.getSummary);

export default router;
