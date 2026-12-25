import { prisma } from "../config/prisma.js";

export const findAll = () => prisma.product.findMany({ orderBy: { id: "asc" } });
export const findById = (id: string) => prisma.product.findUnique({ where: { id } });
export const insertMissing = (data: { id: string; name: string; category: string; price: string }[]) =>
  prisma.product.createMany({ data, skipDuplicates: true });
