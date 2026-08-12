import Link from "next/link";
import { MessageCircleMore, ShieldCheck } from "lucide-react";
import { UserAvatar } from "@/components/layout/user-avatar";
import { CommunityNav } from "@/features/community/community-nav";
import { requireUser } from "@/lib/auth";
import { blockedUserIds } from "@/lib/community";
import { prisma } from "@/lib/prisma";
export const metadata = { title: "Community messages" };
export default async function CommunityMessagesPage() {
  const user = await requireUser();
  const blocked = await blockedUserIds(user.id);
  const conversations = await prisma.communityConversation.findMany({
    where: { OR: [{ userOneId: user.id }, { userTwoId: user.id }] },
    include: {
      userOne: { select: { id: true, name: true, avatarUrl: true } },
      userTwo: { select: { id: true, name: true, avatarUrl: true } },
      messages: { where: { status: { not: "REMOVED" } }, orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { lastMessageAt: "desc" },
  });
  const visible = conversations.filter(
    (item) => !blocked.includes(item.userOneId === user.id ? item.userTwoId : item.userOneId),
  );
  const unreadMessages = await prisma.communityMessage.count({
    where: {
      senderId: { not: user.id },
      readAt: null,
      conversation: { OR: [{ userOneId: user.id }, { userTwoId: user.id }] },
    },
  });
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <CommunityNav unreadMessages={unreadMessages} />
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Private conversations</p>
          <h1 className="page-title mt-3">Messages</h1>
          <p className="mt-3 text-base leading-7 text-muted">Quiet one-to-one conversations with mutual connections.</p>
        </div>
        <div className="max-w-sm rounded-xl bg-brandSoft px-4 py-3 text-xs leading-5 text-brandDark">
          <ShieldCheck className="mr-2 inline" size={15} />
          Only a specifically reported message can be reviewed by an administrator.
        </div>
      </header>
      <section className="card mx-auto max-w-3xl divide-y divide-line overflow-hidden">
        {visible.length ? (
          visible.map((conversation) => {
            const person = conversation.userOneId === user.id ? conversation.userTwo : conversation.userOne;
            const latest = conversation.messages[0];
            return (
              <Link
                key={conversation.id}
                href={`/community/messages/${conversation.id}`}
                className="flex items-center gap-4 p-4 transition hover:bg-parchment"
              >
                <UserAvatar name={person.name} avatarUrl={person.avatarUrl} className="size-12" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-semibold">{person.name}</h2>
                    <span className="text-[11px] text-muted">
                      {latest ? latest.createdAt.toLocaleDateString("en", { month: "short", day: "numeric" }) : "New"}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-sm text-muted">
                    {latest
                      ? `${latest.senderId === user.id ? "You: " : ""}${latest.content}`
                      : "Start a private conversation"}
                  </p>
                </div>
              </Link>
            );
          })
        ) : (
          <div className="p-12 text-center">
            <MessageCircleMore className="mx-auto text-brand" size={34} />
            <h2 className="mt-4 text-xl font-semibold">No conversations yet</h2>
            <p className="mt-2 text-sm text-muted">Find people and follow each other to open private messaging.</p>
            <Link href="/community/people" className="btn-primary mt-5">
              Find people
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
