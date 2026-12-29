import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client.js";

const connectionString = process.env.INVENTORY_DATABASE_URL
if (!connectionString) throw new Error("DATABASE_URL is required");

export const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
export const connectDatabase = async () => {
  await prisma.$connect();
  await prisma.$queryRaw`SELECT 1`;
};
export const disconnectDatabase = () => prisma.$disconnect();
export default prisma;
