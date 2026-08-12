import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const E2E_EMAIL_SUFFIX = "@lumina.test";

const connectionString = (process.env.DATABASE_URL || "").trim();
if (!connectionString) throw new Error("DATABASE_URL is required.");

const protectedEmails = new Set(
  [process.env.E2E_ADMIN_EMAIL, process.env.INITIAL_ADMIN_EMAIL]
    .map((value) => value?.trim().toLowerCase())
    .filter((value): value is string => Boolean(value)),
);

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

try {
  const users = await prisma.user.findMany({
    where: { email: { endsWith: E2E_EMAIL_SUFFIX } },
    select: {
      id: true,
      email: true,
      name: true,
      _count: {
        select: {
          resourcesCreated: true,
          resourcesUpdated: true,
          communityModerationTaken: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  if (!users.length) {
    console.log("No leaked E2E users were found.");
  } else {
    const removable = users.filter((user) => {
      const email = user.email.toLowerCase();

      if (protectedEmails.has(email)) return false;

      return (
        user._count.resourcesCreated === 0 &&
        user._count.resourcesUpdated === 0 &&
        user._count.communityModerationTaken === 0
      );
    });

    const preserved = users.filter(
      (user) => !removable.some((candidate) => candidate.id === user.id),
    );

    if (preserved.length) {
      console.log(`Preserving ${preserved.length} protected E2E account(s):`);
      for (const user of preserved) {
        console.log(`  - ${user.name} <${user.email}>`);
      }
    }

    if (!removable.length) {
      console.log("No removable leaked E2E users were found.");
    } else {
      console.log(`Removing ${removable.length} E2E account(s):`);
      for (const user of removable) {
        console.log(`  - ${user.name} <${user.email}>`);
      }

      const result = await prisma.user.deleteMany({
        where: { id: { in: removable.map((user) => user.id) } },
      });

      console.log(
        `Removed ${result.count} E2E account(s). Related test data was removed by database cascades.`,
      );
    }
  }
} finally {
  await prisma.$disconnect();
}
