"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  BibleReaderArticle,
  BibleReaderToolbar,
  BibleStudyPanel,
  ShareVerseDialog,
} from "@/features/bible/bible-workspace-sections";
import { useBibleWorkspace, type BibleWorkspaceOptions } from "@/features/bible/use-bible-workspace";
import { cn } from "@/lib/utils";

export function BibleWorkspace({
  initialBook,
  initialChapter,
  initialVerse,
  fontSize,
  lineWidth,
  showVerseNumbers,
}: BibleWorkspaceOptions & { showVerseNumbers: boolean }) {
  const reader = useBibleWorkspace({ initialBook, initialChapter, initialVerse, fontSize, lineWidth });

  return (
    <div className={cn(reader.focus && "fixed inset-0 z-50 overflow-y-auto bg-parchment p-4 sm:p-8")}>
      <BibleReaderToolbar
        versions={reader.versions}
        versionId={reader.versionId}
        versionsReady={reader.versionsReady}
        book={reader.book}
        chapter={reader.chapter}
        panelOpen={reader.panelOpen}
        focus={reader.focus}
        onVersion={reader.setVersionId}
        onBook={reader.changeBook}
        onChapter={(value) => void reader.navigate(reader.book, value)}
        onSmallerText={() => reader.setFontSize((value) => Math.max(15, value - 1))}
        onLargerText={() => reader.setFontSize((value) => Math.min(28, value + 1))}
        onTogglePanel={() => reader.setPanelOpen((value) => !value)}
        onToggleFocus={() => reader.setFocus((value) => !value)}
      />

      {reader.versionWarning ? (
        <div className="mb-5 rounded-xl border border-gold bg-goldSoft px-4 py-3 text-sm font-medium text-ink">
          <strong>Bible version notice:</strong> {reader.versionWarning}
        </div>
      ) : null}
      {!reader.online ? (
        <div className="mb-5 rounded-xl border border-gold bg-goldSoft px-4 py-3 text-sm text-ink" role="status">
          <strong>You’re offline.</strong> Saved progress remains on this device, but new chapters and audio need a
          connection.
        </div>
      ) : null}
      {reader.message ? (
        <div className="mb-5 rounded-xl border border-brand bg-paper px-4 py-3 text-sm text-brand">
          {reader.message}
        </div>
      ) : null}

      <div className={cn("grid gap-5", reader.panelOpen ? "xl:grid-cols-[minmax(0,1fr)_350px]" : "grid-cols-1")}>
        <BibleReaderArticle
          articleRef={reader.articleRef}
          data={reader.data}
          currentVersion={reader.currentVersion}
          book={reader.book}
          chapter={reader.chapter}
          lineWidth={reader.lineWidth}
          fontSize={reader.fontSize}
          loading={reader.loading}
          error={reader.error}
          highlights={reader.statusMap.highlights}
          selected={reader.selected}
          showVerseNumbers={showVerseNumbers}
          saving={reader.saving}
          completed={reader.status.completed}
          onRetry={() => void reader.load(reader.book, reader.chapter, reader.versionId)}
          onSelectVerse={reader.setSelected}
          onMarkComplete={() => void reader.markComplete()}
        />

        {reader.panelOpen ? (
          <BibleStudyPanel
            selected={reader.selected}
            book={reader.book}
            chapter={reader.chapter}
            bookmarks={reader.statusMap.bookmarks}
            memory={reader.statusMap.memory}
            highlights={reader.statusMap.highlights}
            saving={reader.saving}
            noteTitle={reader.noteTitle}
            noteContent={reader.noteContent}
            notes={reader.status.notes}
            onBookmark={() => void reader.toggleBookmark()}
            onJournal={() => void reader.saveVerseToJournal()}
            onMemory={() => void reader.addToMemory()}
            onShare={() => reader.setShareOpen(true)}
            onHighlight={(color) => void reader.highlight(color)}
            onRemoveHighlight={() => void reader.removeHighlight()}
            onNoteTitle={reader.setNoteTitle}
            onNoteContent={reader.setNoteContent}
            onSaveNote={() => void reader.saveNote()}
          />
        ) : null}
      </div>

      <div className="mt-5 flex items-center justify-between gap-3">
        <button
          className="btn-secondary"
          disabled={!reader.previous}
          onClick={() => reader.previous && void reader.navigate(reader.previous.book, reader.previous.chapter)}
        >
          <ArrowLeft size={18} /> Previous
        </button>
        <button
          className="btn-primary"
          disabled={!reader.next}
          onClick={() => reader.next && void reader.navigate(reader.next.book, reader.next.chapter)}
        >
          Next chapter <ArrowRight size={18} />
        </button>
      </div>

      {reader.shareOpen && reader.selected ? (
        <ShareVerseDialog
          verse={reader.selected}
          book={reader.book}
          chapter={reader.chapter}
          message={reader.shareMessage}
          visibility={reader.shareVisibility}
          busy={reader.shareBusy}
          onMessage={reader.setShareMessage}
          onVisibility={reader.setShareVisibility}
          onShare={() => void reader.shareSelectedVerse()}
          onClose={() => reader.setShareOpen(false)}
        />
      ) : null}
    </div>
  );
}
