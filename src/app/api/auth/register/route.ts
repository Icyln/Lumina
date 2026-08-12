import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { createSession } from "@/lib/session";

const schema = z
  .object({
    name: z.string().trim().min(2).max(80),
    email: z.string().email(),
    password: z.string().min(8).max(128),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for") || "local";
  const limit = await rateLimit(`register:${ip}`, 8, 60_000);

  if (!limit.allowed) {
    return NextResponse.json(
      { message: "Please wait a moment before trying again." },
      { status: 429 },
    );
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json(
      {
        message:
          parsed.error.issues[0]?.message ||
          "Check the information and try again.",
      },
      { status: 400 },
    );
  }

  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    return NextResponse.json(
      { message: "An account already uses this email." },
      { status: 409 },
    );
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const user = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email,
      passwordHash,
      settings: { create: {} },
      streak: { create: {} },
      notifications: {
        create: {
          type: "WELCOME",
          title: "Welcome to Lumina",
          message: "Your personal Scripture workspace is ready.",
          href: "/today",
        },
      },
    },
    select: {
      id: true,
      email: true,
    },
  });

  await createSession({ userId: user.id, email: user.email }, false);

  // Returning the authenticated user's own ID lets E2E/API clients continue
  // without rendering /profile merely to discover an identifier.
  return NextResponse.json(
    {
      ok: true,
      userId: user.id,
      redirect: "/today",
    },
    { status: 201 },
  );
}
