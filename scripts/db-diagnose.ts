import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = (process.env.DATABASE_URL || "").trim();
if (!connectionString) throw new Error("DATABASE_URL is required.");

function safeDatabaseLabel(value: string) {
  try {
    const url = new URL(value);
    const database = decodeURIComponent(url.pathname.replace(/^\//, "")) || "(default)";
    const schema = url.searchParams.get("schema") || "public";
    return `${url.hostname}${url.port ? `:${url.port}` : ""}/${database}?schema=${schema}`;
  } catch {
    return "(DATABASE_URL is set, but could not be parsed for display)";
  }
}

const lookupEmail = process.argv[2]?.trim().toLowerCase();
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

try {
  const [
    totalUsers,
    activeUsers,
    admins,
    e2eUsers,
    publishedResources,
    visiblePublicPosts,
    officialVisiblePublicPosts,
    resourceStatuses,
    postVisibilities,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { isActive: true } }),
    prisma.user.count({ where: { role: "ADMIN", isActive: true } }),
    prisma.user.count({ where: { email: { endsWith: "@lumina.test" } } }),
    prisma.christianResource.count({ where: { status: "PUBLISHED" } }),
    prisma.communityPost.count({ where: { status: "VISIBLE", visibility: "PUBLIC", author: { isActive: true } } }),
    prisma.communityPost.count({
      where: { status: "VISIBLE", visibility: "PUBLIC", author: { role: "ADMIN", isActive: true } },
    }),
    prisma.christianResource.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.communityPost.groupBy({ by: ["visibility"], where: { status: "VISIBLE" }, _count: { _all: true } }),
  ]);

  console.log("Lumina database diagnostic");
  console.log("==========================");
  console.log(`Database: ${safeDatabaseLabel(connectionString)}`);
  console.log(`Users: ${totalUsers} total / ${activeUsers} active / ${admins} active admin(s)`);
  console.log(`Leaked E2E users: ${e2eUsers}`);
  console.log(`Published Discover resources: ${publishedResources}`);
  console.log(`Visible public Community posts: ${visiblePublicPosts}`);
  console.log(`Visible public Admin Community posts: ${officialVisiblePublicPosts}`);
  console.log("Resource statuses:", Object.fromEntries(resourceStatuses.map((row) => [row.status, row._count._all])));
  console.log(
    "Visible post visibilities:",
    Object.fromEntries(postVisibilities.map((row) => [row.visibility, row._count._all])),
  );

  if (lookupEmail) {
    const user = await prisma.user.findUnique({
      where: { email: lookupEmail },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        isDemo: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    console.log("\nAccount lookup");
    console.log("--------------");
    if (!user) {
      console.log(`${lookupEmail}: NOT FOUND in this database.`);
      console.log(
        "If this used to be your Lumina account, the app is now pointed at a different/reset database or that row was deleted.",
      );
    } else {
      console.log(`${user.email}: FOUND`);
      console.log(`Name: ${user.name}`);
      console.log(`Role: ${user.role}`);
      console.log(`Active: ${user.isActive}`);
      console.log(`Demo: ${user.isDemo}`);
      console.log(`Created: ${user.createdAt.toISOString()}`);
      console.log(`Updated: ${user.updatedAt.toISOString()}`);
      console.log("Password hash exists, but is intentionally not displayed.");
    }
  }
} finally {
  await prisma.$disconnect();
}
