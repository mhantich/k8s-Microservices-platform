import { prisma } from "../config/prisma.js";
import { createOrder } from "../services/order.service.js";
import { getProduct } from "../services/product.client.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/response.js";
import { validateCreateOrder } from "../validators/order.validator.js";

export const create = asyncHandler(async (req, res) => {
  const idempotencyKey = req.header("Idempotency-Key")?.trim();
  if (!idempotencyKey || idempotencyKey.length > 100) throw ApiError.badRequest("Idempotency-Key header is required");

  const items = await Promise.all(
    validateCreateOrder(req.body).map(async (item) => {
      const product = await getProduct(item.productId);
      return { ...item, productName: product.name, unitPrice: String(product.price) };
    }),
  );
  const { order, replayed } = await createOrder({ userId: res.locals.userId, idempotencyKey, items });
  return sendSuccess(res, replayed ? 200 : 201, replayed ? "Order already exists" : "Order created", order);
});

export const list = asyncHandler(async (_req, res) => {
  const orders = await prisma.order.findMany({
    where: { userId: res.locals.userId },
    include: { items: true },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  return sendSuccess(res, 200, "Orders", orders);
});

export const getOne = asyncHandler(async (req, res) => {
  const order = await prisma.order.findFirst({
    where: { id: String(req.params.id), userId: res.locals.userId },
    include: { items: true },
  });
  if (!order) throw ApiError.notFound("Order not found");
  return sendSuccess(res, 200, "Order", order);
});
