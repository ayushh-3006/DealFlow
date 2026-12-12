import { z } from "zod";
import { paginationQuerySchema } from "../../utils/pagination.js";

const nonEmptyTrimmedString = z.string().trim().min(1);
const stringArraySchema = z.array(z.string().trim().min(1));

export const listingTypeSchema = z.enum(["NEED", "OFFER"]);
export const priceBasisSchema = z.enum([
  "PER_UNIT",
  "PER_MONTH",
  "PER_VEHICLE_PER_MONTH",
  "TOTAL",
]);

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
  quantityUnit: nonEmptyTrimmedString.nullable().optional(),
  quantityPeriod: nonEmptyTrimmedString.nullable().optional(),
  minOrderValue: z.number().positive("minOrderValue must be positive").nullable().optional(),
  minOrderUnit: nonEmptyTrimmedString.nullable().optional(),
  priceMinInr: z.number().min(0, "priceMinInr must be 0 or greater").nullable().optional(),
  priceMaxInr: z.number().min(0, "priceMaxInr must be 0 or greater").nullable().optional(),
  priceBasis: priceBasisSchema.nullable().optional(),
  regions: stringArraySchema.default([]),
  requiredCertifications: stringArraySchema.default([]),
});

function hasValidPriceRange(data: {
  priceMinInr?: number | null;
  priceMaxInr?: number | null;
}): boolean {
  if (
    data.priceMinInr !== undefined &&
    data.priceMinInr !== null &&
    data.priceMaxInr !== undefined &&
    data.priceMaxInr !== null
  ) {
    return data.priceMaxInr >= data.priceMinInr;
  }
  return true;
}

export const createListingBodySchema = listingBaseObject.refine(hasValidPriceRange, {
  message: "priceMaxInr must be greater than or equal to priceMinInr",
  path: ["priceMaxInr"],
});

export const updateListingBodySchema = listingBaseObject
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update",
  })
  .refine(hasValidPriceRange, {
    message: "priceMaxInr must be greater than or equal to priceMinInr",
    path: ["priceMaxInr"],
  });

export const updateListingStatusBodySchema = z.object({
  isActive: z.boolean(),
});

export type ListListingsQuery = z.infer<typeof listListingsQuerySchema>;
export type CreateListingInput = z.infer<typeof createListingBodySchema>;
export type UpdateListingInput = z.infer<typeof updateListingBodySchema>;
export type UpdateListingStatusInput = z.infer<typeof updateListingStatusBodySchema>;
