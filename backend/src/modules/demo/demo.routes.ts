import { Router } from "express";
import { createRateLimiter, skipInTestEnv } from "../../middleware/rateLimit.js";
import { validate } from "../../middleware/validate.js";
import {
  connectionIdParamSchema,
  createConnectionBodySchema,
  respondConnectionBodySchema,
} from "../connections/connections.schema.js";
import {
  createDemoConnectionHandler,
  getDemoWorkspaceHandler,
  resetDemoSessionHandler,
  respondDemoConnectionHandler,
} from "./demo.controller.js";

const router = Router();

router.use(
  createRateLimiter({
    windowMs: 60_000,
    maxRequests: 40,
    message: "Demo rate limit exceeded. Please wait a moment and try again.",
    skip: skipInTestEnv,
  })
);

router.get("/workspace", getDemoWorkspaceHandler);
router.post(
  "/connections",
  validate({ body: createConnectionBodySchema }),
  createDemoConnectionHandler
);
router.patch(
  "/connections/:id/respond",
  validate({ params: connectionIdParamSchema, body: respondConnectionBodySchema }),
  respondDemoConnectionHandler
);
router.post("/reset", resetDemoSessionHandler);

export default router;
