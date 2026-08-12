import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client";

export const E2E_EMAIL_SUFFIX = "@lumina.test";

function connectionString() {
  const value = (process.env.E2E_DATABASE_URL || process.env.DATABASE_URL || "").trim();
  if (!value) throw new Error("DATABASE_URL (or E2E_DATABASE_URL) is required for E2E database cleanup.");
  return value;
}

export async function cleanupE2EUsers() {
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: connectionString() }) });
  try {
    const users = await prisma.user.findMany({
      where: { email: { endsWith: E2E_EMAIL_SUFFIX } },
      select: { id: true },
    });
    if (!users.length) return 0;

    const result = await prisma.user.deleteMany({
      where: { id: { in: users.map((user) => user.id) } },
    });
    return result.count;
  } finally {
    await prisma.$disconnect();
  }
}
