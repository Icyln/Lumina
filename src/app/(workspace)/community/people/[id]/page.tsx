import Link from "next/link";
import { Bookmark, BookOpen, MessageCircle, Repeat2 } from "lucide-react";
import { notFound } from "next/navigation";
import { UserAvatar } from "@/components/layout/user-avatar";
import { ProfileActions } from "@/features/community/community-actions";
import { CommunityNav } from "@/features/community/community-nav";
import { CommunityPostCard, type RepostView } from "@/features/community/community-post-card";
import { StartMessageButton } from "@/features/community/start-message-button";
import { requireUser } from "@/lib/auth";
import { blockedUserIds, communityWriteAccess } from "@/lib/community";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";

export const metadata = { title: "Community profile" };
type Tab = "posts" | "reposts" | "replies" | "saved";

export default async function CommunityPersonPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const viewer = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const own = id === viewer.id;
  const tab: Tab = ["posts", "reposts", "replies", "saved"].includes(query.tab || "") ? (query.tab as Tab) : "posts";
  if (tab === "saved" && !own) notFound();

  const blockRow = !own
    ? await prisma.communityBlock.findFirst({
        where: {
          OR: [
            { blockerId: viewer.id, blockedId: id },
            { blockerId: id, blockedId: viewer.id },
          ],
        },
        select: { blockerId: true },
      })
    : null;
  const blocked = Boolean(blockRow);
  if (blocked && blockRow?.blockerId !== viewer.id) notFound();

  const person = await prisma.user.findFirst({
    where: { id, role: "USER", isActive: true, ...(own ? {} : { communityStatus: { not: "BANNED" } }) },
    select: {
      id: true,
      name: true,
      avatarUrl: true,
      bio: true,
      createdAt: true,
      lastReadBook: true,
      lastReadChapter: true,
      settings: { select: { showCurrentlyReading: true } },
      _count: {
        select: {
          communityPosts: { where: { status: "VISIBLE", visibility: "PUBLIC" } },
          communityFollowers: true,
          communityFollowing: true,
          communityPostShares: true,
          communityComments: true,
          savedCommunityPosts: true,
        },
      },
    },
  });
  if (!person) notFound();

  const [followingRow, followsViewerRow, unreadMessages, viewerBlocked, viewerFollowingRows] = await Promise.all([
    prisma.communityFollow.findUnique({
      where: { followerId_followingId: { followerId: viewer.id, followingId: id } },
      select: { id: true },
    }),
    prisma.communityFollow.findUnique({
      where: { followerId_followingId: { followerId: id, followingId: viewer.id } },
      select: { id: true },
    }),
    prisma.communityMessage.count({
      where: {
        senderId: { not: viewer.id },
        readAt: null,
        conversation: { OR: [{ userOneId: viewer.id }, { userTwoId: viewer.id }] },
      },
    }),
    blockedUserIds(viewer.id),
    prisma.communityFollow.findMany({ where: { followerId: viewer.id }, select: { followingId: true } }),
  ]);
  const following = Boolean(followingRow);
  const viewerFollowingIds = viewerFollowingRows.map((row) => row.followingId);
  const connected = following && Boolean(followsViewerRow);
  const enabled = communityWriteAccess(viewer).allowed;
  const visibleComment = {
    authorId: { notIn: viewerBlocked },
    OR: [{ status: "VISIBLE" as const }, { authorId: viewer.id, status: "UNDER_REVIEW" as const }],
  };
  const postInclude = {
    author: { select: { id: true, name: true, avatarUrl: true, role: true } },
    forumCategory: { select: { name: true } },
    reactions: true,
    shares: { where: { userId: viewer.id }, select: { userId: true, message: true } },
    savedBy: { where: { userId: viewer.id }, select: { userId: true } },
    media: { select: { id: true, kind: true, width: true, height: true }, orderBy: { sortOrder: "asc" as const } },
    poll: {
      include: {
        options: {
          include: {
            votes: { where: { userId: viewer.id }, select: { userId: true } },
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

  const authoredWhere: Prisma.CommunityPostWhereInput = own
    ? { authorId: id, status: { in: ["VISIBLE", "UNDER_REVIEW"] } }
    : { authorId: id, status: "VISIBLE", visibility: { in: following ? ["PUBLIC", "FOLLOWERS"] : ["PUBLIC"] } };

  const posts =
    !blocked && tab === "posts"
      ? await prisma.communityPost.findMany({
          where: authoredWhere,
          include: postInclude,
          orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
          take: 40,
        })
      : [];
  const reposts =
    !blocked && tab === "reposts"
      ? await prisma.communityPostShare.findMany({
          where: {
            userId: id,
            post: {
              status: "VISIBLE",
              visibility: "PUBLIC",
              authorId: { notIn: viewerBlocked },
              author: { isActive: true },
            },
          },
          include: { post: { include: postInclude } },
          orderBy: { createdAt: "desc" },
          take: 40,
        })
      : [];
  const replies =
    !blocked && tab === "replies"
      ? await prisma.communityComment.findMany({
          where: {
            authorId: id,
            ...(own ? { status: { in: ["VISIBLE", "UNDER_REVIEW"] } } : { status: "VISIBLE" }),
            post: { status: "VISIBLE", visibility: "PUBLIC", authorId: { notIn: viewerBlocked } },
          },
          include: { post: { select: { id: true, title: true, content: true, author: { select: { name: true } } } } },
          orderBy: { createdAt: "desc" },
          take: 50,
        })
      : [];
  const saves =
    !blocked && tab === "saved" && own
      ? await prisma.communityPostSave.findMany({
          where: {
            userId: id,
            post: {
              status: "VISIBLE",
              authorId: { notIn: viewerBlocked },
              OR: [
                { authorId: viewer.id },
                { visibility: "PUBLIC" },
                { visibility: "FOLLOWERS", authorId: { in: viewerFollowingIds } },
              ],
            },
          },
          include: { post: { include: postInclude } },
          orderBy: { createdAt: "desc" },
          take: 50,
        })
      : [];

  const currentReading =
    person.settings?.showCurrentlyReading && person.lastReadBook && person.lastReadChapter
      ? `${person.lastReadBook} · Chapter ${person.lastReadChapter}`
      : null;
  const tabs = [
    { key: "posts", label: "Posts", count: person._count.communityPosts },
    { key: "reposts", label: "Reposts", count: person._count.communityPostShares },
    { key: "replies", label: "Replies", count: person._count.communityComments },
    ...(own ? [{ key: "saved", label: "Saved", count: person._count.savedCommunityPosts }] : []),
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <CommunityNav unreadMessages={unreadMessages} />
      <section className="card p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <UserAvatar name={person.name} avatarUrl={person.avatarUrl} className="size-20" />
          <div className="min-w-0 flex-1">
            <p className="eyebrow">Community profile</p>
            <h1 className="mt-2 text-3xl font-bold">{person.name}</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
              {person.bio || "Learning, reflecting, and growing with Scripture."}
            </p>
            <div className="mt-4 flex flex-wrap gap-4 text-xs font-semibold text-muted">
              <span>{person._count.communityFollowers} followers</span>
              <span>{person._count.communityFollowing} following</span>
              <span>Joined {person.createdAt.toLocaleDateString("en", { month: "short", year: "numeric" })}</span>
            </div>
            {currentReading ? (
              <Link
                href={`/bible?book=${encodeURIComponent(person.lastReadBook!)}&chapter=${person.lastReadChapter}`}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brandSoft px-3 py-2 text-xs font-semibold text-brandDark"
              >
                <BookOpen size={15} />
                Currently reading · {currentReading}
              </Link>
            ) : null}
          </div>
          <div className="flex flex-wrap items-start gap-2">
            <ProfileActions userId={person.id} following={following} blocked={blocked} own={own} enabled={enabled} />
            {connected && !blocked ? <StartMessageButton userId={person.id} /> : null}
          </div>
        </div>
        <p className="mt-5 border-t border-line pt-4 text-xs text-muted">
          Reading statistics, streaks, saved passages, and journal activity stay private. Current reading appears only
          when the user chooses to show it.
        </p>
      </section>

      {!blocked ? (
        <nav className="grid grid-cols-3 overflow-hidden rounded-xl border border-line bg-paper sm:flex">
          {tabs.map((item) => (
            <Link
              key={item.key}
              href={`/community/people/${id}?tab=${item.key}`}
              className={`flex flex-1 items-center justify-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold ${tab === item.key ? "border-brand bg-brandSoft text-brandDark" : "border-transparent text-muted hover:bg-parchment"}`}
            >
              {item.key === "reposts" ? (
                <Repeat2 size={15} />
              ) : item.key === "replies" ? (
                <MessageCircle size={15} />
              ) : item.key === "saved" ? (
                <Bookmark size={15} />
              ) : null}
              {item.label}
              <span className="text-xs">{item.count}</span>
            </Link>
          ))}
        </nav>
      ) : null}

      {blocked ? (
        <section className="paper-card p-8 text-center">
          <h2 className="text-xl font-semibold">This profile is blocked</h2>
        </section>
      ) : tab === "posts" ? (
        posts.length ? (
          <div className="mx-auto max-w-3xl space-y-5">
            {posts.map((post) => (
              <CommunityPostCard key={post.id} post={post} viewerId={viewer.id} enabled={enabled} />
            ))}
          </div>
        ) : (
          <Empty
            title={own ? "You have not posted yet" : "No posts to show"}
            text={
              own
                ? "Your reflections, prayer requests and polls will appear here."
                : "This person has not shared any posts here yet."
            }
          />
        )
      ) : tab === "reposts" ? (
        reposts.length ? (
          <div className="mx-auto max-w-3xl space-y-5">
            {reposts.map((item) => {
              const repostedBy: RepostView = {
                id: person.id,
                name: person.name,
                avatarUrl: person.avatarUrl,
                message: item.message,
                createdAt: item.createdAt,
              };
              return (
                <CommunityPostCard
                  key={item.id}
                  post={item.post}
                  viewerId={viewer.id}
                  enabled={enabled}
                  repostedBy={repostedBy}
                />
              );
            })}
          </div>
        ) : (
          <Empty title="No reposts yet" text="Posts shared again by this profile will appear here." />
        )
      ) : tab === "replies" ? (
        replies.length ? (
          <div className="mx-auto max-w-3xl space-y-3">
            {replies.map((reply) => (
              <Link
                key={reply.id}
                href={`/community/posts/${reply.post.id}`}
                className="card block p-5 transition hover:border-brand"
              >
                <p className="text-xs font-semibold text-muted">
                  Reply on {reply.post.author.name}&apos;s post ·{" "}
                  {reply.createdAt.toLocaleDateString("en", { month: "short", day: "numeric" })}
                </p>
                <p className="mt-3 text-sm leading-6 text-ink">{reply.content}</p>
                <p className="mt-3 line-clamp-1 text-xs text-brand">{reply.post.title || reply.post.content}</p>
              </Link>
            ))}
          </div>
        ) : (
          <Empty title="No replies yet" text="Community replies from this profile will appear here." />
        )
      ) : saves.length ? (
        <div className="mx-auto max-w-3xl space-y-5">
          {saves.map((item) => (
            <CommunityPostCard key={item.id} post={item.post} viewerId={viewer.id} enabled={enabled} />
          ))}
        </div>
      ) : (
        <Empty
          title="No saved posts yet"
          text="Save useful community posts and they will stay available here privately."
        />
      )}
    </div>
  );
}

function Empty({ title, text }: { title: string; text: string }) {
  return (
    <section className="paper-card p-10 text-center">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mt-2 text-sm text-muted">{text}</p>
    </section>
  );
}
