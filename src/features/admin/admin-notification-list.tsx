"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, ShieldCheck } from "lucide-react";

type Notice = {
  id: string;
  title: string;
  message: string;
  href: string | null;
  readAt: string | null;
  createdAt: string;
  type: string;
};

export function AdminNotificationList({ notices }: { notices: Notice[] }) {
  const router = useRouter();
  const unread = notices.filter((notice) => !notice.readAt).length;

  async function markAll() {
    await fetch("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    });
    router.refresh();
  }

  async function open(item: Notice) {
    if (!item.readAt) {
      await fetch("/api/notifications/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [item.id] }),
      });
    }
  }

  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-line bg-paper px-5 py-4">
        <p className="text-sm font-semibold">{unread} unread</p>
        {notices.length ? (
          <button className="btn-quiet" onClick={markAll}>
            <CheckCheck size={17} />
            Mark all read
          </button>
        ) : null}
      </div>

      {notices.length ? (
        <div className="divide-y divide-line">
          {notices.map((item) => (
            <Link
              key={item.id}
              href={item.href || "/admin/notifications"}
              onClick={() => void open(item)}
              className={`flex gap-4 px-5 py-5 transition hover:bg-parchment ${item.readAt ? "" : "bg-paper"}`}
            >
              <span
                className={`mt-1 grid size-10 shrink-0 place-items-center rounded-xl ${item.readAt ? "bg-parchment text-muted" : "bg-brandSoft text-brand"}`}
              >
                <ShieldCheck size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-4">
                  <h2 className="font-semibold">{item.title}</h2>
                  <span className="whitespace-nowrap text-xs text-muted">
                    {new Date(item.createdAt).toLocaleDateString("en", { month: "short", day: "numeric" })}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-6 text-muted">{item.message}</p>
                {!item.readAt ? <p className="mt-2 text-xs font-semibold text-brand">New · Open request</p> : null}
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="p-10 text-center">
          <Bell className="mx-auto text-brand" />
          <h2 className="mt-4 text-2xl font-semibold">No admin notifications yet</h2>
          <p className="mt-2 text-sm text-muted">New contributor access requests will appear here.</p>
        </div>
      )}
    </section>
  );
}
