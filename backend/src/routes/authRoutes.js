import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import authController from "../controllers/authController.js";
import authenticate from "../middleware/authMiddleware.js";
import validateRequest from "../middleware/validateRequest.js";
import { registerSchema, loginSchema } from "../validators/authValidator.js";

const router = Router();

// Slow repeated credential attempts without limiting unrelated API traffic.
const authenticationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again later.",
    code: "AUTH_RATE_LIMITED",
  },
});

router.post("/register", authenticationLimiter, validateRequest(registerSchema), authController.register);
router.post("/login", authenticationLimiter, validateRequest(loginSchema), authController.login);
router.get("/me", authenticate, (req, res) => {
  const user = req.user.toJSON();
  return res.status(200).json({
    success: true,
    message: "Authenticated user retrieved successfully",
    data: { user },
  });
});

export default router;
