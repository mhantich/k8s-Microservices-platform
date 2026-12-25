import express from "express";
import { notFound } from "./middleware/notFound.middleware.js";
import { errorHandler } from "./middleware/error.middleware.js";
import { setupMetrics } from "./utils/metrics.js";

const app = express();

setupMetrics(app);
app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "healthy", service: "notification-service", timestamp: new Date().toISOString() });
});

// Readiness is separate from liveness: a DB outage should stop traffic, not restart the pod.
app.get("/ready", (_req, res) => { res.json({ status: "ready" }); });

app.use(notFound);
app.use(errorHandler);

export default app;
