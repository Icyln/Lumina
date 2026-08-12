import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, Circle, Clock3 } from "lucide-react";
import { StartPlanButton } from "@/features/plans/start-plan-button";
import { CompletePlanDayButton } from "@/features/plans/complete-plan-day-button";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function PlanDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const user = await requireUser();
  const { slug } = await params;
  const plan = await prisma.readingPlan.findFirst({
    where: { slug, OR: [{ isCustom: false }, { ownerId: user.id }] },
    include: { days: { orderBy: { dayNumber: "asc" } } },
  });
  if (!plan) notFound();
  const userPlan = await prisma.userPlan.findUnique({
    where: { userId_planId: { userId: user.id, planId: plan.id } },
    include: { completedDays: true },
  });
  const completed = new Map(userPlan?.completedDays.map((d) => [d.planDayId, d]) || []);
  return (
    <div className="space-y-8">
      <header className="max-w-3xl">
        <p className="eyebrow">
          {plan.category} · {plan.durationDays} days
        </p>
        <h1 className="page-title mt-3">{plan.title}</h1>
        <p className="mt-4 text-lg leading-8 text-muted">{plan.description}</p>
        <div className="mt-6 flex items-center gap-3">
          <StartPlanButton planId={plan.id} active={userPlan?.status === "ACTIVE"} />
          <span className="chip">
            <Clock3 size={15} />
            {plan.estimatedMinutes} minutes a day
          </span>
        </div>
      </header>
      <section className="card overflow-hidden">
        <div className="border-b border-line bg-paper px-6 py-5">
          <h2 className="font-scripture text-2xl font-semibold">Plan schedule</h2>
        </div>
        <div className="divide-y divide-line">
          {plan.days.map((day) => {
            const record = completed.get(day.id);
            const done = Boolean(record?.completedAt);
            return (
              <article
                key={day.id}
                className="grid gap-4 px-5 py-5 md:grid-cols-[80px_1fr_auto] md:items-center sm:px-6"
              >
                <div className="flex items-center gap-3 text-sm font-semibold text-muted">
                  {done ? <CheckCircle2 className="text-success" size={20} /> : <Circle size={20} />}Day {day.dayNumber}
                </div>
                <div>
                  <h3 className="font-semibold">{day.title}</h3>
                  <p className="mt-1 text-sm text-muted">
                    {day.book} {day.chapterStart}
                    {day.chapterEnd > day.chapterStart ? `–${day.chapterEnd}` : ""}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-muted">{day.reflectionPrompt}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/bible?book=${encodeURIComponent(day.book)}&chapter=${day.chapterStart}`}
                    className="btn-secondary"
                  >
                    Read <ArrowRight size={16} />
                  </Link>
                  {record ? <CompletePlanDayButton userPlanDayId={record.id} completed={done} /> : null}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
