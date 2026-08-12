"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LoaderCircle, MessagesSquare } from "lucide-react";

export function ForumComposer({
  categories,
  enabled,
}: {
  categories: { id: string; name: string }[];
  enabled: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!enabled) {
      setMessage("Accept the Community Guidelines once to start a discussion.");
      return;
    }
    setBusy(true);
    setMessage("");
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/community/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: data.get("content"),
          title: data.get("title"),
          scriptureReference: data.get("scriptureReference") || undefined,
          forumCategoryId: data.get("forumCategoryId"),
          type: "DISCUSSION",
          visibility: "PUBLIC",
        }),
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.message || "Could not start the discussion.");
      event.currentTarget.reset();
      setOpen(false);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not start the discussion.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="card p-5">
      {!open ? (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <span className="grid size-11 place-items-center rounded-xl bg-brandSoft text-brand">
            <MessagesSquare size={21} />
          </span>
          <div className="flex-1">
            <h2 className="font-semibold">Start a thoughtful discussion</h2>
            <p className="mt-1 text-sm text-muted">
              Ask a clear question, add context, and keep interpretations open to careful conversation.
            </p>
          </div>
          <button className="btn-primary" onClick={() => setOpen(true)} disabled={!categories.length}>
            New discussion
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="grid gap-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="eyebrow">New forum topic</p>
              <h2 className="mt-2 text-xl font-semibold">Invite a useful conversation</h2>
            </div>
            <button type="button" className="btn-quiet" onClick={() => setOpen(false)}>
              Cancel
            </button>
          </div>
          <label>
            <span className="label">Discussion title</span>
            <input
              name="title"
              className="field"
              minLength={3}
              maxLength={140}
              required
              placeholder="What would you like to explore?"
            />
          </label>
          <label>
            <span className="label">Category</span>
            <select name="forumCategoryId" className="field" required>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">Opening message</span>
            <textarea
              name="content"
              className="field min-h-36"
              minLength={2}
              maxLength={2000}
              required
              placeholder="Share the context, passage, or question that can help others respond thoughtfully."
            />
          </label>
          <label>
            <span className="label">
              Scripture reference <span className="font-normal text-muted">(optional)</span>
            </span>
            <input name="scriptureReference" className="field" maxLength={80} placeholder="Acts 17:10–12" />
          </label>
          <div className="flex items-center gap-3">
            <button className="btn-primary" disabled={busy}>
              {busy ? <LoaderCircle className="animate-spin" size={17} /> : <MessagesSquare size={17} />}Publish
              discussion
            </button>
            {message ? (
              <p className="text-sm text-clay" role="status">
                {message}
              </p>
            ) : null}
          </div>
        </form>
      )}
      {!open && message ? (
        <p className="mt-3 text-sm text-clay" role="status">
          {message}
        </p>
      ) : null}
    </section>
  );
}
