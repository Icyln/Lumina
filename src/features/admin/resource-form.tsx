"use client";

import {
  Archive,
  ExternalLink,
  Eye,
  ImageIcon,
  ImagePlus,
  LoaderCircle,
  Save,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { uploadObject } from "@/lib/client-upload";
import {
  normalizeResourceThumbnailUrl,
  resourceSourceLabel,
  resourceTypeLabel,
} from "@/lib/resources";

type FormResource = {
  id: string;
  title: string;
  creator: string;
  type: string;
  source: string;
  description: string;
  topic: string;
  difficulty: string;
  externalUrl: string;
  sourcePageUrl: string | null;
  thumbnailUrl: string | null;
  seriesTitle: string | null;
  sequenceNumber: number | null;
  durationMinutes: number | null;
  readingMinutes: number | null;
  pageCount: number | null;
  featured: boolean;
  sortOrder: number;
  status: string;
  copyrightStatus: string;
  copyrightNote: string | null;
  hasCover: boolean;
};

const types = ["VIDEO", "PODCAST", "ARTICLE", "BOOK"];

export function ResourceForm({ resource }: { resource?: FormResource }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [previewOpen, setPreviewOpen] = useState(true);
  const [coverPreview, setCoverPreview] = useState("");
  const [values, setValues] = useState({
    title: resource?.title || "",
    creator: resource?.creator || "",
    type: resource?.type || "VIDEO",
    source: resource?.source || "BIBLEPROJECT",
    description: resource?.description || "",
    topic: resource?.topic || "",
    difficulty: resource?.difficulty || "BEGINNER",
    externalUrl: resource?.externalUrl || "",
    sourcePageUrl: resource?.sourcePageUrl || "",
    thumbnailUrl: resource?.thumbnailUrl || "",
    seriesTitle: resource?.seriesTitle || "",
    sequenceNumber: resource?.sequenceNumber ?? "",
    durationMinutes: resource?.durationMinutes ?? "",
    readingMinutes: resource?.readingMinutes ?? "",
    pageCount: resource?.pageCount ?? "",
    featured: resource?.featured || false,
    sortOrder: resource?.sortOrder || 0,
    status: resource?.status || "DRAFT",
    copyrightStatus: resource?.copyrightStatus || "EXTERNAL_LINK_ONLY",
    copyrightNote: resource?.copyrightNote || "",
    removeCover: false,
  });

  const set = (key: keyof typeof values, value: string | number | boolean) =>
    setValues((current) => ({ ...current, [key]: value }));

  const previewCover = useMemo(
    () =>
      coverPreview ||
      normalizeResourceThumbnailUrl(values.thumbnailUrl) ||
      (resource?.hasCover && !values.removeCover
        ? `/api/discover/resources/${resource.id}/cover`
        : ""),
    [coverPreview, resource, values.removeCover, values.thumbnailUrl],
  );

  function changeType(type: string) {
    setValues((current) => ({
      ...current,
      type,
      source: type === "BOOK" ? "GLORY_TO_GOD" : "BIBLEPROJECT",
      creator:
        current.creator ||
        (type === "BOOK" ? "Rev. Dr. Randy C. Brodhagen" : "BibleProject Team"),
    }));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy("save");
    setMessage("");

    try {
      const form = new FormData(event.currentTarget);
      form.set("featured", String(values.featured));
      form.set("removeCover", String(values.removeCover));

      const cover = form.get("cover");
      if (cover instanceof File && cover.size > 0) {
        const uploaded = await uploadObject(cover, "RESOURCE_COVER");
        form.set("coverStorageName", uploaded.storageName);
        form.set("coverContentType", uploaded.contentType);
        form.set("coverByteSize", String(uploaded.byteSize));
      }
      form.delete("cover");

      const response = await fetch(
        resource ? `/api/admin/resources/${resource.id}` : "/api/admin/resources",
        {
          method: resource ? "PATCH" : "POST",
          body: form,
        },
      );
      const json = await response.json().catch(() => ({}));

      if (!response.ok) {
        setMessage(json.message || "The resource could not be saved.");
        return;
      }

      setMessage(resource ? "Resource updated." : "Draft created.");
      if (!resource) router.push(`/admin/resources/${json.id}`);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The resource could not be saved.");
    } finally {
      setBusy("");
    }
  }

  async function remove() {
    if (
      !resource ||
      !window.confirm("Permanently delete this resource and remove it from every saved list?")
    ) {
      return;
    }

    setBusy("delete");
    const response = await fetch(`/api/admin/resources/${resource.id}`, { method: "DELETE" });

    if (response.ok) {
      router.push("/admin/resources");
      return;
    }

    setBusy("");
    setMessage("The resource could not be deleted.");
  }

  return (
    <div className={previewOpen ? "grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]" : "block"}>
      <form className="card p-6 sm:p-8" onSubmit={submit}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow">Resource details</p>
            <h2 className="mt-2 text-2xl font-semibold">
              {resource ? "Edit content" : "Create content"}
            </h2>
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setPreviewOpen((value) => !value)}
          >
            <Eye size={17} />
            {previewOpen ? "Hide preview" : "Show preview"}
          </button>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <label className="sm:col-span-2">
            <span className="label">Title</span>
            <input
              className="field"
              name="title"
              value={values.title}
              onChange={(event) => set("title", event.target.value)}
              required
              maxLength={140}
            />
          </label>

          <label>
            <span className="label">Content type</span>
            <select
              className="field"
              name="type"
              value={values.type}
              onChange={(event) => changeType(event.target.value)}
            >
              {types.map((type) => (
                <option key={type} value={type}>
                  {resourceTypeLabel(type)}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span className="label">Approved source</span>
            <select
              className="field"
              name="source"
              value={values.source}
              onChange={(event) => set("source", event.target.value)}
            >
              <option value="BIBLEPROJECT">BibleProject</option>
              <option value="GLORY_TO_GOD">Glory to God Ministries</option>
            </select>
          </label>

          <label>
            <span className="label">Creator / author</span>
            <input
              className="field"
              name="creator"
              value={values.creator}
              onChange={(event) => set("creator", event.target.value)}
              required
            />
          </label>

          <label>
            <span className="label">Topic</span>
            <input
              className="field"
              name="topic"
              value={values.topic}
              onChange={(event) => set("topic", event.target.value)}
              placeholder="Bible reading, Prayer, Gospels…"
              required
            />
          </label>

          <label>
            <span className="label">Difficulty</span>
            <select
              className="field"
              name="difficulty"
              value={values.difficulty}
              onChange={(event) => set("difficulty", event.target.value)}
            >
              {["ALL_LEVELS", "BEGINNER", "INTERMEDIATE", "ADVANCED"].map((item) => (
                <option key={item} value={item}>
                  {resourceTypeLabel(item)}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span className="label">Series / learning path</span>
            <input
              className="field"
              name="seriesTitle"
              value={values.seriesTitle}
              onChange={(event) => set("seriesTitle", event.target.value)}
              placeholder="How to Read the Bible"
            />
          </label>

          <label>
            <span className="label">Order in series</span>
            <input
              className="field"
              name="sequenceNumber"
              type="number"
              min="1"
              max="999"
              value={values.sequenceNumber}
              onChange={(event) => set("sequenceNumber", event.target.value)}
            />
          </label>

          <label className="sm:col-span-2">
            <span className="label">Description</span>
            <textarea
              className="field min-h-36 resize-y"
              name="description"
              value={values.description}
              onChange={(event) => set("description", event.target.value)}
              required
              maxLength={2000}
            />
          </label>

          <label className="sm:col-span-2">
            <span className="label">Official resource URL</span>
            <input
              className="field"
              name="externalUrl"
              type="url"
              value={values.externalUrl}
              onChange={(event) => set("externalUrl", event.target.value)}
              placeholder={
                values.type === "BOOK"
                  ? "https://glorytogod.org/?gtg_download=…"
                  : "https://bibleproject.com/videos/…"
              }
              required
            />
            <span className="mt-2 block text-xs text-muted">
              {values.type === "BOOK"
                ? "Use the official Glory to God PDF download handler. Lumina stores the link, not the PDF."
                : "Videos, podcasts, and articles must link to their official BibleProject page."}
            </span>
          </label>

          <label className="sm:col-span-2">
            <span className="label">Publisher collection URL</span>
            <input
              className="field"
              name="sourcePageUrl"
              type="url"
              value={values.sourcePageUrl}
              onChange={(event) => set("sourcePageUrl", event.target.value)}
              placeholder={
                values.type === "BOOK"
                  ? "https://glorytogod.org/books/"
                  : "https://bibleproject.com/…"
              }
            />
          </label>

          <label className="sm:col-span-2">
            <span className="label">Official thumbnail URL</span>
            <input
              className="field"
              name="thumbnailUrl"
              type="url"
              value={values.thumbnailUrl}
              onChange={(event) => set("thumbnailUrl", event.target.value)}
              placeholder={
                values.type === "BOOK"
                  ? "https://glorytogod.org/…/cover.jpg"
                  : "https://ik.imagekit.io/…"
              }
            />
            <span className="mt-2 block text-xs text-muted">
              Use publisher-hosted imagery. Lumina displays it remotely and falls back safely if it
              becomes unavailable.
            </span>
          </label>

          <label>
            <span className="label">Duration (minutes)</span>
            <input
              className="field"
              name="durationMinutes"
              type="number"
              min="1"
              value={values.durationMinutes}
              onChange={(event) => set("durationMinutes", event.target.value)}
            />
          </label>

          <label>
            <span className="label">Reading time (minutes)</span>
            <input
              className="field"
              name="readingMinutes"
              type="number"
              min="1"
              value={values.readingMinutes}
              onChange={(event) => set("readingMinutes", event.target.value)}
            />
          </label>

          <label>
            <span className="label">Page count</span>
            <input
              className="field"
              name="pageCount"
              type="number"
              min="1"
              value={values.pageCount}
              onChange={(event) => set("pageCount", event.target.value)}
            />
          </label>

          <label>
            <span className="label">Display order</span>
            <input
              className="field"
              name="sortOrder"
              type="number"
              min="0"
              max="9999"
              value={values.sortOrder}
              onChange={(event) => set("sortOrder", Number(event.target.value))}
            />
          </label>

          <label>
            <span className="label">Copyright status</span>
            <select
              className="field"
              name="copyrightStatus"
              value={values.copyrightStatus}
              onChange={(event) => set("copyrightStatus", event.target.value)}
            >
              <option value="EXTERNAL_LINK_ONLY">External link only</option>
              <option value="PUBLIC_DOMAIN">Public domain</option>
              <option value="OWNED_OR_LICENSED">Owned or licensed</option>
            </select>
          </label>

          <label>
            <span className="label">Publishing status</span>
            <select
              className="field"
              name="status"
              value={values.status}
              onChange={(event) => set("status", event.target.value)}
            >
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </label>

          <label className="sm:col-span-2">
            <span className="label">Copyright / source note</span>
            <input
              className="field"
              name="copyrightNote"
              value={values.copyrightNote}
              onChange={(event) => set("copyrightNote", event.target.value)}
              placeholder="Attribution and external-link notice"
            />
          </label>

          <label className="flex items-end">
            <span className="flex min-h-12 w-full items-center justify-between rounded-xl border border-line px-4 text-sm font-semibold">
              Feature this resource
              <input
                type="checkbox"
                checked={values.featured}
                onChange={(event) => set("featured", event.target.checked)}
                className="size-4 accent-[var(--brand)]"
              />
            </span>
          </label>

          <div className="rounded-xl border border-dashed border-line p-5">
            <label htmlFor="resource-cover-file" className="block cursor-pointer">
              <span className="flex items-center gap-2 font-semibold">
                <ImagePlus size={18} />
                Customized Cover
              </span>
              
            </label>
            <input
              id="resource-cover-file"
              name="cover"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="mt-4 block w-full text-sm"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                if (coverPreview) URL.revokeObjectURL(coverPreview);
                setCoverPreview(URL.createObjectURL(file));
                set("removeCover", false);
              }}
            />
            {resource?.hasCover ? (
              <label className="mt-4 flex items-center gap-2 text-sm text-danger">
                <input
                  type="checkbox"
                  checked={values.removeCover}
                  onChange={(event) => {
                    set("removeCover", event.target.checked);
                    if (event.target.checked) setCoverPreview("");
                  }}
                />
                <span>Remove uploaded fallback</span>
              </label>
            ) : null}
          </div>
        </div>

        {message ? (
          <div
            className="mt-5 rounded-xl border border-line bg-parchment px-4 py-3 text-sm"
            role="status"
          >
            {message}
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-3">
          <button className="btn-primary" disabled={Boolean(busy)}>
            {busy === "save" ? (
              <LoaderCircle className="animate-spin" size={17} />
            ) : (
              <Save size={17} />
            )}
            Save resource
          </button>
          {resource ? (
            <button
              type="button"
              className="btn-secondary text-danger"
              disabled={Boolean(busy)}
              onClick={() => void remove()}
            >
              {busy === "delete" ? (
                <LoaderCircle className="animate-spin" size={17} />
              ) : (
                <Trash2 size={17} />
              )}
              Delete permanently
            </button>
          ) : null}
          {values.status === "ARCHIVED" ? (
            <span className="chip">
              <Archive size={14} />
              Archived
            </span>
          ) : null}
        </div>
      </form>

      {previewOpen ? (
        <aside className="card h-fit overflow-hidden xl:sticky xl:top-24">
          <div
            className={`relative grid place-items-center overflow-hidden bg-brandSoft ${
              values.type === "BOOK" ? "h-72" : "aspect-video"
            }`}
          >
            {previewCover ? (
              // Local object URLs cannot be optimized by next/image.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewCover}
                alt="Thumbnail preview"
                className={`absolute inset-0 h-full w-full ${
                  values.type === "BOOK" ? "object-contain p-4" : "object-cover"
                }`}
              />
            ) : (
              <ImageIcon className="text-brand" size={38} />
            )}
            <span className="absolute left-4 top-4 rounded-full bg-paper px-3 py-1.5 text-xs font-bold shadow-card">
              Preview
            </span>
          </div>
          <div className="p-6">
            <div className="flex flex-wrap gap-2">
              <span className="chip">{resourceTypeLabel(values.type)}</span>
              <span className="chip">{values.topic || "Topic"}</span>
            </div>
            {values.seriesTitle ? (
              <p className="mt-4 text-xs font-bold uppercase tracking-[0.13em] text-subtle">
                {values.seriesTitle}
                {values.sequenceNumber ? ` · Part ${values.sequenceNumber}` : ""}
              </p>
            ) : null}
            <h2 className="mt-3 text-2xl font-bold">{values.title || "Resource title"}</h2>
            <p className="mt-2 text-sm font-semibold text-brand">{values.creator || "Creator"}</p>
            <p className="mt-4 text-sm leading-6 text-muted">
              {values.description || "The resource description will appear here before you publish."}
            </p>
            <span className="btn-primary mt-5">
              <ExternalLink size={17} />
              Open official source
            </span>
            <p className="mt-5 text-xs text-muted">
              {resourceSourceLabel(values.source)} · {resourceTypeLabel(values.status)}
            </p>
          </div>
        </aside>
      ) : null}
    </div>
  );
}
