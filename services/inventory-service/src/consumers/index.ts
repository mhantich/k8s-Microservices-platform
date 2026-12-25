import { consume } from "../config/kafka.js";
import { handleEvent } from "../services/inventory.service.js";

export const startConsumers = () => consume(["orders.events", "orders.commands"], handleEvent);
