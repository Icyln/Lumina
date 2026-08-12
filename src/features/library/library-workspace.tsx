"use client";

import Link from "next/link";
import { BookCheck, Bookmark, Brain, CheckCircle2, Download, Highlighter, NotebookPen, Search } from "lucide-react";
import { useMemo, useState } from "react";

type Kind = "Highlight" | "Bookmark" | "Note" | "Memory Verse" | "Completed Book" | "Completed Plan";
type Item = {
  id: string;
  kind: Kind;
  reference: string;
  text: string;
  color?: string;
  title?: string;
  href: string;
  createdAt: string;
};

const filters: Array<"All" | Kind> = [
  "All",
  "Highlight",
  "Bookmark",
  "Note",
  "Memory Verse",
  "Completed Book",
  "Completed Plan",
];

export function LibraryWorkspace({ items }: { items: Item[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const filtered = useMemo(
    () =>
      items.filter(
        (item) =>
          (filter === "All" || item.kind === filter) &&
          `${item.reference} ${item.text} ${item.title || ""}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [items, query, filter],
  );
  const icons = {
    Highlight: Highlighter,
    Bookmark,
    Note: NotebookPen,
    "Memory Verse": Brain,
    "Completed Book": BookCheck,
    "Completed Plan": CheckCircle2,
  };

  function exportText() {
    const body = filtered
      .map(
        (item) =>
          `${item.kind.toUpperCase()} · ${item.reference}\n${item.title ? `${item.title}\n` : ""}${item.text}\n`,
      )
      .join("\n");
    const blob = new Blob(
      [`LUMINA LIBRARY EXPORT\nCreated ${new Date().toLocaleString()}\n\n${body || "No matching items."}`],
      { type: "text/plain;charset=utf-8" },
    );
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `lumina-library-${new Date().toISOString().slice(0, 10)}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <section className="card p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="flex flex-1 items-center gap-2 rounded-xl border border-line bg-paper px-3">
            <Search size={17} className="text-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="h-11 w-full bg-transparent text-sm outline-none"
              placeholder="Search your saved Scripture and study history"
            />
          </label>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {filters.map((value) => (
              <button
                key={value}
                onClick={() => setFilter(value)}
                className={filter === value ? "btn-primary min-h-11 shrink-0" : "btn-secondary min-h-11 shrink-0"}
              >
                {value}
              </button>
            ))}
            <button
              className="btn-secondary min-h-11 shrink-0"
              onClick={exportText}
              aria-label="Export the currently filtered library as text"
            >
              <Download size={17} /> Export text
            </button>
          </div>
        </div>
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        {filtered.map((item) => {
          const Icon = icons[item.kind];
          return (
            <Link
              key={`${item.kind}-${item.id}`}
              href={item.href}
              className="card p-5 transition hover:-translate-y-0.5 hover:shadow-lift"
            >
              <div className="flex items-start gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-parchment text-brand">
                  <Icon size={18} />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-bold uppercase tracking-wide text-brand">{item.kind}</p>
                    <span className="text-xs text-muted">{item.reference}</span>
                  </div>
                  {item.title ? <h2 className="mt-2 font-semibold">{item.title}</h2> : null}
                  <p className="mt-2 line-clamp-4 font-scripture text-base leading-7">{item.text}</p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
      {filtered.length === 0 ? (
        <div className="paper-card p-10 text-center">
          <LibraryIcon />
          <h2 className="mt-4 font-scripture text-2xl font-semibold">Nothing matches that search</h2>
          <p className="mt-2 text-sm text-muted">Try another word or choose a different collection.</p>
        </div>
      ) : null}
    </div>
  );
}

function LibraryIcon() {
  return (
    <span className="mx-auto grid size-12 place-items-center rounded-full bg-parchment text-brand">
      <Bookmark size={22} />
    </span>
  );
}
