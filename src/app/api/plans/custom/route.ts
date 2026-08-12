import { demoWriteGuard } from "@/lib/demo-mode";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { bibleBooks, chapterCountByBook } from "@/config/bible";
import { apiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  title: z.string().trim().min(3).max(100),
  description: z.string().trim().max(500).optional(),
  book: z.string(),
  startChapter: z.coerce.number().int().min(1),
  endChapter: z.coerce.number().int().min(1),
  chaptersPerDay: z.coerce.number().int().min(1).max(5),
  estimatedMinutes: z.coerce.number().int().min(3).max(90),
  reflectionPrompt: z.string().trim().max(240).optional(),
});

function slugify(value: string) {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 55) || "custom-plan"
  );
}

export async function POST(request: NextRequest) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ message: "Check the plan details." }, { status: 400 });
  const data = parsed.data;
  if (!bibleBooks.some(([name]) => name === data.book))
    return NextResponse.json({ message: "Choose a Bible book from the list." }, { status: 400 });
  const maximum = chapterCountByBook[data.book];
  if (data.startChapter > data.endChapter || data.endChapter > maximum)
    return NextResponse.json({ message: `Choose chapters between 1 and ${maximum}.` }, { status: 400 });

  const dayCount = Math.ceil((data.endChapter - data.startChapter + 1) / data.chaptersPerDay);
  const slug = `${slugify(data.title)}-${user.id.slice(-5)}-${Date.now().toString(36)}`;
  const readings = Array.from({ length: dayCount }, (_, index) => {
    const chapterStart = data.startChapter + index * data.chaptersPerDay;
    const chapterEnd = Math.min(data.endChapter, chapterStart + data.chaptersPerDay - 1);
    return {
      dayNumber: index + 1,
      title:
        chapterStart === chapterEnd ? `${data.book} ${chapterStart}` : `${data.book} ${chapterStart}–${chapterEnd}`,
      book: data.book,
      chapterStart,
      chapterEnd,
      reflectionPrompt: data.reflectionPrompt || "What stayed with you from today’s reading?",
    };
  });

  const plan = await prisma.readingPlan.create({
    data: {
      slug,
      title: data.title,
      description: data.description || `A personal chapter-by-chapter reading plan through ${data.book}.`,
      durationDays: dayCount,
      estimatedMinutes: data.estimatedMinutes,
      category: "Personal plan",
      isCustom: true,
      ownerId: user.id,
      days: { create: readings },
    },
  });
  return NextResponse.json({ id: plan.id, slug: plan.slug });
}
