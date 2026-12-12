import { Router, type Response } from "express";
import { requireAuth, type AuthenticatedRequest } from "../../middleware/auth.js";
import { AppError } from "../../middleware/errorHandler.js";

const router = Router();

router.get("/me", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  if (!req.authUserId) {
    throw new AppError("Authentication required", 401);
  }

  res.status(200).json({
    success: true,
    data: {
      clerkUserId: req.authUserId,
    },
  });
});

export default router;
