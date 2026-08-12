import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, Clock3, Plus, Route } from "lucide-react";
import { StartPlanButton } from "@/features/plans/start-plan-button";
import { ProgressBar } from "@/components/ui/progress-bar";
import { SectionHeading } from "@/components/ui/section-heading";
import { figureBySlug } from "@/config/figures";
import { requireUser } from "@/lib/auth";
import { getActivePlan } from "@/lib/plans";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Reading Plans" };

export default async function PlansPage() {
  const user = await requireUser();
  const [plans, active] = await Promise.all([
    prisma.readingPlan.findMany({
      where: { OR: [{ isCustom: false }, { ownerId: user.id }] },
      orderBy: [{ isCustom: "asc" }, { durationDays: "asc" }],
    }),
    getActivePlan(user.id),
  ]);

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Guided reading</p>
          <h1 className="page-title mt-3">Reading plans</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
            Choose a clear path through Scripture. Plans adjust your daily focus without turning missed days into
            failure.
          </p>
        </div>
        <Link href="/plans/new" className="btn-secondary shrink-0">
          <Plus size={18} />
          Create your own
        </Link>
      </header>

      {active ? (
        <section className="overflow-hidden rounded-xl3 border border-line bg-navigation text-white">
          <div className="grid lg:grid-cols-[1fr_320px]">
            <div className="p-7 sm:p-9">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/55">Current plan</p>
              <h2 className="mt-3 text-4xl font-semibold">{active.plan.title}</h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-white/70">
                Today: {active.today.title} · {active.today.book} {active.today.chapterStart}
                {active.today.chapterEnd > active.today.chapterStart ? `–${active.today.chapterEnd}` : ""}
              </p>
              <div className="mt-7 max-w-xl">
                <ProgressBar
                  value={active.percentage}
                  label={`${active.completion} of ${active.plan.durationDays} days`}
                />
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href={`/bible?book=${encodeURIComponent(active.today.book)}&chapter=${active.today.chapterStart}`}
                  className="btn-primary bg-paper text-navigation"
                >
                  Open today’s reading <ArrowRight size={18} />
                </Link>
                <Link
                  href={`/plans/${active.plan.slug}`}
                  className="btn-quiet text-white hover:bg-white/10 hover:text-white"
                >
                  View schedule
                </Link>
              </div>
            </div>
            <div className="relative min-h-[280px] bg-[#d9d1c1]">
              {active.plan.coverFigureSlug && figureBySlug[active.plan.coverFigureSlug] ? (
                <Image
                  src={figureBySlug[active.plan.coverFigureSlug].imagePath}
                  alt=""
                  fill
                  className="object-contain object-bottom"
                  sizes="320px"
                />
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      <SectionHeading
        eyebrow="Plan library"
        title="Choose your next path"
        description="Each plan includes daily readings, an estimated pace, and a reflection prompt."
      />

      <div className="grid auto-rows-fr gap-5 md:grid-cols-2 xl:grid-cols-3">
        {plans.map((plan) => {
          const art = plan.coverFigureSlug ? figureBySlug[plan.coverFigureSlug] : null;
          return (
            <article key={plan.id} className="card flex h-full flex-col overflow-hidden">
              <div className="relative h-56 shrink-0 bg-[#e7dece]">
                {art ? (
                  <Image
                    src={art.imagePath}
                    alt=""
                    fill
                    className="object-contain object-bottom"
                    sizes="(max-width:768px) 100vw, 33vw"
                  />
                ) : null}
                <span className="absolute left-4 top-4 rounded-full bg-paper px-3 py-1 text-xs font-semibold text-brand">
                  {plan.isCustom ? "Your plan" : plan.category}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-6">
                <h2 className="min-h-[3.5rem] text-2xl font-semibold leading-7">{plan.title}</h2>
                <p className="mt-3 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-muted">{plan.description}</p>
                <div className="mt-5 flex min-h-10 flex-wrap content-start gap-x-4 gap-y-2 text-xs font-semibold text-muted">
                  <span className="flex items-center gap-1.5">
                    <CalendarDays size={15} />
                    {plan.durationDays} days
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock3 size={15} />
                    {plan.estimatedMinutes} min/day
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Route size={15} />
                    Guided
                  </span>
                </div>
                <div className="mt-auto flex items-center gap-3 pt-6">
                  <StartPlanButton planId={plan.id} active={active?.planId === plan.id} />
                  <Link className="btn-quiet" href={`/plans/${plan.slug}`}>
                    Preview
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
