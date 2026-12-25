import { redis } from "../config/redis.js";
import * as repo from "../repositories/product.repository.js";

export const seedProducts = () =>
  repo.insertMissing([
    { id: "prod-keyboard", name: "Mechanical Keyboard", category: "Electronics", price: "79.90" },
    { id: "prod-mouse", name: "Wireless Mouse", category: "Electronics", price: "29.90" },
    { id: "prod-desk", name: "Standing Desk", category: "Furniture", price: "549.00" },
  ]);

// Cache-aside. Redis is optional here: if it is down we read from the database.
export const listProducts = async () => {
  const cached = await redis.get("products").catch(() => null);
  if (cached) return JSON.parse(cached);
  const products = await repo.findAll();
  await redis.set("products", JSON.stringify(products), { EX: 30 }).catch(() => {});
  return products;
};

export const getProduct = repo.findById;
