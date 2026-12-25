import "dotenv/config";
import app from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/prisma.js";
import { seedProducts } from "./services/product.service.js";

const PORT = Number(process.env.PORT) || 3003;

const start = async () => {
  await connectDatabase();
  await seedProducts();

  const server = app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || "development"}`);
  });

  const shutdown = (signal: string) => {
    console.log(`\n${signal} received, shutting down...`);
    server.close(async () => {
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
