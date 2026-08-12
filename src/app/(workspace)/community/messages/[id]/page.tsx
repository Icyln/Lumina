import Link from "next/link";
import { notFound } from "next/navigation";
import { UserAvatar } from "@/components/layout/user-avatar";
import { CommunityNav } from "@/features/community/community-nav";
import { MessageThread } from "@/features/community/message-thread";
import { requireUser } from "@/lib/auth";
import { areMutualConnections, communityWriteAccess, usersBlockEachOther } from "@/lib/community";
import { prisma } from "@/lib/prisma";
export const metadata = { title: "Private conversation" };
export default async function CommunityConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const conversation = await prisma.communityConversation.findFirst({
    where: { id, OR: [{ userOneId: user.id }, { userTwoId: user.id }] },
    include: {
      userOne: { select: { id: true, name: true, avatarUrl: true } },
      userTwo: { select: { id: true, name: true, avatarUrl: true } },
      messages: { where: { status: { not: "REMOVED" } }, orderBy: { createdAt: "asc" }, take: 300 },
    },
  });
  if (!conversation) notFound();
  const person = conversation.userOneId === user.id ? conversation.userTwo : conversation.userOne;
  const [blocked, connected, unreadMessages] = await Promise.all([
    usersBlockEachOther(user.id, person.id),
    areMutualConnections(user.id, person.id),
    prisma.communityMessage.count({
      where: {
        senderId: { not: user.id },
        readAt: null,
        conversation: { OR: [{ userOneId: user.id }, { userTwoId: user.id }] },
      },
    }),
  ]);
  const canSend = !blocked && connected && communityWriteAccess(user).allowed;
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <CommunityNav unreadMessages={unreadMessages} />
      <main className="card mx-auto max-w-3xl overflow-hidden">
        <header className="flex items-center gap-3 border-b border-line bg-paper p-4">
          <Link href="/community/messages" className="btn-quiet !px-2">
            ←
          </Link>
          <Link href={`/community/people/${person.id}`}>
            <UserAvatar name={person.name} avatarUrl={person.avatarUrl} />
          </Link>
          <div>
            <Link href={`/community/people/${person.id}`} className="font-semibold hover:text-brand">
              {person.name}
            </Link>
            <p className="text-xs text-muted">
              {blocked ? "Blocked" : connected ? "Mutual connection" : "Messaging paused"}
            </p>
          </div>
        </header>
        <MessageThread
          conversationId={conversation.id}
          viewerId={user.id}
          initialMessages={conversation.messages.map((message) => ({
            ...message,
            createdAt: message.createdAt.toISOString(),
          }))}
          canSend={canSend}
        />
      </main>
    </div>
  );
}
