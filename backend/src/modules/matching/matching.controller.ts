import type { Response } from "express";
import type { AuthenticatedRequest } from "../../middleware/auth.js";
import { AppError } from "../../middleware/errorHandler.js";
import * as matchingService from "./matching.service.js";

export async function getMatchesHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.authUserId) {
    throw new AppError("Authentication required", 401);
  }

  const result = await matchingService.getMatchesForClerkUser(req.authUserId);
  res.status(200).json({
    success: true,
    data: result,
  });
}
