import { prisma } from "../../config/prisma.js";
import { AppError } from "../../middleware/errorHandler.js";
import { extractListingsWithGroq } from "./groq.adapter.js";
import type { ExtractedIntakeResult } from "./intake.schema.js";

export type IntakeExtractorFn = (text: string) => Promise<ExtractedIntakeResult>;

export async function extractBusinessIntake(
  clerkUserId: string,
  text: string,
  extractor: IntakeExtractorFn = extractListingsWithGroq
): Promise<ExtractedIntakeResult> {
  const company = await prisma.company.findUnique({
    where: { clerkUserId },
    select: { id: true },
  });

  if (!company) {
    throw new AppError("Complete company onboarding before using AI intake", 403);
  }

  return extractor(text);
}
