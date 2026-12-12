import { Router } from "express";
import { createRateLimiter, skipInTestEnv } from "../../middleware/rateLimit.js";
import { validate } from "../../middleware/validate.js";
import { assistantChatHandler } from "./assistant.controller.js";
import { assistantChatBodySchema } from "./assistant.schema.js";

const router = Router();

const assistantRateLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 15,
  message: "Too many assistant questions. Please wait a minute before trying again.",
  skip: skipInTestEnv,
});

router.post(
  "/chat",
  assistantRateLimiter,
  validate({ body: assistantChatBodySchema }),
  assistantChatHandler
);

export default router;
