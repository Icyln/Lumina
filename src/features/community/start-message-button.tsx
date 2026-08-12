"use client";
import { MessageCircleMore } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
export function StartMessageButton({ userId, compact = false }: { userId: string; compact?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function start() {
    setBusy(true);
    setMessage("");
    const response = await fetch("/api/community/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    const json = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setMessage(json.message || "Could not open the conversation.");
      return;
    }
    router.push(`/community/messages/${json.conversationId}`);
  }
  return (
    <div>
      <button className={compact ? "btn-quiet !min-h-9" : "btn-secondary"} disabled={busy} onClick={() => void start()}>
        <MessageCircleMore size={16} />
        {busy ? "Opening…" : "Message"}
      </button>
      {message ? (
        <p className="mt-1 max-w-52 text-xs text-clay" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}
