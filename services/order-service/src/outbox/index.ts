import { startOutboxWorker } from "./outbox.worker.js";

export const startOrderOutbox = () => {
  // Events are routed by type: facts, commands to other services, and final status.
  return startOutboxWorker((type) =>
    type === "OrderCreated" ? "orders.events" : type === "OrderConfirmed" || type === "OrderCancelled" ? "orders.status" : "orders.commands",
  );
};
