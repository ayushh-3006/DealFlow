import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { getEvaluationReportHandler } from "./evaluation.controller.js";

const router = Router();

router.get("/report", requireAuth, getEvaluationReportHandler);

export default router;
