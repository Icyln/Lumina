import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ContributorPanel } from "@/features/contributor/contributor-panel";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Contribute to Discover" };

export default async function ContributePage() {
  const user = await requireUser();
  const submissions = await prisma.christianResource.findMany({
    where: { createdById: user.id },
    select: { id: true, title: true, type: true, status: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
    take: 30,
  });
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/discover" className="inline-flex items-center gap-2 text-sm font-semibold text-brand">
        <ArrowLeft size={16} />
        Back to Discover
      </Link>
      <ContributorPanel
        status={user.contributorStatus}
        submissions={submissions.map((item) => ({ ...item, updatedAt: item.updatedAt.toISOString() }))}
      />
    </div>
  );
}
