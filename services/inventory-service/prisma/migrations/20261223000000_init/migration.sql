CREATE TABLE "Stock" ("productId" TEXT PRIMARY KEY, "available" INTEGER NOT NULL, "reserved" INTEGER NOT NULL DEFAULT 0);
CREATE TABLE "Reservation" ("orderId" TEXT PRIMARY KEY, "status" TEXT NOT NULL, "items" JSONB NOT NULL);

CREATE TABLE "OutboxEvent" (
  "id" TEXT PRIMARY KEY, "aggregateType" TEXT NOT NULL, "aggregateId" TEXT NOT NULL,
  "eventType" TEXT NOT NULL, "payload" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "publishedAt" TIMESTAMP(3)
);
CREATE INDEX "OutboxEvent_publishedAt_createdAt_idx" ON "OutboxEvent"("publishedAt", "createdAt");
CREATE TABLE "ProcessedEvent" ("eventId" TEXT PRIMARY KEY, "processedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
