"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, LoaderCircle } from "lucide-react";

type Option = { id: string; label: string; _count: { votes: number }; votes: { userId: string }[] };
export function CommunityPollCard({
  poll,
  enabled,
}: {
  poll: { id: string; endsAt: string | Date | null; options: Option[]; _count: { votes: number } };
  enabled: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const total = poll._count.votes;
  const closed = Boolean(poll.endsAt && new Date(poll.endsAt) <= new Date());
  const selected = poll.options.find((option) => option.votes.length)?.id;
  async function vote(optionId: string) {
    if (!enabled) {
      setMessage("Accept the Community Guidelines once to vote.");
      return;
    }
    setBusy(optionId);
    setMessage("");
    try {
      const response = await fetch(`/api/community/polls/${poll.id}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ optionId }),
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.message || "Could not save your vote.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save your vote.");
    } finally {
      setBusy("");
    }
  }
  return (
    <div className="mt-5 space-y-2 rounded-xl border border-line bg-parchment p-4">
      {poll.options.map((option) => {
        const percent = total ? Math.round((option._count.votes / total) * 100) : 0;
        const chosen = selected === option.id;
        return (
          <button
            key={option.id}
            type="button"
            disabled={Boolean(busy) || closed}
            onClick={() => void vote(option.id)}
            className={`relative flex min-h-12 w-full overflow-hidden rounded-xl border text-left text-sm font-semibold ${chosen ? "border-brand text-brandDark" : "border-line bg-paper text-ink hover:border-brand"}`}
          >
            <span className="absolute inset-y-0 left-0 bg-brandSoft" style={{ width: `${percent}%` }} />
            <span className="relative flex w-full items-center gap-2 px-4 py-3">
              {busy === option.id ? (
                <LoaderCircle className="animate-spin" size={16} />
              ) : chosen ? (
                <CheckCircle2 size={16} />
              ) : null}
              <span className="flex-1">{option.label}</span>
              <span className="text-xs text-muted">{percent}%</span>
            </span>
          </button>
        );
      })}
      <div className="flex flex-wrap justify-between gap-2 pt-2 text-xs text-muted">
        <span>
          {total} {total === 1 ? "vote" : "votes"}
        </span>
        <span>
          {closed ? "Poll closed" : poll.endsAt ? `Closes ${new Date(poll.endsAt).toLocaleDateString()}` : "Open poll"}
        </span>
      </div>
      {message ? (
        <p className="text-xs text-clay" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}
