import { notFound } from "next/navigation";
import { CommunityNav } from "@/features/community/community-nav";
import { CommunityPostCard } from "@/features/community/community-post-card";
import { requireUser } from "@/lib/auth";
import { blockedUserIds, communityWriteAccess } from "@/lib/community";
import { prisma } from "@/lib/prisma";
export const metadata = { title: "Community conversation" };
export default async function CommunityPostPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const blocked = await blockedUserIds(user.id);
  const following = await prisma.communityFollow.findMany({
    where: { followerId: user.id },
    select: { followingId: true },
  });
  const followingIds = following.map((item) => item.followingId);
  const visibleComment = {
    authorId: { notIn: blocked },
    OR: [{ status: "VISIBLE" as const }, { authorId: user.id, status: "UNDER_REVIEW" as const }],
  };
  const [post, unreadMessages] = await Promise.all([
    prisma.communityPost.findFirst({
      where: {
        id,
        authorId: { notIn: blocked },
        author: { isActive: true },
        OR: [
          { authorId: user.id, status: { in: ["VISIBLE", "UNDER_REVIEW"] } },
          { status: "VISIBLE", visibility: "PUBLIC" },
          { status: "VISIBLE", visibility: "FOLLOWERS", authorId: { in: followingIds } },
        ],
      },
      include: {
        author: { select: { id: true, name: true, avatarUrl: true, role: true } },
        forumCategory: { select: { name: true } },
        reactions: true,
        shares: { where: { userId: user.id }, select: { userId: true, message: true } },
        savedBy: { where: { userId: user.id }, select: { userId: true } },
        media: { select: { id: true, kind: true, width: true, height: true }, orderBy: { sortOrder: "asc" } },
        poll: {
          include: {
            options: {
              include: {
                votes: { where: { userId: user.id }, select: { userId: true } },
                _count: { select: { votes: true } },
              },
              orderBy: { sortOrder: "asc" },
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
              include: {
                author: { select: { id: true, name: true, avatarUrl: true } },
                reactions: true,
                replies: true,
              },
              orderBy: { createdAt: "asc" },
            },
          },
          orderBy: { createdAt: "asc" },
        },
        _count: { select: { comments: { where: visibleComment }, shares: true } },
      },
    }),
    prisma.communityMessage.count({
      where: {
        senderId: { not: user.id },
        readAt: null,
        conversation: { OR: [{ userOneId: user.id }, { userTwoId: user.id }] },
      },
    }),
  ]);
  if (!post) notFound();
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <CommunityNav unreadMessages={unreadMessages} />
      <div className="mx-auto max-w-3xl">
        <CommunityPostCard post={post} viewerId={user.id} enabled={communityWriteAccess(user).allowed} full />
      </div>
    </div>
  );
}
