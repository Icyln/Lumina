import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client";

export const E2E_EMAIL_SUFFIX = "@lumina.test";

function connectionString() {
  const value = (process.env.E2E_DATABASE_URL || process.env.DATABASE_URL || "").trim();
  if (!value) {
    throw new Error("DATABASE_URL (or E2E_DATABASE_URL) is required for E2E database cleanup.");
  }
  return value;
}

function protectedE2EEmails() {
  return new Set(
    [process.env.E2E_ADMIN_EMAIL, process.env.INITIAL_ADMIN_EMAIL]
      .map((value) => value?.trim().toLowerCase())
      .filter((value): value is string => Boolean(value)),
  );
}

export async function cleanupE2EUsers() {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: connectionString() }),
  });

  try {
    const users = await prisma.user.findMany({
      where: { email: { endsWith: E2E_EMAIL_SUFFIX } },
      select: {
        id: true,
        email: true,
        _count: {
          select: {
            resourcesCreated: true,
            resourcesUpdated: true,
            communityModerationTaken: true,
          },
        },
      },
    });

    if (!users.length) return 0;

    const protectedEmails = protectedE2EEmails();

    const removable = users.filter((user) => {
      const email = user.email.toLowerCase();

      if (protectedEmails.has(email)) return false;

      // These relations intentionally use onDelete: Restrict. Do not weaken
      // those production safeguards merely to make E2E cleanup easier.
      return (
        user._count.resourcesCreated === 0 &&
        user._count.resourcesUpdated === 0 &&
        user._count.communityModerationTaken === 0
      );
    });

    if (!removable.length) return 0;

    const result = await prisma.user.deleteMany({
      where: { id: { in: removable.map((user) => user.id) } },
    });

    return result.count;
  } finally {
    await prisma.$disconnect();
  }
}
