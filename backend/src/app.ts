import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env.js";
import { clerkAuthMiddleware } from "./middleware/auth.js";
import { AppError, errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { createRateLimiter, skipInTestEnv } from "./middleware/rateLimit.js";
import assistantRouter from "./modules/assistant/assistant.routes.js";
import authRouter from "./modules/auth/auth.routes.js";
import companiesRouter from "./modules/companies/companies.routes.js";
import connectionsRouter from "./modules/connections/connections.routes.js";
import demoRouter from "./modules/demo/demo.routes.js";
import evaluationRouter from "./modules/evaluation/evaluation.routes.js";
import intakeRouter from "./modules/intake/intake.routes.js";
import listingsRouter from "./modules/listings/listings.routes.js";
import matchesRouter from "./modules/matching/matching.routes.js";
import trustRouter from "./modules/trust/trust.routes.js";

const app = express();

app.set("trust proxy", 1);
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }
      if (env.CORS_ORIGIN.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new AppError("CORS origin not allowed", 403));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Authorization", "Content-Type", "x-demo-session"],
    credentials: false,
  })
);
app.use(express.json({ limit: "100kb" }));
app.use(
  "/api/v1",
  createRateLimiter({
    windowMs: 60_000,
    maxRequests: 120,
    skip: (req) => skipInTestEnv() || req.path === "/health",
  })
);
app.use(clerkAuthMiddleware);

app.get("/api/v1/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "DealFlow API is running",
  });
});

app.use("/api/v1/assistant", assistantRouter);
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/companies", companiesRouter);
app.use("/api/v1/connections", connectionsRouter);
app.use("/api/v1/demo", demoRouter);
app.use("/api/v1/evaluation", evaluationRouter);
app.use("/api/v1/intake", intakeRouter);
app.use("/api/v1/listings", listingsRouter);
app.use("/api/v1/matches", matchesRouter);
app.use("/api/v1/trust", trustRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
