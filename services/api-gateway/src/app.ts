import express from "express";
import rateLimit from "express-rate-limit";
import { createProxyMiddleware } from "http-proxy-middleware";
import { notFound } from "./middleware/notFound.middleware.js";
import { errorHandler } from "./middleware/error.middleware.js";
import { setupMetrics } from "./utils/metrics.js";

const app = express();
// Trust X-Forwarded-For only from private-network proxies (NGINX, ingress).
app.set("trust proxy", "loopback, linklocal, uniquelocal");
setupMetrics(app);

app.get("/health", (_req, res) => { res.json({ status: "healthy", service: "api-gateway" }); });
app.get("/ready", (_req, res) => { res.json({ status: "ready" }); });

// Counters are per pod. Use a Redis store if you need one limit across replicas.
app.use(["/api/auth/login", "/api/auth/register"], rateLimit({ windowMs: 60_000, limit: 20 }));

const routes: Record<string, string> = {
  "/api/auth": process.env.AUTH_URL ?? "http://localhost:3001",
  "/api/orders": process.env.ORDER_URL ?? "http://localhost:3002",
  "/api/products": process.env.PRODUCT_URL ?? "http://localhost:3003",
  "/api/inventory": process.env.INVENTORY_URL ?? "http://localhost:3004",
};

// No express.json() here: the request body is streamed through untouched.
for (const [path, target] of Object.entries(routes)) {
  app.use(createProxyMiddleware({ target, pathFilter: path, changeOrigin: true, proxyTimeout: 10_000 }));
}

app.use(notFound);
app.use(errorHandler);

export default app;
