import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  walInitialized?: boolean;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// Включаем busy_timeout и WAL в рантайме (не во время параллельного `next build`),
// чтобы снизить риск SQLITE_BUSY при одновременных запросах и бэкапах.
if (
  !globalForPrisma.walInitialized &&
  process.env.NEXT_PHASE !== "phase-production-build"
) {
  globalForPrisma.walInitialized = true;
  prisma
    .$queryRawUnsafe("PRAGMA busy_timeout = 5000;")
    .then(() => prisma.$queryRawUnsafe("PRAGMA journal_mode = WAL;"))
    .catch(() => {
      // Игнорируем, если БД недоступна при старте
    });
}
