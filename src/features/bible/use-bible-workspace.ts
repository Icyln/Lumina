"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { nextChapter, previousChapter } from "@/config/bible";
import type { ReaderHighlight } from "@/features/bible/bible-workspace-sections";
import type { BibleChapterResponse, BibleVerse, BibleVersion } from "@/types/bible";

type Highlight = ReaderHighlight;
type BookmarkItem = { id: string; verse: number };
type NoteItem = { id: string; title: string; content: string; verse?: number | null; tags: string[] };
type MemoryItem = { id: string; verse: number };
type Status = {
  completed: boolean;
  highlights: Highlight[];
  bookmarks: BookmarkItem[];
  notes: NoteItem[];
  memory: MemoryItem[];
};

export type BibleWorkspaceOptions = {
  initialBook: string;
  initialChapter: number;
  initialVerse?: number;
  fontSize: number;
  lineWidth: "NARROW" | "COMFORTABLE" | "WIDE";
};

const emptyStatus = (): Status => ({ completed: false, highlights: [], bookmarks: [], notes: [], memory: [] });

export function useBibleWorkspace({
  initialBook,
  initialChapter,
  initialVerse,
  fontSize: initialFontSize,
  lineWidth,
}: BibleWorkspaceOptions) {
  const router = useRouter();
  const [book, setBook] = useState(initialBook);
  const [chapter, setChapter] = useState(initialChapter);
  const [data, setData] = useState<BibleChapterResponse | null>(null);
  const [versions, setVersions] = useState<BibleVersion[]>([]);
  const [versionId, setVersionId] = useState("");
  const [versionsReady, setVersionsReady] = useState(false);
  const [versionWarning, setVersionWarning] = useState("");
  const [status, setStatus] = useState<Status>(emptyStatus);
  const [selected, setSelected] = useState<BibleVerse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [panelOpen, setPanelOpen] = useState(true);
  const [focus, setFocus] = useState(false);
  const [fontSize, setFontSize] = useState(initialFontSize);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [online, setOnline] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareMessage, setShareMessage] = useState("");
  const [shareVisibility, setShareVisibility] = useState<"PUBLIC" | "FOLLOWERS">("PUBLIC");
  const [shareBusy, setShareBusy] = useState(false);
  const initialVerseApplied = useRef(false);
  const sessionStart = useRef<number | null>(null);
  const articleRef = useRef<HTMLElement>(null);

  const statusMap = useMemo(
    () => ({
      highlights: new Map(status.highlights.map((item) => [item.verse, item])),
      bookmarks: new Set(status.bookmarks.map((item) => item.verse)),
      memory: new Set(status.memory.map((item) => item.verse)),
    }),
    [status],
  );

  const load = useCallback(async (nextBook: string, nextChapter: number, nextVersionId: string) => {
    setLoading(true);
    setError("");
    setMessage("");
    setSelected(null);
    try {
      const [chapterResponse, statusResponse] = await Promise.all([
        fetch(
          `/api/bible?book=${encodeURIComponent(nextBook)}&chapter=${nextChapter}&version=${encodeURIComponent(nextVersionId)}`,
        ),
        fetch(`/api/reading/status?book=${encodeURIComponent(nextBook)}&chapter=${nextChapter}`),
      ]);
      const chapterJson = await chapterResponse.json();
      const statusJson = await statusResponse.json();
      if (!chapterResponse.ok) throw new Error(chapterJson.message || "This chapter could not be loaded.");
      setData(chapterJson);
      setStatus(statusResponse.ok ? statusJson : emptyStatus());
      sessionStart.current = Date.now();
      const sessionResponse = await fetch("/api/reading/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "start", book: nextBook, chapter: nextChapter }),
      });
      const sessionJson = await sessionResponse.json();
      setSessionId(sessionResponse.ok ? sessionJson.id : null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "This chapter could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetch("/api/bible/versions")
      .then(async (response) => {
        if (!response.ok) throw new Error("Bible versions could not be loaded.");
        return response.json() as Promise<{ versions?: BibleVersion[]; warning?: string; configured?: boolean }>;
      })
      .then((payload) => {
        if (!payload.versions?.length) throw new Error("No Bible versions were returned.");
        setVersions(payload.versions);
        const saved = window.localStorage.getItem("lumina-bible-version");
        setVersionId(
          saved && payload.versions.some((version) => version.id === saved) ? saved : payload.versions[0].id,
        );
        setVersionWarning(
          payload.warning ||
            (!payload.configured
              ? "Only WEB is active. Add API_BIBLE_KEY or BIBLE_API_KEY to .env, then restart Lumina to show your licensed versions."
              : ""),
        );
      })
      .catch((reason) => {
        setVersions([{ id: "web", name: "World English Bible", abbreviation: "WEB", fallback: true }]);
        setVersionId("web");
        setVersionWarning(reason instanceof Error ? reason.message : "Bible versions could not be loaded.");
      })
      .finally(() => setVersionsReady(true));
  }, []);

  useEffect(() => {
    if (!versionsReady || !versionId) return;
    window.localStorage.setItem("lumina-bible-version", versionId);
    const timer = window.setTimeout(() => {
      void load(book, chapter, versionId);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [book, chapter, versionId, versionsReady, load]);

  useEffect(() => {
    if (initialVerseApplied.current || !initialVerse || !data || book !== initialBook || chapter !== initialChapter)
      return;
    const target = data.verses.find((verse) => verse.verse === initialVerse);
    initialVerseApplied.current = true;
    if (!target) return;
    const frame = window.requestAnimationFrame(() => {
      setSelected(target);
      document.getElementById(`verse-${initialVerse}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [book, chapter, data, initialBook, initialChapter, initialVerse]);

  useEffect(() => {
    if (!data?.fumsToken) return;
    const deviceId = window.localStorage.getItem("lumina-fums-device") || crypto.randomUUID();
    window.localStorage.setItem("lumina-fums-device", deviceId);
    const fumsSessionId = window.sessionStorage.getItem("lumina-fums-session") || crypto.randomUUID();
    window.sessionStorage.setItem("lumina-fums-session", fumsSessionId);
    const pixel = new Image();
    pixel.src = `https://fums.api.bible/f3?t=${encodeURIComponent(data.fumsToken)}&dId=${encodeURIComponent(deviceId)}&sId=${encodeURIComponent(fumsSessionId)}`;
  }, [data?.fumsToken]);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  useEffect(() => {
    if (!data || loading) return;
    const key = `lumina-reader-position:${versionId}:${book}:${chapter}`;
    const frame = window.requestAnimationFrame(() => {
      if (initialVerse && book === initialBook && chapter === initialChapter) return;
      const saved = Number(window.localStorage.getItem(key));
      if (Number.isFinite(saved) && saved > 0) window.scrollTo({ top: saved });
    });
    let timer = 0;
    const save = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => window.localStorage.setItem(key, String(window.scrollY)), 200);
    };
    window.addEventListener("scroll", save, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      window.localStorage.setItem(key, String(window.scrollY));
      window.removeEventListener("scroll", save);
    };
  }, [book, chapter, data, loading, versionId, initialVerse, initialBook, initialChapter]);

  useEffect(() => {
    if (!sessionId) return;
    const saveOnExit = () => {
      const durationSeconds = Math.max(1, Math.round((Date.now() - (sessionStart.current ?? Date.now())) / 1000));
      void fetch("/api/reading/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: sessionId,
          action: "finish",
          book,
          chapter,
          lastVerse: selected?.verse,
          durationSeconds,
        }),
        keepalive: true,
      });
    };
    window.addEventListener("pagehide", saveOnExit);
    return () => window.removeEventListener("pagehide", saveOnExit);
  }, [book, chapter, selected?.verse, sessionId]);

  async function finishSession(lastVerse?: number) {
    if (!sessionId) return;
    const durationSeconds = Math.max(1, Math.round((Date.now() - (sessionStart.current ?? Date.now())) / 1000));
    await fetch("/api/reading/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: sessionId, action: "finish", book, chapter, lastVerse, durationSeconds }),
      keepalive: true,
    });
    setSessionId(null);
  }

  async function navigate(nextBook: string, nextChapterNumber: number) {
    await finishSession(selected?.verse);
    setBook(nextBook);
    setChapter(nextChapterNumber);
    router.replace(`/bible?book=${encodeURIComponent(nextBook)}&chapter=${nextChapterNumber}`, { scroll: false });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function markComplete() {
    if (loading || saving || status.completed) return;

    setSaving(true);
    setMessage("");

    try {
      const durationSeconds = Math.max(1, Math.round((Date.now() - (sessionStart.current ?? Date.now())) / 1000));
      const response = await fetch("/api/reading/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ book, chapter, sessionId: sessionId || undefined, durationSeconds }),
      });
      const json = await response.json().catch(() => ({}));

      if (!response.ok) {
        setMessage(json.message || "Progress could not be saved.");
        return;
      }

      setStatus((current) => ({ ...current, completed: true }));
      setSessionId(null);
      setMessage(
        json.newlyUnlocked?.length
          ? `${json.newlyUnlocked[0].name}’s profile has opened.`
          : "Chapter marked complete. Your progress is saved.",
      );
    } catch {
      setMessage("Progress could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function highlight(color: Highlight["color"]) {
    if (!selected) return;
    const response = await fetch("/api/highlights", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ book, chapter, verse: selected.verse, text: selected.text, color }),
    });
    const item = await response.json();
    if (response.ok)
      setStatus((current) => ({
        ...current,
        highlights: [...current.highlights.filter((entry) => entry.verse !== selected.verse), item],
      }));
  }

  async function removeHighlight() {
    if (!selected) return;
    await fetch("/api/highlights", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ book, chapter, verse: selected.verse }),
    });
    setStatus((current) => ({
      ...current,
      highlights: current.highlights.filter((entry) => entry.verse !== selected.verse),
    }));
  }

  async function toggleBookmark() {
    if (!selected) return;
    const exists = statusMap.bookmarks.has(selected.verse);
    const response = await fetch("/api/bookmarks", {
      method: exists ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ book, chapter, verse: selected.verse, text: selected.text }),
    });
    const item = await response.json();
    if (!response.ok) return;
    setStatus((current) => ({
      ...current,
      bookmarks: exists
        ? current.bookmarks.filter((entry) => entry.verse !== selected.verse)
        : [...current.bookmarks, item],
    }));
  }

  async function addToMemory() {
    if (!selected || statusMap.memory.has(selected.verse)) return;
    const response = await fetch("/api/memory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        book,
        chapter,
        verse: selected.verse,
        reference: `${book} ${chapter}:${selected.verse}`,
        text: selected.text,
      }),
    });
    const item = await response.json();
    if (response.ok) setStatus((current) => ({ ...current, memory: [...current.memory, item] }));
  }

  async function saveVerseToJournal() {
    if (!selected) return;
    setSaving(true);
    setMessage("");
    try {
      const reference = `${book} ${chapter}:${selected.verse}`;
      const response = await fetch("/api/journal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "READING_NOTE",
          title: `Reflection on ${reference}`,
          content: `“${selected.text}”\n\nReflection:`,
          scriptureReference: reference,
          favorite: false,
        }),
      });
      const json = await response.json().catch(() => ({}));
      setMessage(
        response.ok ? "Verse added to your journal." : json.message || "Could not add this verse to your journal.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function shareSelectedVerse() {
    if (!selected) return;
    setShareBusy(true);
    setMessage("");
    try {
      const webResponse = await fetch(`/api/bible?book=${encodeURIComponent(book)}&chapter=${chapter}&version=web`);
      const webJson = await webResponse.json().catch(() => ({}));
      const shareableText = webResponse.ok
        ? String(
            webJson.verses?.find((item: { verse: number; text: string }) => item.verse === selected.verse)?.text || "",
          ).trim()
        : "";
      if (!shareableText) throw new Error("Lumina could not load the shareable WEB verse text. Please try again.");
      const response = await fetch("/api/community/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: shareMessage.trim(),
          scriptureReference: `${book} ${chapter}:${selected.verse}`,
          scriptureText: shareableText,
          type: "REFLECTION",
          visibility: shareVisibility,
        }),
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.message || "Could not share this verse.");
      setShareOpen(false);
      setShareMessage("");
      setMessage(
        json.underReview ? "Verse shared and queued for a quick safety review." : "Verse shared to Community.",
      );
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Could not share this verse.");
    } finally {
      setShareBusy(false);
    }
  }

  async function saveNote() {
    if (!selected || !noteTitle.trim() || !noteContent.trim()) return;
    const response = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: noteTitle,
        content: noteContent,
        book,
        chapter,
        verse: selected.verse,
        tags: [],
        favorite: false,
      }),
    });
    const item = await response.json();
    if (response.ok) {
      setStatus((current) => ({ ...current, notes: [item, ...current.notes] }));
      setNoteTitle("");
      setNoteContent("");
      setMessage("Note saved to your library.");
    }
  }

  return {
    articleRef,
    book,
    chapter,
    data,
    versions,
    versionId,
    versionsReady,
    versionWarning,
    status,
    statusMap,
    selected,
    loading,
    saving,
    message,
    error,
    panelOpen,
    focus,
    fontSize,
    lineWidth,
    noteTitle,
    noteContent,
    online,
    shareOpen,
    shareMessage,
    shareVisibility,
    shareBusy,
    previous: previousChapter(book, chapter),
    next: nextChapter(book, chapter),
    currentVersion: versions.find((version) => version.id === versionId) || versions[0],
    load,
    navigate,
    changeBook: (nextBook: string) => void navigate(nextBook, 1),
    markComplete,
    highlight,
    removeHighlight,
    toggleBookmark,
    addToMemory,
    saveVerseToJournal,
    shareSelectedVerse,
    saveNote,
    setVersionId,
    setSelected,
    setPanelOpen,
    setFocus,
    setFontSize,
    setNoteTitle,
    setNoteContent,
    setShareOpen,
    setShareMessage,
    setShareVisibility,
  };
}
