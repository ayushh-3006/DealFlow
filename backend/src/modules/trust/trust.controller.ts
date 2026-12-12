import type { Response } from "express";
import type { AuthenticatedRequest } from "../../middleware/auth.js";
import { AppError } from "../../middleware/errorHandler.js";
import * as trustService from "./trust.service.js";

export async function getTrustSummaryHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.authUserId) {
    throw new AppError("Authentication required", 401);
  }

  const summary = await trustService.getOwnTrustSummary(req.authUserId);
  res.status(200).json({
    success: true,
    data: summary,
  });
}
