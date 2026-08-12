import { demoWriteGuard } from "@/lib/demo-mode";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { communityWriteAccess } from "@/lib/community";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

const schema = z.object({ optionId: z.string().min(1) });

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const access = communityWriteAccess(user);
  if (!access.allowed) return NextResponse.json({ message: access.message }, { status: access.status });
  if (!(await rateLimit(`community:poll:${user.id}`, 20, 60_000)).allowed)
    return NextResponse.json({ message: "Please pause before changing another vote." }, { status: 429 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ message: "Choose a poll option." }, { status: 400 });
  const { id } = await params;
  const poll = await prisma.communityPoll.findFirst({
    where: { id, post: { status: "VISIBLE", visibility: "PUBLIC" }, options: { some: { id: parsed.data.optionId } } },
    select: { id: true, endsAt: true },
  });
  if (!poll) return NextResponse.json({ message: "This poll is unavailable." }, { status: 404 });
  if (poll.endsAt && poll.endsAt <= new Date())
    return NextResponse.json({ message: "This poll has closed." }, { status: 409 });
  await prisma.communityPollVote.upsert({
    where: { userId_pollId: { userId: user.id, pollId: id } },
    create: { userId: user.id, pollId: id, optionId: parsed.data.optionId },
    update: { optionId: parsed.data.optionId },
  });
  return NextResponse.json({ ok: true });
}
