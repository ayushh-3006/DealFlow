import type { Response } from "express";
import type { AuthenticatedRequest } from "../../middleware/auth.js";
import { AppError } from "../../middleware/errorHandler.js";
import { getValidated } from "../../middleware/validate.js";
import type { IntakeRequestInput } from "./intake.schema.js";
import * as intakeService from "./intake.service.js";

export async function extractIntakeHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.authUserId) {
    throw new AppError("Authentication required", 401);
  }

  const { body } = getValidated<Record<string, string>, Record<string, unknown>, IntakeRequestInput>(
    req
  );
  const result = await intakeService.extractBusinessIntake(req.authUserId, body.text);

  res.status(200).json({
    success: true,
    data: result,
  });
}
