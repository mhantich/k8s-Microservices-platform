import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.ts";
// The connection string always comes from the environment (no hardcoded host).
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });

const prisma = new PrismaClient({ adapter });

// Database initialization lives here, separate from HTTP server startup.
export const connectDatabase = async () => {
  await prisma.$connect();
  await prisma.$queryRaw`SELECT 1`;
  console.log("✅ Database connected");
};
export const disconnectDatabase = async () => {
  await prisma.$disconnect();
};

export default prisma;
