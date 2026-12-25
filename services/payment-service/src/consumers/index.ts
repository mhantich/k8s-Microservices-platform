import { consume } from "../config/kafka.js";
import { handleEvent } from "../services/payment.service.js";

export const startConsumers = () => consume(["orders.commands"], handleEvent);
