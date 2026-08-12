"use client";

import { useRouter } from "next/navigation";
import { LoaderCircle, Route } from "lucide-react";
import { useState } from "react";
import { bibleBooks } from "@/config/bible";

export function CustomPlanForm() {
  const router = useRouter();
  const [book, setBook] = useState("John");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const maxChapter = bibleBooks.find(([name]) => name === book)?.[1] ?? 1;

  async function submit(form: HTMLFormElement) {
    setLoading(true);
    setMessage("");
    const body = Object.fromEntries(new FormData(form).entries());
    const response = await fetch("/api/plans/custom", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = await response.json().catch(() => ({}));
    setLoading(false);
    if (!response.ok) {
      setMessage(result.message || "The plan could not be created.");
      return;
    }
    router.push(`/plans/${result.slug}`);
    router.refresh();
  }

  return (
    <form
      className="card p-6 sm:p-8"
      onSubmit={(event) => {
        event.preventDefault();
        void submit(event.currentTarget);
      }}
    >
      {message ? (
        <div className="mb-6 rounded-xl border border-danger bg-paper px-4 py-3 text-sm font-semibold text-danger">
          {message}
        </div>
      ) : null}
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="custom-plan-title">
            Plan name
          </label>
          <input
            className="field"
            id="custom-plan-title"
            name="title"
            required
            maxLength={100}
            placeholder="Read the Gospel of John"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="custom-plan-description">
            What is this plan for?
          </label>
          <textarea
            className="field min-h-24"
            id="custom-plan-description"
            name="description"
            maxLength={500}
            placeholder="A steady chapter-by-chapter journey through John."
          />
        </div>
        <div>
          <label className="label" htmlFor="custom-plan-book">
            Bible book
          </label>
          <select
            className="field"
            id="custom-plan-book"
            name="book"
            value={book}
            onChange={(event) => setBook(event.target.value)}
          >
            {bibleBooks.map(([name]) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="custom-plan-per-day">
            Chapters each day
          </label>
          <select className="field" id="custom-plan-per-day" name="chaptersPerDay" defaultValue="1">
            <option value="1">1 chapter</option>
            <option value="2">2 chapters</option>
            <option value="3">3 chapters</option>
            <option value="4">4 chapters</option>
            <option value="5">5 chapters</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="custom-plan-start">
            Start chapter
          </label>
          <input
            className="field"
            id="custom-plan-start"
            name="startChapter"
            type="number"
            min="1"
            max={maxChapter}
            defaultValue="1"
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="custom-plan-end">
            End chapter
          </label>
          <input
            className="field"
            id="custom-plan-end"
            name="endChapter"
            type="number"
            min="1"
            max={maxChapter}
            defaultValue={maxChapter}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="custom-plan-minutes">
            Estimated minutes each day
          </label>
          <input
            className="field"
            id="custom-plan-minutes"
            name="estimatedMinutes"
            type="number"
            min="3"
            max="90"
            defaultValue="10"
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="custom-plan-prompt">
            Reflection prompt
          </label>
          <input
            className="field"
            id="custom-plan-prompt"
            name="reflectionPrompt"
            maxLength={240}
            placeholder="What stood out, and why?"
          />
        </div>
      </div>
      <div className="mt-7 rounded-xl border border-line bg-paper p-4 text-sm leading-6 text-muted">
        Lumina will divide the selected chapters into a simple daily schedule. You can begin it from the preview page.
      </div>
      <button className="btn-primary mt-6" disabled={loading}>
        {loading ? <LoaderCircle className="animate-spin" size={18} /> : <Route size={18} />}
        Create plan
      </button>
    </form>
  );
}
