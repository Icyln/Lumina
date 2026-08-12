"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, LoaderCircle, ShieldAlert } from "lucide-react";
type Author = { id: string; name: string; email: string; communityStatus: string };
type Report = {
  id: string;
  reason: string;
  details: string | null;
  automated: boolean;
  status: string;
  createdAt: string;
  reporter: { name: string; email: string };
  post: { id: string; content: string; media: { id: string; kind: string }[]; author: Author } | null;
  comment: { id: string; content: string; postId: string; author: Author } | null;
  message: { id: string; content: string; conversationId: string; sender: Author } | null;
};
type Appeal = {
  id: string;
  message: string;
  status: string;
  createdAt: string;
  user: Author;
  action: { action: string; reason: string; createdAt: string } | null;
};
async function patch(url: string, body: unknown) {
  const response = await fetch(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(json.message || "The decision could not be saved.");
}
function ReportedMedia({ report }: { report: Report }) {
  if (!report.post?.media.length) return null;
  return (
    <div
      className={`mb-3 grid overflow-hidden rounded-xl border border-line bg-parchment ${report.post.media.length > 1 ? "grid-cols-2 gap-px" : "grid-cols-1"}`}
    >
      {report.post.media.map((item) =>
        item.kind === "VIDEO" ? (
          <video
            key={item.id}
            src={`/api/admin/community/media/${item.id}`}
            controls
            preload="metadata"
            className="max-h-80 w-full bg-black object-contain"
          />
        ) : (
          <img
            key={item.id}
            src={`/api/admin/community/media/${item.id}`}
            alt="Reported post media"
            className="max-h-80 h-full w-full object-cover"
          />
        ),
      )}
    </div>
  );
}
function ReportDecision({ report }: { report: Report }) {
  const router = useRouter();
  const [action, setAction] = useState("HIDE_CONTENT");
  const [status, setStatus] = useState("RESOLVED");
  const [reason, setReason] = useState("");
  const [durationDays, setDurationDays] = useState(7);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const content = report.post || report.comment || report.message;
  const author = report.post?.author || report.comment?.author || report.message?.sender;
  const kind = report.post ? "Post" : report.comment ? "Comment" : "Private message";
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      await patch(`/api/admin/community/reports/${report.id}`, { action, status, reason, durationDays });
      setMessage("Moderation decision saved.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save the decision.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap gap-2">
            <span className="chip !bg-claySoft !text-clay">{report.reason.replaceAll("_", " ")}</span>
            <span className="chip">{report.status}</span>
            <span className="chip">{kind}</span>
            {report.automated ? <span className="chip !bg-goldSoft !text-ink">Automated review</span> : null}
          </div>
          <p className="mt-3 text-xs text-muted">
            {report.automated
              ? "Created by Lumina safety checks"
              : `Reported by ${report.reporter.name} (${report.reporter.email})`}{" "}
            · {new Date(report.createdAt).toLocaleString()}
          </p>
        </div>
        <ShieldAlert className="text-clay" size={22} />
      </div>
      <blockquote className="mt-4 rounded-xl border-l-4 border-clay bg-parchment p-4 text-sm leading-6">
        {content?.content || "Content unavailable"}
      </blockquote>
      {kind === "Private message" ? (
        <p className="mt-2 text-xs text-clay">
          Only the specifically reported message is shown. The rest of the private conversation remains inaccessible.
        </p>
      ) : null}
      <div className="mt-3 grid gap-1 text-xs text-muted">
        <span>
          Author: {author?.name} · {author?.email}
        </span>
        <span>Community status: {author?.communityStatus}</span>
        {report.details ? <span>Report details: {report.details}</span> : null}
      </div>
      <form onSubmit={submit} className="mt-5 grid gap-3 md:grid-cols-2">
        <label>
          <span className="label">Decision</span>
          <select className="field" value={action} onChange={(event) => setAction(event.target.value)}>
            <option value="NONE">Update report only</option>
            <option value="HIDE_CONTENT">Hide content</option>
            <option value="REMOVE_CONTENT">Remove content</option>
            <option value="RESTORE_CONTENT">Restore content</option>
            <option value="WARN_USER">Warn user</option>
            <option value="SUSPEND_USER">Suspend user</option>
            <option value="BAN_USER">Ban community access</option>
            <option value="RESTORE_USER">Restore community access</option>
          </select>
        </label>
        <label>
          <span className="label">Report state</span>
          <select className="field" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="REVIEWING">Reviewing</option>
            <option value="RESOLVED">Resolved</option>
            <option value="DISMISSED">Dismissed</option>
          </select>
        </label>
        {action === "SUSPEND_USER" ? (
          <label>
            <span className="label">Suspension days</span>
            <input
              className="field"
              type="number"
              min={1}
              max={365}
              value={durationDays}
              onChange={(event) => setDurationDays(Number(event.target.value))}
            />
          </label>
        ) : null}
        <label className={action === "SUSPEND_USER" ? "" : "md:col-span-2"}>
          <span className="label">Reason visible to the user</span>
          <textarea
            className="field min-h-24"
            minLength={5}
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="State the specific guideline and what happens next."
          />
        </label>
        <div className="flex items-center gap-3 md:col-span-2">
          <button className="btn-primary" disabled={busy || reason.trim().length < 5}>
            {busy ? <LoaderCircle className="animate-spin" size={17} /> : <CheckCircle2 size={17} />}Save decision
          </button>
          {message ? (
            <p className="text-sm text-muted" role="status">
              {message}
            </p>
          ) : null}
        </div>
      </form>
    </article>
  );
}
function AppealDecision({ appeal }: { appeal: Appeal }) {
  const router = useRouter();
  const [resolutionNote, setResolutionNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function decide(status: "APPROVED" | "DENIED") {
    setBusy(true);
    setMessage("");
    try {
      await patch(`/api/admin/community/appeals/${appeal.id}`, { status, resolutionNote });
      setMessage("Appeal decision saved.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not decide the appeal.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="card p-5">
      <div className="flex flex-wrap gap-2">
        <span className="chip !bg-goldSoft !text-ink">Appeal</span>
        <span className="chip">{appeal.user.communityStatus}</span>
      </div>
      <h3 className="mt-3 font-semibold">
        {appeal.user.name} · <span className="font-normal text-muted">{appeal.user.email}</span>
      </h3>
      <p className="mt-3 whitespace-pre-wrap rounded-xl bg-parchment p-4 text-sm leading-6">{appeal.message}</p>
      {appeal.action ? (
        <p className="mt-3 text-xs text-muted">
          Appeals {appeal.action.action.replaceAll("_", " ").toLowerCase()}: {appeal.action.reason}
        </p>
      ) : null}
      <label className="mt-4 block">
        <span className="label">Decision explanation</span>
        <textarea
          className="field min-h-24"
          minLength={5}
          maxLength={500}
          value={resolutionNote}
          onChange={(event) => setResolutionNote(event.target.value)}
          placeholder="Explain why the appeal is approved or denied."
        />
      </label>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          className="btn-primary"
          disabled={busy || resolutionNote.trim().length < 5}
          onClick={() => void decide("APPROVED")}
        >
          Approve and restore
        </button>
        <button
          className="btn-secondary"
          disabled={busy || resolutionNote.trim().length < 5}
          onClick={() => void decide("DENIED")}
        >
          Deny appeal
        </button>
        {message ? (
          <p className="text-sm text-muted" role="status">
            {message}
          </p>
        ) : null}
      </div>
    </article>
  );
}
export function CommunityModeration({ reports, appeals }: { reports: Report[]; appeals: Appeal[] }) {
  return (
    <div className="space-y-7">
      <section>
        <p className="eyebrow">Safety queue</p>
        <h2 className="mt-2 text-2xl font-semibold">Open reports</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Review context before acting. Reporter identities stay inside the admin area.
        </p>
        <div className="mt-5 space-y-4">
          {reports.length ? (
            reports.map((report) => (
              <div key={report.id}>
                <ReportedMedia report={report} />
                <ReportDecision report={report} />
              </div>
            ))
          ) : (
            <div className="paper-card p-8 text-center text-sm text-muted">No open community reports.</div>
          )}
        </div>
      </section>
      <section>
        <p className="eyebrow">Fair review</p>
        <h2 className="mt-2 text-2xl font-semibold">Open appeals</h2>
        <div className="mt-5 space-y-4">
          {appeals.length ? (
            appeals.map((appeal) => <AppealDecision key={appeal.id} appeal={appeal} />)
          ) : (
            <div className="paper-card p-8 text-center text-sm text-muted">No open appeals.</div>
          )}
        </div>
      </section>
    </div>
  );
}
