import { NextRequest, NextResponse } from "next/server";
import { chapterCountByBook } from "@/config/bible";
import { getBibleChapter } from "@/lib/bible";

export async function GET(request: NextRequest) {
  const book = request.nextUrl.searchParams.get("book") || "John";
  const chapter = Number(request.nextUrl.searchParams.get("chapter") || 1);
  const version = request.nextUrl.searchParams.get("version") || "web";
  if (!chapterCountByBook[book] || chapter < 1 || chapter > chapterCountByBook[book]) {
    return NextResponse.json({ message: "Choose a valid Bible book and chapter." }, { status: 400 });
  }
  try {
    return NextResponse.json(await getBibleChapter(book, chapter, version));
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "This chapter could not be loaded." },
      { status: 502 },
    );
  }
}
