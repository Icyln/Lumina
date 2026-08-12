import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  currentActor: vi.fn(),
  usersBlockEachOther: vi.fn(),
  userFindUnique: vi.fn(),
  createObjectDownloadUrl: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ currentActor: mocks.currentActor }));
vi.mock("@/lib/community", () => ({ usersBlockEachOther: mocks.usersBlockEachOther }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique: mocks.userFindUnique } } }));
vi.mock("@/lib/object-storage", () => ({ createObjectDownloadUrl: mocks.createObjectDownloadUrl }));

import { GET as getProfilePhoto } from "@/app/api/profile/photo/[userId]/route";

describe("profile photo privacy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.currentActor.mockResolvedValue({ id: "viewer", isActive: true });
  });

  it("returns 404 before reading photo metadata when either user has blocked the other", async () => {
    mocks.usersBlockEachOther.mockResolvedValue(true);

    const response = await getProfilePhoto(new Request("http://localhost/api/profile/photo/owner"), {
      params: Promise.resolve({ userId: "owner" }),
    });

    expect(response.status).toBe(404);
    expect(mocks.usersBlockEachOther).toHaveBeenCalledWith("viewer", "owner");
    expect(mocks.userFindUnique).not.toHaveBeenCalled();
    expect(mocks.createObjectDownloadUrl).not.toHaveBeenCalled();
  });
});
