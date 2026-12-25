import { randomUUID } from "node:crypto";
import type { EventMessage } from "../config/kafka.js";
import { once } from "../utils/idempotency.js";

// Simulated gateway, deterministic on purpose so you can trigger the failure path at will.
export const handleEvent = async ({ eventId, eventType, payload }: EventMessage) => {
  if (eventType !== "PaymentRequested") return;
  const ok = Number(payload.totalAmount) <= Number(process.env.PAYMENT_FAIL_ABOVE ?? 1000);

  await once(eventId, async (tx) => {
    await tx.payment.create({
      data: { orderId: payload.orderId, amount: payload.totalAmount, status: ok ? "SUCCEEDED" : "FAILED" },
    });
    await tx.outboxEvent.create({
      data: {
        id: randomUUID(), aggregateType: "Payment", aggregateId: payload.orderId,
        eventType: ok ? "PaymentSucceeded" : "PaymentFailed", payload: { orderId: payload.orderId },
      },
    });
  });
};
