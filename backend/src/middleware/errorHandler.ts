import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { ValidationError } from "./validate.js";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode = 500, isOperational = true) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.isOperational = isOperational;
  }
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

interface HttpBodyParserError extends Error {
  status?: number;
  type?: string;
}

function isBodyParserError(err: unknown): err is HttpBodyParserError {
  if (!(err instanceof Error)) {
    return false;
  }
  const candidate = err as HttpBodyParserError;
  return (
    typeof candidate.status === "number" &&
    (candidate.type === "entity.parse.failed" || candidate.type === "entity.too.large")
  );
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (res.headersSent) {
    return;
  }

  if (err instanceof ValidationError) {
    res.status(err.statusCode).json({
      success: false,
      error: err.message,
      details: err.details,
    });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: err.message,
    });
    return;
  }

  if (isBodyParserError(err)) {
    const statusCode = err.status ?? 400;
    const message =
      err.type === "entity.too.large"
        ? "Request payload exceeds size limit"
        : "Malformed JSON request body";
    res.status(statusCode).json({
      success: false,
      error: message,
    });
    return;
  }

  const errorMessage = err instanceof Error ? err.message : "Unknown error";
  if (env.NODE_ENV !== "test") {
    console.error(`[Error] ${errorMessage}`);
  }

  res.status(500).json({
    success: false,
    error: env.NODE_ENV === "production" ? "Internal server error" : errorMessage,
  });
}
