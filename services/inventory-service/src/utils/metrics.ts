import client from "prom-client";
import type { Express } from "express";

client.collectDefaultMetrics();

const duration = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "HTTP request duration",
  labelNames: ["method", "route", "status"],
});

export const setupMetrics = (app: Express) => {
  app.use((req, res, next) => {
    const end = duration.startTimer();
    res.on("finish", () => {
      // Route pattern, not the raw URL: IDs in labels would explode metric cardinality.
      const route = req.route ? `${req.baseUrl}${req.route.path}` : "unmatched";
      end({ method: req.method, route, status: res.statusCode });
    });
    next();
  });
  app.get("/metrics", async (_req, res) => {
    res.type(client.register.contentType).send(await client.register.metrics());
  });
};
