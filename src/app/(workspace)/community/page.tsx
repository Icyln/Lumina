import Link from "next/link";
import { HandHeart, MessagesSquare, ShieldCheck, UserRoundSearch, UsersRound } from "lucide-react";
import { UserAvatar } from "@/components/layout/user-avatar";
import { AppealForm, CommunityComposer } from "@/features/community/community-actions";
import { CommunityNav } from "@/features/community/community-nav";
import { CommunityPostCard, type RepostView } from "@/features/community/community-post-card";
import { requireUser } from "@/lib/auth";
import { blockedUserIds, communityWriteAccess } from "@/lib/community";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";

export const metadata = { title: "Community" };
export default async function CommunityPage({
  searchParams,
}: {
  searchParams: Promise<{ feed?: string; view?: string }>;
}) {
  const user = await requireUser();
  const filters = await searchParams;
  const followingOnly = filters.feed === "following";
  const prayerOnly = filters.view === "prayers";
  const blocked = await blockedUserIds(user.id);
  const follows = await prisma.communityFollow.findMany({
    where: { followerId: user.id },
    select: { followingId: true },
  });
  const followingIds = follows.map((row) => row.followingId);
  const visibleComment = {
    authorId: { notIn: blocked },
    OR: [{ status: "VISIBLE" as const }, { authorId: user.id, status: "UNDER_REVIEW" as const }],
  };
  const postInclude = {
    author: { select: { id: true, name: true, avatarUrl: true, role: true } },
    forumCategory: { select: { name: true } },
    reactions: true,
    shares: { where: { userId: user.id }, select: { userId: true, message: true } },
    savedBy: { where: { userId: user.id }, select: { userId: true } },
    media: { select: { id: true, kind: true, width: true, height: true }, orderBy: { sortOrder: "asc" as const } },
    poll: {
      include: {
        options: {
          include: {
            votes: { where: { userId: user.id }, select: { userId: true } },
            _count: { select: { votes: true } },
          },
          orderBy: { sortOrder: "asc" as const },
        },
        _count: { select: { votes: true } },
      },
    },
    comments: {
      where: { parentId: null, ...visibleComment },
      include: {
        author: { select: { id: true, name: true, avatarUrl: true } },
        reactions: true,
        replies: {
          where: visibleComment,
          include: { author: { select: { id: true, name: true, avatarUrl: true } }, reactions: true, replies: true },
          orderBy: { createdAt: "asc" as const },
          take: 2,
        },
      },
      orderBy: { createdAt: "asc" as const },
      take: 2,
    },
    _count: { select: { comments: { where: visibleComment }, shares: true } },
  } as const;
  const directVisibility: Prisma.CommunityPostWhereInput = followingOnly
    ? {
        OR: [
          { author: { role: "ADMIN" }, status: "VISIBLE", visibility: "PUBLIC" },
          {
            authorId: { in: [...followingIds, user.id] },
            OR: [
              { status: "VISIBLE", visibility: { in: ["PUBLIC", "FOLLOWERS"] } },
              { authorId: user.id, status: "UNDER_REVIEW" },
            ],
          },
        ],
      }
    : {
        OR: [
          { authorId: user.id, status: { in: ["VISIBLE", "UNDER_REVIEW"] } },
          { status: "VISIBLE", visibility: "PUBLIC" },
          { status: "VISIBLE", visibility: "FOLLOWERS", authorId: { in: followingIds } },
        ],
      };
  const [posts, reposts, suggestions, unreadMessages] = await Promise.all([
    prisma.communityPost.findMany({
      where: {
        authorId: { notIn: blocked },
        author: { isActive: true, OR: [{ role: "ADMIN" }, { role: "USER", communityStatus: { not: "BANNED" } }] },
        ...(prayerOnly ? { type: "PRAYER" as const } : {}),
        ...directVisibility,
      },
      include: postInclude,
      orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
      take: 35,
    }),
    prayerOnly
      ? Promise.resolve([])
      : prisma.communityPostShare.findMany({
          where: {
            userId: { in: [...followingIds, user.id], notIn: blocked },
            user: { role: "USER", isActive: true, communityStatus: { not: "BANNED" } },
            post: { status: "VISIBLE", visibility: "PUBLIC", authorId: { notIn: blocked }, author: { isActive: true } },
          },
          include: { user: { select: { id: true, name: true, avatarUrl: true } }, post: { include: postInclude } },
          orderBy: { createdAt: "desc" },
          take: 20,
        }),
    prisma.user.findMany({
      where: {
        id: { not: user.id, notIn: blocked },
        role: "USER",
        isActive: true,
        communityStatus: { not: "BANNED" },
        communityPosts: { some: { status: "VISIBLE", visibility: "PUBLIC" } },
        communityFollowers: { none: { followerId: user.id } },
      },
      select: { id: true, name: true, avatarUrl: true },
      orderBy: { communityPosts: { _count: "desc" } },
      take: 4,
    }),
    prisma.communityMessage.count({
      where: {
        senderId: { not: user.id },
        readAt: null,
        conversation: { OR: [{ userOneId: user.id }, { userTwoId: user.id }] },
      },
    }),
  ]);
  const entries = [
    ...posts.map((post) => ({ post, at: post.createdAt, repostedBy: null as RepostView | null })),
    ...reposts.map((repost) => ({
      post: repost.post,
      at: repost.createdAt,
      repostedBy: { ...repost.user, message: repost.message, createdAt: repost.createdAt },
    })),
  ].sort((a, b) => Number(b.post.isPinned) - Number(a.post.isPinned) || b.at.getTime() - a.at.getTime());
  const seen = new Set<string>();
  const feed = entries.filter((entry) => !seen.has(entry.post.id) && Boolean(seen.add(entry.post.id)));
  const access = communityWriteAccess(user);
  const enabled = access.allowed;
  const lastAction =
    !enabled && user.communityGuidelinesAcceptedAt
      ? await prisma.communityModerationAction.findFirst({
          where: { targetUserId: user.id },
          orderBy: { createdAt: "desc" },
          select: { id: true, action: true, reason: true },
        })
      : null;
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <CommunityNav unreadMessages={unreadMessages} />
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Lumina Community</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">{prayerOnly ? "Prayer requests" : "Grow together"}</h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            {prayerOnly
              ? "Pray with others and share only what feels safe."
              : "Reflections, official updates, polls and discussions in one calm community."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/community/forums" className="btn-secondary">
            <MessagesSquare size={17} />
            Discussions
          </Link>
          <Link href="/community/people" className="btn-secondary">
            <UserRoundSearch size={17} />
            Find people
          </Link>
          <Link href="/community?view=prayers" className="btn-secondary text-clay">
            <HandHeart size={17} />
            Prayer space
          </Link>
        </div>
      </header>
      <section className="card grid overflow-hidden md:grid-cols-[1fr_auto]" aria-label="Community discovery">
        <div className="flex min-w-0 items-center gap-4 p-4">
          <div className="hidden sm:block">
            <p className="text-sm font-semibold">People to know</p>
            <p className="mt-1 text-xs text-muted">New voices in the Community</p>
          </div>
          <div className="flex min-w-0 flex-1 items-center -space-x-2 sm:justify-end sm:space-x-0 sm:gap-3">
            {suggestions.length ? (
              suggestions.map((person) => (
                <Link
                  key={person.id}
                  href={`/community/people/${person.id}`}
                  className="group flex items-center rounded-full bg-paper sm:gap-2 sm:pr-2"
                >
                  <UserAvatar name={person.name} avatarUrl={person.avatarUrl} className="size-9 ring-2 ring-paper" />
                  <span className="hidden max-w-24 truncate text-xs font-semibold group-hover:text-brand lg:block">
                    {person.name}
                  </span>
                </Link>
              ))
            ) : (
              <span className="text-xs text-muted">Explore the people directory.</span>
            )}
          </div>
          <Link href="/community/people" className="shrink-0 text-xs font-semibold text-brand">
            See all
          </Link>
        </div>
        <Link
          href="/community?view=prayers"
          className="flex items-center gap-3 border-t border-line bg-claySoft px-5 py-4 text-sm font-semibold text-clay hover:bg-paper md:border-l md:border-t-0"
        >
          <HandHeart size={19} />
          <span>Share a prayer request</span>
          <span>→</span>
        </Link>
      </section>
      <main className="mx-auto max-w-3xl space-y-5">
        {!user.communityGuidelinesAcceptedAt ? (
          <section className="rounded-xl2 border border-brand bg-brandSoft p-5">
            <p className="font-semibold">One agreement, then participate freely</p>
            <p className="mt-1 text-sm text-muted">
              Accept once for posts, hearts, replies, reposts, polls, forums and messages.
            </p>
            <Link href="/community/guidelines" className="btn-primary mt-4">
              <ShieldCheck size={17} />
              Review guidelines once
            </Link>
          </section>
        ) : !enabled ? (
          <section className="rounded-xl2 border border-clay bg-claySoft p-5">
            <p className="font-semibold">{access.message}</p>
            {lastAction ? (
              <p className="mt-2 text-sm text-muted">
                {lastAction.action.replaceAll("_", " ").toLowerCase()} — {lastAction.reason}
              </p>
            ) : null}
            <AppealForm actionId={lastAction?.id} />
          </section>
        ) : null}
        {enabled ? (
          <CommunityComposer
            userName={user.name}
            avatarUrl={user.avatarUrl}
            initialType={prayerOnly ? "PRAYER" : "REFLECTION"}
          />
        ) : null}
        <nav className="flex border-b border-line">
          <Link
            href={prayerOnly ? "/community?view=prayers" : "/community"}
            className={`flex-1 border-b-2 px-4 py-3 text-center text-sm font-semibold ${!followingOnly ? "border-brand text-brand" : "border-transparent text-muted"}`}
          >
            For you
          </Link>
          <Link
            href={prayerOnly ? "/community?view=prayers&feed=following" : "/community?feed=following"}
            className={`flex-1 border-b-2 px-4 py-3 text-center text-sm font-semibold ${followingOnly ? "border-brand text-brand" : "border-transparent text-muted"}`}
          >
            Following
          </Link>
        </nav>
        {feed.length ? (
          feed.map((entry) => (
            <CommunityPostCard
              key={entry.post.id}
              post={entry.post}
              viewerId={user.id}
              enabled={enabled}
              repostedBy={entry.repostedBy}
            />
          ))
        ) : (
          <section className="paper-card p-10 text-center">
            {prayerOnly ? (
              <HandHeart className="mx-auto text-clay" size={34} />
            ) : (
              <UsersRound className="mx-auto text-brand" size={34} />
            )}
            <h2 className="mt-4 text-xl font-semibold">
              {followingOnly
                ? "Your following feed is quiet"
                : prayerOnly
                  ? "No prayer requests here yet"
                  : "Begin the conversation"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
              {followingOnly
                ? "Follow people whose reflections encourage you, then their public posts and reposts will appear here."
                : prayerOnly
                  ? "When someone shares a prayer request it will appear here. You can also be the first to share one."
                  : "Share a reflection, Scripture, image, or poll to help the Community start a meaningful conversation."}
            </p>
            {followingOnly ? (
              <Link href="/community/people" className="btn-secondary mt-5">
                <UserRoundSearch size={17} />
                Find people
              </Link>
            ) : enabled ? (
              <p className="mt-4 text-xs font-semibold text-brand">Use the composer above to share your first post.</p>
            ) : null}
          </section>
        )}
      </main>
      <footer className="flex flex-wrap justify-center gap-x-4 gap-y-2 border-t border-line pt-5 text-xs text-muted">
        <Link href="/community/guidelines">Guidelines</Link>
        <Link href="/community/blocked">Blocked profiles</Link>
        <Link href="/privacy">Privacy</Link>
        <span>Reading and private study stay separate from Community.</span>
      </footer>
    </div>
  );
}
