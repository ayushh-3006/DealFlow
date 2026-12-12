import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { getTrustSummaryHandler } from "./trust.controller.js";

const router = Router();

router.get("/summary", requireAuth, getTrustSummaryHandler);

export default router;
