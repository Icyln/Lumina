import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { ResourceForm } from "@/features/admin/resource-form";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function EditResourcePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const resource = await prisma.christianResource.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      creator: true,
      type: true,
      source: true,
      description: true,
      topic: true,
      difficulty: true,
      externalUrl: true,
      sourcePageUrl: true,
      thumbnailUrl: true,
      seriesTitle: true,
      sequenceNumber: true,
      durationMinutes: true,
      readingMinutes: true,
      pageCount: true,
      featured: true,
      sortOrder: true,
      status: true,
      copyrightStatus: true,
      copyrightNote: true,
      coverStorageName: true,
    },
  });
  if (!resource) notFound();
  return (
    <div className="space-y-6">
      <Link href="/admin/resources" className="inline-flex items-center gap-2 text-sm font-semibold text-brand">
        <ArrowLeft size={16} />
        Back to content
      </Link>
      <header>
        <p className="eyebrow">Content record</p>
        <h1 className="page-title mt-3">{resource.title}</h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
          Review the live preview, update the official-source metadata, and control publication.
        </p>
      </header>
      <ResourceForm resource={{ ...resource, hasCover: Boolean(resource.coverStorageName) }} />
    </div>
  );
}
