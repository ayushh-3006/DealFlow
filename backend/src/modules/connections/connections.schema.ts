import { z } from "zod";
import { paginationQuerySchema } from "../../utils/pagination.js";

const nonEmptyTrimmedString = z.string().trim().min(1);

export const connectionStatusSchema = z.enum(["PENDING", "ACCEPTED", "DECLINED"]);
export const respondStatusSchema = z.enum(["ACCEPTED", "DECLINED"]);

export const connectionIdParamSchema = z.object({
  id: nonEmptyTrimmedString,
});

export const createConnectionBodySchema = z.object({
  sourceListingId: nonEmptyTrimmedString,
  targetListingId: nonEmptyTrimmedString,
  introMessage: z
    .string()
    .trim()
    .min(10, "introMessage must be at least 10 characters")
    .max(1500, "introMessage must not exceed 1500 characters"),
});

export const listConnectionsQuerySchema = paginationQuerySchema.extend({
  status: connectionStatusSchema.optional(),
});

export const respondConnectionBodySchema = z.object({
  status: respondStatusSchema,
});

export type CreateConnectionInput = z.infer<typeof createConnectionBodySchema>;
export type ListConnectionsQuery = z.infer<typeof listConnectionsQuerySchema>;
export type RespondConnectionInput = z.infer<typeof respondConnectionBodySchema>;
