import { consume } from "../config/kafka.js";
import { handleSagaEvent } from "../saga/order.saga.js";

export const startConsumers = () => consume(["inventory.events", "payment.events"], handleSagaEvent);
