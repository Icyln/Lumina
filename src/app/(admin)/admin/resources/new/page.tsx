import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ResourceForm } from "@/features/admin/resource-form";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Add Resource" };
export default async function NewResourcePage() {
  await requireAdmin();
  return (
    <div className="space-y-6">
      <Link href="/admin/resources" className="inline-flex items-center gap-2 text-sm font-semibold text-brand">
        <ArrowLeft size={16} />
        Back to content
      </Link>
      <header>
        <p className="eyebrow">New Discover content</p>
        <h1 className="page-title mt-3">Add resource</h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
          Start with the essential metadata and official source. Keep it as a draft until the preview is ready.
        </p>
      </header>
      <ResourceForm />
    </div>
  );
}
