import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = (process.env.DATABASE_URL || "").trim();
if (!connectionString) throw new Error("DATABASE_URL is required.");

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

try {
  const users = await prisma.user.findMany({
    where: { email: { endsWith: "@lumina.test" } },
    select: { id: true, email: true, name: true },
    orderBy: { createdAt: "asc" },
  });

  if (!users.length) {
    console.log("No leaked E2E users were found.");
  } else {
    console.log(`Removing ${users.length} E2E account(s):`);
    for (const user of users) console.log(`  - ${user.name} <${user.email}>`);

    const result = await prisma.user.deleteMany({
      where: { id: { in: users.map((user) => user.id) } },
    });
    console.log(
      `Removed ${result.count} E2E account(s). Related test posts/follows/journal data were removed by database cascades.`,
    );
  }
} finally {
  await prisma.$disconnect();
}
