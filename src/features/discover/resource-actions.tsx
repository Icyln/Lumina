"use client";

import { Bookmark, CheckCircle2, ExternalLink, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { resourceActionLabel } from "@/lib/resources";

export function ResourceActions({
  resourceId,
  saved,
  completed,
  type,
  source,
}: {
  resourceId: string;
  saved: boolean;
  completed: boolean;
  type: string;
  source: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  async function toggleSave() {
    setBusy("save");
    const response = await fetch(`/api/discover/resources/${resourceId}/save`, { method: saved ? "DELETE" : "POST" });
    setBusy("");
    if (response.ok) router.refresh();
    else setMessage("This resource could not be updated.");
  }
  async function toggleComplete() {
    setBusy("complete");
    const response = await fetch(`/api/discover/resources/${resourceId}/complete`, {
      method: completed ? "DELETE" : "POST",
    });
    setBusy("");
    if (response.ok) router.refresh();
    else setMessage("Completion could not be updated.");
  }
  async function open() {
    setBusy("open");
    const response = await fetch(`/api/discover/resources/${resourceId}/open`, { method: "POST" });
    const json = await response.json().catch(() => ({}));
    setBusy("");
    if (response.ok && json.url) window.open(json.url, "_blank", "noopener,noreferrer");
    else setMessage(json.message || "The official source could not be opened.");
  }
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <button className="btn-primary" disabled={Boolean(busy)} onClick={() => void open()}>
          {busy === "open" ? <LoaderCircle className="animate-spin" size={17} /> : <ExternalLink size={17} />}{" "}
          {resourceActionLabel(type, source)}
        </button>
        <button className="btn-secondary" disabled={Boolean(busy)} onClick={() => void toggleComplete()}>
          {busy === "complete" ? (
            <LoaderCircle className="animate-spin" size={17} />
          ) : (
            <CheckCircle2 size={17} fill={completed ? "currentColor" : "none"} />
          )}{" "}
          {completed ? "Completed" : "Mark completed"}
        </button>
        <button className="btn-secondary" disabled={Boolean(busy)} onClick={() => void toggleSave()}>
          {busy === "save" ? (
            <LoaderCircle className="animate-spin" size={17} />
          ) : (
            <Bookmark size={17} fill={saved ? "currentColor" : "none"} />
          )}{" "}
          {saved ? "Saved for later" : "Save for later"}
        </button>
      </div>
      {message ? (
        <p className="mt-3 text-sm text-danger" role="alert">
          {message}
        </p>
      ) : null}
    </div>
  );
}
