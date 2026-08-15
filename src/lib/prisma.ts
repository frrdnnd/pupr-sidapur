import { PrismaClient } from "@prisma/client";

// Di mode development Next.js melakukan hot-reload berkali-kali. Tanpa cache
// global, setiap reload akan membuat PrismaClient baru dan menghabiskan
// connection pool PostgreSQL.
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
