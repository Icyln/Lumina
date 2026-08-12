import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  apiUser: vi.fn(),
  apiAdmin: vi.fn(),
  journalCreate: vi.fn(),
  journalUpdate: vi.fn(),
  journalDeleteMany: vi.fn(),
  userFindUnique: vi.fn(),
  userCount: vi.fn(),
  transaction: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ apiUser: mocks.apiUser, apiAdmin: mocks.apiAdmin }));
vi.mock("@/lib/demo-mode", () => ({ demoWriteGuard: () => null }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    journalEntry: { create: mocks.journalCreate, update: mocks.journalUpdate, deleteMany: mocks.journalDeleteMany },
    user: { findUnique: mocks.userFindUnique, count: mocks.userCount },
    $transaction: mocks.transaction,
  },
}));

import { POST as saveJournal, DELETE as deleteJournal } from "@/app/api/journal/route";
import { PATCH as patchUser } from "@/app/api/admin/users/[id]/route";

function jsonRequest(url: string, method: string, body: unknown) {
  return new NextRequest(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
}

describe("ownership and admin authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.apiUser.mockResolvedValue({ id: "owner", isDemo: false });
  });

  it("scopes journal edits to the signed-in owner", async () => {
    mocks.journalUpdate.mockResolvedValue({ id: "entry-1" });
    const response = await saveJournal(
      jsonRequest("http://localhost/api/journal", "POST", {
        id: "entry-1",
        type: "REFLECTION",
        title: "Title",
        content: "Reflection",
      }),
    );
    expect(response.status).toBe(200);
    expect(mocks.journalUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "entry-1", userId: "owner" } }),
    );
  });

  it("scopes journal deletion to the signed-in owner", async () => {
    mocks.journalDeleteMany.mockResolvedValue({ count: 1 });
    await deleteJournal(jsonRequest("http://localhost/api/journal", "DELETE", { id: "entry-1" }));
    expect(mocks.journalDeleteMany).toHaveBeenCalledWith({ where: { id: "entry-1", userId: "owner" } });
  });

  it("rejects admin mutations from non-admin users", async () => {
    mocks.apiAdmin.mockResolvedValue(null);
    const response = await patchUser(jsonRequest("http://localhost/api/admin/users/u2", "PATCH", { isActive: false }), {
      params: Promise.resolve({ id: "u2" }),
    });
    expect(response.status).toBe(403);
  });

  it("prevents an administrator from changing their own role", async () => {
    mocks.apiAdmin.mockResolvedValue({ id: "admin-1" });
    mocks.userFindUnique.mockResolvedValue({
      id: "admin-1",
      role: "ADMIN",
      isActive: true,
      contributorStatus: "NOT_REQUESTED",
    });
    const response = await patchUser(
      jsonRequest("http://localhost/api/admin/users/admin-1", "PATCH", { role: "USER" }),
      { params: Promise.resolve({ id: "admin-1" }) },
    );
    expect(response.status).toBe(400);
  });
});
