import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  queryRaw: vi.fn(),
  deleteMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $queryRaw: mocks.queryRaw,
    rateLimitBucket: { deleteMany: mocks.deleteMany },
  },
}));

import { rateLimit } from "@/lib/rate-limit";

describe("database-backed rate limiting", () => {
  afterEach(() => vi.restoreAllMocks());

  it("rejects a request after the shared database bucket exceeds its limit", async () => {
    vi.spyOn(Math, "random").mockReturnValue(1);
    mocks.queryRaw.mockResolvedValue([{ count: 11 }]);

    const result = await rateLimit("login:hashed-client", 10, 60_000);

    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
    expect(mocks.queryRaw).toHaveBeenCalledOnce();
  });
});
