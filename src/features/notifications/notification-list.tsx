"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgeCheck, Bell, BookOpen, CheckCheck, MessagesSquare } from "lucide-react";

type Notice = {
  id: string;
  title: string;
  message: string;
  href: string | null;
  readAt: string | null;
  createdAt: string;
  type: string;
};

type Group = "Community" | "Reading" | "Official";

function groupFor(type: string): Group {
  if (type === "COMMUNITY_ANNOUNCEMENT") return "Official";
  if (type.startsWith("COMMUNITY_")) return "Community";
  return "Reading";
}

const groupMeta = {
  Community: {
    icon: MessagesSquare,
    description: "Replies, reactions, follows, reposts, messages, and moderation updates.",
  },
  Reading: { icon: BookOpen, description: "Reading reminders, plans, milestones, and Journey updates." },
  Official: { icon: BadgeCheck, description: "Announcements and notices published by Lumina Admin." },
} satisfies Record<Group, { icon: typeof Bell; description: string }>;

export function NotificationList({ notices }: { notices: Notice[] }) {
  const router = useRouter();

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

  const groups = (["Community", "Reading", "Official"] as Group[])
    .map((name) => ({ name, notices: notices.filter((notice) => groupFor(notice.type) === name) }))
    .filter((group) => group.notices.length > 0);

  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-line bg-paper px-5 py-4">
        <p className="text-sm font-semibold">{notices.filter((notice) => !notice.readAt).length} unread</p>
        <button className="btn-quiet" onClick={markAll}>
          <CheckCheck size={17} />
          Mark all read
        </button>
      </div>

      {groups.length ? (
        <div className="divide-y divide-line">
          {groups.map((group) => {
            const Icon = groupMeta[group.name].icon;
            return (
              <div key={group.name}>
                <div className="flex items-start gap-3 bg-parchment px-5 py-4">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-paper text-brand">
                    <Icon size={17} />
                  </span>
                  <div>
                    <h2 className="font-semibold">{group.name}</h2>
                    <p className="mt-0.5 text-xs leading-5 text-muted">{groupMeta[group.name].description}</p>
                  </div>
                </div>
                <div className="divide-y divide-line">
                  {group.notices.map((item) => (
                    <Link
                      key={item.id}
                      href={item.href || "/notifications"}
                      onClick={() => void open(item)}
                      className={`flex gap-4 px-5 py-5 transition hover:bg-parchment ${item.readAt ? "" : "bg-paper"}`}
                    >
                      <span
                        className={`mt-1 size-2.5 shrink-0 rounded-full ${item.readAt ? "bg-line" : "bg-brand"}`}
                        aria-label={item.readAt ? "Read" : "Unread"}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-4">
                          <h3 className="font-semibold">{item.title}</h3>
                          <span className="whitespace-nowrap text-xs text-muted">
                            {new Date(item.createdAt).toLocaleDateString("en", { month: "short", day: "numeric" })}
                          </span>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-muted">{item.message}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-10 text-center">
          <Bell className="mx-auto text-brand" />
          <h2 className="mt-4 font-scripture text-2xl font-semibold">No notifications yet</h2>
          <p className="mt-2 text-sm text-muted">
            Reading updates, Community activity, and official Lumina notices will appear here.
          </p>
        </div>
      )}
    </section>
  );
}
