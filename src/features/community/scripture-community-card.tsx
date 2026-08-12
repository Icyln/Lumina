"use client";

import Link from "next/link";
import { BookOpen, Check, LoaderCircle, NotebookPen } from "lucide-react";
import { useState } from "react";
import { parseScriptureReference, scriptureHref } from "@/lib/scripture-reference";

export function ScriptureCommunityCard({
  reference,
  scriptureText,
}: {
  reference: string;
  scriptureText?: string | null;
}) {
  const parsed = parseScriptureReference(reference);
  const [busy, setBusy] = useState<"journal" | "memory" | "">("");
  const [message, setMessage] = useState("");

  async function verseText() {
    if (scriptureText?.trim()) return scriptureText.trim();
    if (!parsed?.verse) return "";
    const response = await fetch(
      `/api/bible?book=${encodeURIComponent(parsed.book)}&chapter=${parsed.chapter}&version=web`,
    );
    const json = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(json.message || "Could not load this verse.");
    return String(
      json.verses?.find((item: { verse: number; text: string }) => item.verse === parsed.verse)?.text || "",
    ).trim();
  }

  async function saveJournal() {
    if (!parsed?.verse) return;
    setBusy("journal");
    setMessage("");
    try {
      const text = await verseText();
      const response = await fetch("/api/journal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "READING_NOTE",
          title: `Reflection on ${reference}`,
          content: text ? `“${text}”\n\nReflection:` : "Reflection:",
          scriptureReference: reference,
          favorite: false,
        }),
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.message || "Could not add this verse to your journal.");
      setMessage("Added to your journal.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save this verse.");
    } finally {
      setBusy("");
    }
  }

  async function saveMemory() {
    if (!parsed?.verse) return;
    setBusy("memory");
    setMessage("");
    try {
      const text = await verseText();
      if (!text) throw new Error("Open the chapter first so Lumina can load the verse text.");
      const response = await fetch("/api/memory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ book: parsed.book, chapter: parsed.chapter, verse: parsed.verse, reference, text }),
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.message || "Could not save this memory verse.");
      setMessage("Saved to Memory Verses.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save this verse.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-brand/25 bg-brandSoft">
      <Link href={scriptureHref(reference)} className="block p-4 transition hover:bg-paper">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-sm font-bold text-brandDark">
            <BookOpen size={17} />
            {reference}
          </span>
          <span className="text-xs font-semibold text-brand">Read chapter →</span>
        </div>
        {scriptureText ? (
          <p className="mt-3 font-scripture text-base leading-7 text-ink">“{scriptureText}”</p>
        ) : (
          <p className="mt-2 text-xs text-muted">Tap to open this passage in the Bible reader.</p>
        )}
      </Link>
      {parsed?.verse ? (
        <div className="flex flex-wrap gap-2 border-t border-brand/15 px-3 py-2">
          <button
            type="button"
            className="btn-quiet !min-h-9 !px-3 text-xs"
            disabled={Boolean(busy)}
            onClick={() => void saveJournal()}
          >
            {busy === "journal" ? <LoaderCircle className="animate-spin" size={14} /> : <NotebookPen size={14} />}Add to
            Journal
          </button>
          <button
            type="button"
            className="btn-quiet !min-h-9 !px-3 text-xs"
            disabled={Boolean(busy)}
            onClick={() => void saveMemory()}
          >
            {busy === "memory" ? <LoaderCircle className="animate-spin" size={14} /> : <Check size={14} />}Save Verse
          </button>
          {message ? (
            <span className="self-center text-xs text-muted" role="status">
              {message}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
