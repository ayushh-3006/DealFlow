import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { extractIntakeHandler } from "./intake.controller.js";
import { intakeRequestBodySchema } from "./intake.schema.js";

const router = Router();

router.post(
  "/extract",
  requireAuth,
  validate({ body: intakeRequestBodySchema }),
  extractIntakeHandler
);

export default router;
