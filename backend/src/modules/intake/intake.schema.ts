import { z } from "zod";
import {
  canonicalPeriodSchema,
  canonicalUnitSchema,
  listingTypeSchema,
  priceBasisSchema,
  validateListingConsistency,
} from "../listings/listings.schema.js";

export const intakeRequestBodySchema = z.object({
  text: z
    .string()
    .trim()
    .min(15, "Describe your business need or offer in at least 15 characters")
    .max(3000, "Description must not exceed 3000 characters"),
});

const stringListSchema = z
  .array(z.string().trim().min(1))
  .default([])
  .transform((items) => Array.from(new Set(items)));

export const extractedListingDraftSchema = z
  .object({
    type: listingTypeSchema,
    title: z.string().trim().min(3).max(160),
    description: z.string().trim().min(10).max(2000),
    category: z.string().trim().min(2).max(100),
    quantityValue: z.number().positive().nullable().default(null),
    quantityUnit: canonicalUnitSchema.nullable().default(null),
    quantityPeriod: canonicalPeriodSchema.nullable().default(null),
    minOrderValue: z.number().positive().nullable().default(null),
    minOrderUnit: canonicalUnitSchema.nullable().default(null),
    priceMinInr: z.number().min(0).nullable().default(null),
    priceMaxInr: z.number().min(0).nullable().default(null),
    priceBasis: priceBasisSchema.nullable().default(null),
    regions: stringListSchema,
    requiredCertifications: stringListSchema,
    needsConfirmation: stringListSchema,
  })
  .superRefine(validateListingConsistency);

export const extractedIntakeSchema = z.object({
  listings: z.array(extractedListingDraftSchema).min(1).max(4),
  ambiguities: stringListSchema,
});

export type IntakeRequestInput = z.infer<typeof intakeRequestBodySchema>;
export type ExtractedListingDraft = z.infer<typeof extractedListingDraftSchema>;
export type ExtractedIntakeResult = z.infer<typeof extractedIntakeSchema>;
