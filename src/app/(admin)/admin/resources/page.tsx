import Link from "next/link";
import { FilePlus2, Search } from "lucide-react";
import { CommunityModeration } from "@/features/admin/community-moderation";
import { CommunityPublishing } from "@/features/admin/community-publishing";
import { ResourceCover } from "@/components/resources/resource-cover";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resourceSourceLabel, resourceTypeLabel } from "@/lib/resources";

export const metadata = { title: "Content Management" };
const types = ["VIDEO", "PODCAST", "ARTICLE", "BOOK"] as const;

export default async function ResourcesAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; type?: string; view?: string; section?: string }>;
}) {
  await requireAdmin();
  const filters = await searchParams;
  if (filters.view === "community") {
    const [reports, appeals, managedPosts, categories] = await Promise.all([
      prisma.communityReport.findMany({
        where: { status: { in: ["OPEN", "REVIEWING"] } },
        include: {
          reporter: { select: { name: true, email: true } },
          post: {
            select: {
              id: true,
              content: true,
              media: { select: { id: true, kind: true } },
              author: { select: { id: true, name: true, email: true, communityStatus: true } },
            },
          },
          comment: {
            select: {
              id: true,
              content: true,
              postId: true,
              author: { select: { id: true, name: true, email: true, communityStatus: true } },
            },
          },
          message: {
            select: {
              id: true,
              content: true,
              conversationId: true,
              sender: { select: { id: true, name: true, email: true, communityStatus: true } },
            },
          },
        },
        orderBy: { createdAt: "asc" },
        take: 100,
      }),
      prisma.communityAppeal.findMany({
        where: { status: "OPEN" },
        include: {
          user: { select: { id: true, name: true, email: true, communityStatus: true } },
          action: { select: { action: true, reason: true, createdAt: true } },
        },
        orderBy: { createdAt: "asc" },
        take: 100,
      }),
      prisma.communityPost.findMany({
        where: { OR: [{ author: { role: "ADMIN" } }, { type: "DISCUSSION" }] },
        include: {
          author: { select: { name: true, role: true } },
          forumCategory: { select: { name: true } },
          _count: { select: { comments: true, shares: true } },
        },
        orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
        take: 80,
      }),
      prisma.communityForumCategory.findMany({
        include: { _count: { select: { posts: true } } },
        orderBy: { sortOrder: "asc" },
      }),
    ]);
    const moderation = filters.section === "moderation";
    return (
      <div className="space-y-7">
        <header>
          <p className="eyebrow">Community administration</p>
          <h1 className="page-title mt-3">Content management</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
            Publish official Community content, manage discussions and categories, and review safety reports without
            expanding the Admin role model.
          </p>
        </header>
        <nav className="flex flex-wrap gap-2 rounded-xl border border-line bg-paper p-1">
          <Link
            href="/admin/resources"
            className="rounded-lg px-4 py-2.5 text-sm font-semibold text-muted hover:bg-parchment"
          >
            Discover resources
          </Link>
          <Link
            href="/admin/resources?view=community"
            className="rounded-lg bg-brandSoft px-4 py-2.5 text-sm font-semibold text-brandDark"
          >
            Community controls
          </Link>
        </nav>
        <nav className="flex border-b border-line">
          <Link
            href="/admin/resources?view=community"
            className={`flex-1 border-b-2 px-4 py-3 text-center text-sm font-semibold ${!moderation ? "border-brand text-brand" : "border-transparent text-muted"}`}
          >
            Publishing & forums
          </Link>
          <Link
            href="/admin/resources?view=community&section=moderation"
            className={`flex-1 border-b-2 px-4 py-3 text-center text-sm font-semibold ${moderation ? "border-brand text-brand" : "border-transparent text-muted"}`}
          >
            Moderation queue · {reports.length + appeals.length}
          </Link>
        </nav>
        {moderation ? (
          <CommunityModeration
            reports={reports.map((item) => ({ ...item, createdAt: item.createdAt.toISOString() }))}
            appeals={appeals.map((item) => ({
              ...item,
              createdAt: item.createdAt.toISOString(),
              action: item.action ? { ...item.action, createdAt: item.action.createdAt.toISOString() } : null,
            }))}
          />
        ) : (
          <CommunityPublishing
            posts={managedPosts.map((post) => ({ ...post, createdAt: post.createdAt.toISOString() }))}
            categories={categories}
          />
        )}
      </div>
    );
  }
  const query = filters.q?.trim() || "";
  const type = types.includes(filters.type as (typeof types)[number])
    ? (filters.type as (typeof types)[number])
    : undefined;
  const status = ["DRAFT", "PUBLISHED", "ARCHIVED"].includes(filters.status || "")
    ? (filters.status as "DRAFT" | "PUBLISHED" | "ARCHIVED")
    : undefined;
  const [resources, counts] = await Promise.all([
    prisma.christianResource.findMany({
      where: {
        ...(query
          ? {
              OR: [
                { title: { contains: query, mode: "insensitive" } },
                { creator: { contains: query, mode: "insensitive" } },
                { seriesTitle: { contains: query, mode: "insensitive" } },
              ],
            }
          : {}),
        ...(status ? { status } : {}),
        ...(type ? { type } : {}),
      },
      include: {
        createdBy: { select: { name: true, role: true, contributorStatus: true } },
        _count: { select: { savedBy: true } },
      },
      orderBy: [{ status: "asc" }, { type: "asc" }, { sortOrder: "asc" }, { sequenceNumber: "asc" }],
    }),
    prisma.christianResource.groupBy({ by: ["type"], where: { type: { in: [...types] } }, _count: { _all: true } }),
  ]);
  const count = (item: string) => counts.find((entry) => entry.type === item)?._count._all || 0;
  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Discover administration</p>
          <h1 className="page-title mt-3">Content management</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
            Curate ordered BibleProject learning content and official Glory to God PDF links. Preview every thumbnail
            and source before publishing.
          </p>
        </div>
        <Link href="/admin/resources/new" className="btn-primary">
          <FilePlus2 size={18} />
          Add resource
        </Link>
      </header>
      <nav className="flex flex-wrap gap-2 rounded-xl border border-line bg-paper p-1">
        <Link
          href="/admin/resources"
          className="rounded-lg bg-brandSoft px-4 py-2.5 text-sm font-semibold text-brandDark"
        >
          Discover resources
        </Link>
        <Link
          href="/admin/resources?view=community"
          className="rounded-lg px-4 py-2.5 text-sm font-semibold text-muted hover:bg-parchment"
        >
          Community moderation
        </Link>
      </nav>
      <nav className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {types.map((item) => (
          <Link
            key={item}
            href={`/admin/resources?type=${item}`}
            className={`rounded-xl border p-4 transition ${type === item ? "border-brand bg-brandSoft" : "border-line bg-paper hover:border-brand"}`}
          >
            <span className="text-xs font-bold uppercase tracking-[0.13em] text-muted">{resourceTypeLabel(item)}</span>
            <span className="mt-2 block text-2xl font-bold">{count(item)}</span>
          </Link>
        ))}
      </nav>
      <form className="card grid gap-3 p-4 md:grid-cols-[1fr_180px_190px_auto]">
        <label className="flex items-center gap-2 rounded-xl border border-line bg-paper px-3">
          <Search size={17} className="text-muted" />
          <input
            name="q"
            defaultValue={query}
            className="h-11 w-full bg-transparent text-sm outline-none"
            placeholder="Search title, creator or series"
          />
        </label>
        <select className="field" name="status" defaultValue={status || ""}>
          <option value="">All statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="PUBLISHED">Published</option>
          <option value="ARCHIVED">Archived</option>
        </select>
        <select className="field" name="type" defaultValue={type || ""}>
          <option value="">All content types</option>
          {types.map((item) => (
            <option key={item} value={item}>
              {resourceTypeLabel(item)}
            </option>
          ))}
        </select>
        <button className="btn-primary">Filter</button>
      </form>
      {resources.length ? (
        <div className="grid auto-rows-fr gap-5 md:grid-cols-2 xl:grid-cols-3">
          {resources.map((resource) => (
            <article key={resource.id} className="card flex h-full flex-col overflow-hidden">
              <ResourceCover
                id={resource.id}
                type={resource.type}
                title={resource.title}
                hasCover={Boolean(resource.coverStorageName)}
                thumbnailUrl={resource.thumbnailUrl}
                className={resource.type === "BOOK" ? "h-60" : "aspect-video min-h-0"}
              />
              <div className="flex flex-1 flex-col p-5">
                <div className="flex flex-wrap gap-2">
                  <span
                    className={
                      resource.status === "PUBLISHED"
                        ? "chip !bg-brandSoft !text-brand"
                        : resource.status === "ARCHIVED"
                          ? "chip !bg-claySoft !text-clay"
                          : "chip !bg-goldSoft !text-ink"
                    }
                  >
                    {resourceTypeLabel(resource.status)}
                  </span>
                  {resource.featured ? <span className="chip">Featured</span> : null}
                </div>
                {resource.seriesTitle ? (
                  <p className="mt-4 text-xs font-bold uppercase tracking-[0.13em] text-subtle">
                    {resource.seriesTitle}
                    {resource.sequenceNumber ? ` · Part ${resource.sequenceNumber}` : ""}
                  </p>
                ) : null}
                <h2 className="mt-3 min-h-14 text-xl font-bold">{resource.title}</h2>
                <p className="mt-1 text-sm text-muted">
                  {resource.creator} · {resourceSourceLabel(resource.source)}
                </p>
                {resource.createdBy.role === "USER" ? (
                  <p className="mt-2 text-xs font-semibold text-brand">
                    Contributor submission · {resource.createdBy.name}
                  </p>
                ) : null}
                <div className="mt-4 flex items-center justify-between text-xs text-muted">
                  <span>{resource._count.savedBy} saves</span>
                  <span>Updated {resource.updatedAt.toLocaleDateString()}</span>
                </div>
                <Link href={`/admin/resources/${resource.id}`} className="btn-secondary mt-auto !mt-5 w-full">
                  Edit and preview
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="paper-card p-12 text-center">
          <FilePlus2 className="mx-auto text-brand" size={32} />
          <h2 className="mt-4 text-2xl font-semibold">No resources match</h2>
          <p className="mt-2 text-sm text-muted">Change the filters or create a new curated resource.</p>
        </div>
      )}
    </div>
  );
}
