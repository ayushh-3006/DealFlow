import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { getMatchesHandler } from "./matching.controller.js";

const router = Router();

router.get("/", requireAuth, getMatchesHandler);

export default router;
