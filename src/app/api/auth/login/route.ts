import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { createSession } from "@/lib/session";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  remember: z.union([z.string(), z.boolean()]).optional(),
});

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for") || "local";
  if (!(await rateLimit(`login:${ip}`, 12, 60_000)).allowed)
    return NextResponse.json({ message: "Please wait a moment before trying again." }, { status: 429 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ message: "Enter a valid email and password." }, { status: 400 });
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash)))
    return NextResponse.json({ message: "The email or password is incorrect." }, { status: 401 });
  if (!user.isActive)
    return NextResponse.json({ message: "This account is inactive. Contact a Lumina administrator." }, { status: 403 });
  await createSession(
    { userId: user.id, email: user.email },
    parsed.data.remember === true || parsed.data.remember === "true",
  );
  return NextResponse.json({ ok: true, redirect: user.role === "ADMIN" ? "/admin" : "/today" });
}
