import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
export async function POST(request: NextRequest) {
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!process.env.CRON_SECRET || supplied !== process.env.CRON_SECRET)
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  const users = await prisma.user.findMany({ include: { settings: true, streak: true } });
  let created = 0;
  for (const user of users) {
    if (user.settings?.dailyVerseNotices) {
      await prisma.notification.create({
        data: {
          userId: user.id,
          type: "DAILY_VERSE",
          title: "Today’s Scripture is ready",
          message: "Begin with a few quiet minutes of reading.",
          href: "/today",
        },
      });
      created++;
    }
    if (
      user.settings?.readingReminders &&
      user.streak?.lastReadAt &&
      Date.now() - user.streak.lastReadAt.getTime() > 36 * 60 * 60 * 1000
    ) {
      await prisma.notification.create({
        data: {
          userId: user.id,
          type: "READING_REMINDER",
          title: "Return when you are ready",
          message: "Your journey is waiting. A missed day does not erase your progress.",
          href: "/today",
        },
      });
      created++;
    }
  }
  return NextResponse.json({ ok: true, created });
}
