import { createClient } from "redis";
import { consume } from "../config/kafka.js";

const redis = createClient({ url: process.env.REDIS_URL ?? "redis://localhost:6379" });
redis.on("error", (e) => console.error("Redis:", e.message));

export const startConsumers = async () => {
  await redis.connect();
  await consume(["orders.status"], async ({ eventId, eventType, payload }) => {
    const key = `notified:${eventId}`;
    if (await redis.exists(key)) return;
    // Stand-in for an email provider.
    console.log(`📧 ${eventType}: order ${payload.orderId} for user ${payload.userId} (${payload.totalAmount} ${payload.currency})`);
    await redis.set(key, "1", { EX: 86_400 });
  });
};
