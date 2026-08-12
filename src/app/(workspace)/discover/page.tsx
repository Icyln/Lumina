import Link from "next/link";
import {
  ArrowRight,
  BookOpenText,
  Bookmark,
  HandHelping,
  Headphones,
  ListVideo,
  Newspaper,
  PlayCircle,
  Search,
} from "lucide-react";
import { ResourceCard } from "@/components/resources/resource-card";
import { ResourceCover } from "@/components/resources/resource-cover";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resourceTypeLabel } from "@/lib/resources";

export const metadata = { title: "Discover" };

const types = ["VIDEO", "PODCAST", "ARTICLE", "BOOK"] as const;
const difficulties = ["ALL_LEVELS", "BEGINNER", "INTERMEDIATE", "ADVANCED"] as const;
type DiscoverFilters = {
  q?: string;
  type?: string;
  topic?: string;
  creator?: string;
  difficulty?: string;
  saved?: string;
};

const sections = [
  {
    type: "VIDEO",
    label: "Animated videos",
    title: "Learn the Bible as a connected story",
    description:
      "Follow an ordered visual path from BibleProject, beginning with the story and literary design of Scripture.",
    icon: ListVideo,
    surface: "bg-brandSoft text-brand",
  },
  {
    type: "PODCAST",
    label: "Podcasts",
    title: "Go deeper through conversation",
    description: "Long-form BibleProject discussions for historical, literary, and theological context.",
    icon: Headphones,
    surface: "bg-purpleSoft text-purple",
  },
  {
    type: "ARTICLE",
    label: "Articles",
    title: "Read a focused explanation",
    description: "Short BibleProject articles that clarify how the Bible was formed, unified, and centered on Jesus.",
    icon: Newspaper,
    surface: "bg-blueSoft text-blue",
  },
  {
    type: "BOOK",
    label: "PDF books",
    title: "Continue with a longer read",
    description: "Official PDF downloads from Glory to God Ministries, labeled by reading level.",
    icon: BookOpenText,
    surface: "bg-claySoft text-clay",
  },
] as const;

export default async function DiscoverPage({ searchParams }: { searchParams: Promise<DiscoverFilters> }) {
  const user = await requireUser();
  const filters = await searchParams;
  const query = filters.q?.trim() || "";
  const type = types.includes(filters.type as (typeof types)[number])
    ? (filters.type as (typeof types)[number])
    : undefined;
  const difficulty = difficulties.includes(filters.difficulty as (typeof difficulties)[number])
    ? (filters.difficulty as (typeof difficulties)[number])
    : undefined;
  const baseWhere = { status: "PUBLISHED" as const, type: { in: [...types] } };
  const [topics, creators, resources] = await Promise.all([
    prisma.christianResource.findMany({
      where: baseWhere,
      distinct: ["topic"],
      select: { topic: true },
      orderBy: { topic: "asc" },
    }),
    prisma.christianResource.findMany({
      where: baseWhere,
      distinct: ["creator"],
      select: { creator: true },
      orderBy: { creator: "asc" },
    }),
    prisma.christianResource.findMany({
      where: {
        ...baseWhere,
        ...(query
          ? {
              OR: [
                { title: { contains: query, mode: "insensitive" as const } },
                { creator: { contains: query, mode: "insensitive" as const } },
                { description: { contains: query, mode: "insensitive" as const } },
                { topic: { contains: query, mode: "insensitive" as const } },
              ],
            }
          : {}),
        ...(type ? { type } : {}),
        ...(difficulty ? { difficulty } : {}),
        ...(filters.topic ? { topic: filters.topic } : {}),
        ...(filters.creator ? { creator: filters.creator } : {}),
        ...(filters.saved === "1" ? { savedBy: { some: { userId: user.id } } } : {}),
      },
      include: { savedBy: { where: { userId: user.id }, select: { id: true, completedAt: true } } },
      orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { sequenceNumber: "asc" }, { publishedAt: "desc" }],
    }),
  ]);
  const unfiltered = !query && !type && !filters.topic && !filters.creator && !difficulty && filters.saved !== "1";
  const pathway = resources
    .filter((item) => item.type === "VIDEO" && item.seriesTitle === "How to Read the Bible")
    .sort((a, b) => (a.sequenceNumber || 999) - (b.sequenceNumber || 999));
  const completedCount = pathway.filter((item) => item.savedBy.some((saved) => saved.completedAt)).length;
  const nextLesson = pathway.find((item) => !item.savedBy.some((saved) => saved.completedAt)) || pathway[0];
  const filtered = Object.values(filters).some(Boolean);

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="eyebrow">Admin-curated learning</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">Discover</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            Follow thoughtful learning paths from trusted official sources. Lumina organizes the journey and tracks your
            progress without copying third-party media.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/contribute" className="btn-secondary">
            <HandHelping size={17} />
            Contribute
          </Link>
          <Link href="?saved=1" className="btn-secondary">
            <Bookmark size={17} />
            Saved resources
          </Link>
        </div>
      </header>

      <form
        className="card grid gap-2.5 p-3 md:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_145px_150px_170px_150px_auto]"
        action="/discover"
      >
        <label className="flex items-center gap-2 rounded-xl border border-line bg-paper px-3 md:col-span-2 xl:col-span-1">
          <Search size={17} className="text-muted" />
          <input
            name="q"
            defaultValue={query}
            className="h-11 w-full bg-transparent text-sm outline-none"
            placeholder="Search title, creator or topic"
          />
        </label>
        <select className="field" name="type" defaultValue={type || ""} aria-label="Resource type">
          <option value="">All types</option>
          {types.map((item) => (
            <option key={item} value={item}>
              {resourceTypeLabel(item)}
            </option>
          ))}
        </select>
        <select className="field" name="topic" defaultValue={filters.topic || ""} aria-label="Topic">
          <option value="">All topics</option>
          {topics.map(({ topic }) => (
            <option key={topic}>{topic}</option>
          ))}
        </select>
        <select className="field" name="creator" defaultValue={filters.creator || ""} aria-label="Creator">
          <option value="">All creators</option>
          {creators.map(({ creator }) => (
            <option key={creator}>{creator}</option>
          ))}
        </select>
        <select className="field" name="difficulty" defaultValue={difficulty || ""} aria-label="Difficulty">
          <option value="">All levels</option>
          {difficulties.map((item) => (
            <option key={item} value={item}>
              {resourceTypeLabel(item)}
            </option>
          ))}
        </select>
        <button className="btn-primary">Filter</button>
        {filters.saved === "1" ? <input type="hidden" name="saved" value="1" /> : null}
      </form>

      {unfiltered && nextLesson ? (
        <section className="overflow-hidden rounded-xl2 border border-line bg-paper shadow-card">
          <div className="grid lg:grid-cols-[1.15fr_.85fr]">
            <div className="p-5 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-brandSoft text-brand">
                  <PlayCircle size={19} />
                </span>
                <div>
                  <p className="eyebrow">Guided learning path</p>
                  <p className="text-xs font-semibold text-muted">BibleProject · 11 short lessons</p>
                </div>
              </div>
              <h2 className="mt-5 max-w-xl text-2xl font-bold tracking-tight sm:text-3xl">How to Read the Bible</h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
                Start with the Bible’s unified story, then learn how narrative and poetry communicate meaning. Complete
                each lesson at your own pace.
              </p>
              <div className="mt-5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>
                    {completedCount} of {pathway.length} lessons completed
                  </span>
                  <span className="text-brand">{Math.round((completedCount / pathway.length) * 100)}%</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-brandSoft">
                  <div
                    className="h-full rounded-full bg-brand"
                    style={{ width: `${(completedCount / pathway.length) * 100}%` }}
                  />
                </div>
              </div>
              <Link href={`/discover/${nextLesson.slug}`} className="btn-primary mt-5">
                {completedCount ? "Continue path" : "Start lesson one"}
                <ArrowRight size={16} />
              </Link>
            </div>
            <ResourceCover
              id={nextLesson.id}
              type={nextLesson.type}
              title={nextLesson.title}
              hasCover={Boolean(nextLesson.coverStorageName)}
              thumbnailUrl={nextLesson.thumbnailUrl}
              className="min-h-[240px] lg:min-h-full"
            />
          </div>
        </section>
      ) : null}

      {!unfiltered ? (
        <section>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">{filters.saved === "1" ? "Your saved list" : "Browse results"}</p>
              <h2 className="mt-1.5 text-2xl font-semibold">
                {resources.length} resource{resources.length === 1 ? "" : "s"}
              </h2>
            </div>
            {filtered ? (
              <Link className="text-sm font-semibold text-brand" href="/discover">
                Clear filters
              </Link>
            ) : null}
          </div>
          {resources.length ? (
            <div className="mt-4 grid auto-rows-fr gap-4 md:grid-cols-2 xl:grid-cols-3">
              {resources.map((resource) => (
                <ResourceCard key={resource.id} resource={resource} />
              ))}
            </div>
          ) : (
            <div className="paper-card mt-4 p-10 text-center">
              <Search className="mx-auto text-brand" size={28} />
              <h3 className="mt-3 text-xl font-semibold">No resources match</h3>
              <p className="mt-2 text-sm text-muted">Try a different creator, topic, type, level, or search term.</p>
            </div>
          )}
        </section>
      ) : (
        sections.map((section) => {
          const items = resources.filter((item) => item.type === section.type);
          const Icon = section.icon;
          if (!items.length) return null;
          return (
            <section key={section.type}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${section.surface}`}>
                    <Icon size={18} />
                  </span>
                  <div>
                    <p className="eyebrow">{section.label}</p>
                    <h2 className="mt-0.5 text-xl font-semibold sm:text-2xl">{section.title}</h2>
                    <p className="mt-1 max-w-2xl text-sm leading-5 text-muted">{section.description}</p>
                  </div>
                </div>
                <Link href={`/discover?type=${section.type}`} className="shrink-0 text-sm font-semibold text-brand">
                  View all <ArrowRight className="inline" size={15} />
                </Link>
              </div>
              <div className="mt-4 grid auto-rows-fr gap-4 md:grid-cols-2 xl:grid-cols-3">
                {items.slice(0, 3).map((resource) => (
                  <ResourceCard key={resource.id} resource={resource} />
                ))}
              </div>
            </section>
          );
        })
      )}

      {unfiltered ? (
        <section className="grid gap-3 rounded-xl2 border border-line bg-surface p-5 sm:grid-cols-2">
          <div>
            <p className="text-sm font-bold text-ink">About these sources</p>
            <p className="mt-1 text-xs leading-5 text-muted">
              Videos, podcasts, and articles open on BibleProject. PDF books use official Glory to God Ministries
              download links. Copyright remains with each publisher.
            </p>
          </div>
          <div className="flex items-center gap-4 sm:justify-end">
            <a
              className="text-sm font-semibold text-brand"
              href="https://bibleproject.com/"
              target="_blank"
              rel="noreferrer"
            >
              BibleProject
            </a>
            <a
              className="text-sm font-semibold text-brand"
              href="https://glorytogod.org/books/"
              target="_blank"
              rel="noreferrer"
            >
              Glory to God books
            </a>
          </div>
        </section>
      ) : null}
    </div>
  );
}
