import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  communityBlock: { findFirst: vi.fn(), findMany: vi.fn() },
  communityFollow: { count: vi.fn() },
  notification: { findFirst: vi.fn(), create: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

import { areMutualConnections, communityWriteAccess, screenCommunityText, usersBlockEachOther } from "@/lib/community";

describe("community permissions and privacy", () => {
  beforeEach(() => vi.clearAllMocks());

  it("requires guideline acceptance before writing", () => {
    expect(
      communityWriteAccess({
        communityStatus: "ACTIVE",
        communitySuspendedUntil: null,
        communityGuidelinesAcceptedAt: null,
      }).allowed,
    ).toBe(false);
  });

  it("blocks banned accounts", () => {
    expect(
      communityWriteAccess({
        communityStatus: "BANNED",
        communitySuspendedUntil: null,
        communityGuidelinesAcceptedAt: new Date(),
      }).allowed,
    ).toBe(false);
  });

  it("allows an expired suspension", () => {
    expect(
      communityWriteAccess({
        communityStatus: "SUSPENDED",
        communitySuspendedUntil: new Date(Date.now() - 1000),
        communityGuidelinesAcceptedAt: new Date(),
      }).allowed,
    ).toBe(true);
  });

  it("queues link-heavy content for review", () => {
    expect(screenCommunityText("https://a.test https://b.test https://c.test")).toBe("UNDER_REVIEW");
  });

  it("keeps ordinary reflection text visible", () => {
    expect(screenCommunityText("A thoughtful reflection about today's reading.")).toBe("VISIBLE");
  });

  it("treats a block in either direction as a mutual privacy boundary", async () => {
    prismaMock.communityBlock.findFirst.mockResolvedValue({ id: "block-1" });
    await expect(usersBlockEachOther("user-a", "user-b")).resolves.toBe(true);
  });

  it("requires both follow directions for private messaging", async () => {
    prismaMock.communityFollow.count.mockResolvedValueOnce(1).mockResolvedValueOnce(2);
    await expect(areMutualConnections("user-a", "user-b")).resolves.toBe(false);
    await expect(areMutualConnections("user-a", "user-b")).resolves.toBe(true);
  });
});
