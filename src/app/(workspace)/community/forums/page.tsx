import Link from "next/link";
import { Heart, Lock, MessageCircle, MessagesSquare, Pin } from "lucide-react";
import { UserAvatar } from "@/components/layout/user-avatar";
import { CommunityNav } from "@/features/community/community-nav";
import { ForumComposer } from "@/features/community/forum-composer";
import { requireUser } from "@/lib/auth";
import { blockedUserIds, communityWriteAccess } from "@/lib/community";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Discussion forums" };
export default async function CommunityForumsPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const user = await requireUser();
  const { category } = await searchParams;
  const blocked = await blockedUserIds(user.id);
  const [categories, discussions, unreadMessages] = await Promise.all([
    prisma.communityForumCategory.findMany({
      where: { isActive: true },
      include: { _count: { select: { posts: { where: { status: "VISIBLE", type: "DISCUSSION" } } } } },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.communityPost.findMany({
      where: {
        type: "DISCUSSION",
        status: "VISIBLE",
        visibility: "PUBLIC",
        authorId: { notIn: blocked },
        author: { role: "USER", isActive: true, communityStatus: { not: "BANNED" } },
        ...(category ? { forumCategory: { slug: category, isActive: true } } : {}),
      },
      include: {
        author: { select: { id: true, name: true, avatarUrl: true } },
        forumCategory: { select: { slug: true, name: true } },
        reactions: true,
        _count: { select: { comments: { where: { status: "VISIBLE" } }, shares: true } },
      },
      orderBy: [{ isPinned: "desc" }, { updatedAt: "desc" }],
      take: 60,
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
        <p className="eyebrow">Discussion forums</p>
        <h1 className="page-title mt-3">Explore Scripture together</h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
          Longer conversations organized by topic, using the same reporting, blocking and Admin moderation as the
          Community feed.
        </p>
      </header>
      <nav className="flex gap-2 overflow-x-auto pb-1" aria-label="Forum categories">
        <Link
          href="/community/forums"
          className={`chip shrink-0 ${!category ? "!border-brand !bg-brandSoft !text-brandDark" : ""}`}
        >
          All discussions
        </Link>
        {categories.map((item) => (
          <Link
            key={item.id}
            href={`/community/forums?category=${item.slug}`}
            className={`chip shrink-0 ${category === item.slug ? "!border-brand !bg-brandSoft !text-brandDark" : ""}`}
          >
            {item.name} · {item._count.posts}
          </Link>
        ))}
      </nav>
      <ForumComposer categories={categories.map(({ id, name }) => ({ id, name }))} enabled={enabled} />
      <section className="grid gap-4">
        {discussions.length ? (
          discussions.map((post) => (
            <Link
              key={post.id}
              href={`/community/posts/${post.id}`}
              className="card block p-5 transition hover:border-brand"
            >
              <div className="flex items-start gap-4">
                <UserAvatar name={post.author.name} avatarUrl={post.author.avatarUrl} className="size-11" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="chip !py-0.5">{post.forumCategory?.name || "Discussion"}</span>
                    {post.isPinned ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-gold">
                        <Pin size={13} />
                        Pinned
                      </span>
                    ) : null}
                    {post.commentsLocked ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-clay">
                        <Lock size={13} />
                        Closed
                      </span>
                    ) : null}
                  </div>
                  <h2 className="mt-3 text-lg font-semibold hover:text-brand">{post.title}</h2>
                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">{post.content}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-muted">
                    <span>{post.author.name}</span>
                    <span className="inline-flex items-center gap-1">
                      <MessageCircle size={14} />
                      {post._count.comments} replies
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Heart size={14} />
                      {post.reactions.filter((item) => item.reaction === "HEART").length}
                    </span>
                    <span>{post._count.shares} reposts</span>
                    <span>Updated {post.updatedAt.toLocaleDateString("en", { month: "short", day: "numeric" })}</span>
                  </div>
                </div>
                <MessagesSquare className="shrink-0 text-brand" size={21} />
              </div>
            </Link>
          ))
        ) : (
          <div className="paper-card p-10 text-center">
            <MessagesSquare className="mx-auto text-brand" size={34} />
            <h2 className="mt-4 text-xl font-semibold">No discussions here yet</h2>
            <p className="mt-2 text-sm text-muted">Start the first thoughtful topic in this category.</p>
          </div>
        )}
      </section>
    </div>
  );
}
