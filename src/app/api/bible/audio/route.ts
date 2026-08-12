import { NextRequest, NextResponse } from "next/server";
import { apiBibleBookIds, chapterCountByBook } from "@/config/bible";
import { getApiBibleKey } from "@/lib/bible";

const API_BIBLE_BASE = process.env.API_BIBLE_URL || "https://rest.api.bible/v1";

export async function GET(request: NextRequest) {
  const key = getApiBibleKey();
  if (!key) {
    return NextResponse.json(
      { message: "Add API_BIBLE_KEY or BIBLE_API_KEY to enable licensed Bible audio." },
      { status: 503 },
    );
  }

  const audioBibleId = request.nextUrl.searchParams.get("audioBibleId") || "";
  const book = request.nextUrl.searchParams.get("book") || "";
  const chapter = Number(request.nextUrl.searchParams.get("chapter") || 0);
  const bookId = apiBibleBookIds[book];

  if (!audioBibleId || !bookId || !chapterCountByBook[book] || chapter < 1 || chapter > chapterCountByBook[book]) {
    return NextResponse.json({ message: "Choose a valid audio Bible, book, and chapter." }, { status: 400 });
  }

  const metadataResponse = await fetch(
    `${API_BIBLE_BASE}/audio-bibles/${encodeURIComponent(audioBibleId)}/chapters/${bookId}.${chapter}`,
    {
      headers: { "api-key": key },
      cache: "no-store",
    },
  );

  if (!metadataResponse.ok) {
    return NextResponse.json(
      { message: "Audio is not available for this chapter." },
      { status: metadataResponse.status },
    );
  }

  const payload = (await metadataResponse.json()) as {
    data?: { resourceUrl?: string; copyright?: string };
    meta?: { fumsToken?: string; fums?: string; fumsId?: string };
  };

  if (!payload.data?.resourceUrl) {
    return NextResponse.json({ message: "The audio source did not return a playable file." }, { status: 502 });
  }

  const range = request.headers.get("range");
  const audioResponse = await fetch(payload.data.resourceUrl, {
    headers: range ? { Range: range } : undefined,
    cache: "no-store",
  });

  if (!audioResponse.ok || !audioResponse.body) {
    return NextResponse.json({ message: "The audio file could not be loaded." }, { status: 502 });
  }

  const fumsToken = payload.meta?.fumsToken || payload.meta?.fums || payload.meta?.fumsId;
  if (fumsToken) {
    void fetch(`https://fums.api.bible/f3?t=${encodeURIComponent(fumsToken)}`, { cache: "no-store" }).catch(
      () => undefined,
    );
  }

  const headers = new Headers({
    "Content-Type": audioResponse.headers.get("content-type") || "audio/mpeg",
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });

  for (const name of ["accept-ranges", "content-length", "content-range", "etag", "last-modified"]) {
    const value = audioResponse.headers.get(name);
    if (value) headers.set(name, value);
  }

  if (!headers.has("Accept-Ranges")) headers.set("Accept-Ranges", "bytes");

  return new NextResponse(audioResponse.body, {
    status: audioResponse.status,
    headers,
  });
}
