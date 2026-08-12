import Link from "next/link";
import { ArrowRight, BookCheck, BookOpen, Brain, Clock3, Library, NotebookPen, Route, Target } from "lucide-react";
import { FigureArt } from "@/components/figures/figure-art";
import { UserAvatar } from "@/components/layout/user-avatar";
import { TodaysJourney } from "@/features/dashboard/todays-journey";
import { requireUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/dashboard";
import { dateLabel, dayKey, weekDays } from "@/lib/dates";
import { firstName } from "@/lib/utils";
import { prisma } from "@/lib/prisma";
import { figureBackgroundBySlug } from "@/config/figures";

export const metadata = { title: "Today" };

export default async function TodayPage() {
  const user = await requireUser();
  const data = await getDashboardData(user.id);
  const todayKey = dayKey(new Date());
  const readingHref = data.activePlan?.today
    ? `/bible?book=${encodeURIComponent(data.activePlan.today.book)}&chapter=${data.activePlan.today.chapterStart}`
    : `/bible?book=${encodeURIComponent(user.lastReadBook || "John")}&chapter=${user.lastReadChapter || 1}`;
  const readDone = data.sessions.some((session) => dayKey(session.startedAt) === todayKey && session.completed);
  const reflectDone = Boolean(data.recentNote && dayKey(data.recentNote.createdAt) === todayKey);
  const rememberDone = data.memoryDue.length === 0;
  const booksExplored = new Set(data.progress.map((item) => item.book)).size;
  const chaptersThisMonth = await prisma.readingProgress.count({
    where: { userId: user.id, completedAt: { gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) } },
  });

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex items-start gap-4">
          <UserAvatar name={user.name} avatarUrl={user.avatarUrl} className="mt-1 size-14 text-base" />
          <div>
            <p className="eyebrow">{dateLabel()}</p>
            <h1 className="page-title mt-3">Good morning, {firstName(user.name)}</h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
              {data.activePlan
                ? `Continue your journey through ${data.activePlan.plan.title}.`
                : "Choose a passage, make room to respond, and carry one truth into your day."}
            </p>
          </div>
        </div>
        <Link href={readingHref} className="btn-primary">
          Begin today’s reading <ArrowRight size={18} />
        </Link>
      </header>

      <TodaysJourney
        readDone={readDone}
        reflectDone={reflectDone}
        rememberDone={rememberDone}
        readingHref={readingHref}
      />

      <div className="grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
        <section className="rounded-xl2 border border-[#315447] bg-navigation p-6 text-white shadow-card sm:p-8">
          <div className="flex items-start justify-between gap-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#A9CEBB]">Continue reading</p>
              <h2 className="mt-3 font-scripture text-3xl font-semibold text-white">
                {data.activePlan?.today
                  ? `${data.activePlan.today.book} ${data.activePlan.today.chapterStart}${data.activePlan.today.chapterEnd > data.activePlan.today.chapterStart ? `–${data.activePlan.today.chapterEnd}` : ""}`
                  : `${user.lastReadBook || "John"} ${user.lastReadChapter || 1}`}
              </h2>
              <p className="mt-2 text-sm font-semibold text-[#DCE7E0]">
                {data.activePlan?.today?.title || "Return to your most recent chapter"}
              </p>
            </div>
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white/10 text-white">
              <BookOpen size={23} />
            </span>
          </div>
          <div className="mt-7 grid gap-4 text-[#F5FAF7] sm:grid-cols-3">
            <div>
              <Clock3 size={18} className="text-gold" />
              <p className="mt-2 text-sm font-semibold">About {data.activePlan?.plan.estimatedMinutes || 8} minutes</p>
            </div>
            <div>
              <Route size={18} className="text-gold" />
              <p className="mt-2 text-sm font-semibold">
                {data.activePlan
                  ? `Day ${data.activePlan.today.dayNumber} of ${data.activePlan.plan.durationDays}`
                  : "Free reading"}
              </p>
            </div>
            <div>
              <Target size={18} className="text-gold" />
              <p className="mt-2 text-sm font-semibold">One thoughtful response</p>
            </div>
          </div>
          {data.activePlan ? (
            <div className="mt-7">
              <div className="mb-2 flex justify-between text-xs font-semibold text-[#DCE7E0]">
                <span>{data.activePlan.plan.title}</span>
                <span>{data.activePlan.percentage}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/15">
                <div className="h-full rounded-full bg-[#79B795]" style={{ width: `${data.activePlan.percentage}%` }} />
              </div>
            </div>
          ) : null}
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href={readingHref}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-navigation transition hover:bg-[#F2F6F3]"
            >
              Resume reading <ArrowRight size={18} />
            </Link>
            {data.activePlan ? (
              <Link
                href="/plans"
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/30 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                View plan
              </Link>
            ) : (
              <Link
                href="/plans"
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/30 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Choose a plan
              </Link>
            )}
          </div>
        </section>

        <section className="card p-6 sm:p-8">
          <p className="eyebrow">Weekly rhythm</p>
          <h2 className="mt-3 font-scripture text-2xl font-semibold">A steady week, not a perfect streak</h2>
          <div className="mt-7 grid grid-cols-7 gap-2">
            {weekDays().map((date) => {
              const complete = data.weeklyDays.has(dayKey(date));
              const current = dayKey(date) === todayKey;
              return (
                <div key={dayKey(date)} className="text-center">
                  <p className="text-xs font-semibold text-muted">
                    {date.toLocaleDateString("en", { weekday: "short" }).slice(0, 1)}
                  </p>
                  <span
                    className={`mx-auto mt-3 grid size-9 place-items-center rounded-full border text-xs font-bold ${complete ? "border-brand bg-brand text-white" : current ? "border-clay text-clay" : "border-line bg-paper text-muted"}`}
                  >
                    {date.getDate()}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-7 grid grid-cols-2 gap-4 border-t border-line pt-5">
            <div>
              <p className="text-2xl font-bold">{data.weeklyDays.size}</p>
              <p className="text-xs text-muted">Reading days</p>
            </div>
            <div>
              <p className="text-2xl font-bold">{data.minutesThisWeek}</p>
              <p className="text-xs text-muted">Minutes this week</p>
            </div>
          </div>
          <p className="mt-5 text-sm leading-6 text-muted">
            Weekly goal: {user.settings?.weeklyReadingGoal || 5} reading days. Missing a day never removes a profile you
            have opened.
          </p>
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="eyebrow">Reflect and review</p>
              <h2 className="mt-2 font-scripture text-2xl font-semibold">Return to what stood out</h2>
            </div>
            <NotebookPen className="text-brand" />
          </div>
          {data.recentNote ? (
            <article className="mt-5 rounded-xl border border-line bg-paper p-5">
              <p className="text-xs font-semibold text-brand">
                Recent {data.recentNote.type.toLowerCase().replace("_", " ")}
              </p>
              <h3 className="mt-2 font-semibold">{data.recentNote.title}</h3>
              <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted">{data.recentNote.content}</p>
            </article>
          ) : (
            <p className="mt-5 text-sm leading-6 text-muted">
              Your recent reflections will appear here after you begin writing.
            </p>
          )}
          <div className="mt-5 flex gap-3">
            <Link href="/journal" className="btn-secondary flex-1">
              <NotebookPen size={17} /> Open journal
            </Link>
            <Link href="/memory" className="btn-secondary flex-1">
              <Brain size={17} /> Review {data.memoryDue.length}
            </Link>
          </div>
        </section>
        <section className="card p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="eyebrow">Your growing library</p>
              <h2 className="mt-2 font-scripture text-2xl font-semibold">What you have gathered</h2>
            </div>
            <Library className="text-brand" />
          </div>
          <div className="mt-6 grid grid-cols-3 gap-4">
            <div>
              <p className="text-3xl font-bold">{data.highlights}</p>
              <p className="mt-1 text-xs text-muted">Highlights</p>
            </div>
            <div>
              <p className="text-3xl font-bold">{data.bookmarks}</p>
              <p className="mt-1 text-xs text-muted">Bookmarks</p>
            </div>
            <div>
              <p className="text-3xl font-bold">{data.notesThisMonth}</p>
              <p className="mt-1 text-xs text-muted">Notes this month</p>
            </div>
          </div>
          <Link href="/library" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand">
            Open your library <ArrowRight size={16} />
          </Link>
        </section>
      </div>

      <section className="paper-card p-6 sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="eyebrow">Your week in Scripture</p>
            <h2 className="mt-2 font-scripture text-3xl font-semibold">Notice the rhythm you are building</h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
              A private weekly review helps you remember what mattered instead of reducing the week to a streak number.
            </p>
          </div>
          <Link href="/journal" className="btn-secondary">
            Write a weekly reflection <ArrowRight size={17} />
          </Link>
        </div>
        <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
          <div>
            <p className="text-3xl font-bold">{data.weeklyDays.size}</p>
            <p className="mt-1 text-xs text-muted">Reading days</p>
          </div>
          <div>
            <p className="text-3xl font-bold">{data.weeklyChapters}</p>
            <p className="mt-1 text-xs text-muted">Chapters</p>
          </div>
          <div>
            <p className="text-3xl font-bold">{data.minutesThisWeek}</p>
            <p className="mt-1 text-xs text-muted">Minutes</p>
          </div>
          <div>
            <p className="text-3xl font-bold">{data.weeklyHighlights}</p>
            <p className="mt-1 text-xs text-muted">Highlights</p>
          </div>
          <div>
            <p className="text-3xl font-bold">{data.weeklyNotes}</p>
            <p className="mt-1 text-xs text-muted">Journal entries</p>
          </div>
          <div>
            <p className="text-3xl font-bold">{data.weeklyFigures}</p>
            <p className="mt-1 text-xs text-muted">Profiles opened</p>
          </div>
        </div>
        <blockquote className="mt-7 border-l-4 border-gold pl-5 font-scripture text-xl leading-8">
          What passage stayed with you this week?
        </blockquote>
      </section>

      {data.displayed ? (
        <section className="overflow-hidden rounded-xl3 border border-line bg-paper shadow-card">
          <div className="grid min-h-[430px] lg:grid-cols-[.9fr_1.1fr]">
            <div
              className="min-h-[360px] lg:min-h-full"
              style={{ backgroundColor: figureBackgroundBySlug[data.displayed.figure.slug] || "#E8F4EC" }}
            >
              <FigureArt
                name={data.displayed.figure.name}
                imagePath={data.displayed.figure.imagePath}
                className="h-full min-h-[360px]"
                priority
              />
            </div>
            <div className="flex flex-col justify-center bg-paper p-7 sm:p-10">
              <p className="eyebrow">Journey figure · {data.displayed.figure.characterQuality}</p>
              <h2 className="mt-3 font-scripture text-4xl font-semibold">{data.displayed.figure.name}</h2>
              <p className="mt-5 max-w-xl text-base leading-7 text-muted">{data.displayed.figure.description}</p>
              <p className="mt-5 text-sm font-semibold text-gold">{data.displayed.figure.relatedPassage}</p>
              <Link href={`/journey/${data.displayed.figure.slug}`} className="btn-primary mt-7 self-start">
                Explore the story <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      <section className="card p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Progress preview</p>
            <h2 className="mt-2 font-scripture text-3xl font-semibold">Your reading story so far</h2>
          </div>
          <Link href="/progress" className="btn-secondary">
            View full progress
          </Link>
        </div>
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-paper p-5">
            <BookCheck className="text-brand" />
            <p className="mt-3 text-3xl font-bold">{data.progress.length}</p>
            <p className="text-sm text-muted">Chapters completed</p>
          </div>
          <div className="rounded-xl bg-paper p-5">
            <Library className="text-brand" />
            <p className="mt-3 text-3xl font-bold">{booksExplored}</p>
            <p className="text-sm text-muted">Books explored</p>
          </div>
          <div className="rounded-xl bg-paper p-5">
            <Clock3 className="text-brand" />
            <p className="mt-3 text-3xl font-bold">{chaptersThisMonth}</p>
            <p className="text-sm text-muted">Chapters this month</p>
          </div>
          <div className="rounded-xl bg-paper p-5">
            <Brain className="text-brand" />
            <p className="mt-3 text-3xl font-bold">{data.memoryDue.length}</p>
            <p className="text-sm text-muted">Verses due today</p>
          </div>
        </div>
      </section>
    </div>
  );
}
