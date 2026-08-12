import Link from "next/link";
import { ArrowUpRight, Bookmark, CheckCircle2, Clock3, ListOrdered } from "lucide-react";
import { ResourceCover } from "@/components/resources/resource-cover";
import { resourceSourceLabel, resourceTypeLabel } from "@/lib/resources";

export type ResourceCardItem = {
  id: string;
  slug: string;
  title: string;
  creator: string;
  type: string;
  source: string;
  description: string;
  topic: string;
  difficulty: string;
  coverStorageName: string | null;
  thumbnailUrl: string | null;
  seriesTitle: string | null;
  sequenceNumber: number | null;
  durationMinutes: number | null;
  readingMinutes: number | null;
  pageCount: number | null;
  featured: boolean;
  savedBy: Array<{ id: string; completedAt?: Date | null }>;
};

export function ResourceCard({ resource }: { resource: ResourceCardItem }) {
  const saved = resource.savedBy.length > 0;
  const completed = resource.savedBy.some((item) => Boolean(item.completedAt));
  const time = resource.durationMinutes
    ? `${resource.durationMinutes} min`
    : resource.readingMinutes
      ? `${resource.readingMinutes} min read`
      : resource.pageCount
        ? `${resource.pageCount} pages`
        : null;

  return (
    <article className="card flex h-full flex-col overflow-hidden">
      <ResourceCover
        id={resource.id}
        type={resource.type}
        title={resource.title}
        hasCover={Boolean(resource.coverStorageName)}
        thumbnailUrl={resource.thumbnailUrl}
        className={resource.type === "BOOK" ? "h-52" : "aspect-[16/8.6] min-h-0"}
      />
      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip">{resourceTypeLabel(resource.type)}</span>
          <span className="text-xs font-semibold text-brand">{resource.topic}</span>
          {completed ? (
            <span className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-success">
              <CheckCircle2 size={14} />
              Completed
            </span>
          ) : saved ? (
            <span className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-purple">
              <Bookmark size={13} fill="currentColor" />
              Saved
            </span>
          ) : null}
        </div>
        {resource.seriesTitle ? (
          <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.12em] text-subtle">{resource.seriesTitle}</p>
        ) : null}
        <h2 className="mt-1.5 min-h-12 text-lg font-bold leading-snug">{resource.title}</h2>
        <p className="mt-0.5 text-xs font-semibold text-muted">{resource.creator}</p>
        <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-muted">{resource.description}</p>
        <div className="mt-3 flex flex-wrap gap-2.5 text-[11px] font-semibold text-subtle">
          {resource.sequenceNumber ? (
            <span className="inline-flex items-center gap-1">
              <ListOrdered size={14} />
              Part {resource.sequenceNumber}
            </span>
          ) : null}
          {time ? (
            <span className="inline-flex items-center gap-1">
              <Clock3 size={14} />
              {time}
            </span>
          ) : null}
          <span>{resourceSourceLabel(resource.source)}</span>
        </div>
        <Link
          href={`/discover/${resource.slug}`}
          className="mt-auto inline-flex items-center gap-1.5 pt-3 text-sm font-semibold text-brand"
        >
          View resource <ArrowUpRight size={15} />
        </Link>
      </div>
    </article>
  );
}
