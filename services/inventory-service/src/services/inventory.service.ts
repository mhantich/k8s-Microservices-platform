import { randomUUID } from "node:crypto";
import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import type { EventMessage } from "../config/kafka.js";
import { once } from "../utils/idempotency.js";

type Item = { productId: string; quantity: number };
class OutOfStock extends Error {}

export const seedStock = () =>
  prisma.stock.createMany({
    data: [
      { productId: "prod-keyboard", available: 50 },
      { productId: "prod-mouse", available: 100 },
      { productId: "prod-desk", available: 5 },
    ],
    skipDuplicates: true,
  });

export const listStock = () => prisma.stock.findMany({ orderBy: { productId: "asc" } });

const emit = (tx: Prisma.TransactionClient, orderId: string, eventType: string) =>
  tx.outboxEvent.create({
    data: { id: randomUUID(), aggregateType: "Reservation", aggregateId: orderId, eventType, payload: { orderId } },
  });

const reserve = async (eventId: string, orderId: string, items: Item[]) => {
  try {
    await once(eventId, async (tx) => {
      // Sorted so that two orders lock rows in the same sequence and cannot deadlock.
      for (const { productId, quantity } of [...items].sort((a, b) => a.productId.localeCompare(b.productId))) {
        // Check and decrement in one statement: this is what prevents overselling.
        const { count } = await tx.stock.updateMany({
          where: { productId, available: { gte: quantity } },
          data: { available: { decrement: quantity }, reserved: { increment: quantity } },
        });
        if (count === 0) throw new OutOfStock();
      }
      await tx.reservation.create({ data: { orderId, status: "RESERVED", items } });
      await emit(tx, orderId, "InventoryReserved");
    });
  } catch (error) {
    if (!(error instanceof OutOfStock)) throw error;
    // The first transaction rolled back, so no partial reservation remains.
    await once(eventId, async (tx) => { await emit(tx, orderId, "InventoryRejected"); });
  }
};

const release = (eventId: string, orderId: string) =>
  once(eventId, async (tx) => {
    const reservation = await tx.reservation.findUnique({ where: { orderId } });
    if (reservation?.status !== "RESERVED") return;
    for (const { productId, quantity } of reservation.items as Item[]) {
      await tx.stock.update({
        where: { productId },
        data: { available: { increment: quantity }, reserved: { decrement: quantity } },
      });
    }
    await tx.reservation.update({ where: { orderId }, data: { status: "RELEASED" } });
  });

export const handleEvent = async ({ eventId, eventType, payload }: EventMessage) => {
  if (eventType === "OrderCreated") await reserve(eventId, payload.orderId, payload.items);
  if (eventType === "ReleaseInventory") await release(eventId, payload.orderId);
};
