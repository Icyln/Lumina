"use client";
import { useRouter } from "next/navigation";
import { Brain, Check, Eye, LoaderCircle, RotateCcw } from "lucide-react";
import { useState } from "react";

type Verse = { id: string; reference: string; text: string; status: string; successfulReviews: number };
export function MemoryReview({ verses }: { verses: Verse[] }) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [loading, setLoading] = useState(false);
  const current = verses[index];
  async function review(result: "remembered" | "almost" | "again") {
    if (!current) return;
    setLoading(true);
    await fetch("/api/memory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: current.id, result }),
    });
    setLoading(false);
    setRevealed(false);
    if (index < verses.length - 1) setIndex(index + 1);
    else router.refresh();
  }
  if (!current)
    return (
      <div className="paper-card p-10 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-parchment text-brand">
          <Brain size={27} />
        </span>
        <h2 className="mt-5 font-scripture text-3xl font-semibold">You are caught up</h2>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-muted">
          No saved verses are due today. Add verses from the Bible reader when you find words you want to carry.
        </p>
      </div>
    );
  return (
    <section className="paper-card overflow-hidden">
      <div className="border-b border-line bg-navigation px-6 py-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/55">Memory review</p>
            <p className="mt-1 text-sm text-white/75">
              Verse {index + 1} of {verses.length}
            </p>
          </div>
          <Brain />
        </div>
      </div>
      <div className="mx-auto max-w-3xl px-6 py-12 text-center sm:py-16">
        <p className="eyebrow">{current.reference}</p>
        {revealed ? (
          <blockquote className="mt-6 font-scripture text-2xl leading-10 sm:text-3xl sm:leading-[1.6]">
            “{current.text}”
          </blockquote>
        ) : (
          <div className="mt-7 rounded-xl border border-dashed border-line bg-parchment px-6 py-16">
            <p className="font-scripture text-xl text-muted">Say or write the verse from memory, then reveal it.</p>
          </div>
        )}
        {!revealed ? (
          <button className="btn-primary mt-7" onClick={() => setRevealed(true)}>
            <Eye size={18} />
            Reveal verse
          </button>
        ) : (
          <div className="mt-9 grid gap-3 sm:grid-cols-3">
            <button disabled={loading} className="btn-secondary" onClick={() => review("again")}>
              <RotateCcw size={17} />
              Review again
            </button>
            <button disabled={loading} className="btn-secondary" onClick={() => review("almost")}>
              <LoaderCircle size={17} className={loading ? "animate-spin" : ""} />
              Almost
            </button>
            <button disabled={loading} className="btn-primary" onClick={() => review("remembered")}>
              <Check size={17} />
              Remembered
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
