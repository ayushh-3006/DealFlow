import type { NextFunction, Request, Response } from "express";
import { z, type ZodType } from "zod";

export class ValidationError extends Error {
  public readonly statusCode = 400;
  public readonly details: { field: string; message: string }[];

  constructor(details: { field: string; message: string }[]) {
    super("Validation failed");
    this.name = "ValidationError";
    this.details = details;
  }
}

interface ValidationSchemas {
  params?: ZodType;
  query?: ZodType;
  body?: ZodType;
}

export interface ValidatedRequest<
  TParams = Record<string, string>,
  TQuery = Record<string, unknown>,
  TBody = unknown,
> extends Request {
  validated: {
    params: TParams;
    query: TQuery;
    body: TBody;
  };
}

function formatZodIssues(error: z.ZodError, prefix: string): { field: string; message: string }[] {
  return error.issues.map((issue) => {
    const path = issue.path.length > 0 ? `${prefix}.${issue.path.join(".")}` : prefix;
    return {
      field: path,
      message: issue.message,
    };
  });
}

export function validate(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const details: { field: string; message: string }[] = [];
    const validated: { params: unknown; query: unknown; body: unknown } = {
      params: req.params,
      query: req.query,
      body: req.body,
    };

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        details.push(...formatZodIssues(result.error, "params"));
      } else {
        validated.params = result.data;
      }
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        details.push(...formatZodIssues(result.error, "query"));
      } else {
        validated.query = result.data;
      }
    }

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        details.push(...formatZodIssues(result.error, "body"));
      } else {
        validated.body = result.data;
      }
    }

    if (details.length > 0) {
      next(new ValidationError(details));
      return;
    }

    (req as ValidatedRequest).validated = validated as ValidatedRequest["validated"];
    next();
  };
}

export function getValidated<
  TParams = Record<string, string>,
  TQuery = Record<string, unknown>,
  TBody = unknown,
>(req: Request): { params: TParams; query: TQuery; body: TBody } {
  return (req as ValidatedRequest<TParams, TQuery, TBody>).validated;
}
