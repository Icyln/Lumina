"use client";

import { CheckCircle2, FilePlus2, LoaderCircle, Send, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { uploadObject } from "@/lib/client-upload";

type Status = "NOT_REQUESTED" | "PENDING" | "APPROVED" | "REJECTED";
type Submission = { id: string; title: string; type: string; status: string; updatedAt: string };

export function ContributorPanel({ status, submissions = [] }: { status: Status; submissions?: Submission[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function requestAccess() {
    setBusy(true);
    setMessage("");
    const response = await fetch("/api/contributor/request", { method: "POST" });
    const json = await response.json().catch(() => ({}));
    setBusy(false);
    setMessage(response.ok ? "Request sent to a Lumina Admin." : json.message || "Could not send the request.");
    if (response.ok) router.refresh();
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const form = new FormData(event.currentTarget);
      const cover = form.get("cover");
      if (cover instanceof File && cover.size > 0) {
        const uploaded = await uploadObject(cover, "RESOURCE_COVER");
        form.set("coverStorageName", uploaded.storageName);
        form.set("coverContentType", uploaded.contentType);
        form.set("coverByteSize", String(uploaded.byteSize));
      }
      form.delete("cover");
      const response = await fetch("/api/contributor/resources", { method: "POST", body: form });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMessage(json.message || "Could not submit this resource.");
        return;
      }
      event.currentTarget.reset();
      setMessage("Resource submitted as a draft for Admin review.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not submit this resource.");
    } finally {
      setBusy(false);
    }
  }

  if (status !== "APPROVED") {
    return (
      <div className="space-y-5">
        <section className="card p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="grid size-11 place-items-center rounded-xl bg-brandSoft text-brand">
              <ShieldCheck size={21} />
            </span>
            <div>
              <p className="eyebrow">Discover contributor</p>
              <h1 className="mt-2 text-2xl font-semibold">Support Lumina&apos;s Discover library</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
                A Lumina Admin reviews every submission before it can be published.
              </p>
            </div>
          </div>
          <div className="mt-6 rounded-xl border border-line bg-paper p-5">
            <p className="text-sm font-semibold">Permission status</p>
            <p className="mt-1 text-sm text-muted">
              {status === "PENDING"
                ? "Waiting for Admin review."
                : status === "REJECTED"
                  ? "Your previous request was not approved. You may request access again."
                  : "You have not requested contributor access yet."}
            </p>
            {status !== "PENDING" ? (
              <button className="btn-primary mt-4" disabled={busy} onClick={() => void requestAccess()}>
                {busy ? <LoaderCircle className="animate-spin" size={17} /> : <Send size={17} />}Request contributor
                access
              </button>
            ) : null}
            {message ? (
              <p className="mt-3 text-sm text-muted" role="status">
                {message}
              </p>
            ) : null}
          </div>
        </section>
        {submissions.length ? <SubmissionList submissions={submissions} /> : null}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="rounded-xl2 border border-brand bg-brandSoft p-5">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="text-brand" size={21} />
          <div>
            <p className="font-semibold">Contributor access approved</p>
            <p className="mt-1 text-sm text-muted">
              You can submit Discover resources. They always enter the Admin queue as drafts.
            </p>
          </div>
        </div>
      </section>
      <form onSubmit={submit} className="card p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-parchment text-brand">
            <FilePlus2 size={21} />
          </span>
          <div>
            <p className="eyebrow">New Discover submission</p>
            <h2 className="mt-2 text-2xl font-semibold">Suggest a trusted resource</h2>
            <p className="mt-2 text-sm text-muted">
              Current Discover source rules still apply: BibleProject for videos, podcasts and articles; Glory to God
              Ministries for PDF books.
            </p>
          </div>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label>
            <span className="label">Type</span>
            <select name="type" className="field" defaultValue="VIDEO">
              <option value="VIDEO">Video</option>
              <option value="PODCAST">Podcast</option>
              <option value="ARTICLE">Article</option>
              <option value="BOOK">Book</option>
            </select>
          </label>
          <label>
            <span className="label">Source</span>
            <select name="source" className="field" defaultValue="BIBLEPROJECT">
              <option value="BIBLEPROJECT">BibleProject</option>
              <option value="GLORY_TO_GOD">Glory to God Ministries</option>
            </select>
          </label>
          <label className="sm:col-span-2">
            <span className="label">Title</span>
            <input name="title" className="field" minLength={3} maxLength={140} required />
          </label>
          <label>
            <span className="label">Creator / author</span>
            <input name="creator" className="field" minLength={2} maxLength={120} required />
          </label>
          <label>
            <span className="label">Topic</span>
            <input
              name="topic"
              className="field"
              minLength={2}
              maxLength={60}
              required
              placeholder="Prayer, Gospels, Bible reading…"
            />
          </label>
          <label>
            <span className="label">Level</span>
            <select name="difficulty" className="field" defaultValue="ALL_LEVELS">
              <option value="ALL_LEVELS">All levels</option>
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </select>
          </label>
          <label>
            <span className="label">Copyright status</span>
            <select name="copyrightStatus" className="field" defaultValue="EXTERNAL_LINK_ONLY">
              <option value="EXTERNAL_LINK_ONLY">External link only</option>
              <option value="PUBLIC_DOMAIN">Public domain</option>
              <option value="OWNED_OR_LICENSED">Owned or licensed</option>
            </select>
          </label>
          <label className="sm:col-span-2">
            <span className="label">Description</span>
            <textarea name="description" className="field min-h-28" minLength={20} maxLength={2000} required />
          </label>
          <label className="sm:col-span-2">
            <span className="label">Official resource URL</span>
            <input name="externalUrl" type="url" className="field" required />
          </label>
          <label className="sm:col-span-2">
            <span className="label">
              Official source page <span className="font-normal text-muted">(optional)</span>
            </span>
            <input name="sourcePageUrl" type="url" className="field" />
          </label>
          <label className="sm:col-span-2">
            <span className="label">
              Official thumbnail URL <span className="font-normal text-muted">(optional)</span>
            </span>
            <input name="thumbnailUrl" type="url" className="field" />
          </label>
          <label className="sm:col-span-2">
            <span className="label">
              Cover image <span className="font-normal text-muted">(optional, JPG/PNG/WebP up to 2 MB)</span>
            </span>
            <input name="cover" type="file" accept="image/jpeg,image/png,image/webp" className="field" />
          </label>
          <label className="sm:col-span-2">
            <span className="label">
              Copyright / source note <span className="font-normal text-muted">(optional)</span>
            </span>
            <input name="copyrightNote" className="field" maxLength={500} />
          </label>
          <input type="hidden" name="status" value="DRAFT" />
          <input type="hidden" name="featured" value="false" />
          <input type="hidden" name="sortOrder" value="999" />
          <input type="hidden" name="removeCover" value="false" />
        </div>
        <div className="mt-6 flex items-center gap-3">
          <button className="btn-primary" disabled={busy}>
            {busy ? <LoaderCircle className="animate-spin" size={17} /> : <Send size={17} />}Submit for review
          </button>
          {message ? (
            <p className="text-sm text-muted" role="status">
              {message}
            </p>
          ) : null}
        </div>
      </form>
      {submissions.length ? <SubmissionList submissions={submissions} /> : null}
    </div>
  );
}

function SubmissionList({ submissions }: { submissions: Submission[] }) {
  return (
    <section className="card p-6">
      <p className="eyebrow">Your submissions</p>
      <h2 className="mt-2 text-xl font-semibold">Discover review status</h2>
      <div className="mt-4 divide-y divide-line">
        {submissions.map((item) => (
          <div
            key={item.id}
            className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="font-semibold">{item.title}</p>
              <p className="mt-1 text-xs text-muted">
                {item.type.replaceAll("_", " ")} · Updated {new Date(item.updatedAt).toLocaleDateString()}
              </p>
            </div>
            <span
              className={`chip ${item.status === "PUBLISHED" ? "!bg-brandSoft !text-brand" : item.status === "ARCHIVED" ? "!bg-claySoft !text-clay" : "!bg-goldSoft !text-ink"}`}
            >
              {item.status === "DRAFT" ? "Awaiting Admin review" : item.status.toLowerCase()}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
