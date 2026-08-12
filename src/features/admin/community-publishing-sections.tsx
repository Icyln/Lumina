"use client";

import Image from "next/image";
import { Lock, Pin, ShieldCheck, Unlock } from "lucide-react";

export type ManagedPost = {
  id: string;
  title: string | null;
  content: string;
  type: string;
  status: string;
  isPinned: boolean;
  commentsLocked: boolean;
  createdAt: string;
  author: { name: string; role: string };
  forumCategory: { name: string } | null;
  _count: { comments: number; shares: number };
};

export type CommunityCategory = {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  _count: { posts: number };
};

export function OfficialPostPreview({
  type,
  title,
  content,
  showScripture,
  scriptureReference,
  imagePreview,
  pollOptions,
}: {
  type: string;
  title: string;
  content: string;
  showScripture: boolean;
  scriptureReference: string;
  imagePreview: string | null;
  pollOptions: string[];
}) {
  return (
    <aside className="xl:sticky xl:top-5 xl:self-start">
      <p className="label">Live preview</p>
      <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-sm">
        <div className="p-5">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-full bg-navigation text-white">
              <ShieldCheck size={19} />
            </span>
            <div>
              <p className="font-semibold">
                Lumina Admin
                <span className="ml-1 rounded-full bg-brandSoft px-2 py-0.5 text-[10px] uppercase tracking-wide text-brand">
                  Official Lumina
                </span>
              </p>
              <p className="text-xs text-muted">Just now · {type.replaceAll("_", " ").toLowerCase()}</p>
            </div>
          </div>
          <h3 className="mt-4 text-lg font-semibold">{title || "Your official post title"}</h3>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted">
            {content || "Your message will appear here as you type."}
          </p>
          {showScripture && scriptureReference ? (
            <div className="mt-4 rounded-2xl border border-line bg-paper p-4">
              <p className="text-sm font-semibold text-brand">📖 {scriptureReference}</p>
              <p className="mt-1 text-xs text-muted">Tap to read chapter</p>
            </div>
          ) : null}
        </div>
        {imagePreview ? (
          <Image
            src={imagePreview}
            alt="Official post preview"
            width={1000}
            height={700}
            unoptimized
            className="max-h-80 w-full object-cover"
          />
        ) : null}
        {type === "POLL" ? (
          <div className="space-y-2 border-t border-line p-5">
            {pollOptions.filter(Boolean).length ? (
              pollOptions.filter(Boolean).map((option, index) => (
                <div
                  key={`${option}-${index}`}
                  className="rounded-xl border border-line bg-paper px-4 py-3 text-sm font-medium"
                >
                  {option}
                </div>
              ))
            ) : (
              <p className="text-sm text-muted">Poll choices will appear here.</p>
            )}
          </div>
        ) : null}
      </div>
    </aside>
  );
}

export function ManagedPostList({
  posts,
  busy,
  onControl,
}: {
  posts: ManagedPost[];
  busy: boolean;
  onControl: (id: string, body: unknown) => void;
}) {
  return (
    <section>
      <p className="eyebrow">Publishing and forum controls</p>
      <h2 className="mt-2 text-2xl font-semibold">Recent official posts and discussions</h2>
      <div className="mt-5 space-y-3">
        {posts.length ? (
          posts.map((post) => (
            <article key={post.id} className="card p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap gap-2">
                    <span className="chip">{post.type.replaceAll("_", " ")}</span>
                    <span className="chip">{post.status}</span>
                    {post.isPinned ? <span className="chip !bg-goldSoft !text-ink">Pinned</span> : null}
                    {post.commentsLocked ? <span className="chip !bg-claySoft !text-clay">Comments closed</span> : null}
                  </div>
                  <h3 className="mt-3 font-semibold">{post.title || post.content.slice(0, 90)}</h3>
                  <p className="mt-1 text-xs text-muted">
                    {post.author.role === "ADMIN" ? "Lumina Admin" : post.author.name}
                    {post.forumCategory ? ` · ${post.forumCategory.name}` : ""} · {post._count.comments} comments ·{" "}
                    {post._count.shares} reposts
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    className="btn-quiet border border-line"
                    disabled={busy}
                    onClick={() => onControl(post.id, { isPinned: !post.isPinned })}
                  >
                    <Pin size={16} />
                    {post.isPinned ? "Unpin" : "Pin"}
                  </button>
                  <button
                    className="btn-quiet border border-line"
                    disabled={busy}
                    onClick={() => onControl(post.id, { commentsLocked: !post.commentsLocked })}
                  >
                    {post.commentsLocked ? <Unlock size={16} /> : <Lock size={16} />}{" "}
                    {post.commentsLocked ? "Open replies" : "Close replies"}
                  </button>
                  <button
                    className="btn-quiet border border-line"
                    disabled={busy}
                    onClick={() => onControl(post.id, { status: post.status === "VISIBLE" ? "HIDDEN" : "VISIBLE" })}
                  >
                    {post.status === "VISIBLE" ? "Unpublish" : "Publish"}
                  </button>
                </div>
              </div>
            </article>
          ))
        ) : (
          <div className="paper-card p-8 text-center text-sm text-muted">
            No official posts or forum discussions yet.
          </div>
        )}
      </div>
    </section>
  );
}

export function CategoryControls({
  categories,
  busy,
  onToggle,
}: {
  categories: CommunityCategory[];
  busy: boolean;
  onToggle: (id: string, isActive: boolean) => void;
}) {
  return (
    <section>
      <p className="eyebrow">Forum structure</p>
      <h2 className="mt-2 text-2xl font-semibold">Discussion categories</h2>
      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {categories.map((category) => (
          <article key={category.id} className="card flex items-start gap-4 p-5">
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold">{category.name}</h3>
              <p className="mt-1 text-sm leading-6 text-muted">{category.description}</p>
              <p className="mt-2 text-xs text-muted">{category._count.posts} discussions</p>
            </div>
            <button
              className={category.isActive ? "btn-secondary" : "btn-primary"}
              disabled={busy}
              onClick={() => onToggle(category.id, !category.isActive)}
            >
              {category.isActive ? "Pause" : "Activate"}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
