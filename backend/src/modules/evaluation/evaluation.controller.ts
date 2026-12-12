import type { Response } from "express";
import type { AuthenticatedRequest } from "../../middleware/auth.js";
import { AppError } from "../../middleware/errorHandler.js";
import { generateMatchingEvaluationReport } from "./evaluation.service.js";

export async function getEvaluationReportHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.authUserId) {
    throw new AppError("Authentication required", 401);
  }

  const report = await generateMatchingEvaluationReport();
  res.status(200).json({
    success: true,
    data: report,
  });
}
