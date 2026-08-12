"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Flag, LoaderCircle, MessageCircleMore, Send } from "lucide-react";
type ThreadMessage = { id: string; senderId: string; content: string; createdAt: string; status: string };
async function sendJson(url: string, method: string, body?: unknown) {
  const response = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(json.message || "Something went wrong.");
  return json;
}
export function MessageThread({
  conversationId,
  viewerId,
  initialMessages,
  canSend,
}: {
  conversationId: string;
  viewerId: string;
  initialMessages: ThreadMessage[];
  canSend: boolean;
}) {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [reporting, setReporting] = useState("");
  const [reason, setReason] = useState("HARASSMENT");
  useEffect(() => {
    void fetch(`/api/community/messages/${conversationId}`, { method: "PATCH" });
  }, [conversationId]);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setStatus("");
    try {
      await sendJson(`/api/community/messages/${conversationId}`, "POST", { content });
      setContent("");
      router.refresh();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not send the message.");
    } finally {
      setBusy(false);
    }
  }
  async function report(messageId: string) {
    setBusy(true);
    try {
      await sendJson("/api/community/reports", "POST", {
        messageId,
        reason,
        details: "Reported from a private conversation.",
      });
      setReporting("");
      setStatus("Message reported privately to Lumina administrators.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not report the message.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex min-h-[560px] flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
        {initialMessages.length ? (
          initialMessages.map((message) => {
            const own = message.senderId === viewerId;
            return (
              <div key={message.id} className={`flex ${own ? "justify-end" : "justify-start"}`}>
                <div
                  className={`group max-w-[82%] rounded-2xl px-4 py-3 ${own ? "rounded-br-md bg-brand text-white" : "rounded-bl-md bg-parchment text-ink"}`}
                >
                  <p className="whitespace-pre-wrap text-sm leading-6">
                    {message.status === "VISIBLE" ? message.content : "This message was removed by moderation."}
                  </p>
                  <div className={`mt-1 flex items-center gap-2 text-[10px] ${own ? "text-white/75" : "text-muted"}`}>
                    <span>
                      {new Date(message.createdAt).toLocaleString("en", {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </span>
                    {!own && message.status === "VISIBLE" ? (
                      <button
                        className="opacity-0 transition group-hover:opacity-100"
                        onClick={() => setReporting(reporting === message.id ? "" : message.id)}
                        aria-label="Report message"
                      >
                        <Flag size={12} />
                      </button>
                    ) : null}
                  </div>
                  {reporting === message.id ? (
                    <div className="mt-2 rounded-lg bg-paper p-2 text-ink">
                      <select
                        className="field !py-2 text-xs"
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                      >
                        <option value="HARASSMENT">Harassment</option>
                        <option value="HATE_OR_ABUSE">Hate or abuse</option>
                        <option value="SPAM">Spam</option>
                        <option value="PERSONAL_INFORMATION">Personal information</option>
                        <option value="OTHER">Other</option>
                      </select>
                      <button
                        className="btn-secondary mt-2 w-full !min-h-9 text-xs"
                        disabled={busy}
                        onClick={() => void report(message.id)}
                      >
                        Send private report
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })
        ) : (
          <div className="grid h-full place-items-center text-center">
            <div>
              <MessageCircleMoreIcon />
              <h2 className="mt-3 font-semibold">Start the conversation</h2>
              <p className="mt-1 text-sm text-muted">Keep messages kind, personal, and appropriate.</p>
            </div>
          </div>
        )}
      </div>
      <form onSubmit={submit} className="border-t border-line bg-paper p-4">
        <div className="flex gap-2">
          <input
            className="field"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            maxLength={2000}
            disabled={!canSend}
            placeholder={
              canSend ? "Write a private message…" : "Messaging is paused until you are mutual connections again."
            }
          />
          <button
            className="btn-primary !px-4"
            disabled={busy || !canSend || !content.trim()}
            aria-label="Send message"
          >
            {busy ? <LoaderCircle className="animate-spin" size={18} /> : <Send size={18} />}
          </button>
        </div>
        {status ? (
          <p className="mt-2 text-xs text-muted" role="status">
            {status}
          </p>
        ) : null}
        <p className="mt-2 text-[11px] text-muted">
          Messages are private. A message becomes visible to administrators only if a participant reports it.
        </p>
      </form>
    </div>
  );
}
function MessageCircleMoreIcon() {
  return <MessageCircleMore className="mx-auto text-brand" size={34} />;
}
