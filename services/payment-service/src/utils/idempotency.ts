import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";

// The "processed" marker and the business change commit together, or neither does.
export const once = async (eventId: string, work: (tx: Prisma.TransactionClient) => Promise<void>) => {
  try {
    await prisma.$transaction(async (tx) => {
      await tx.processedEvent.create({ data: { eventId } });
      await work(tx);
    });
  } catch (error) {
    const duplicate = error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002"
      && (await prisma.processedEvent.findUnique({ where: { eventId } }));
    if (!duplicate) throw error;
  }
};
