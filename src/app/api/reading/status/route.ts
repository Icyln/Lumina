import { NextRequest, NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const user = await apiUser();
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const book = request.nextUrl.searchParams.get("book") || "John";
  const chapter = Number(request.nextUrl.searchParams.get("chapter") || 1);
  const [progress, highlights, bookmarks, notes, memory] = await Promise.all([
    prisma.readingProgress.findUnique({ where: { userId_book_chapter: { userId: user.id, book, chapter } } }),
    prisma.highlight.findMany({ where: { userId: user.id, book, chapter } }),
    prisma.bookmark.findMany({ where: { userId: user.id, book, chapter } }),
    prisma.verseNote.findMany({ where: { userId: user.id, book, chapter }, orderBy: { updatedAt: "desc" } }),
    prisma.memoryVerse.findMany({ where: { userId: user.id, book, chapter } }),
  ]);
  return NextResponse.json({ completed: Boolean(progress), highlights, bookmarks, notes, memory });
}
