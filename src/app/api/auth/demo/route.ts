import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { createSession } from "@/lib/session";

export async function POST(request: NextRequest) {
  if (process.env.SEED_DEMO_ACCOUNT !== "true") {
    return NextResponse.json({ message: "The shared demo is not enabled for this deployment." }, { status: 404 });
  }

  const ip = request.headers.get("x-forwarded-for") || "local";
  if (!(await rateLimit(`demo-login:${ip}`, 20, 60_000)).allowed) {
    return NextResponse.json({ message: "Please wait a moment before opening the demo again." }, { status: 429 });
  }

  const preferredEmail = (process.env.DEMO_ACCOUNT_EMAIL || "demo@lumina.app").trim().toLowerCase();
  const demo = await prisma.user.findFirst({
    where: { email: preferredEmail, isDemo: true, isActive: true, role: "USER" },
    select: { id: true, email: true },
  });
  if (!demo) {
    return NextResponse.json({ message: "The shared demo account has not been seeded yet." }, { status: 404 });
  }

  await createSession({ userId: demo.id, email: demo.email }, false);
  return NextResponse.json({ ok: true, redirect: "/today" });
}
