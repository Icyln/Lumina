import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  apiUser: vi.fn(),
  findProgress: vi.fn(),
  transaction: vi.fn(),
  getActivePlan: vi.fn(),
  checkUnlocks: vi.fn(),
  updateStreak: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ apiUser: mocks.apiUser }));
vi.mock("@/lib/demo-mode", () => ({ demoWriteGuard: () => null }));
vi.mock("@/lib/figures", () => ({ checkFigureUnlocks: mocks.checkUnlocks }));
vi.mock("@/lib/plans", () => ({ getActivePlan: mocks.getActivePlan }));
vi.mock("@/lib/streaks", () => ({ updateStreak: mocks.updateStreak }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    readingProgress: { findUnique: mocks.findProgress },
    $transaction: mocks.transaction,
    userPlanDay: { findUnique: vi.fn(), update: vi.fn() },
    userPlan: { update: vi.fn() },
  },
}));

import { POST as completeReading } from "@/app/api/reading/complete/route";

const req = () =>
  new NextRequest("http://localhost/api/reading/complete", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ book: "Psalms", chapter: 23, durationSeconds: 300 }),
  });

describe("reading completion", () => {
  beforeEach(() => vi.clearAllMocks());

  it("requires authentication", async () => {
    mocks.apiUser.mockResolvedValue(null);
    expect((await completeReading(req())).status).toBe(401);
  });

  it("records a completed chapter and updates the streak only once", async () => {
    mocks.apiUser.mockResolvedValue({ id: "reader", isDemo: false });
    mocks.findProgress.mockResolvedValue(null);
    mocks.transaction.mockImplementation(
      async (
        callback: (tx: {
          readingProgress: { upsert: ReturnType<typeof vi.fn> };
          readingSession: { create: ReturnType<typeof vi.fn> };
          user: { update: ReturnType<typeof vi.fn> };
        }) => Promise<void>,
      ) =>
        callback({
          readingProgress: { upsert: vi.fn() },
          readingSession: { create: vi.fn() },
          user: { update: vi.fn() },
        }),
    );
    mocks.getActivePlan.mockResolvedValue(null);
    mocks.checkUnlocks.mockResolvedValue([]);
    const response = await completeReading(req());
    expect(response.status).toBe(200);
    expect(mocks.updateStreak).toHaveBeenCalledWith("reader");
    expect(mocks.checkUnlocks).toHaveBeenCalledWith("reader");
  });
});
