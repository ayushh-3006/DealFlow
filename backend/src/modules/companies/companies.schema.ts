import { z } from "zod";
import { paginationQuerySchema } from "../../utils/pagination.js";

const nonEmptyTrimmedString = z.string().trim().min(1);
const stringArraySchema = z
  .array(z.string().trim().min(1))
  .transform((items) => Array.from(new Set(items)));

export const businessPurposeSchema = z.enum(["BUYER", "SELLER", "COLLABORATOR"]);

export const companyIdParamSchema = z.object({
  id: nonEmptyTrimmedString,
});

export const listCompaniesQuerySchema = paginationQuerySchema.extend({
  industry: nonEmptyTrimmedString.optional(),
  state: nonEmptyTrimmedString.optional(),
  city: nonEmptyTrimmedString.optional(),
});

const purposesArraySchema = z
  .array(businessPurposeSchema)
  .min(1, "Select at least one business purpose")
  .transform((items) => Array.from(new Set(items)));

export const createCompanyBodySchema = z.object({
  name: z.string().trim().min(2, "name must be at least 2 characters").max(120),
  industry: z.string().trim().min(2, "industry must be at least 2 characters").max(100),
  city: z.string().trim().min(2, "city must be at least 2 characters").max(80),
  state: z.string().trim().min(2, "state must be at least 2 characters").max(80),
  employees: z.number().int().min(1, "employees must be a positive integer"),
  yearsActive: z.number().int().min(0, "yearsActive must be 0 or greater"),
  certifications: stringArraySchema.default([]),
  regionsServed: stringArraySchema.default([]),
  purposes: purposesArraySchema,
});

export const updateCompanyBodySchema = createCompanyBodySchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update",
  });

export type BusinessPurposeValue = z.infer<typeof businessPurposeSchema>;
export type ListCompaniesQuery = z.infer<typeof listCompaniesQuerySchema>;
export type CreateCompanyInput = z.infer<typeof createCompanyBodySchema>;
export type UpdateCompanyInput = z.infer<typeof updateCompanyBodySchema>;
