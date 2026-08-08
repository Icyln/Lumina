"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Clipboard,
  Focus,
  LoaderCircle,
  Minus,
  NotebookPen,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Save,
  Share2,
  X,
} from "lucide-react";
import { bibleBooks, chapterCountByBook, nextChapter, previousChapter } from "@/config/bible";
import { AskLumina } from "@/features/bible/ask-lumina";
import { PersistentAudioPlayer } from "@/features/bible/persistent-audio-player";
import type { BibleChapterResponse, BibleVerse, BibleVersion } from "@/types/bible";
import { cn } from "@/lib/utils";

type Highlight = { id: string; verse: number; color: "GOLD" | "GREEN" | "BLUE" | "CLAY" | "PURPLE" | "GRAY" };
type BookmarkItem = { id: string; verse: number };
type NoteItem = { id: string; title: string; content: string; verse?: number | null; tags: string[] };
type MemoryItem = { id: string; verse: number };
type Status = { completed: boolean; highlights: Highlight[]; bookmarks: BookmarkItem[]; notes: NoteItem[]; memory: MemoryItem[] };

const palette = [
  ["GOLD", "Important"], ["GREEN", "Promise"], ["BLUE", "Wisdom"], ["CLAY", "Encouragement"], ["PURPLE", "Prayer"], ["GRAY", "Study later"],
] as const;

export function BibleWorkspace({ initialBook, initialChapter, initialVerse, fontSize: initialFontSize, lineWidth: initialLineWidth, showVerseNumbers }: { initialBook: string; initialChapter: number; initialVerse?: number; fontSize: number; lineWidth: "NARROW" | "COMFORTABLE" | "WIDE"; showVerseNumbers: boolean }) {
  const router = useRouter();
  const [book, setBook] = useState(initialBook);
  const [chapter, setChapter] = useState(initialChapter);
  const [data, setData] = useState<BibleChapterResponse | null>(null);
  const [versions, setVersions] = useState<BibleVersion[]>([]);
  const [versionId, setVersionId] = useState("");
  const [versionsReady, setVersionsReady] = useState(false);
  const [versionWarning, setVersionWarning] = useState("");
  const [status, setStatus] = useState<Status>({ completed: false, highlights: [], bookmarks: [], notes: [], memory: [] });
  const [selected, setSelected] = useState<BibleVerse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [panelOpen, setPanelOpen] = useState(true);
  const [focus, setFocus] = useState(false);
  const [fontSize, setFontSize] = useState(initialFontSize);
  const [lineWidth, setLineWidth] = useState(initialLineWidth);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [online, setOnline] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareMessage, setShareMessage] = useState("");
  const [shareVisibility, setShareVisibility] = useState<"PUBLIC" | "FOLLOWERS">("PUBLIC");
  const [shareBusy, setShareBusy] = useState(false);
  const initialVerseApplied = useRef(false);
  const sessionStart = useRef(Date.now());
  const articleRef = useRef<HTMLElement>(null);

  const statusMap = useMemo(() => ({
    highlights: new Map(status.highlights.map((item) => [item.verse, item])),
    bookmarks: new Set(status.bookmarks.map((item) => item.verse)),
    memory: new Set(status.memory.map((item) => item.verse)),
  }), [status]);

  const load = useCallback(async (nextBook: string, nextChapter: number, nextVersionId: string) => {
    setLoading(true); setError(""); setMessage(""); setSelected(null);
    try {
      const [chapterResponse, statusResponse] = await Promise.all([
        fetch(`/api/bible?book=${encodeURIComponent(nextBook)}&chapter=${nextChapter}&version=${encodeURIComponent(nextVersionId)}`),
        fetch(`/api/reading/status?book=${encodeURIComponent(nextBook)}&chapter=${nextChapter}`),
      ]);
      const chapterJson = await chapterResponse.json();
      const statusJson = await statusResponse.json();
      if (!chapterResponse.ok) throw new Error(chapterJson.message || "This chapter could not be loaded.");
      setData(chapterJson);
      setStatus(statusResponse.ok ? statusJson : { completed: false, highlights: [], bookmarks: [], notes: [], memory: [] });
      sessionStart.current = Date.now();
      const sessionResponse = await fetch("/api/reading/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "start", book: nextBook, chapter: nextChapter }) });
      const sessionJson = await sessionResponse.json();
      setSessionId(sessionResponse.ok ? sessionJson.id : null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "This chapter could not be loaded.");
    } finally { setLoading(false); }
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
        setVersionId(saved && payload.versions.some((version) => version.id === saved) ? saved : payload.versions[0].id);
        setVersionWarning(payload.warning || (!payload.configured ? "Only WEB is active. Add API_BIBLE_KEY or BIBLE_API_KEY to .env, then restart Lumina to show your licensed versions." : ""));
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
    void load(book, chapter, versionId);
  }, [book, chapter, versionId, versionsReady, load]);

  useEffect(() => {
    if (initialVerseApplied.current || !initialVerse || !data || book !== initialBook || chapter !== initialChapter) return;
    const target = data.verses.find((verse) => verse.verse === initialVerse);
    initialVerseApplied.current = true;
    if (!target) return;
    setSelected(target);
    window.requestAnimationFrame(() => document.getElementById(`verse-${initialVerse}`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
  }, [book, chapter, data, initialBook, initialChapter, initialVerse]);

  useEffect(() => {
    if (!data?.fumsToken) return;
    const deviceId = window.localStorage.getItem("lumina-fums-device") || crypto.randomUUID();
    window.localStorage.setItem("lumina-fums-device", deviceId);
    const sessionId = window.sessionStorage.getItem("lumina-fums-session") || crypto.randomUUID();
    window.sessionStorage.setItem("lumina-fums-session", sessionId);
    const pixel = new Image();
    pixel.src = `https://fums.api.bible/f3?t=${encodeURIComponent(data.fumsToken)}&dId=${encodeURIComponent(deviceId)}&sId=${encodeURIComponent(sessionId)}`;
  }, [data?.fumsToken]);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update(); window.addEventListener("online", update); window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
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
    const save = () => { window.clearTimeout(timer); timer = window.setTimeout(() => window.localStorage.setItem(key, String(window.scrollY)), 200); };
    window.addEventListener("scroll", save, { passive: true });
    return () => { window.cancelAnimationFrame(frame); window.clearTimeout(timer); window.localStorage.setItem(key, String(window.scrollY)); window.removeEventListener("scroll", save); };
  }, [book, chapter, data, loading, versionId, initialVerse, initialBook, initialChapter]);

  useEffect(() => {
    if (!sessionId) return;
    const saveOnExit = () => {
      const durationSeconds = Math.max(1, Math.round((Date.now() - sessionStart.current) / 1000));
      void fetch("/api/reading/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: sessionId, action: "finish", book, chapter, lastVerse: selected?.verse, durationSeconds }), keepalive: true });
    };
    window.addEventListener("pagehide", saveOnExit);
    return () => window.removeEventListener("pagehide", saveOnExit);
  }, [book, chapter, selected?.verse, sessionId]);

  async function finishSession(lastVerse?: number) {
    if (!sessionId) return;
    const durationSeconds = Math.max(1, Math.round((Date.now() - sessionStart.current) / 1000));
    await fetch("/api/reading/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: sessionId, action: "finish", book, chapter, lastVerse, durationSeconds }), keepalive: true });
    setSessionId(null);
  }

  async function navigate(nextBook: string, nextChapter: number) {
    await finishSession(selected?.verse);
    setBook(nextBook); setChapter(nextChapter);
    router.replace(`/bible?book=${encodeURIComponent(nextBook)}&chapter=${nextChapter}`, { scroll: false });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function changeBook(nextBook: string) { void navigate(nextBook, 1); }
  const previous = previousChapter(book, chapter);
  const next = nextChapter(book, chapter);
  const currentVersion = versions.find((version) => version.id === versionId) || versions[0];

  async function markComplete() {
    setSaving(true); setMessage("");
    const durationSeconds = Math.max(1, Math.round((Date.now() - sessionStart.current) / 1000));
    const response = await fetch("/api/reading/complete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ book, chapter, sessionId, durationSeconds }) });
    const json = await response.json();
    if (response.ok) {
      setStatus((current) => ({ ...current, completed: true }));
      setSessionId(null);
      setMessage(json.newlyUnlocked?.length ? `${json.newlyUnlocked[0].name}’s profile has opened.` : "Chapter marked complete. Your progress is saved.");
    } else setMessage(json.message || "Progress could not be saved.");
    setSaving(false);
  }

  async function highlight(color: Highlight["color"]) {
    if (!selected) return;
    const response = await fetch("/api/highlights", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ book, chapter, verse: selected.verse, text: selected.text, color }) });
    const item = await response.json();
    if (response.ok) setStatus((current) => ({ ...current, highlights: [...current.highlights.filter((entry) => entry.verse !== selected.verse), item] }));
  }

  async function removeHighlight() {
    if (!selected) return;
    await fetch("/api/highlights", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ book, chapter, verse: selected.verse }) });
    setStatus((current) => ({ ...current, highlights: current.highlights.filter((entry) => entry.verse !== selected.verse) }));
  }

  async function toggleBookmark() {
    if (!selected) return;
    const exists = statusMap.bookmarks.has(selected.verse);
    const response = await fetch("/api/bookmarks", { method: exists ? "DELETE" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ book, chapter, verse: selected.verse, text: selected.text }) });
    const item = await response.json();
    if (!response.ok) return;
    setStatus((current) => ({ ...current, bookmarks: exists ? current.bookmarks.filter((entry) => entry.verse !== selected.verse) : [...current.bookmarks, item] }));
  }

  async function addToMemory() {
    if (!selected || statusMap.memory.has(selected.verse)) return;
    const response = await fetch("/api/memory", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ book, chapter, verse: selected.verse, reference: `${book} ${chapter}:${selected.verse}`, text: selected.text }) });
    const item = await response.json();
    if (response.ok) setStatus((current) => ({ ...current, memory: [...current.memory, item] }));
  }

  async function saveVerseToJournal() {
    if (!selected) return;
    setSaving(true); setMessage("");
    try {
      const reference = `${book} ${chapter}:${selected.verse}`;
      const response = await fetch("/api/journal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "READING_NOTE", title: `Reflection on ${reference}`, content: `“${selected.text}”\n\nReflection:`, scriptureReference: reference, favorite: false }) });
      const json = await response.json().catch(() => ({}));
      setMessage(response.ok ? "Verse added to your journal." : json.message || "Could not add this verse to your journal.");
    } finally { setSaving(false); }
  }

  async function shareSelectedVerse() {
    if (!selected) return;
    setShareBusy(true); setMessage("");
    try {
      const webResponse = await fetch(`/api/bible?book=${encodeURIComponent(book)}&chapter=${chapter}&version=web`);
      const webJson = await webResponse.json().catch(() => ({}));
      const shareableText = webResponse.ok ? String(webJson.verses?.find((item: { verse: number; text: string }) => item.verse === selected.verse)?.text || "").trim() : "";
      if (!shareableText) throw new Error("Lumina could not load the shareable WEB verse text. Please try again.");
      const form = new FormData();
      form.set("content", shareMessage.trim());
      form.set("scriptureReference", `${book} ${chapter}:${selected.verse}`);
      form.set("scriptureText", shareableText);
      form.set("type", "REFLECTION");
      form.set("visibility", shareVisibility);
      const response = await fetch("/api/community/posts", { method: "POST", body: form });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.message || "Could not share this verse.");
      setShareOpen(false); setShareMessage("");
      setMessage(json.underReview ? "Verse shared and queued for a quick safety review." : "Verse shared to Community.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not share this verse."); } finally { setShareBusy(false); }
  }

  async function saveNote() {
    if (!selected || !noteTitle.trim() || !noteContent.trim()) return;
    const response = await fetch("/api/notes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: noteTitle, content: noteContent, book, chapter, verse: selected.verse, tags: [], favorite: false }) });
    const item = await response.json();
    if (response.ok) {
      setStatus((current) => ({ ...current, notes: [item, ...current.notes] }));
      setNoteTitle(""); setNoteContent(""); setMessage("Note saved to your library.");
    }
  }

  return (
    <div className={cn(focus && "fixed inset-0 z-50 overflow-y-auto bg-parchment p-4 sm:p-8")}>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="grid min-w-[220px] flex-1 gap-3 sm:grid-cols-[minmax(190px,1fr)_minmax(180px,1fr)_120px]">
          <select className="field" aria-label="Bible version" value={versionId} disabled={!versionsReady} onChange={(event) => setVersionId(event.target.value)}>{!versionsReady ? <option value="">Loading Bible versions…</option> : versions.map((version) => <option key={version.id} value={version.id}>{version.abbreviation} · {version.name}</option>)}</select>
          <select className="field" aria-label="Bible book" value={book} onChange={(event) => changeBook(event.target.value)}>{bibleBooks.map(([name]) => <option key={name}>{name}</option>)}</select>
          <select className="field" aria-label="Chapter" value={chapter} onChange={(event) => void navigate(book, Number(event.target.value))}>{Array.from({ length: chapterCountByBook[book] }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}</select>
        </div>
        <button className="btn-secondary" onClick={() => setFontSize((value) => Math.max(15, value - 1))} aria-label="Decrease text size"><Minus size={17}/></button>
        <button className="btn-secondary" onClick={() => setFontSize((value) => Math.min(28, value + 1))} aria-label="Increase text size"><Plus size={17}/></button>
        <button className="btn-secondary" onClick={() => setPanelOpen((value) => !value)}>{panelOpen ? <PanelRightClose size={18}/> : <PanelRightOpen size={18}/>} Study panel</button>
        <button className="btn-secondary" onClick={() => setFocus((value) => !value)}>{focus ? <X size={18}/> : <Focus size={18}/>} {focus ? "Exit focus" : "Focus mode"}</button>
      </div>

      {versionWarning ? <div className="mb-5 rounded-xl border border-gold bg-goldSoft px-4 py-3 text-sm font-medium text-ink"><strong>Bible version notice:</strong> {versionWarning}</div> : null}

      {!online ? <div className="mb-5 rounded-xl border border-gold bg-goldSoft px-4 py-3 text-sm text-ink" role="status"><strong>You’re offline.</strong> Saved progress remains on this device, but new chapters and audio need a connection.</div> : null}

      {message ? <div className="mb-5 rounded-xl border border-brand bg-paper px-4 py-3 text-sm text-brand">{message}</div> : null}

      <div className={cn("grid gap-5", panelOpen ? "xl:grid-cols-[minmax(0,1fr)_350px]" : "grid-cols-1")}>
        <article ref={articleRef} className="paper-card overflow-hidden">
          <header className="border-b border-line px-6 py-8 text-center sm:px-10">
            <p className="eyebrow">{data?.translation_name || currentVersion?.name || "Bible reader"}</p>
            <h1 className="mt-3 font-scripture text-4xl font-semibold sm:text-5xl">{book} {chapter}</h1>
            <p className="mt-2 text-sm text-muted">Select a verse to highlight, journal, remember, copy, or share it.</p>
            {currentVersion?.audioBibleId ? <PersistentAudioPlayer audioBibleId={currentVersion.audioBibleId} book={book} chapter={chapter}/> : <p className="mt-4 text-xs text-muted">Audio is not available for this translation.</p>}
          </header>
          <div className={cn("mx-auto px-5 py-9 sm:px-10 sm:py-12", lineWidth === "NARROW" ? "reader-narrow" : lineWidth === "WIDE" ? "reader-wide" : "reader-comfortable")} style={{ "--reader-font-size": `${fontSize}px` } as React.CSSProperties}>
            {loading ? <div className="flex min-h-80 items-center justify-center gap-3 text-muted" aria-live="polite"><LoaderCircle className="animate-spin" /> Loading chapter…</div> : error ? <div className="rounded-xl border border-danger bg-surface p-6 text-center text-danger" role="alert"><p>{error}</p><button className="btn-secondary mt-4" onClick={() => void load(book, chapter, versionId)}>Retry chapter</button></div> : (
              <div className="prose-scripture space-y-1">
                {data?.verses.map((verse) => {
                  const currentHighlight = statusMap.highlights.get(verse.verse);
                  const active = selected?.verse === verse.verse;
                  return (
                    <button id={`verse-${verse.verse}`} key={verse.verse} onClick={() => setSelected(verse)} className={cn("block w-full rounded-lg px-3 py-2 text-left transition", active ? "outline outline-2 outline-brand" : "hover:bg-parchment", currentHighlight && `highlight-${currentHighlight.color}`)}>
                      {showVerseNumbers ? <sup className="mr-2 font-sans text-xs font-bold text-brand">{verse.verse}</sup> : null}{verse.text}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <footer className="flex flex-col gap-3 border-t border-line px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <span className="max-w-2xl text-xs leading-5 text-muted">{data?.copyright || `English text: ${data?.translation_name || currentVersion?.name || "selected version"}.`}</span>
            <button className={status.completed ? "btn-secondary" : "btn-primary"} disabled={saving || status.completed} onClick={markComplete}>{saving ? <LoaderCircle className="animate-spin" size={18}/> : <CheckCircle2 size={18}/>} {status.completed ? "Chapter completed" : "Mark chapter complete"}</button>
          </footer>
        </article>

        {panelOpen ? (
          <aside className="space-y-5 xl:sticky xl:top-24 xl:self-start">
            <section className="card p-5">
              <p className="eyebrow">Selected verse</p>
              {selected ? <><h2 className="mt-2 font-scripture text-2xl font-semibold">{book} {chapter}:{selected.verse}</h2><p className="mt-3 font-scripture text-base leading-7">“{selected.text}”</p><div className="mt-5 grid grid-cols-2 gap-2"><button className="btn-quiet border border-line" onClick={toggleBookmark}><Bookmark size={17} fill={statusMap.bookmarks.has(selected.verse) ? "currentColor" : "none"}/> Save</button><button className="btn-quiet border border-line" onClick={() => void saveVerseToJournal()} disabled={saving}><NotebookPen size={17}/> Journal</button><button className="btn-quiet border border-line" onClick={addToMemory} disabled={statusMap.memory.has(selected.verse)}><Check size={17}/> {statusMap.memory.has(selected.verse) ? "In Memory" : "Memory"}</button><button className="btn-quiet border border-line" onClick={() => setShareOpen(true)}><Share2 size={17}/> Share</button><button className="btn-quiet col-span-2 border border-line" onClick={() => navigator.clipboard.writeText(`${selected.text} — ${book} ${chapter}:${selected.verse}`)}><Clipboard size={17}/> Copy verse</button></div><div className="mt-5 border-t border-line pt-5"><p className="text-xs font-bold uppercase tracking-wide text-muted">Highlight meaning</p><div className="mt-3 grid grid-cols-2 gap-2">{palette.map(([color,label]) => <button key={color} onClick={() => highlight(color)} className={cn("rounded-lg border border-line px-3 py-2 text-left text-xs font-semibold", `highlight-${color}`)}>{label}</button>)}</div>{statusMap.highlights.has(selected.verse) ? <button onClick={removeHighlight} className="mt-3 text-xs font-semibold text-danger">Remove highlight</button> : null}</div></> : <p className="mt-3 text-sm leading-6 text-muted">Choose any verse in the reading column to open its tools.</p>}
            </section>
            <AskLumina book={book} chapter={chapter} selectedVerse={selected?.verse}/>
            <section className="card p-5"><p className="eyebrow">Add a note</p>{selected ? <div className="mt-4 space-y-3"><input className="field" value={noteTitle} onChange={(event) => setNoteTitle(event.target.value)} placeholder="Note title"/><textarea className="field min-h-28 resize-y" value={noteContent} onChange={(event) => setNoteContent(event.target.value)} placeholder="What stands out to you?"/><button className="btn-primary w-full" onClick={saveNote}><Save size={17}/> Save note</button></div> : <p className="mt-3 text-sm text-muted">Select a verse before writing a note.</p>}</section>
            <section className="card p-5"><p className="eyebrow">Chapter notes</p><div className="mt-4 space-y-3">{status.notes.length ? status.notes.slice(0,4).map((note) => <article key={note.id} className="rounded-xl border border-line bg-paper p-4"><p className="text-xs font-semibold text-brand">{note.verse ? `Verse ${note.verse}` : `${book} ${chapter}`}</p><h3 className="mt-1 font-semibold">{note.title}</h3><p className="mt-2 line-clamp-3 text-sm leading-6 text-muted">{note.content}</p></article>) : <p className="text-sm leading-6 text-muted">Your notes for this chapter will appear here.</p>}</div></section>
          </aside>
        ) : null}
      </div>

      <div className="mt-5 flex items-center justify-between gap-3"><button className="btn-secondary" disabled={!previous} onClick={() => previous && void navigate(previous.book, previous.chapter)}><ArrowLeft size={18}/> Previous</button><button className="btn-primary" disabled={!next} onClick={() => next && void navigate(next.book, next.chapter)}>Next chapter <ArrowRight size={18}/></button></div>

      {shareOpen && selected ? <div className="fixed inset-0 z-[80] grid place-items-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Share verse to Community"><div className="card w-full max-w-xl p-6"><div className="flex items-center justify-between gap-4"><div><p className="eyebrow">Share from Reading</p><h2 className="mt-2 text-2xl font-semibold">{book} {chapter}:{selected.verse}</h2></div><button className="btn-quiet !px-2" onClick={() => setShareOpen(false)} aria-label="Close"><X size={18}/></button></div><blockquote className="mt-5 rounded-xl border border-brand/25 bg-brandSoft p-4 font-scripture text-base leading-7">“{selected.text}”</blockquote><p className="mt-2 text-xs text-muted">The Community Scripture card uses Lumina&apos;s WEB text for sharing.</p><label className="mt-5 block"><span className="label">Add your thoughts <span className="font-normal text-muted">(optional)</span></span><textarea className="field min-h-28" maxLength={2000} value={shareMessage} onChange={(event) => setShareMessage(event.target.value)} placeholder="What did this verse remind you of?"/></label><label className="mt-4 block"><span className="label">Who can see it?</span><select className="field" value={shareVisibility} onChange={(event) => setShareVisibility(event.target.value as "PUBLIC" | "FOLLOWERS")}><option value="PUBLIC">Public</option><option value="FOLLOWERS">Followers</option></select></label><div className="mt-5 flex flex-wrap gap-3"><button className="btn-primary" disabled={shareBusy} onClick={() => void shareSelectedVerse()}>{shareBusy ? <LoaderCircle className="animate-spin" size={17}/> : <Share2 size={17}/>}Share to Community</button><button className="btn-secondary" onClick={() => setShareOpen(false)}>Cancel</button></div></div></div> : null}
    </div>
  );
}
