"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import { uploadObject } from "@/lib/client-upload";
import {
  BarChart3,
  BellRing,
  BookOpen,
  CheckCircle2,
  ImagePlus,
  LoaderCircle,
  Lock,
  Megaphone,
  Pin,
  X,
} from "lucide-react";
import {
  CategoryControls,
  ManagedPostList,
  OfficialPostPreview,
  type CommunityCategory,
  type ManagedPost,
} from "@/features/admin/community-publishing-sections";

async function jsonRequest(url: string, method: string, body: unknown) {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(json.message || "The Community change could not be saved.");
  return json;
}

export function CommunityPublishing({ posts, categories }: { posts: ManagedPost[]; categories: CommunityCategory[] }) {
  const router = useRouter();
  const [type, setType] = useState("ANNOUNCEMENT");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [scriptureReference, setScriptureReference] = useState("");
  const [showScripture, setShowScripture] = useState(false);
  const [pollOptions, setPollOptions] = useState(["", ""]);
  const [pollEndsAt, setPollEndsAt] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const imagePreviewRef = useRef<string | null>(null);
  const [isPinned, setIsPinned] = useState(false);
  const [commentsLocked, setCommentsLocked] = useState(false);
  const [notifyUsers, setNotifyUsers] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    return () => {
      if (imagePreviewRef.current) URL.revokeObjectURL(imagePreviewRef.current);
    };
  }, []);

  function clearImagePreview() {
    if (imagePreviewRef.current) URL.revokeObjectURL(imagePreviewRef.current);
    imagePreviewRef.current = null;
    setImagePreview(null);
  }

  function chooseImage(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] || null;
    clearImagePreview();
    setImage(selected);
    if (selected) {
      const preview = URL.createObjectURL(selected);
      imagePreviewRef.current = preview;
      setImagePreview(preview);
    }
    event.target.value = "";
  }

  function resetComposer() {
    setType("ANNOUNCEMENT");
    setTitle("");
    setContent("");
    setScriptureReference("");
    setShowScripture(false);
    setPollOptions(["", ""]);
    setPollEndsAt("");
    clearImagePreview();
    setImage(null);
    setIsPinned(false);
    setCommentsLocked(false);
    setNotifyUsers(false);
  }

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const media = image ? [await uploadObject(image, "COMMUNITY_MEDIA")] : [];
      const response = await fetch("/api/admin/community/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          title,
          content,
          scriptureReference: showScripture && scriptureReference.trim() ? scriptureReference.trim() : undefined,
          isPinned,
          commentsLocked,
          notifyUsers,
          media,
          pollOptions: type === "POLL" ? pollOptions.map((option) => option.trim()).filter(Boolean) : undefined,
          pollEndsAt: type === "POLL" && pollEndsAt ? new Date(pollEndsAt).toISOString() : null,
        }),
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.message || "Could not publish the official post.");
      resetComposer();
      setMessage("Community post published.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not publish.");
    } finally {
      setBusy(false);
    }
  }

  async function control(id: string, body: unknown) {
    setBusy(true);
    setMessage("");
    try {
      await jsonRequest(`/api/admin/community/posts/${id}`, "PATCH", body);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update the post.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleCategory(id: string, isActive: boolean) {
    setBusy(true);
    try {
      await jsonRequest(`/api/admin/community/categories/${id}`, "PATCH", { isActive });
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update the category.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-7">
      <section className="card p-6">
        <div className="flex items-start gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-brandSoft text-brand">
            <Megaphone size={21} />
          </span>
          <div>
            <p className="eyebrow">Official Community publishing</p>
            <h2 className="mt-2 text-2xl font-semibold">Publish as Lumina Admin</h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              Compose an official post and preview how it will appear before publishing.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[1.15fr_.85fr]">
          <form onSubmit={publish} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className="label">Post type</span>
                <select className="field" value={type} onChange={(event) => setType(event.target.value)}>
                  <option value="ANNOUNCEMENT">Announcement</option>
                  <option value="NOTICE">Notice</option>
                  <option value="INSIGHT">Interesting insight</option>
                  <option value="POLL">Poll</option>
                </select>
              </label>
              <label>
                <span className="label">Title</span>
                <input
                  className="field"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  minLength={3}
                  maxLength={140}
                  required
                  placeholder="A clear, useful headline"
                />
              </label>
            </div>

            <label>
              <span className="label">Message</span>
              <textarea
                className="field min-h-32"
                value={content}
                onChange={(event) => setContent(event.target.value)}
                minLength={2}
                maxLength={3000}
                required
                placeholder="Write the official Community post…"
              />
            </label>

            <div>
              <span className="label">Add to post</span>
              <div className="flex flex-wrap gap-2">
                <label className="btn-quiet cursor-pointer border border-line">
                  <ImagePlus size={17} /> Image
                  <input
                    className="sr-only"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={chooseImage}
                  />
                </label>
                <button
                  type="button"
                  className={`btn-quiet border border-line ${showScripture ? "!bg-brandSoft !text-brand" : ""}`}
                  onClick={() => setShowScripture((value) => !value)}
                >
                  <BookOpen size={17} /> Scripture
                </button>
                <button
                  type="button"
                  className={`btn-quiet border border-line ${type === "POLL" ? "!bg-brandSoft !text-brand" : ""}`}
                  onClick={() => setType(type === "POLL" ? "ANNOUNCEMENT" : "POLL")}
                >
                  <BarChart3 size={17} /> Poll
                </button>
              </div>
            </div>

            {imagePreview ? (
              <div className="relative overflow-hidden rounded-2xl border border-line bg-paper">
                <Image
                  src={imagePreview}
                  alt="Selected post image preview"
                  width={1000}
                  height={600}
                  unoptimized
                  className="max-h-72 w-full object-cover"
                />
                <button
                  type="button"
                  aria-label="Remove image"
                  className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-navigation text-white shadow"
                  onClick={() => setImage(null)}
                >
                  <X size={17} />
                </button>
              </div>
            ) : null}

            {showScripture ? (
              <label>
                <span className="label">Scripture reference</span>
                <input
                  className="field"
                  value={scriptureReference}
                  onChange={(event) => setScriptureReference(event.target.value)}
                  maxLength={80}
                  placeholder="Romans 12:10"
                />
              </label>
            ) : null}

            {type === "POLL" ? (
              <div className="space-y-3 rounded-2xl border border-line bg-paper p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="label !mb-0">Poll choices</span>
                  {pollOptions.length < 6 ? (
                    <button
                      type="button"
                      className="text-xs font-semibold text-brand"
                      onClick={() => setPollOptions((items) => [...items, ""])}
                    >
                      + Add choice
                    </button>
                  ) : null}
                </div>
                {pollOptions.map((option, index) => (
                  <div key={index} className="flex gap-2">
                    <input
                      className="field"
                      value={option}
                      onChange={(event) =>
                        setPollOptions((items) =>
                          items.map((item, itemIndex) => (itemIndex === index ? event.target.value : item)),
                        )
                      }
                      maxLength={120}
                      required={index < 2}
                      placeholder={`Choice ${index + 1}`}
                    />
                    {pollOptions.length > 2 ? (
                      <button
                        type="button"
                        aria-label={`Remove choice ${index + 1}`}
                        className="btn-quiet border border-line"
                        onClick={() => setPollOptions((items) => items.filter((_, itemIndex) => itemIndex !== index))}
                      >
                        <X size={16} />
                      </button>
                    ) : null}
                  </div>
                ))}
                <label>
                  <span className="label">
                    Poll closes <span className="font-normal text-muted">(optional)</span>
                  </span>
                  <input
                    type="datetime-local"
                    className="field"
                    value={pollEndsAt}
                    onChange={(event) => setPollEndsAt(event.target.value)}
                  />
                </label>
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="flex items-center gap-3 rounded-xl border border-line bg-paper p-4 text-sm font-semibold">
                <input
                  checked={isPinned}
                  onChange={(event) => setIsPinned(event.target.checked)}
                  type="checkbox"
                  className="size-4 accent-[var(--brand)]"
                />
                <Pin size={16} />
                Pin in feed
              </label>
              <label className="flex items-center gap-3 rounded-xl border border-line bg-paper p-4 text-sm font-semibold">
                <input
                  checked={commentsLocked}
                  onChange={(event) => setCommentsLocked(event.target.checked)}
                  type="checkbox"
                  className="size-4 accent-[var(--brand)]"
                />
                <Lock size={16} />
                Close comments
              </label>
              <label className="flex items-center gap-3 rounded-xl border border-line bg-paper p-4 text-sm font-semibold">
                <input
                  checked={notifyUsers}
                  onChange={(event) => setNotifyUsers(event.target.checked)}
                  type="checkbox"
                  className="size-4 accent-[var(--brand)]"
                />
                <BellRing size={16} />
                Notify users
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button className="btn-primary" disabled={busy}>
                {busy ? <LoaderCircle className="animate-spin" size={17} /> : <CheckCircle2 size={17} />}Publish to
                Community
              </button>
              {message ? (
                <p className="text-sm text-muted" role="status">
                  {message}
                </p>
              ) : null}
            </div>
          </form>

          <OfficialPostPreview
            type={type}
            title={title}
            content={content}
            showScripture={showScripture}
            scriptureReference={scriptureReference}
            imagePreview={imagePreview}
            pollOptions={pollOptions}
          />
        </div>
      </section>

      <ManagedPostList posts={posts} busy={busy} onControl={(id, body) => void control(id, body)} />

      <CategoryControls
        categories={categories}
        busy={busy}
        onToggle={(id, isActive) => void toggleCategory(id, isActive)}
      />
    </div>
  );
}
