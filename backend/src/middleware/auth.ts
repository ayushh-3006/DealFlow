import { clerkMiddleware, getAuth } from "@clerk/express";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import { env } from "../config/env.js";
import { AppError } from "./errorHandler.js";

export interface AuthenticatedRequest extends Request {
  authUserId?: string;
}

export function isClerkConfigured(): boolean {
  return Boolean(env.CLERK_PUBLISHABLE_KEY && env.CLERK_SECRET_KEY);
}

const clerkHandler: RequestHandler = isClerkConfigured()
  ? clerkMiddleware({
      publishableKey: env.CLERK_PUBLISHABLE_KEY,
      secretKey: env.CLERK_SECRET_KEY,
    })
  : (_req: Request, _res: Response, next: NextFunction) => {
      next();
    };

export const clerkAuthMiddleware: RequestHandler = clerkHandler;

export function requireAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  if (!isClerkConfigured()) {
    next(
      new AppError(
        "Authentication service is not configured (CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY are required)",
        503
      )
    );
    return;
  }

  const auth = getAuth(req);
  if (!auth.userId) {
    next(new AppError("Authentication required", 401));
    return;
  }

  req.authUserId = auth.userId;
  next();
}
