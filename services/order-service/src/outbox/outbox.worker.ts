import { prisma } from "../config/prisma.js";
import { publish } from "../config/kafka.js";

// Publishes committed outbox rows to Kafka. Delivery is at-least-once: a crash between
// publish and update (or two replicas) can send a row twice, so consumers must be idempotent.
export const startOutboxWorker = (topicFor: (eventType: string) => string) => {
  let running = false;
  const timer = setInterval(async () => {
    if (running) return;
    running = true;
    try {
      const rows = await prisma.outboxEvent.findMany({
        where: { publishedAt: null },
        orderBy: { createdAt: "asc" },
        take: 50,
      });
      for (const row of rows) {
        await publish(topicFor(row.eventType), row.aggregateId, { eventId: row.id, eventType: row.eventType, payload: row.payload });
        await prisma.outboxEvent.update({ where: { id: row.id }, data: { publishedAt: new Date() } });
      }
    } catch (error) {
      console.error("Outbox publish failed, will retry:", error);
    } finally {
      running = false;
    }
  }, 1000);
  return () => clearInterval(timer);
};
