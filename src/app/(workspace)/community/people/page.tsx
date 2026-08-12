import Link from "next/link";
import { Search, UserRoundSearch } from "lucide-react";
import { UserAvatar } from "@/components/layout/user-avatar";
import { CommunityNav } from "@/features/community/community-nav";
import { ProfileActions } from "@/features/community/community-actions";
import { StartMessageButton } from "@/features/community/start-message-button";
import { requireUser } from "@/lib/auth";
import { blockedUserIds, communityWriteAccess } from "@/lib/community";
import { prisma } from "@/lib/prisma";
export const metadata = { title: "Find people" };
export default async function CommunityPeoplePage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser();
  const { q } = await searchParams;
  const query = q?.trim() || "";
  const blocked = await blockedUserIds(user.id);
  const [people, unreadMessages] = await Promise.all([
    prisma.user.findMany({
      where: {
        id: { not: user.id, notIn: blocked },
        role: "USER",
        isActive: true,
        communityStatus: { not: "BANNED" },
        ...(query
          ? {
              OR: [
                { name: { contains: query, mode: "insensitive" } },
                { bio: { contains: query, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        name: true,
        avatarUrl: true,
        bio: true,
        communityFollowers: { where: { followerId: user.id }, select: { id: true } },
        communityFollowing: { where: { followingId: user.id }, select: { id: true } },
        _count: {
          select: { communityPosts: { where: { status: "VISIBLE", visibility: "PUBLIC" } }, communityFollowers: true },
        },
      },
      orderBy: [{ communityFollowers: { _count: "desc" } }, { name: "asc" }],
      take: 40,
    }),
    prisma.communityMessage.count({
      where: {
        senderId: { not: user.id },
        readAt: null,
        conversation: { OR: [{ userOneId: user.id }, { userTwoId: user.id }] },
      },
    }),
  ]);
  const enabled = communityWriteAccess(user).allowed;
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <CommunityNav unreadMessages={unreadMessages} />
      <header>
        <p className="eyebrow">Find your people</p>
        <h1 className="page-title mt-3">Discover connections</h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
          Follow readers whose reflections encourage you. When you both follow each other, private messaging becomes
          available.
        </p>
      </header>
      <form className="card flex items-center gap-2 p-3">
        <Search size={19} className="ml-2 text-muted" />
        <input
          className="h-11 flex-1 bg-transparent px-2 text-sm outline-none"
          name="q"
          defaultValue={query}
          placeholder="Search by name or profile introduction"
        />
        <button className="btn-primary">Search</button>
      </form>
      {people.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {people.map((person) => {
            const following = Boolean(person.communityFollowers.length);
            const followsYou = Boolean(person.communityFollowing.length);
            const connected = following && followsYou;
            return (
              <article key={person.id} className="card flex h-full flex-col p-5">
                <div className="flex items-start gap-4">
                  <Link href={`/community/people/${person.id}`}>
                    <UserAvatar name={person.name} avatarUrl={person.avatarUrl} className="size-14" />
                  </Link>
                  <div className="min-w-0">
                    <Link href={`/community/people/${person.id}`} className="text-lg font-semibold hover:text-brand">
                      {person.name}
                    </Link>
                    <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted">
                      {person.bio || "Learning and growing with Scripture."}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2 text-xs text-muted">
                  <span>{person._count.communityPosts} public posts</span>
                  <span>·</span>
                  <span>{person._count.communityFollowers} followers</span>
                  {followsYou ? <span className="chip !py-0.5">Follows you</span> : null}
                </div>
                <div className="mt-auto flex flex-wrap items-start gap-2 pt-5">
                  <ProfileActions
                    userId={person.id}
                    following={following}
                    blocked={false}
                    own={false}
                    enabled={enabled}
                  />
                  {connected ? <StartMessageButton userId={person.id} /> : null}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <section className="paper-card p-10 text-center">
          <UserRoundSearch className="mx-auto text-brand" size={34} />
          <h2 className="mt-4 text-xl font-semibold">No people found</h2>
          <p className="mt-2 text-sm text-muted">Try a different name or introduction keyword.</p>
        </section>
      )}
    </div>
  );
}
