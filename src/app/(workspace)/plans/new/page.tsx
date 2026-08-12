import Link from "next/link";
import { CustomPlanForm } from "@/features/plans/custom-plan-form";

export const metadata = { title: "Create Reading Plan" };

export default function NewPlanPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <Link href="/plans" className="text-sm font-semibold text-brand">
        ← Back to reading plans
      </Link>
      <header>
        <p className="eyebrow">Your own reading path</p>
        <h1 className="page-title mt-3">Create a reading plan</h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
          Choose one Bible book and a comfortable daily pace. Lumina will create the schedule without adding pressure or
          public targets.
        </p>
      </header>
      <CustomPlanForm />
    </div>
  );
}
