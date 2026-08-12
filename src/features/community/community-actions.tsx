"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Ban,
  BookOpen,
  Bookmark,
  Flag,
  Globe2,
  HandHeart,
  Heart,
  ImagePlus,
  LoaderCircle,
  LockKeyhole,
  MessageCircle,
  Pencil,
  Plus,
  Repeat2,
  Send,
  ShieldCheck,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { UserAvatar } from "@/components/layout/user-avatar";
import { uploadCommunityFiles } from "@/lib/client-upload";
import { parseScriptureReference } from "@/lib/scripture-reference";

async function send(url: string, method: string, body?: unknown) {
  const response = await fetch(url, {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(json.message || "Something went wrong.");
  return json;
}

export function CommunityComposer({
  userName,
  avatarUrl,
  initialType = "REFLECTION",
}: {
  userName: string;
  avatarUrl?: string | null;
  initialType?: "REFLECTION" | "PRAYER";
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [content, setContent] = useState("");
  const [reference, setReference] = useState("");
  const [showScripture, setShowScripture] = useState(false);
  const [scripturePreview, setScripturePreview] = useState("");
  const [scriptureLoading, setScriptureLoading] = useState(false);
  const [type, setType] = useState<"REFLECTION" | "PRAYER" | "POLL">(initialType);
  const [visibility, setVisibility] = useState<"PUBLIC" | "FOLLOWERS" | "PRIVATE">("PUBLIC");
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const previewsRef = useRef<string[]>([]);
  const [pollOptions, setPollOptions] = useState(["", ""]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    return () => previewsRef.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  useEffect(() => {
    const parsed = parseScriptureReference(reference);
    if (!showScripture || !parsed?.verse) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setScriptureLoading(true);
      try {
        const response = await fetch(
          `/api/bible?book=${encodeURIComponent(parsed.book)}&chapter=${parsed.chapter}&version=web`,
        );
        const json = await response.json().catch(() => ({}));
        const text = response.ok
          ? String(
              json.verses?.find((item: { verse: number; text: string }) => item.verse === parsed.verse)?.text || "",
            ).trim()
          : "";
        if (!cancelled) setScripturePreview(text);
      } catch {
        if (!cancelled) setScripturePreview("");
      } finally {
        if (!cancelled) setScriptureLoading(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [reference, showScripture]);
  function replaceMedia(next: File[]) {
    previewsRef.current.forEach((url) => URL.revokeObjectURL(url));
    const urls = next.map((file) => URL.createObjectURL(file));
    previewsRef.current = urls;
    setFiles(next);
    setPreviews(urls);
  }

  function clearMedia() {
    previewsRef.current.forEach((url) => URL.revokeObjectURL(url));
    previewsRef.current = [];
    setFiles([]);
    setPreviews([]);
  }

  function removeMedia(index: number) {
    const removed = previewsRef.current[index];
    if (removed) URL.revokeObjectURL(removed);
    const nextFiles = files.filter((_, itemIndex) => itemIndex !== index);
    const nextPreviews = previewsRef.current.filter((_, itemIndex) => itemIndex !== index);
    previewsRef.current = nextPreviews;
    setFiles(nextFiles);
    setPreviews(nextPreviews);
  }

  function chooseMedia(list: FileList | null) {
    const next = Array.from(list || []);
    if (!next.length) return;
    const videos = next.filter((file) => file.type.startsWith("video/"));
    if (videos.length && next.length > 1) {
      setMessage("Choose one video by itself, or up to four images.");
      return;
    }
    if (next.length > 4) {
      setMessage("Choose up to four images.");
      return;
    }
    replaceMedia(next);
    setMessage("");
  }

  function changeReference(value: string) {
    setReference(value);
    setScripturePreview("");
    setScriptureLoading(false);
  }

  function toggleScripture() {
    const next = !showScripture;
    setShowScripture(next);
    if (!next) {
      setScripturePreview("");
      setScriptureLoading(false);
    }
  }
  function updatePoll(index: number, value: string) {
    setPollOptions((current) => current.map((item, itemIndex) => (itemIndex === index ? value : item)));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const media = files.length ? await uploadCommunityFiles(files) : [];
      const response = await fetch("/api/community/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          scriptureReference: reference || undefined,
          scriptureText: scripturePreview || undefined,
          type,
          visibility,
          media,
          pollOptions: type === "POLL" ? pollOptions.map((item) => item.trim()).filter(Boolean) : undefined,
        }),
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.message || "Could not share your post.");
      setContent("");
      setReference("");
      setShowScripture(false);
      setScripturePreview("");
      clearMedia();
      setPollOptions(["", ""]);
      setMessage(
        json.underReview
          ? "Post saved for a quick safety review."
          : type === "PRAYER"
            ? "Prayer request shared."
            : type === "POLL"
              ? "Poll shared."
              : "Reflection shared.",
      );
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not share your post.");
    } finally {
      setBusy(false);
    }
  }

  const placeholder =
    type === "PRAYER"
      ? "How can the community pray with you? Share only what feels safe."
      : type === "POLL"
        ? "Ask the community a thoughtful question…"
        : "What stood out in your reading today?";
  const validPoll = type !== "POLL" || pollOptions.filter((item) => item.trim()).length >= 2;
  const hasPostContent = content.trim().length >= 2 || scripturePreview.length > 0;
  return (
    <form onSubmit={submit} className="card overflow-hidden">
      <div className="flex items-start gap-3 p-5">
        <UserAvatar name={userName} avatarUrl={avatarUrl} className="size-11" />
        <div className="min-w-0 flex-1">
          <textarea
            className="min-h-24 w-full resize-none bg-transparent text-[15px] leading-7 text-ink outline-none placeholder:text-muted"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            maxLength={2000}
            placeholder={placeholder}
            aria-label="Post content"
          />
          {showScripture ? (
            <div className="mt-3 border-t border-line pt-3">
              <div className="flex items-center gap-2">
                <BookOpen size={16} className="text-brand" />
                <input
                  className="w-full bg-transparent text-sm text-muted outline-none placeholder:text-subtle"
                  value={reference}
                  onChange={(event) => changeReference(event.target.value)}
                  maxLength={80}
                  placeholder="Scripture reference, e.g. Romans 12:10"
                />
              </div>
              {reference.trim() ? (
                <div className="mt-3 rounded-xl border border-brand/20 bg-brandSoft p-3">
                  <p className="text-xs font-bold text-brandDark">📖 {reference.trim()}</p>
                  {scriptureLoading ? (
                    <p className="mt-2 text-xs text-muted">Loading verse preview…</p>
                  ) : scripturePreview ? (
                    <p className="mt-2 font-scripture text-sm leading-6 text-ink">“{scripturePreview}”</p>
                  ) : (
                    <p className="mt-2 text-xs text-muted">
                      This reference will open in the Bible reader when the post is viewed.
                    </p>
                  )}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
      {type === "POLL" ? (
        <div className="space-y-2 px-5 pb-4">
          {pollOptions.map((option, index) => (
            <div key={index} className="flex gap-2">
              <input
                className="field"
                value={option}
                maxLength={120}
                onChange={(event) => updatePoll(index, event.target.value)}
                placeholder={`Option ${index + 1}`}
              />
              {pollOptions.length > 2 ? (
                <button
                  type="button"
                  className="btn-quiet !px-2"
                  aria-label="Remove poll option"
                  onClick={() => setPollOptions((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                >
                  <X size={16} />
                </button>
              ) : null}
            </div>
          ))}
          {pollOptions.length < 6 ? (
            <button type="button" className="btn-quiet" onClick={() => setPollOptions((current) => [...current, ""])}>
              <Plus size={15} />
              Add option
            </button>
          ) : null}
        </div>
      ) : null}
      {files.length ? (
        <div className={`grid gap-2 px-5 pb-4 ${files.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
          {files.map((file, index) => (
            <div
              key={`${file.name}-${index}`}
              className="relative overflow-hidden rounded-xl border border-line bg-parchment"
            >
              {file.type.startsWith("video/") ? (
                <video src={previews[index]} className="max-h-80 w-full object-contain" controls />
              ) : (
                <img src={previews[index]} alt="Post upload preview" className="max-h-80 w-full object-cover" />
              )}
              <button
                type="button"
                onClick={() => removeMedia(index)}
                className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-black/70 text-white"
                aria-label="Remove media"
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      ) : null}
      <div className="border-t border-line bg-paper px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-parchment p-1">
            <button
              type="button"
              className={`rounded-lg px-3 py-2 text-xs font-semibold ${type === "REFLECTION" ? "bg-paper text-brand shadow-card" : "text-muted"}`}
              onClick={() => setType("REFLECTION")}
            >
              <Send className="mr-1.5 inline" size={14} />
              Reflection
            </button>
            <button
              type="button"
              className={`rounded-lg px-3 py-2 text-xs font-semibold ${type === "PRAYER" ? "bg-claySoft text-clay shadow-card" : "text-muted"}`}
              onClick={() => setType("PRAYER")}
            >
              <HandHeart className="mr-1.5 inline" size={14} />
              Prayer
            </button>
            <button
              type="button"
              className={`rounded-lg px-3 py-2 text-xs font-semibold ${type === "POLL" ? "bg-paper text-brand shadow-card" : "text-muted"}`}
              onClick={() => setType("POLL")}
            >
              Poll
            </button>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
            multiple
            className="sr-only"
            onChange={(event) => chooseMedia(event.target.files)}
          />
          <button type="button" className="btn-quiet" onClick={() => inputRef.current?.click()}>
            <ImagePlus size={17} />
            <span className="hidden sm:inline">Media</span>
          </button>
          <button
            type="button"
            className={`btn-quiet ${showScripture || reference ? "text-brand" : ""}`}
            onClick={toggleScripture}
          >
            <BookOpen size={17} />
            <span className="hidden sm:inline">Scripture</span>
          </button>
          <label className="ml-auto flex items-center gap-2">
            <span className="sr-only">Post visibility</span>
            <select
              className="rounded-xl border border-line bg-paper px-3 py-2.5 text-xs font-semibold text-muted outline-none"
              value={visibility}
              onChange={(event) => setVisibility(event.target.value as typeof visibility)}
            >
              <option value="PUBLIC">Public</option>
              <option value="FOLLOWERS">Followers</option>
              <option value="PRIVATE">Only me</option>
            </select>
          </label>
          <button className="btn-primary !min-h-10 !px-4" disabled={busy || !hasPostContent || !validPoll}>
            {busy ? <LoaderCircle className="animate-spin" size={17} /> : null}Post
          </button>
        </div>
        <div className="mt-2 flex items-center justify-between gap-3 text-[11px] text-muted">
          <p role="status">
            {message ||
              (visibility === "PRIVATE" ? "Only you can see this post." : "Private reading activity is never shared.")}
          </p>
          <span>{content.length}/2000</span>
        </div>
      </div>
    </form>
  );
}

export function HeartReaction({
  kind,
  id,
  count,
  selected,
  enabled,
  postAction = false,
}: {
  kind: "posts" | "comments";
  id: string;
  count: number;
  selected: boolean;
  enabled: boolean;
  postAction?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function react() {
    if (!enabled) {
      setMessage("Accept the Community Guidelines once to react.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      await send(`/api/community/${kind}/${id}/reaction`, selected ? "DELETE" : "POST");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save your reaction.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={postAction ? "min-w-0" : ""}>
      <button
        type="button"
        onClick={() => void react()}
        disabled={busy}
        aria-pressed={selected}
        className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition ${postAction ? "w-full" : "px-1"} ${selected ? "text-clay" : "text-muted hover:bg-parchment hover:text-clay"}`}
      >
        <Heart size={19} className={selected ? "fill-current" : ""} />
        {postAction ? "Love" : count || ""}
        <span className="sr-only">{selected ? "Remove heart" : "Send heart"}</span>
      </button>
      {message ? (
        <p className="mt-1 text-xs text-clay" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}

export function RepostPostButton({
  postId,
  enabled,
  reposted,
  repostMessage,
  available = true,
}: {
  postId: string;
  enabled: boolean;
  reposted: boolean;
  repostMessage?: string | null;
  available?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [thoughts, setThoughts] = useState(repostMessage || "");
  const [message, setMessage] = useState("");
  async function save(value: string | null) {
    if (!available) {
      setMessage("Only public posts can be reposted.");
      return;
    }
    if (!enabled) {
      setMessage("Accept the Community Guidelines once to repost.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      await send(`/api/community/posts/${postId}/share`, "POST", { message: value });
      setOpen(false);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update your repost.");
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    setBusy(true);
    try {
      await send(`/api/community/posts/${postId}/share`, "DELETE");
      setOpen(false);
      setThoughts("");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not remove your repost.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="relative min-w-0">
      <button
        type="button"
        disabled={busy || (!available && !reposted)}
        title={!available && !reposted ? "Only public posts can be reposted" : undefined}
        aria-pressed={reposted}
        className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold ${!available && !reposted ? "cursor-not-allowed text-subtle" : reposted ? "text-brand" : "text-muted hover:bg-parchment hover:text-brand"}`}
        onClick={() => setOpen((value) => !value)}
      >
        <Repeat2 size={19} />
        {reposted ? "Reposted" : "Repost"}
      </button>
      {open ? (
        <div className="absolute bottom-12 right-0 z-30 w-[min(360px,85vw)] rounded-xl border border-line bg-paper p-4 shadow-lift">
          <p className="text-sm font-semibold">{reposted ? "Update your repost" : "Repost"}</p>
          <textarea
            className="field mt-3 min-h-24"
            maxLength={500}
            value={thoughts}
            onChange={(event) => setThoughts(event.target.value)}
            placeholder="Add your thoughts (optional)…"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-primary"
              disabled={busy}
              onClick={() => void save(thoughts.trim() || null)}
            >
              {reposted ? "Save repost" : "Repost with thoughts"}
            </button>
            {!reposted && !thoughts.trim() ? (
              <button type="button" className="btn-secondary" disabled={busy} onClick={() => void save(null)}>
                Repost now
              </button>
            ) : null}
            {reposted ? (
              <button type="button" className="btn-quiet text-clay" disabled={busy} onClick={() => void remove()}>
                <Trash2 size={15} />
                Remove
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
      {message ? (
        <p className="mt-1 text-xs text-clay" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}

export function SavePostButton({ postId, saved }: { postId: string; saved: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function toggle() {
    setBusy(true);
    try {
      await send(`/api/community/posts/${postId}/save`, saved ? "DELETE" : "POST");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }
  return (
    <button
      type="button"
      className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold ${saved ? "text-brand" : "text-muted hover:bg-parchment hover:text-brand"}`}
      aria-pressed={saved}
      disabled={busy}
      onClick={() => void toggle()}
    >
      <Bookmark size={19} fill={saved ? "currentColor" : "none"} />
      {saved ? "Saved" : "Save"}
    </button>
  );
}

export function VisibilityBadge({ visibility }: { visibility: string }) {
  const Icon = visibility === "PRIVATE" ? LockKeyhole : visibility === "FOLLOWERS" ? Users : Globe2;
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-muted">
      <Icon size={12} />
      {visibility === "PRIVATE" ? "Only me" : visibility === "FOLLOWERS" ? "Followers" : "Public"}
    </span>
  );
}

export function CommentForm({
  postId,
  enabled,
  parentId,
  replyToName,
  onDone,
}: {
  postId: string;
  enabled: boolean;
  parentId?: string;
  replyToName?: string;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!enabled) {
      setMessage("Accept the Community Guidelines once to comment.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const result = await send(`/api/community/posts/${postId}/comments`, "POST", {
        content,
        ...(parentId ? { parentId } : {}),
      });
      setContent("");
      setMessage(result.underReview ? "Reply saved for review." : parentId ? "Reply added." : "Comment added.");
      onDone?.();
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not add your comment.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className={`${parentId ? "mt-3" : "mt-4"} flex flex-col gap-2 sm:flex-row`}>
      <label className="sr-only" htmlFor={`comment-${postId}-${parentId || "new"}`}>
        {parentId ? `Reply to ${replyToName}` : "Add a comment"}
      </label>
      <input
        id={`comment-${postId}-${parentId || "new"}`}
        className="field"
        value={content}
        onChange={(event) => setContent(event.target.value)}
        maxLength={1000}
        autoFocus={Boolean(parentId)}
        placeholder={parentId ? `Reply to ${replyToName}…` : "Write a supportive comment…"}
      />
      <button className="btn-secondary shrink-0" disabled={busy || content.trim().length < 2}>
        <MessageCircle size={16} />
        {parentId ? "Reply" : "Comment"}
      </button>
      {message ? (
        <p role="status" className="text-xs text-muted sm:self-center">
          {message}
        </p>
      ) : null}
    </form>
  );
}
export function CommentReply({
  postId,
  commentId,
  authorName,
  enabled,
}: {
  postId: string;
  commentId: string;
  authorName: string;
  enabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-w-0">
      <button
        type="button"
        className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-muted hover:bg-paper hover:text-brand"
        onClick={() => setOpen(!open)}
      >
        <MessageCircle size={14} />
        Reply
      </button>
      {open ? (
        <CommentForm
          postId={postId}
          enabled={enabled}
          parentId={commentId}
          replyToName={authorName}
          onDone={() => setOpen(false)}
        />
      ) : null}
    </div>
  );
}

type EditablePost = {
  title: string | null;
  content: string;
  scriptureReference: string | null;
  hasScriptureText: boolean;
  visibility: string;
  type: string;
};
export function ContentControls({
  kind,
  id,
  own,
  authorId,
  editable,
}: {
  kind: "post" | "comment";
  id: string;
  own: boolean;
  authorId: string;
  editable?: EditablePost;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [reason, setReason] = useState("SPAM");
  const [details, setDetails] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [editTitle, setEditTitle] = useState(editable?.title || "");
  const [editContent, setEditContent] = useState(editable?.content || "");
  const [editReference, setEditReference] = useState(editable?.scriptureReference || "");
  const [editVisibility, setEditVisibility] = useState(editable?.visibility || "PUBLIC");
  async function report(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await send("/api/community/reports", "POST", { [kind === "post" ? "postId" : "commentId"]: id, reason, details });
      setMessage("Report sent privately to Lumina administrators.");
      setOpen(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not send the report.");
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (!window.confirm(`Remove this ${kind}?`)) return;
    setBusy(true);
    try {
      await send(`/api/community/${kind === "post" ? "posts" : "comments"}/${id}`, "DELETE");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not remove this content.");
    } finally {
      setBusy(false);
    }
  }
  async function saveEdit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      await send(`/api/community/posts/${id}`, "PATCH", {
        content: editContent,
        title: editable?.type === "DISCUSSION" ? editTitle : editable?.title,
        scriptureReference: editReference || null,
        visibility: editable?.type === "DISCUSSION" ? "PUBLIC" : editVisibility,
      });
      setEditing(false);
      setOpen(false);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save the post.");
    } finally {
      setBusy(false);
    }
  }
  const canSaveEdit =
    editContent.trim().length >= 2 ||
    Boolean(editable?.hasScriptureText && editReference.trim() === (editable.scriptureReference || "").trim());
  async function block() {
    if (!window.confirm("Block this person? You will no longer see, follow, or message each other.")) return;
    setBusy(true);
    try {
      await send(`/api/community/block/${authorId}`, "POST");
      router.push("/community");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not block this person.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="relative">
      <button
        type="button"
        className="btn-quiet !min-h-8 !px-2"
        aria-label={`${kind} options`}
        onClick={() => setOpen(!open)}
      >
        •••
      </button>
      {open ? (
        <div className="absolute right-0 z-20 mt-1 w-72 rounded-xl border border-line bg-paper p-3 shadow-lift">
          {own ? (
            <div className="space-y-1">
              {kind === "post" && editable ? (
                <button className="btn-quiet w-full justify-start" disabled={busy} onClick={() => setEditing(true)}>
                  <Pencil size={15} />
                  Edit post
                </button>
              ) : null}
              <button
                className="btn-quiet w-full justify-start text-clay"
                disabled={busy}
                onClick={() => void remove()}
              >
                <Trash2 size={15} />
                Remove my {kind}
              </button>
            </div>
          ) : (
            <>
              <form onSubmit={report} className="space-y-2">
                <label className="label !mb-0" htmlFor={`report-${id}`}>
                  Report privately
                </label>
                <select
                  id={`report-${id}`}
                  className="field"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                >
                  <option value="HARASSMENT">Harassment</option>
                  <option value="HATE_OR_ABUSE">Hate or abuse</option>
                  <option value="SPAM">Spam</option>
                  <option value="MISINFORMATION">Misleading information</option>
                  <option value="PERSONAL_INFORMATION">Personal information</option>
                  <option value="OFF_TOPIC">Off topic</option>
                  <option value="OTHER">Other</option>
                </select>
                <textarea
                  className="field min-h-20"
                  maxLength={500}
                  value={details}
                  onChange={(event) => setDetails(event.target.value)}
                  placeholder="Optional details"
                />
                <button className="btn-secondary w-full" disabled={busy}>
                  <Flag size={15} />
                  Send report
                </button>
              </form>
              <button
                className="btn-quiet mt-2 w-full justify-start text-clay"
                disabled={busy}
                onClick={() => void block()}
              >
                <Ban size={15} />
                Block this person
              </button>
            </>
          )}
        </div>
      ) : null}
      {editing && editable ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit post"
        >
          <form onSubmit={saveEdit} className="card w-full max-w-xl p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Edit post</h2>
              <button type="button" className="btn-quiet !px-2" onClick={() => setEditing(false)} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            {editable.type === "DISCUSSION" ? (
              <label className="mt-5 block">
                <span className="label">Title</span>
                <input
                  className="field"
                  value={editTitle}
                  onChange={(event) => setEditTitle(event.target.value)}
                  maxLength={140}
                />
              </label>
            ) : null}
            <label className="mt-4 block">
              <span className="label">Post</span>
              <textarea
                className="field min-h-36"
                value={editContent}
                onChange={(event) => setEditContent(event.target.value)}
                maxLength={2000}
              />
            </label>
            <label className="mt-4 block">
              <span className="label">
                Scripture reference <span className="font-normal text-muted">(optional)</span>
              </span>
              <input
                className="field"
                value={editReference}
                onChange={(event) => setEditReference(event.target.value)}
                maxLength={80}
              />
            </label>
            {editable.type !== "DISCUSSION" ? (
              <label className="mt-4 block">
                <span className="label">Visibility</span>
                <select
                  className="field"
                  value={editVisibility}
                  onChange={(event) => setEditVisibility(event.target.value)}
                >
                  <option value="PUBLIC">Public</option>
                  <option value="FOLLOWERS">Followers</option>
                  <option value="PRIVATE">Only me</option>
                </select>
              </label>
            ) : null}
            <div className="mt-5 flex items-center gap-3">
              <button className="btn-primary" disabled={busy || !canSaveEdit}>
                {busy ? <LoaderCircle className="animate-spin" size={17} /> : <Pencil size={17} />}Save changes
              </button>
              <button type="button" className="btn-secondary" onClick={() => setEditing(false)}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      ) : null}
      {message ? (
        <p className="mt-1 max-w-64 text-right text-xs text-muted" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}

export function ProfileActions({
  userId,
  following,
  blocked,
  own,
  enabled,
}: {
  userId: string;
  following: boolean;
  blocked: boolean;
  own: boolean;
  enabled: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function action(url: string, method: string) {
    setBusy(true);
    setMessage("");
    try {
      await send(url, method);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update this profile.");
    } finally {
      setBusy(false);
    }
  }
  if (own) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {blocked ? (
        <button
          className="btn-secondary"
          disabled={busy}
          onClick={() => void action(`/api/community/block/${userId}`, "DELETE")}
        >
          <ShieldCheck size={17} />
          Unblock
        </button>
      ) : (
        <>
          <button
            className={following ? "btn-secondary" : "btn-primary"}
            disabled={busy || !enabled}
            onClick={() => void action(`/api/community/follow/${userId}`, following ? "DELETE" : "POST")}
          >
            {following ? <UserMinus size={17} /> : <UserPlus size={17} />} {following ? "Following" : "Follow"}
          </button>
          <button
            className="btn-quiet text-clay"
            disabled={busy}
            onClick={() =>
              window.confirm("Block this person? You will no longer see, follow, or message each other.") &&
              void action(`/api/community/block/${userId}`, "POST")
            }
          >
            <Ban size={16} />
            Block
          </button>
        </>
      )}
      {message ? (
        <p className="w-full text-xs text-muted" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}
export function GuidelinesAcceptButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function accept() {
    setBusy(true);
    try {
      await send("/api/community/guidelines", "POST");
      router.push("/community");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save your agreement.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <button className="btn-primary" disabled={busy} onClick={() => void accept()}>
        {busy ? <LoaderCircle className="animate-spin" size={17} /> : <ShieldCheck size={17} />}I agree to participate
        thoughtfully
      </button>
      {message ? (
        <p className="mt-2 text-sm text-clay" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}
export function AppealForm({ actionId }: { actionId?: string }) {
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setStatus("");
    try {
      await send("/api/community/appeals", "POST", { actionId, message });
      setMessage("");
      setStatus("Appeal submitted. An administrator will review it.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not submit the appeal.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="mt-5 space-y-3">
      <label className="label" htmlFor="appeal">
        Request a review
      </label>
      <textarea
        id="appeal"
        className="field min-h-28"
        minLength={20}
        maxLength={1500}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        placeholder="Explain what you would like the moderation team to reconsider."
      />
      <button className="btn-secondary" disabled={busy || message.trim().length < 20}>
        Submit appeal
      </button>
      {status ? (
        <p className="text-sm text-muted" role="status">
          {status}
        </p>
      ) : null}
    </form>
  );
}
