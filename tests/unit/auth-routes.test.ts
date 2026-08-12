import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  create: vi.fn(),
  compare: vi.fn(),
  hash: vi.fn(),
  createSession: vi.fn(),
  rateLimit: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique: mocks.findUnique, create: mocks.create } } }));
vi.mock("bcryptjs", () => ({ default: { compare: mocks.compare, hash: mocks.hash } }));
vi.mock("@/lib/session", () => ({ createSession: mocks.createSession }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: mocks.rateLimit }));

import { POST as login } from "@/app/api/auth/login/route";
import { POST as register } from "@/app/api/auth/register/route";

function request(url: string, body: unknown) {
  return new NextRequest(url, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": "127.0.0.1" },
    body: JSON.stringify(body),
  });
}

describe("registration and login", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rateLimit.mockResolvedValue({ allowed: true, remaining: 10, resetAt: Date.now() + 60000 });
    mocks.hash.mockResolvedValue("hashed");
  });

  it("rejects registration when passwords do not match", async () => {
    const response = await register(
      request("http://localhost/api/auth/register", {
        name: "Test User",
        email: "test@example.com",
        password: "Password123!",
        confirmPassword: "Different123!",
      }),
    );
    expect(response.status).toBe(400);
  });

  it("rejects a duplicate registration email", async () => {
    mocks.findUnique.mockResolvedValue({ id: "existing" });
    const response = await register(
      request("http://localhost/api/auth/register", {
        name: "Test User",
        email: "TEST@example.com",
        password: "Password123!",
        confirmPassword: "Password123!",
      }),
    );
    expect(response.status).toBe(409);
    expect(mocks.findUnique).toHaveBeenCalledWith({ where: { email: "test@example.com" } });
  });

  it("rejects an incorrect login password", async () => {
    mocks.findUnique.mockResolvedValue({
      id: "u1",
      email: "test@example.com",
      passwordHash: "hash",
      isActive: true,
      role: "USER",
    });
    mocks.compare.mockResolvedValue(false);
    const response = await login(
      request("http://localhost/api/auth/login", { email: "test@example.com", password: "Password123!" }),
    );
    expect(response.status).toBe(401);
    expect(mocks.createSession).not.toHaveBeenCalled();
  });

  it("creates a session for a valid active user", async () => {
    mocks.findUnique.mockResolvedValue({
      id: "u1",
      email: "test@example.com",
      passwordHash: "hash",
      isActive: true,
      role: "USER",
    });
    mocks.compare.mockResolvedValue(true);
    const response = await login(
      request("http://localhost/api/auth/login", {
        email: "test@example.com",
        password: "Password123!",
        remember: true,
      }),
    );
    expect(response.status).toBe(200);
    expect(mocks.createSession).toHaveBeenCalledWith({ userId: "u1", email: "test@example.com" }, true);
  });
});
