import { z } from "zod";
import { paginationQuerySchema } from "../../utils/pagination.js";
import {
  CANONICAL_PERIODS,
  CANONICAL_UNITS,
  normalizePeriod,
  normalizeUnit,
} from "../../utils/units.js";

const nonEmptyTrimmedString = z.string().trim().min(1);
const stringArraySchema = z
  .array(z.string().trim().min(1))
  .transform((items) => Array.from(new Set(items)));

export const listingTypeSchema = z.enum(["NEED", "OFFER"]);
export const priceBasisSchema = z.enum([
  "PER_UNIT",
  "PER_MONTH",
  "PER_VEHICLE_PER_MONTH",
  "TOTAL",
]);

export const canonicalUnitSchema = z
  .string()
  .trim()
  .min(1, "Unit must not be empty")
  .transform((value, ctx) => {
    const normalized = normalizeUnit(value);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Unsupported unit "${value}". Allowed units: ${CANONICAL_UNITS.join(", ")}`,
      });
      return z.NEVER;
    }
    return normalized;
  });

export const canonicalPeriodSchema = z
  .string()
  .trim()
  .min(1, "Period must not be empty")
  .transform((value, ctx) => {
    const normalized = normalizePeriod(value);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Unsupported period "${value}". Allowed periods: ${CANONICAL_PERIODS.join(", ")}`,
      });
      return z.NEVER;
    }
    return normalized;
  });

export const listingIdParamSchema = z.object({
  id: nonEmptyTrimmedString,
});

export const listListingsQuerySchema = paginationQuerySchema.extend({
  type: listingTypeSchema.optional(),
  category: nonEmptyTrimmedString.optional(),
  company: nonEmptyTrimmedString.optional(),
  region: nonEmptyTrimmedString.optional(),
});

const listingBaseObject = z.object({
  type: listingTypeSchema,
  title: z.string().trim().min(3, "title must be at least 3 characters").max(160),
  description: z.string().trim().min(10, "description must be at least 10 characters").max(2000),
  category: z.string().trim().min(2, "category must be at least 2 characters").max(100),
  quantityValue: z.number().positive("quantityValue must be positive").nullable().optional(),
  quantityUnit: canonicalUnitSchema.nullable().optional(),
  quantityPeriod: canonicalPeriodSchema.nullable().optional(),
  minOrderValue: z.number().positive("minOrderValue must be positive").nullable().optional(),
  minOrderUnit: canonicalUnitSchema.nullable().optional(),
  priceMinInr: z.number().min(0, "priceMinInr must be 0 or greater").nullable().optional(),
  priceMaxInr: z.number().min(0, "priceMaxInr must be 0 or greater").nullable().optional(),
  priceBasis: priceBasisSchema.nullable().optional(),
  regions: stringArraySchema.default([]),
  requiredCertifications: stringArraySchema.default([]),
});

export function validateListingConsistency(
  data: {
    quantityValue?: number | null;
    quantityUnit?: string | null;
    minOrderValue?: number | null;
    minOrderUnit?: string | null;
    priceMinInr?: number | null;
    priceMaxInr?: number | null;
    priceBasis?: string | null;
  },
  ctx: z.RefinementCtx
): void {
  const hasQtyVal = data.quantityValue !== undefined && data.quantityValue !== null;
  const hasQtyUnit = data.quantityUnit !== undefined && data.quantityUnit !== null;
  if (hasQtyVal !== hasQtyUnit) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "quantityValue and quantityUnit must be provided together",
      path: [hasQtyVal ? "quantityUnit" : "quantityValue"],
    });
  }

  const hasMoqVal = data.minOrderValue !== undefined && data.minOrderValue !== null;
  const hasMoqUnit = data.minOrderUnit !== undefined && data.minOrderUnit !== null;
  if (hasMoqVal !== hasMoqUnit) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "minOrderValue and minOrderUnit must be provided together",
      path: [hasMoqVal ? "minOrderUnit" : "minOrderValue"],
    });
  }

  const hasPriceMin = data.priceMinInr !== undefined && data.priceMinInr !== null;
  const hasPriceMax = data.priceMaxInr !== undefined && data.priceMaxInr !== null;

  if (hasPriceMin && hasPriceMax && (data.priceMaxInr as number) < (data.priceMinInr as number)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "priceMaxInr must be greater than or equal to priceMinInr",
      path: ["priceMaxInr"],
    });
  }

  if ((hasPriceMin || hasPriceMax) && !data.priceBasis) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "priceBasis is required when priceMinInr or priceMaxInr is provided",
      path: ["priceBasis"],
    });
  }
}

export const createListingBodySchema = listingBaseObject.superRefine(validateListingConsistency);

export const updateListingBodySchema = listingBaseObject
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update",
  })
  .superRefine((data, ctx) => {
    if (
      data.priceMinInr !== undefined &&
      data.priceMinInr !== null &&
      data.priceMaxInr !== undefined &&
      data.priceMaxInr !== null &&
      data.priceMaxInr < data.priceMinInr
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "priceMaxInr must be greater than or equal to priceMinInr",
        path: ["priceMaxInr"],
      });
    }
  });

export const updateListingStatusBodySchema = z.object({
  isActive: z.boolean(),
});

export type ListListingsQuery = z.infer<typeof listListingsQuerySchema>;
export type CreateListingInput = z.infer<typeof createListingBodySchema>;
export type UpdateListingInput = z.infer<typeof updateListingBodySchema>;
export type UpdateListingStatusInput = z.infer<typeof updateListingStatusBodySchema>;
