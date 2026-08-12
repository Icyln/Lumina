import { bibleBooks } from "@/config/bible";

export type ParsedScriptureReference = { book: string; chapter: number; verse?: number };

const bookNames = bibleBooks.map(([name]) => name).sort((a, b) => b.length - a.length);

export function parseScriptureReference(value: string): ParsedScriptureReference | null {
  const normalized = value.trim().replace(/\s+/g, " ");
  const lower = normalized.toLowerCase();
  const book = bookNames.find((name) => lower.startsWith(name.toLowerCase()));
  if (!book) return null;
  const remainder = normalized.slice(book.length).trim();
  const match = remainder.match(/^(\d+)(?::(\d+))?/);
  if (!match) return null;
  const chapter = Number(match[1]);
  const verse = match[2] ? Number(match[2]) : undefined;
  if (!Number.isInteger(chapter) || chapter < 1 || (verse !== undefined && (!Number.isInteger(verse) || verse < 1)))
    return null;
  return { book, chapter, verse };
}

export function scriptureHref(reference: string) {
  const parsed = parseScriptureReference(reference);
  if (!parsed) return "/bible";
  const params = new URLSearchParams({ book: parsed.book, chapter: String(parsed.chapter) });
  if (parsed.verse) params.set("verse", String(parsed.verse));
  return `/bible?${params.toString()}`;
}
