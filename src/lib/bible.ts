import { apiBibleBookIds } from "@/config/bible";
import { prisma } from "@/lib/prisma";
import type { BibleChapterResponse, BibleVerse, BibleVersion } from "@/types/bible";

const API_BIBLE_BASE = process.env.API_BIBLE_URL || "https://rest.api.bible/v1";
const fallbackVersion: BibleVersion = {
  id: "web",
  name: "World English Bible",
  abbreviation: "WEB",
  fallback: true,
};

export function getApiBibleKey() {
  return process.env.API_BIBLE_KEY || process.env.BIBLE_API_KEY || "";
}

type ApiBibleVersion = {
  id: string;
  name: string;
  abbreviation?: string;
  abbreviationLocal?: string;
  type?: string;
  language?: { id?: string };
  audioBibles?: Array<{ id: string }>;
  dblId?: string;
  relatedDbl?: string;
};

type ApiAudioBible = {
  id: string;
  name: string;
  abbreviation?: string;
  abbreviationLocal?: string;
  dblId?: string;
  relatedDbl?: string;
  language?: { id?: string };
};

async function getApiAudioBibles(key: string): Promise<ApiAudioBible[]> {
  try {
    const response = await fetch(`${API_BIBLE_BASE}/audio-bibles?language=eng&include-full-details=true`, {
      headers: { "api-key": key },
      next: { revalidate: 60 * 60 * 12 },
    });
    if (!response.ok) return [];
    const payload = (await response.json()) as { data?: ApiAudioBible[] };
    return (payload.data || []).filter((version) => !version.language?.id || version.language.id === "eng");
  } catch {
    return [];
  }
}

const normalizedBibleLabel = (value: { name: string; abbreviation?: string; abbreviationLocal?: string }) =>
  `${value.abbreviationLocal || value.abbreviation || ""} ${value.name}`.toLowerCase().replace(/[^a-z0-9]/g, "");

function matchingAudioId(version: ApiBibleVersion, audio: ApiAudioBible[]) {
  const nested = version.audioBibles?.[0]?.id;
  if (nested) return nested;
  const exactDbl = audio.find(
    (item) =>
      (version.dblId && (item.dblId === version.dblId || item.relatedDbl === version.dblId)) ||
      (version.relatedDbl && (item.dblId === version.relatedDbl || item.relatedDbl === version.relatedDbl)),
  );
  if (exactDbl) return exactDbl.id;
  const label = normalizedBibleLabel(version);
  const abbreviation = (version.abbreviationLocal || version.abbreviation || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  return audio.find((item) => {
    const audioLabel = normalizedBibleLabel(item);
    const audioAbbreviation = (item.abbreviationLocal || item.abbreviation || "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
    if (
      abbreviation &&
      audioAbbreviation &&
      (abbreviation === audioAbbreviation ||
        audioAbbreviation.startsWith(abbreviation) ||
        abbreviation.startsWith(audioAbbreviation))
    )
      return true;
    return (label.includes("worldenglishbible") && audioLabel.includes("worldenglishbible")) || label === audioLabel;
  })?.id;
}

export async function getBibleVersions(): Promise<BibleVersion[]> {
  const key = getApiBibleKey();
  if (!key) return [fallbackVersion];

  const [response, audioBibles] = await Promise.all([
    fetch(`${API_BIBLE_BASE}/bibles?language=eng&include-full-details=true`, {
      headers: { "api-key": key },
      next: { revalidate: 60 * 60 * 12 },
    }),
    getApiAudioBibles(key),
  ]);
  if (!response.ok)
    throw new Error(
      `API.Bible rejected the version request (${response.status}). Check the key and translation access.`,
    );

  const payload = (await response.json()) as { data?: ApiBibleVersion[] };
  const priority = (version: ApiBibleVersion) => {
    const label = `${version.abbreviationLocal || version.abbreviation || ""} ${version.name}`.toLowerCase();
    if (label.includes("new international") || /\bniv\b/.test(label)) return 0;
    if (label.includes("new living") || /\bnlt\b/.test(label)) return 1;
    if (label.includes("amplified") || /\bamp\b/.test(label)) return 2;
    return matchingAudioId(version, audioBibles) ? 3 : 4;
  };

  const available = (payload.data || [])
    .filter((version) => !version.language?.id || version.language.id === "eng")
    .sort((a, b) => priority(a) - priority(b) || a.name.localeCompare(b.name))
    .slice(0, 24)
    .map((version) => ({
      id: version.id,
      name: version.name,
      abbreviation: version.abbreviationLocal || version.abbreviation || version.name,
      audioBibleId: matchingAudioId(version, audioBibles),
    }));

  if (!available.length) throw new Error("API.Bible returned no English Bible versions for this key.");
  return available;
}

function parseApiBibleVerses(content: unknown): BibleVerse[] {
  const byVerse = new Map<number, string>();
  let currentVerse: number | null = null;

  function append(verse: number, value: string) {
    const clean = value.replace(/\s+/g, " ").trim();
    if (!clean || clean === String(verse)) return;
    byVerse.set(verse, `${byVerse.get(verse) || ""} ${clean}`.trim());
  }

  function walk(node: unknown) {
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    if (!node || typeof node !== "object") return;

    const item = node as {
      name?: string;
      type?: string;
      text?: string;
      attrs?: { number?: string; verseId?: string };
      items?: unknown[];
    };

    if (item.name === "verse") {
      const number = Number(item.attrs?.number);
      if (Number.isInteger(number) && number > 0) currentVerse = number;
      return;
    }

    if (item.type === "text" && typeof item.text === "string") {
      const verseFromId = item.attrs?.verseId?.match(/\.(\d+)$/);
      const verse = verseFromId ? Number(verseFromId[1]) : currentVerse;
      if (verse) append(verse, item.text);
    }

    if (Array.isArray(item.items)) item.items.forEach(walk);
  }

  walk(content);
  return [...byVerse.entries()].sort(([a], [b]) => a - b).map(([verse, text]) => ({ verse, text }));
}

async function getFallbackChapter(book: string, chapter: number): Promise<BibleChapterResponse> {
  const cached = await prisma.bibleChapter.findUnique({
    where: { translation_book_chapter: { translation: "WEB", book, chapter } },
  });
  if (cached) {
    return {
      reference: `${book} ${chapter}`,
      translation_name: fallbackVersion.name,
      translation_id: fallbackVersion.id,
      verses: cached.verses as BibleVerse[],
      cached: true,
    };
  }

  const base = process.env.BIBLE_API_URL || "https://bible-api.com";
  const response = await fetch(`${base}/${encodeURIComponent(`${book} ${chapter}`)}?translation=web`, {
    next: { revalidate: 60 * 60 * 24 * 30 },
  });
  if (!response.ok) throw new Error("This chapter could not be loaded right now.");
  const data = (await response.json()) as BibleChapterResponse;
  if (!Array.isArray(data.verses)) throw new Error("The Bible service returned an unexpected response.");

  await prisma.bibleChapter.upsert({
    where: { translation_book_chapter: { translation: "WEB", book, chapter } },
    create: { translation: "WEB", book, chapter, verses: data.verses, source: "bible-api.com / World English Bible" },
    update: { verses: data.verses, source: "bible-api.com / World English Bible" },
  });
  return { ...data, translation_name: fallbackVersion.name, translation_id: fallbackVersion.id };
}

export async function getBibleChapter(book: string, chapter: number, versionId = "web"): Promise<BibleChapterResponse> {
  const key = getApiBibleKey();
  if (!key || versionId === fallbackVersion.id) return getFallbackChapter(book, chapter);

  const versions = await getBibleVersions();
  const version = versions.find((item) => item.id === versionId);
  if (!version) throw new Error("That Bible version is not available for this API account.");

  const bookId = apiBibleBookIds[book];
  if (!bookId) throw new Error("This Bible book is not supported.");
  const query = new URLSearchParams({
    "content-type": "json",
    "include-notes": "false",
    "include-titles": "false",
    "include-chapter-numbers": "false",
    "include-verse-numbers": "true",
  });
  const response = await fetch(
    `${API_BIBLE_BASE}/bibles/${encodeURIComponent(versionId)}/chapters/${bookId}.${chapter}?${query}`,
    {
      headers: { "api-key": key },
      cache: "no-store",
    },
  );
  if (!response.ok)
    throw new Error(
      response.status === 403
        ? "This translation is not licensed for the configured API.Bible account."
        : "This chapter could not be loaded from API.Bible.",
    );

  const payload = (await response.json()) as {
    data?: { reference?: string; content?: unknown; copyright?: string };
    meta?: { fumsToken?: string; fums?: string; fumsId?: string };
  };
  const verses = parseApiBibleVerses(payload.data?.content);
  if (!verses.length) throw new Error("API.Bible returned the chapter in an unexpected format.");

  return {
    reference: payload.data?.reference || `${book} ${chapter}`,
    translation_name: version.name,
    translation_id: version.id,
    verses,
    copyright: payload.data?.copyright,
    fumsToken: payload.meta?.fumsToken || payload.meta?.fums || payload.meta?.fumsId,
  };
}
