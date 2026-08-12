"use client";
import { useRouter } from "next/navigation";
import { BookOpenText, Heart, LoaderCircle, PenLine, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { titleCase } from "@/lib/utils";

type Entry = {
  id: string;
  type: string;
  title: string;
  content: string;
  scriptureReference: string | null;
  favorite: boolean;
  createdAt: string;
  updatedAt: string;
};
const types = ["REFLECTION", "READING_NOTE", "PRAYER", "GRATITUDE", "SERMON", "CUSTOM"];
export function JournalWorkspace({ entries }: { entries: Entry[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState(entries[0]?.id || "");
  const [creating, setCreating] = useState(entries.length === 0);
  const [loading, setLoading] = useState(false);
  const current = useMemo(() => entries.find((e) => e.id === selected), [entries, selected]);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/journal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form.entries())),
    });
    setLoading(false);
    if (response.ok) {
      setCreating(false);
      router.refresh();
    }
  }
  async function remove(id: string) {
    if (!confirm("Delete this journal entry?")) return;
    await fetch("/api/journal", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setSelected("");
    router.refresh();
  }
  return (
    <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
      <aside className="card overflow-hidden lg:sticky lg:top-24 lg:self-start">
        <div className="flex items-center justify-between border-b border-line bg-paper p-4">
          <div>
            <p className="eyebrow">Your journal</p>
            <p className="mt-1 text-xs text-muted">{entries.length} entries</p>
          </div>
          <button className="btn-primary min-h-10 px-3" onClick={() => setCreating(true)}>
            <Plus size={17} />
            New
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto p-2">
          {entries.map((entry) => (
            <button
              key={entry.id}
              onClick={() => {
                setSelected(entry.id);
                setCreating(false);
              }}
              className={`w-full rounded-xl p-4 text-left transition ${selected === entry.id && !creating ? "bg-navigation text-white" : "hover:bg-parchment"}`}
            >
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className={selected === entry.id && !creating ? "text-white/65" : "text-brand"}>
                  {titleCase(entry.type)}
                </span>
                {entry.favorite ? <Heart size={13} fill="currentColor" /> : null}
              </div>
              <h3 className="mt-2 line-clamp-1 font-semibold">{entry.title}</h3>
              <p
                className={`mt-2 line-clamp-2 text-xs leading-5 ${selected === entry.id && !creating ? "text-white/65" : "text-muted"}`}
              >
                {entry.content}
              </p>
            </button>
          ))}
        </div>
      </aside>
      <section className="paper-card min-h-[620px] p-6 sm:p-9">
        {creating ? (
          <form onSubmit={submit} className="mx-auto max-w-3xl space-y-5">
            <div>
              <p className="eyebrow">New journal entry</p>
              <h2 className="mt-2 font-scripture text-3xl font-semibold">Make room to respond</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="journal-type">
                  Entry type
                </label>
                <select id="journal-type" name="type" className="field">
                  {types.map((type) => (
                    <option key={type} value={type}>
                      {titleCase(type)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="journal-scripture">
                  Scripture reference <span className="font-normal text-muted">(optional)</span>
                </label>
                <input id="journal-scripture" name="scriptureReference" className="field" placeholder="John 15:1–5" />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="journal-title">
                Title
              </label>
              <input id="journal-title" name="title" className="field" required placeholder="What stayed with you?" />
            </div>
            <div>
              <label className="label" htmlFor="journal-content">
                Your reflection
              </label>
              <textarea
                id="journal-content"
                name="content"
                className="field min-h-[300px] resize-y font-scripture text-base leading-8"
                required
                placeholder="Write without rushing. A few honest lines are enough."
              />
            </div>
            <label className="flex items-center gap-3 text-sm text-muted">
              <input type="checkbox" name="favorite" value="true" className="size-4 accent-[var(--brand)]" />
              Keep this entry among your favorites
            </label>
            <div className="flex gap-3">
              <button className="btn-primary" disabled={loading}>
                {loading ? <LoaderCircle className="animate-spin" size={17} /> : <PenLine size={17} />}Save entry
              </button>
              <button type="button" className="btn-secondary" onClick={() => setCreating(false)}>
                Cancel
              </button>
            </div>
          </form>
        ) : current ? (
          <article className="mx-auto max-w-3xl">
            <div className="flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="eyebrow">{titleCase(current.type)}</p>
                <h1 className="mt-3 font-scripture text-4xl font-semibold">{current.title}</h1>
                {current.scriptureReference ? (
                  <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-brand">
                    <BookOpenText size={16} />
                    {current.scriptureReference}
                  </p>
                ) : null}
              </div>
              <button className="btn-quiet text-danger" onClick={() => remove(current.id)}>
                <Trash2 size={17} />
                Delete
              </button>
            </div>
            <div className="mt-8 whitespace-pre-wrap font-scripture text-lg leading-9">{current.content}</div>
            <p className="mt-10 border-t border-line pt-5 text-xs text-muted">
              Written {new Date(current.createdAt).toLocaleDateString("en", { dateStyle: "long" })}
            </p>
          </article>
        ) : (
          <div className="grid min-h-[500px] place-items-center text-center">
            <div>
              <BookOpenText className="mx-auto text-brand" size={36} />
              <h2 className="mt-4 font-scripture text-2xl font-semibold">Your journal begins here</h2>
              <p className="mt-2 text-sm text-muted">
                Create a reflection, prayer, gratitude entry, sermon note, or reading note.
              </p>
              <button className="btn-primary mt-5" onClick={() => setCreating(true)}>
                <Plus size={17} />
                New entry
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
