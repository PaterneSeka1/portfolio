import { PrismaClient } from "./generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { withExplicitSslMode } from "./database-url.js";

const adapter = new PrismaPg({ connectionString: withExplicitSslMode(process.env.DATABASE_URL) });

const globalForPrisma = globalThis;

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
