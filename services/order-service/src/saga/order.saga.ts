import { randomUUID } from "node:crypto";
import type { Prisma } from "../../generated/prisma/client.js";
import type { EventMessage } from "../config/kafka.js";
import { once } from "../utils/idempotency.js";

// Orchestrated saga: the Order Service is the only one that decides the next step.
//   OrderCreated -> InventoryReserved -> PaymentRequested -> PaymentSucceeded -> OrderConfirmed
//                \-> InventoryRejected -> OrderCancelled
//                                        \-> PaymentFailed -> ReleaseInventory + OrderCancelled
const emit = (tx: Prisma.TransactionClient, orderId: string, eventType: string, payload: object) => {
  const id = randomUUID();
  return tx.outboxEvent.create({
    data: { id, aggregateType: "Order", aggregateId: orderId, eventType, payload: { orderId, ...payload } },
  });
};

export const handleSagaEvent = ({ eventId, eventType, payload }: EventMessage) =>
  once(eventId, async (tx) => {
    const order = await tx.order.findUnique({ where: { id: payload.orderId } });
    if (!order || order.status !== "PENDING") return;
    const where = { id: order.id };
    const summary = { userId: order.userId, totalAmount: order.totalAmount.toFixed(2), currency: order.currency };

    if (eventType === "InventoryReserved") {
      await tx.order.update({ where, data: { inventoryStatus: "RESERVED" } });
      await emit(tx, order.id, "PaymentRequested", summary);
    } else if (eventType === "InventoryRejected") {
      await tx.order.update({ where, data: { status: "CANCELLED", inventoryStatus: "REJECTED" } });
      await emit(tx, order.id, "OrderCancelled", { ...summary, reason: "Out of stock" });
    } else if (eventType === "PaymentSucceeded") {
      await tx.order.update({ where, data: { status: "CONFIRMED", paymentStatus: "PAID" } });
      await emit(tx, order.id, "OrderConfirmed", summary);
    } else if (eventType === "PaymentFailed") {
      await tx.order.update({ where, data: { status: "CANCELLED", paymentStatus: "FAILED", inventoryStatus: "RELEASED" } });
      await emit(tx, order.id, "ReleaseInventory", {}); // compensating action
      await emit(tx, order.id, "OrderCancelled", { ...summary, reason: "Payment failed" });
    }
  });
