import { createClient } from "redis";

export const redis = createClient({ url: process.env.REDIS_URL ?? "redis://localhost:6379", disableOfflineQueue: true });
redis.on("error", (e) => console.error("Redis:", e.message));
redis.connect().catch(() => {});
