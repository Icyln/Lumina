"use client";

import type { RefObject } from "react";
import {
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
import { bibleBooks, chapterCountByBook } from "@/config/bible";
import { AskLumina } from "@/features/bible/ask-lumina";
import { PersistentAudioPlayer } from "@/features/bible/persistent-audio-player";
import type { BibleChapterResponse, BibleVerse, BibleVersion } from "@/types/bible";
import { cn } from "@/lib/utils";

export type ReaderHighlight = {
  id: string;
  verse: number;
  color: "GOLD" | "GREEN" | "BLUE" | "CLAY" | "PURPLE" | "GRAY";
};
export type ReaderNote = { id: string; title: string; content: string; verse?: number | null; tags: string[] };

export const highlightPalette = [
  ["GOLD", "Important"],
  ["GREEN", "Promise"],
  ["BLUE", "Wisdom"],
  ["CLAY", "Encouragement"],
  ["PURPLE", "Prayer"],
  ["GRAY", "Study later"],
] as const;

export function BibleReaderToolbar({
  versions,
  versionId,
  versionsReady,
  book,
  chapter,
  panelOpen,
  focus,
  onVersion,
  onBook,
  onChapter,
  onSmallerText,
  onLargerText,
  onTogglePanel,
  onToggleFocus,
}: {
  versions: BibleVersion[];
  versionId: string;
  versionsReady: boolean;
  book: string;
  chapter: number;
  panelOpen: boolean;
  focus: boolean;
  onVersion: (id: string) => void;
  onBook: (book: string) => void;
  onChapter: (chapter: number) => void;
  onSmallerText: () => void;
  onLargerText: () => void;
  onTogglePanel: () => void;
  onToggleFocus: () => void;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-3">
      <div className="grid min-w-[220px] flex-1 gap-3 sm:grid-cols-[minmax(190px,1fr)_minmax(180px,1fr)_120px]">
        <select
          className="field"
          aria-label="Bible version"
          value={versionId}
          disabled={!versionsReady}
          onChange={(event) => onVersion(event.target.value)}
        >
          {!versionsReady ? (
            <option value="">Loading Bible versions…</option>
          ) : (
            versions.map((version) => (
              <option key={version.id} value={version.id}>
                {version.abbreviation} · {version.name}
              </option>
            ))
          )}
        </select>
        <select className="field" aria-label="Bible book" value={book} onChange={(event) => onBook(event.target.value)}>
          {bibleBooks.map(([name]) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <select
          className="field"
          aria-label="Chapter"
          value={chapter}
          onChange={(event) => onChapter(Number(event.target.value))}
        >
          {Array.from({ length: chapterCountByBook[book] }, (_, index) => (
            <option key={index + 1} value={index + 1}>
              {index + 1}
            </option>
          ))}
        </select>
      </div>
      <button className="btn-secondary" onClick={onSmallerText} aria-label="Decrease text size">
        <Minus size={17} />
      </button>
      <button className="btn-secondary" onClick={onLargerText} aria-label="Increase text size">
        <Plus size={17} />
      </button>
      <button className="btn-secondary" onClick={onTogglePanel}>
        {panelOpen ? <PanelRightClose size={18} /> : <PanelRightOpen size={18} />} Study panel
      </button>
      <button className="btn-secondary" onClick={onToggleFocus}>
        {focus ? <X size={18} /> : <Focus size={18} />} {focus ? "Exit focus" : "Focus mode"}
      </button>
    </div>
  );
}

export function BibleReaderArticle({
  articleRef,
  data,
  currentVersion,
  book,
  chapter,
  lineWidth,
  fontSize,
  loading,
  error,
  highlights,
  selected,
  showVerseNumbers,
  saving,
  completed,
  onRetry,
  onSelectVerse,
  onMarkComplete,
}: {
  articleRef: RefObject<HTMLElement | null>;
  data: BibleChapterResponse | null;
  currentVersion?: BibleVersion;
  book: string;
  chapter: number;
  lineWidth: "NARROW" | "COMFORTABLE" | "WIDE";
  fontSize: number;
  loading: boolean;
  error: string;
  highlights: Map<number, ReaderHighlight>;
  selected: BibleVerse | null;
  showVerseNumbers: boolean;
  saving: boolean;
  completed: boolean;
  onRetry: () => void;
  onSelectVerse: (verse: BibleVerse) => void;
  onMarkComplete: () => void;
}) {
  return (
    <article ref={articleRef} className="paper-card overflow-hidden">
      <header className="border-b border-line px-6 py-8 text-center sm:px-10">
        <p className="eyebrow">{data?.translation_name || currentVersion?.name || "Bible reader"}</p>
        <h1 className="mt-3 font-scripture text-4xl font-semibold sm:text-5xl">
          {book} {chapter}
        </h1>
        <p className="mt-2 text-sm text-muted">Select a verse to highlight, journal, remember, copy, or share it.</p>
        {currentVersion?.audioBibleId ? (
          <PersistentAudioPlayer audioBibleId={currentVersion.audioBibleId} book={book} chapter={chapter} />
        ) : (
          <div className="mt-4 space-y-1 text-xs leading-5 text-muted">
            <p>Audio is not available for this translation.</p>
            <p>
              Audio support varies by Bible version, book, and chapter. Lumina will expand support as additional
              compatible licensed sources become available.
            </p>
          </div>
        )}
      </header>
      <div
        className={cn(
          "mx-auto px-5 py-9 sm:px-10 sm:py-12",
          lineWidth === "NARROW" ? "reader-narrow" : lineWidth === "WIDE" ? "reader-wide" : "reader-comfortable",
        )}
        style={{ "--reader-font-size": `${fontSize}px` } as React.CSSProperties}
      >
        {loading ? (
          <div className="flex min-h-80 items-center justify-center gap-3 text-muted" aria-live="polite">
            <LoaderCircle className="animate-spin" /> Loading chapter…
          </div>
        ) : error ? (
          <div className="rounded-xl border border-danger bg-surface p-6 text-center text-danger" role="alert">
            <p>{error}</p>
            <button className="btn-secondary mt-4" onClick={onRetry}>
              Retry chapter
            </button>
          </div>
        ) : (
          <div className="prose-scripture space-y-1">
            {data?.verses.map((verse) => {
              const currentHighlight = highlights.get(verse.verse);
              const active = selected?.verse === verse.verse;
              return (
                <button
                  id={`verse-${verse.verse}`}
                  key={verse.verse}
                  onClick={() => onSelectVerse(verse)}
                  className={cn(
                    "block w-full rounded-lg px-3 py-2 text-left transition",
                    active ? "outline outline-2 outline-brand" : "hover:bg-parchment",
                    currentHighlight && `highlight-${currentHighlight.color}`,
                  )}
                >
                  {showVerseNumbers ? (
                    <sup className="mr-2 font-sans text-xs font-bold text-brand">{verse.verse}</sup>
                  ) : null}
                  {verse.text}
                </button>
              );
            })}
          </div>
        )}
      </div>
      <footer className="flex flex-col gap-3 border-t border-line px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <span className="max-w-2xl text-xs leading-5 text-muted">
          {data?.copyright || `English text: ${data?.translation_name || currentVersion?.name || "selected version"}.`}
        </span>
        <button
          className={completed ? "btn-secondary" : "btn-primary"}
          disabled={loading || saving || completed}
          aria-busy={saving}
          onClick={onMarkComplete}
        >
          {saving ? <LoaderCircle className="animate-spin" size={18} /> : <CheckCircle2 size={18} />}
          {completed ? "Chapter completed" : "Mark chapter complete"}
        </button>
      </footer>
    </article>
  );
}

export function BibleStudyPanel({
  selected,
  book,
  chapter,
  bookmarks,
  memory,
  highlights,
  saving,
  noteTitle,
  noteContent,
  notes,
  onBookmark,
  onJournal,
  onMemory,
  onShare,
  onHighlight,
  onRemoveHighlight,
  onNoteTitle,
  onNoteContent,
  onSaveNote,
}: {
  selected: BibleVerse | null;
  book: string;
  chapter: number;
  bookmarks: Set<number>;
  memory: Set<number>;
  highlights: Map<number, ReaderHighlight>;
  saving: boolean;
  noteTitle: string;
  noteContent: string;
  notes: ReaderNote[];
  onBookmark: () => void;
  onJournal: () => void;
  onMemory: () => void;
  onShare: () => void;
  onHighlight: (color: ReaderHighlight["color"]) => void;
  onRemoveHighlight: () => void;
  onNoteTitle: (value: string) => void;
  onNoteContent: (value: string) => void;
  onSaveNote: () => void;
}) {
  return (
    <aside className="space-y-5 xl:sticky xl:top-24 xl:max-h-[calc(100dvh-7rem)] xl:self-start xl:overflow-y-auto xl:overscroll-y-contain xl:pr-2 xl:[scrollbar-gutter:stable]">
      <section className="card p-5">
        <p className="eyebrow">Selected verse</p>
        {selected ? (
          <>
            <h2 className="mt-2 font-scripture text-2xl font-semibold">
              {book} {chapter}:{selected.verse}
            </h2>
            <p className="mt-3 font-scripture text-base leading-7">“{selected.text}”</p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button className="btn-quiet border border-line" onClick={onBookmark}>
                <Bookmark size={17} fill={bookmarks.has(selected.verse) ? "currentColor" : "none"} /> Save
              </button>
              <button className="btn-quiet border border-line" onClick={onJournal} disabled={saving}>
                <NotebookPen size={17} /> Journal
              </button>
              <button className="btn-quiet border border-line" onClick={onMemory} disabled={memory.has(selected.verse)}>
                <Check size={17} /> {memory.has(selected.verse) ? "In Memory" : "Memory"}
              </button>
              <button className="btn-quiet border border-line" onClick={onShare}>
                <Share2 size={17} /> Share
              </button>
              <button
                className="btn-quiet col-span-2 border border-line"
                onClick={() => navigator.clipboard.writeText(`${selected.text} — ${book} ${chapter}:${selected.verse}`)}
              >
                <Clipboard size={17} /> Copy verse
              </button>
            </div>
            <div className="mt-5 border-t border-line pt-5">
              <p className="text-xs font-bold uppercase tracking-wide text-muted">Highlight meaning</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {highlightPalette.map(([color, label]) => (
                  <button
                    key={color}
                    onClick={() => onHighlight(color)}
                    className={cn(
                      "rounded-lg border border-line px-3 py-2 text-left text-xs font-semibold",
                      `highlight-${color}`,
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {highlights.has(selected.verse) ? (
                <button onClick={onRemoveHighlight} className="mt-3 text-xs font-semibold text-danger">
                  Remove highlight
                </button>
              ) : null}
            </div>
          </>
        ) : (
          <p className="mt-3 text-sm leading-6 text-muted">Choose any verse in the reading column to open its tools.</p>
        )}
      </section>
      <AskLumina book={book} chapter={chapter} selectedVerse={selected?.verse} />
      <section className="card p-5">
        <p className="eyebrow">Add a note</p>
        {selected ? (
          <div className="mt-4 space-y-3">
            <input
              className="field"
              aria-label="Note title"
              value={noteTitle}
              onChange={(event) => onNoteTitle(event.target.value)}
              placeholder="Note title"
            />
            <textarea
              className="field min-h-28 resize-y"
              aria-label="Note content"
              value={noteContent}
              onChange={(event) => onNoteContent(event.target.value)}
              placeholder="What stands out to you?"
            />
            <button className="btn-primary w-full" onClick={onSaveNote}>
              <Save size={17} /> Save note
            </button>
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted">Select a verse before writing a note.</p>
        )}
      </section>
      <section className="card p-5">
        <p className="eyebrow">Chapter notes</p>
        <div className="mt-4 space-y-3">
          {notes.length ? (
            notes.slice(0, 4).map((note) => (
              <article key={note.id} className="rounded-xl border border-line bg-paper p-4">
                <p className="text-xs font-semibold text-brand">
                  {note.verse ? `Verse ${note.verse}` : `${book} ${chapter}`}
                </p>
                <h3 className="mt-1 font-semibold">{note.title}</h3>
                <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted">{note.content}</p>
              </article>
            ))
          ) : (
            <p className="text-sm leading-6 text-muted">Your notes for this chapter will appear here.</p>
          )}
        </div>
      </section>
    </aside>
  );
}

export function ShareVerseDialog({
  verse,
  book,
  chapter,
  message,
  visibility,
  busy,
  onMessage,
  onVisibility,
  onShare,
  onClose,
}: {
  verse: BibleVerse;
  book: string;
  chapter: number;
  message: string;
  visibility: "PUBLIC" | "FOLLOWERS";
  busy: boolean;
  onMessage: (value: string) => void;
  onVisibility: (value: "PUBLIC" | "FOLLOWERS") => void;
  onShare: () => void;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[80] grid place-items-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Share verse to Community"
    >
      <div className="card w-full max-w-xl p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="eyebrow">Share from Reading</p>
            <h2 className="mt-2 text-2xl font-semibold">
              {book} {chapter}:{verse.verse}
            </h2>
          </div>
          <button className="btn-quiet !px-2" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <blockquote className="mt-5 rounded-xl border border-brand/25 bg-brandSoft p-4 font-scripture text-base leading-7">
          “{verse.text}”
        </blockquote>
        <p className="mt-2 text-xs text-muted">The Community Scripture card uses Lumina&apos;s WEB text for sharing.</p>
        <label className="mt-5 block">
          <span className="label">
            Add your thoughts <span className="font-normal text-muted">(optional)</span>
          </span>
          <textarea
            className="field min-h-28"
            maxLength={2000}
            value={message}
            onChange={(event) => onMessage(event.target.value)}
            placeholder="What did this verse remind you of?"
          />
        </label>
        <label className="mt-4 block">
          <span className="label">Who can see it?</span>
          <select
            className="field"
            value={visibility}
            onChange={(event) => onVisibility(event.target.value as "PUBLIC" | "FOLLOWERS")}
          >
            <option value="PUBLIC">Public</option>
            <option value="FOLLOWERS">Followers</option>
          </select>
        </label>
        <div className="mt-5 flex flex-wrap gap-3">
          <button className="btn-primary" disabled={busy} onClick={onShare}>
            {busy ? <LoaderCircle className="animate-spin" size={17} /> : <Share2 size={17} />}Share to Community
          </button>
          <button className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
