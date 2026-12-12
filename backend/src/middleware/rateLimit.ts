import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { AppError } from "./errorHandler.js";

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

export interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  message?: string;
  keyGenerator?: (req: Request) => string;
  skip?: (req: Request) => boolean;
}

const MAX_TRACKED_KEYS = 5000;

function pruneExpiredBuckets(buckets: Map<string, RateLimitBucket>, now: number): void {
  for (const [key, entry] of buckets.entries()) {
    if (entry.resetAt <= now) {
      buckets.delete(key);
    }
  }
  while (buckets.size >= MAX_TRACKED_KEYS) {
    const oldestKey = buckets.keys().next().value;
    if (!oldestKey) break;
    buckets.delete(oldestKey);
  }
}

/**
 * Lightweight, memory-bounded fixed-window rate limiter without external dependencies.
 * Automatically bypassed when NODE_ENV === "test" unless explicitly tested via createRateLimiter.
 */
export function createRateLimiter(options: RateLimitOptions) {
  const buckets = new Map<string, RateLimitBucket>();

  return (req: Request, res: Response, next: NextFunction): void => {
    if (options.skip?.(req)) {
      next();
      return;
    }

    const now = Date.now();
    if (buckets.size > 500) {
      pruneExpiredBuckets(buckets, now);
    }

    const key = options.keyGenerator ? options.keyGenerator(req) : req.ip || "unknown";
    const existing = buckets.get(key);

    if (!existing || existing.resetAt <= now) {
      const resetAt = now + options.windowMs;
      buckets.set(key, { count: 1, resetAt });
      res.setHeader("X-RateLimit-Limit", String(options.maxRequests));
      res.setHeader("X-RateLimit-Remaining", String(Math.max(0, options.maxRequests - 1)));
      next();
      return;
    }

    existing.count += 1;
    const remaining = Math.max(0, options.maxRequests - existing.count);
    res.setHeader("X-RateLimit-Limit", String(options.maxRequests));
    res.setHeader("X-RateLimit-Remaining", String(remaining));

    if (existing.count > options.maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSeconds));
      next(new AppError(options.message ?? "Too many requests, please try again later", 429));
      return;
    }

    next();
  };
}

export const skipInTestEnv = (): boolean => env.NODE_ENV === "test";
