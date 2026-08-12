import Link from "next/link";
import { BadgeCheck, HandHeart, Lock, MessageCircle, MessagesSquare, Pin, Repeat2 } from "lucide-react";
import { UserAvatar } from "@/components/layout/user-avatar";
import {
  CommentForm,
  CommentReply,
  ContentControls,
  HeartReaction,
  RepostPostButton,
  SavePostButton,
  VisibilityBadge,
} from "@/features/community/community-actions";
import { CommunityMediaViewer } from "@/features/community/community-media-viewer";
import { CommunityPollCard } from "@/features/community/community-poll";
import { ScriptureCommunityCard } from "@/features/community/scripture-community-card";

type Reaction = { userId: string; reaction: string };
type Media = { id: string; kind: string; width: number | null; height: number | null };
type Share = { userId: string; message: string | null };
type CommentBase = {
  id: string;
  authorId: string;
  content: string;
  status: string;
  editedAt: Date | null;
  createdAt: Date;
  author: { id: string; name: string; avatarUrl: string | null };
  reactions: Reaction[];
};
type CommentReplyView = CommentBase & { replies: unknown[] };
type Comment = CommentBase & { replies: CommentReplyView[] };
type Poll = {
  id: string;
  endsAt: Date | string | null;
  options: { id: string; label: string; _count: { votes: number }; votes: { userId: string }[] }[];
  _count: { votes: number };
};

export type CommunityPostView = {
  id: string;
  authorId: string;
  title: string | null;
  content: string;
  scriptureReference: string | null;
  scriptureText: string | null;
  type: string;
  visibility: string;
  status: string;
  isPinned: boolean;
  commentsLocked: boolean;
  editedAt: Date | null;
  createdAt: Date;
  author: { id: string; name: string; avatarUrl: string | null; role: string };
  forumCategory: { name: string } | null;
  reactions: Reaction[];
  shares: Share[];
  savedBy: { userId: string }[];
  media: Media[];
  poll: Poll | null;
  comments: Comment[];
  _count: { comments: number; shares: number };
};

export type RepostView = {
  id: string;
  name: string;
  avatarUrl: string | null;
  message: string | null;
  createdAt: Date;
};

function dateLabel(value: Date) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: value.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
  }).format(value);
}
function heartCount(rows: Reaction[]) {
  return rows.filter((item) => item.reaction === "HEART").length;
}
function shownCommentCount(comments: Comment[]) {
  return comments.reduce((total, comment) => total + 1 + comment.replies.length, 0);
}
function plural(count: number, singular: string) {
  return `${count} ${singular}${count === 1 ? "" : "s"}`;
}
function typeLabel(type: string) {
  return (
    {
      ANNOUNCEMENT: "Announcement",
      NOTICE: "Notice",
      INSIGHT: "Worth exploring",
      POLL: "Community poll",
      DISCUSSION: "Discussion",
    } as Record<string, string>
  )[type];
}

function CommentRow({
  comment,
  postId,
  viewerId,
  enabled,
  reply = false,
}: {
  comment: CommentBase;
  postId: string;
  viewerId: string;
  enabled: boolean;
  reply?: boolean;
}) {
  const liked = comment.reactions.some((item) => item.userId === viewerId && item.reaction === "HEART");
  return (
    <div className={`flex items-start gap-2 ${reply ? "ml-7 border-l border-line pl-3 sm:ml-10" : ""}`}>
      <Link href={`/community/people/${comment.author.id}`}>
        <UserAvatar
          name={comment.author.name}
          avatarUrl={comment.author.avatarUrl}
          className={reply ? "size-7" : "size-8"}
        />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="rounded-xl bg-parchment px-4 py-3">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <Link href={`/community/people/${comment.author.id}`} className="text-sm font-semibold hover:text-brand">
                {comment.author.name}
              </Link>
              <span className="ml-2 text-[11px] text-muted">
                {dateLabel(comment.createdAt)}
                {comment.editedAt ? " · Edited" : ""}
              </span>
            </div>
            {comment.status === "UNDER_REVIEW" && comment.authorId === viewerId ? (
              <span className="text-[10px] font-bold uppercase text-gold">Review</span>
            ) : null}
            <ContentControls
              kind="comment"
              id={comment.id}
              own={comment.authorId === viewerId}
              authorId={comment.authorId}
            />
          </div>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-ink">{comment.content}</p>
        </div>
        <div className="mt-1 flex items-start gap-1">
          <HeartReaction
            kind="comments"
            id={comment.id}
            count={heartCount(comment.reactions)}
            selected={liked}
            enabled={enabled}
          />
          {!reply ? (
            <CommentReply postId={postId} commentId={comment.id} authorName={comment.author.name} enabled={enabled} />
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function CommunityPostCard({
  post,
  viewerId,
  enabled,
  full = false,
  repostedBy,
}: {
  post: CommunityPostView;
  viewerId: string;
  enabled: boolean;
  full?: boolean;
  repostedBy?: RepostView | null;
}) {
  const own = post.authorId === viewerId;
  const liked = post.reactions.some((item) => item.userId === viewerId && item.reaction === "HEART");
  const viewerShare = post.shares.find((item) => item.userId === viewerId);
  const reposted = Boolean(viewerShare);
  const saved = post.savedBy.some((item) => item.userId === viewerId);
  const prayer = post.type === "PRAYER";
  const admin = post.author.role === "ADMIN";
  const discussion = post.type === "DISCUSSION";
  const hearts = heartCount(post.reactions);
  const displayed = shownCommentCount(post.comments);
  const label = typeLabel(post.type);

  return (
    <article className={`card overflow-hidden ${prayer ? "border-clay/40" : admin ? "border-brand/45" : ""}`}>
      {repostedBy ? (
        <div className="border-b border-line bg-paper px-5 py-4 sm:px-6">
          <div className="flex items-start gap-3">
            <Link href={`/community/people/${repostedBy.id}`}>
              <UserAvatar name={repostedBy.name} avatarUrl={repostedBy.avatarUrl} className="size-10" />
            </Link>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                <Link href={`/community/people/${repostedBy.id}`} className="hover:text-brand">
                  {repostedBy.name}
                </Link>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand">
                  <Repeat2 size={14} />
                  reposted
                </span>
              </p>
              <p className="mt-0.5 text-xs text-muted">{dateLabel(repostedBy.createdAt)}</p>
              {repostedBy.message ? (
                <p className="mt-3 whitespace-pre-wrap text-[15px] leading-7 text-ink">{repostedBy.message}</p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      <div className={repostedBy ? "bg-parchment/45 p-3 sm:p-4" : ""}>
        <div className={repostedBy ? "rounded-xl border border-line bg-paper p-5 sm:p-6" : "p-5 sm:p-6"}>
          <header className="flex items-start gap-3">
            {admin ? (
              <UserAvatar name="Lumina" className="size-11" />
            ) : (
              <Link
                href={`/community/people/${post.author.id}`}
                aria-label={`View ${post.author.name}'s community profile`}
              >
                <UserAvatar name={post.author.name} avatarUrl={post.author.avatarUrl} className="size-11" />
              </Link>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {admin ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-brandSoft px-2.5 py-1 text-sm font-bold text-brandDark">
                    <BadgeCheck size={16} />
                    Official Lumina
                  </span>
                ) : (
                  <Link href={`/community/people/${post.author.id}`} className="font-semibold hover:text-brand">
                    {post.author.name}
                  </Link>
                )}
                {prayer ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-claySoft px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-clay">
                    <HandHeart size={12} />
                    Prayer request
                  </span>
                ) : label ? (
                  <span className={`chip !py-0.5 ${admin ? "!bg-brandSoft !text-brandDark" : ""}`}>
                    {discussion ? <MessagesSquare size={12} /> : null}
                    {label}
                  </span>
                ) : null}
                {post.isPinned ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-gold">
                    <Pin size={12} />
                    Pinned
                  </span>
                ) : null}
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                <Link href={`/community/posts/${post.id}`} className="hover:text-brand">
                  {dateLabel(post.createdAt)}
                </Link>
                <span>·</span>
                <VisibilityBadge visibility={post.visibility} />
                {post.forumCategory ? (
                  <>
                    <span>·</span>
                    <span>{post.forumCategory.name}</span>
                  </>
                ) : null}
                {post.editedAt ? <span>· Edited</span> : null}
              </p>
            </div>
            {post.status === "UNDER_REVIEW" && own ? (
              <span className="chip !bg-goldSoft !text-ink">Under review</span>
            ) : null}
            {!admin ? (
              <ContentControls
                kind="post"
                id={post.id}
                own={own}
                authorId={post.authorId}
                editable={{
                  title: post.title,
                  content: post.content,
                  scriptureReference: post.scriptureReference,
                  hasScriptureText: Boolean(post.scriptureText),
                  visibility: post.visibility,
                  type: post.type,
                }}
              />
            ) : null}
          </header>

          {post.title ? <h2 className="mt-5 text-xl font-bold tracking-tight sm:text-2xl">{post.title}</h2> : null}
          {post.content ? (
            <p className="mt-4 whitespace-pre-wrap text-[15px] leading-7 text-ink">{post.content}</p>
          ) : null}
          {post.scriptureReference ? (
            <ScriptureCommunityCard reference={post.scriptureReference} scriptureText={post.scriptureText} />
          ) : null}
          <CommunityMediaViewer media={post.media} />
          {post.poll ? <CommunityPollCard poll={post.poll} enabled={enabled} /> : null}

          <div className="mt-5 flex flex-wrap items-center justify-end gap-x-4 gap-y-1 text-xs text-muted">
            <span>{plural(hearts, "heart")}</span>
            <Link href={`/community/posts/${post.id}`} className="hover:text-brand">
              {plural(post._count.comments, "comment")}
            </Link>
            <span>{plural(post._count.shares, "repost")}</span>
          </div>
          <div className="mt-3 grid grid-cols-4 border-y border-line py-1">
            <HeartReaction kind="posts" id={post.id} count={hearts} selected={liked} enabled={enabled} postAction />
            <Link
              href={`/community/posts/${post.id}`}
              className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold ${post.commentsLocked ? "cursor-default text-subtle" : "text-muted hover:bg-parchment hover:text-brand"}`}
            >
              <MessageCircle size={19} />
              <span className="hidden sm:inline">{post.commentsLocked ? "Closed" : "Comment"}</span>
            </Link>
            <RepostPostButton
              postId={post.id}
              enabled={enabled}
              reposted={reposted}
              repostMessage={viewerShare?.message}
              available={post.visibility === "PUBLIC" && post.status === "VISIBLE"}
            />
            <SavePostButton postId={post.id} saved={saved} />
          </div>

          {post.comments.length ? (
            <div className="mt-5 space-y-4">
              {post.comments.map((comment) => (
                <div key={comment.id} className="space-y-3">
                  <CommentRow comment={comment} postId={post.id} viewerId={viewerId} enabled={enabled} />
                  {comment.replies.map((reply) => (
                    <CommentRow
                      key={reply.id}
                      comment={reply}
                      postId={post.id}
                      viewerId={viewerId}
                      enabled={enabled}
                      reply
                    />
                  ))}
                </div>
              ))}
            </div>
          ) : null}
          {!full && post._count.comments > displayed ? (
            <Link href={`/community/posts/${post.id}`} className="mt-4 inline-block text-sm font-semibold text-brand">
              View all {post._count.comments} comments →
            </Link>
          ) : null}
          {post.commentsLocked ? (
            <p className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-muted">
              <Lock size={14} />
              Comments are closed for this post.
            </p>
          ) : (
            <CommentForm postId={post.id} enabled={enabled} />
          )}
        </div>
      </div>
    </article>
  );
}
