import "dotenv/config";
import app from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/prisma.js";
import { connectProducer, disconnectKafka } from "./config/kafka.js";
import { startConsumers } from "./consumers/index.js";
import { startOutboxWorker } from "./publishers/outbox.js";
import { seedStock } from "./services/inventory.service.js";

const PORT = Number(process.env.PORT) || 3004;

const start = async () => {
  await connectDatabase();
  await connectProducer(["orders.events", "orders.commands", "inventory.events", "payment.events", "orders.status"]);
  await startConsumers();
  const stopOutbox = startOutboxWorker("inventory.events");
  await seedStock();

  const server = app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || "development"}`);
  });

  const shutdown = (signal: string) => {
    console.log(`\n${signal} received, shutting down...`);
    server.close(async () => {
      stopOutbox();
      await disconnectKafka();
      await disconnectDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
};

start().catch((error) => {
  console.error("❌ Failed to start server:", error);
  process.exit(1);
});
