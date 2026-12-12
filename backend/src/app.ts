import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env.js";
import { clerkAuthMiddleware } from "./middleware/auth.js";
import { AppError, errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import companiesRouter from "./modules/companies/companies.routes.js";
import listingsRouter from "./modules/listings/listings.routes.js";

const app = express();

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
    allowedHeaders: ["Authorization", "Content-Type"],
    credentials: false,
  })
);
app.use(express.json({ limit: "100kb" }));
app.use(clerkAuthMiddleware);

app.get("/api/v1/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "DealFlow API is running",
  });
});

app.use("/api/v1/companies", companiesRouter);
app.use("/api/v1/listings", listingsRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
