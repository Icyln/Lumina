import { prisma } from "@/lib/prisma";

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  resetAt: number;
};

export async function rateLimit(key: string, limit = 10, windowMs = 60_000): Promise<RateLimitResult> {
  const now = Date.now();
  const windowStartMs = Math.floor(now / windowMs) * windowMs;
  const windowStart = new Date(windowStartMs);
  const expiresAt = new Date(windowStartMs + windowMs);

  try {
    const rows = await prisma.$queryRaw<Array<{ count: number }>>`
      INSERT INTO "RateLimitBucket" ("key", "windowStart", "count", "expiresAt")
      VALUES (${key}, ${windowStart}, 1, ${expiresAt})
      ON CONFLICT ("key", "windowStart")
      DO UPDATE SET
        "count" = "RateLimitBucket"."count" + 1,
        "expiresAt" = EXCLUDED."expiresAt"
      RETURNING "count"
    `;
    const count = Number(rows[0]?.count || 1);

    // Opportunistic cleanup keeps the table small without adding a paid cron service or
    // an extra DELETE query to every protected request.
    if (Math.random() < 0.02) {
      await prisma.rateLimitBucket
        .deleteMany({ where: { expiresAt: { lt: new Date(now - 24 * 60 * 60_000) } } })
        .catch(() => undefined);
    }

    return {
      allowed: count <= limit,
      remaining: Math.max(0, limit - count),
      resetAt: expiresAt.getTime(),
    };
  } catch (error) {
    console.error("Database rate limiter failed", error);
    // The database is also required for the protected route itself, so failing open here avoids
    // turning a transient limiter issue into a misleading 429 response.
    return { allowed: true, remaining: limit, resetAt: expiresAt.getTime() };
  }
}
