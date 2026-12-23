import { createHash, randomUUID } from "node:crypto";

import { Prisma } from '../../generated/prisma/client.js';
import {prisma} from "../config/prisma.js";


type OrderProduct = {
  productId: string;
  productName: string;
  unitPrice: string;
  quantity: number;
};

type CreateOrderInput = {
  userId: string;
  idempotencyKey: string;
  items: OrderProduct[];
};

export class OrderConflictError extends Error {
  statusCode = 409;

  constructor(message: string) {
    super(message);
    this.name = "OrderConflictError";
  }
}

const createRequestHash = (items: OrderProduct[]) => {
  const normalizedItems = [...items]
    .map(({ productId, quantity }) => ({
      productId,
      quantity,
    }))
    .sort((a, b) => a.productId.localeCompare(b.productId));

  return createHash("sha256")
    .update(JSON.stringify(normalizedItems))
    .digest("hex");
};

const assertSameRequest = (
  existingHash: string,
  incomingHash: string,
) => {
  if (existingHash !== incomingHash) {
    throw new OrderConflictError(
      "Idempotency key was already used with a different request",
    );
  }
};

export const createOrder = async (input: CreateOrderInput) => {
  const { userId, idempotencyKey, items } = input;

  if (!idempotencyKey.trim()) {
    throw new OrderConflictError("Idempotency key is required");
  }

  if (items.length === 0) {
    throw new OrderConflictError("Order must contain at least one item");
  }

  const productIds = items.map((item) => item.productId);

  if (new Set(productIds).size !== productIds.length) {
    throw new OrderConflictError("Duplicate products are not allowed");
  }

  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new OrderConflictError("Invalid product quantity");
    }

    const price = new Prisma.Decimal(item.unitPrice);

    if (!price.isFinite() || price.isNegative()) {
      throw new OrderConflictError("Invalid product price");
    }
  }

  const requestHash = createRequestHash(items);

  const findExistingOrder = () =>
    prisma.order.findUnique({
      where: {
        userId_idempotencyKey: {
          userId,
          idempotencyKey,
        },
      },
      include: {
        items: true,
      },
    });

  const existingOrder = await findExistingOrder();

  if (existingOrder) {
    assertSameRequest(existingOrder.requestHash, requestHash);

    return {
      order: existingOrder,
      replayed: true,
    };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      let totalAmount = new Prisma.Decimal(0);

      const orderItems = items.map((item) => {
        const unitPrice = new Prisma.Decimal(item.unitPrice);

        const lineTotal = unitPrice.mul(item.quantity);

        totalAmount = totalAmount.add(lineTotal);

        return {
          productId: item.productId,
          productName: item.productName,
          unitPrice,
          quantity: item.quantity,
          lineTotal,
        };
      });

      const order = await tx.order.create({
        data: {
          userId,
          status: "PENDING",
          inventoryStatus: "PENDING",
          paymentStatus: "PENDING",
          totalAmount,
          currency: "USD",
          idempotencyKey,
          requestHash,
          items: {
            create: orderItems,
          },
        },
        include: {
          items: true,
        },
      });

      const eventId = randomUUID();

      await tx.outboxEvent.create({
        data: {
          id: eventId,
          aggregateType: "Order",
          aggregateId: order.id,
          eventType: "OrderCreated",
          payload: {
            eventId,
            orderId: order.id,
            userId: order.userId,
            totalAmount: totalAmount.toFixed(2),
            currency: order.currency,
            items: orderItems.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
            })),
          },
        },
      });

      return order;
    });

    return {
      order: result,
      replayed: false,
    };
  } catch (error) {
    // Handle two simultaneous requests using the same key.
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const concurrentOrder = await findExistingOrder();

      if (concurrentOrder) {
        assertSameRequest(concurrentOrder.requestHash, requestHash);

        return {
          order: concurrentOrder,
          replayed: true,
        };
      }
    }

    throw error;
  }
};