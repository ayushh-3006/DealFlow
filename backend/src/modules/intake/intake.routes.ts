import { Router } from "express";
import { requireAuth, type AuthenticatedRequest } from "../../middleware/auth.js";
import { createRateLimiter, skipInTestEnv } from "../../middleware/rateLimit.js";
import { validate } from "../../middleware/validate.js";
import { extractIntakeHandler } from "./intake.controller.js";
import { intakeRequestBodySchema } from "./intake.schema.js";

const router = Router();

const intakeRateLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 10,
  message: "Too many AI intake requests. Please wait a minute before trying again.",
  keyGenerator: (req) => (req as AuthenticatedRequest).authUserId || req.ip || "unknown",
  skip: skipInTestEnv,
});

router.post(
  "/extract",
  requireAuth,
  intakeRateLimiter,
  validate({ body: intakeRequestBodySchema }),
  extractIntakeHandler
);

export default router;
