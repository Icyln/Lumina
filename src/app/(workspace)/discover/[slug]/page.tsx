import Link from "next/link";
import { ArrowLeft, BadgeCheck, CalendarDays, Clock3, ExternalLink, ListOrdered } from "lucide-react";
import { notFound } from "next/navigation";
import { ResourceCover } from "@/components/resources/resource-cover";
import { ResourceActions } from "@/features/discover/resource-actions";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resourceEmbedUrl, resourceSourceLabel, resourceTypeLabel } from "@/lib/resources";

export default async function ResourcePage({ params }: { params: Promise<{ slug: string }> }) {
  const user = await requireUser();
  const { slug } = await params;
  const resource = await prisma.christianResource.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: { savedBy: { where: { userId: user.id }, select: { id: true, lastOpenedAt: true, completedAt: true } } },
  });
  if (!resource) notFound();
  const saved = resource.savedBy[0];
  const embed = resourceEmbedUrl(resource.externalUrl);
  const time = resource.durationMinutes
    ? `${resource.durationMinutes} minutes`
    : resource.readingMinutes
      ? `${resource.readingMinutes} minute read`
      : resource.pageCount
        ? `${resource.pageCount} pages`
        : null;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link href="/discover" className="inline-flex items-center gap-2 text-sm font-semibold text-brand">
        <ArrowLeft size={16} />
        Back to Discover
      </Link>
      <article className="overflow-hidden rounded-xl3 border border-line bg-paper shadow-card">
        <div className="grid lg:grid-cols-[420px_1fr]">
          <ResourceCover
            id={resource.id}
            type={resource.type}
            title={resource.title}
            hasCover={Boolean(resource.coverStorageName)}
            thumbnailUrl={resource.thumbnailUrl}
            className={resource.type === "BOOK" ? "min-h-[520px]" : "min-h-[340px] lg:min-h-full"}
          />
          <div className="p-7 sm:p-10">
            <div className="flex flex-wrap gap-2">
              <span className="chip">{resourceTypeLabel(resource.type)}</span>
              <span className="chip">{resource.topic}</span>
              <span className="chip">{resourceTypeLabel(resource.difficulty)}</span>
              {resource.featured ? <span className="chip !border-gold !bg-goldSoft !text-ink">Featured</span> : null}
            </div>
            {resource.seriesTitle ? (
              <p className="mt-6 text-xs font-bold uppercase tracking-[0.16em] text-brand">{resource.seriesTitle}</p>
            ) : null}
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">{resource.title}</h1>
            <p className="mt-3 text-lg font-semibold text-brand">{resource.creator}</p>
            <div className="mt-5 flex flex-wrap gap-4 text-sm font-semibold text-muted">
              {resource.sequenceNumber ? (
                <span className="inline-flex items-center gap-2">
                  <ListOrdered size={17} />
                  Part {resource.sequenceNumber}
                </span>
              ) : null}
              {time ? (
                <span className="inline-flex items-center gap-2">
                  <Clock3 size={17} />
                  {time}
                </span>
              ) : null}
              <span>{resourceSourceLabel(resource.source)}</span>
            </div>
            <p className="mt-6 text-base leading-8 text-muted">{resource.description}</p>
            <div className="mt-7">
              <ResourceActions
                resourceId={resource.id}
                saved={Boolean(saved)}
                completed={Boolean(saved?.completedAt)}
                type={resource.type}
                source={resource.source}
              />
            </div>
            <div className="mt-8 grid gap-3 border-t border-line pt-6 text-sm text-muted sm:grid-cols-2">
              <span className="flex items-center gap-2">
                <BadgeCheck size={17} className="text-brand" />
                {resourceTypeLabel(resource.copyrightStatus)}
              </span>
              <span className="flex items-center gap-2">
                <CalendarDays size={17} className="text-brand" />
                Added {resource.createdAt.toLocaleDateString("en", { month: "long", year: "numeric" })}
              </span>
            </div>
            {resource.copyrightNote ? (
              <p className="mt-4 text-xs leading-5 text-subtle">{resource.copyrightNote}</p>
            ) : null}
            {resource.sourcePageUrl ? (
              <a
                href={resource.sourcePageUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-brand"
              >
                View publisher collection <ExternalLink size={14} />
              </a>
            ) : null}
          </div>
        </div>
      </article>
      {embed ? (
        <section className="card p-5 sm:p-7">
          <p className="eyebrow">Official player</p>
          <h2 className="mt-2 text-2xl font-semibold">Listen or watch without leaving Lumina</h2>
          <div className="mt-5 aspect-video overflow-hidden rounded-xl border border-line bg-navigation">
            <iframe
              src={embed.url}
              title={`${resource.title} official ${embed.kind} player`}
              className="h-full w-full"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              allowFullScreen
            />
          </div>
        </section>
      ) : null}
    </div>
  );
}
