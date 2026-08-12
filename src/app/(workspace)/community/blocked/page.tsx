import { ProfileActions } from "@/features/community/community-actions";
import { CommunityNav } from "@/features/community/community-nav";
import { UserAvatar } from "@/components/layout/user-avatar";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export const metadata = { title: "Blocked profiles" };
export default async function BlockedProfilesPage() {
  const user = await requireUser();
  const [rows, unreadMessages] = await Promise.all([
    prisma.communityBlock.findMany({
      where: { blockerId: user.id },
      include: { blocked: { select: { id: true, name: true, avatarUrl: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.communityMessage.count({
      where: {
        senderId: { not: user.id },
        readAt: null,
        conversation: { OR: [{ userOneId: user.id }, { userTwoId: user.id }] },
      },
    }),
  ]);
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <CommunityNav unreadMessages={unreadMessages} />
      <div className="mx-auto max-w-3xl space-y-6">
        <header>
          <p className="eyebrow">Your controls</p>
          <h1 className="page-title mt-3">Blocked profiles</h1>
          <p className="mt-3 text-base leading-7 text-muted">
            Blocked people cannot see your Community profile, posts, comments, or follow you. They are not notified.
          </p>
        </header>
        {rows.length ? (
          <section className="card divide-y divide-line">
            {rows.map((row) => (
              <div key={row.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                <UserAvatar name={row.blocked.name} avatarUrl={row.blocked.avatarUrl} />
                <p className="flex-1 font-semibold">{row.blocked.name}</p>
                <ProfileActions userId={row.blocked.id} following={false} blocked own={false} enabled />
              </div>
            ))}
          </section>
        ) : (
          <section className="paper-card p-10 text-center">
            <h2 className="text-xl font-semibold">No blocked profiles</h2>
            <p className="mt-2 text-sm text-muted">
              People you block will appear here so you can reverse the decision later.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
