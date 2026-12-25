import express from "express";
import { notFound } from "./middleware/notFound.middleware.js";
import { errorHandler } from "./middleware/error.middleware.js";
import { setupMetrics } from "./utils/metrics.js";
import { prisma } from "./config/prisma.js";
import { listStock } from "./services/inventory.service.js";
import asyncHandler from "./utils/asyncHandler.js";
import { sendSuccess } from "./utils/response.js";

const app = express();

setupMetrics(app);
app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "healthy", service: "inventory-service", timestamp: new Date().toISOString() });
});

// Readiness is separate from liveness: a DB outage should stop traffic, not restart the pod.
app.get("/ready", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ready" });
  } catch {
    res.status(503).json({ status: "not ready" });
  }
});

app.get("/api/inventory", asyncHandler(async (_req, res) => sendSuccess(res, 200, "Stock", await listStock())));

app.use(notFound);
app.use(errorHandler);

export default app;
