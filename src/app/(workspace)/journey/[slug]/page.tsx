import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Gem, Lightbulb, LockKeyhole } from "lucide-react";
import { notFound } from "next/navigation";
import { figureBackgroundBySlug, figureDetails } from "@/config/figures";
import { DisplayFigureButton } from "@/features/journey/display-figure-button";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function FigurePage({ params }: { params: Promise<{ slug: string }> }) {
  const user = await requireUser();
  const { slug } = await params;
  const figure = await prisma.biblicalFigure.findUnique({ where: { slug } });
  if (!figure) notFound();
  const unlocked = await prisma.userUnlockedFigure.findUnique({
    where: { userId_figureId: { userId: user.id, figureId: figure.id } },
  });
  const details = figureDetails[figure.slug];
  const firstPassage = figure.relatedPassage.split(/[;–]/)[0].trim();
  const match = firstPassage.match(/^(.+?)\s+(\d+)/);
  const readHref = match ? `/bible?book=${encodeURIComponent(match[1])}&chapter=${match[2]}` : "/bible";

  return (
    <div className="space-y-8">
      <Link href="/journey" className="text-sm font-semibold text-brand">
        ← Back to Journey Figures
      </Link>
      <section className="overflow-hidden rounded-xl3 border border-line bg-paper shadow-card">
        <div className="grid min-h-[640px] lg:grid-cols-[.9fr_1.1fr]">
          <div
            className="relative min-h-[520px]"
            style={{
              borderTop: `8px solid ${figure.accentColor}`,
              backgroundColor: figureBackgroundBySlug[figure.slug] || "#E8F4EC",
            }}
          >
            <Image
              src={figure.imagePath}
              alt={`${figure.name} illustration`}
              fill
              priority
              className={`object-contain object-bottom ${unlocked ? "" : "grayscale opacity-45"}`}
              sizes="(max-width:1024px) 100vw,45vw"
            />
            {!unlocked ? (
              <span className="absolute right-6 top-6 grid size-12 place-items-center rounded-full bg-navigation text-white">
                <LockKeyhole size={22} />
              </span>
            ) : null}
          </div>
          <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-14">
            <p className="eyebrow">{unlocked ? "Biblical profile opened" : "Profile not yet opened"}</p>
            <h1 className="mt-3 font-scripture text-5xl font-bold tracking-tight md:text-6xl">{figure.name}</h1>
            <p className="mt-3 text-lg font-semibold" style={{ color: figure.accentColor }}>
              {figure.characterQuality}
            </p>
            {unlocked ? (
              <>
                <p className="mt-7 text-lg leading-8 text-muted">{figure.description}</p>
                <div className="mt-7 border-y border-line py-5">
                  <p className="text-xs font-bold uppercase tracking-[0.15em] text-muted">Key passages</p>
                  <p className="mt-2 font-scripture text-xl font-semibold">{figure.relatedPassage}</p>
                </div>
                {details ? (
                  <div className="mt-6 grid gap-3">
                    <article className="rounded-xl border border-line bg-parchment p-4">
                      <div className="flex items-start gap-3">
                        <Lightbulb className="mt-0.5 shrink-0 text-gold" size={19} />
                        <div>
                          <p className="text-xs font-bold uppercase tracking-[0.13em] text-muted">Did you know?</p>
                          <p className="mt-2 text-sm leading-6">{details.funFact}</p>
                        </div>
                      </div>
                    </article>
                    <article className="rounded-xl border border-line bg-parchment p-4">
                      <div className="flex items-start gap-3">
                        <Gem className="mt-0.5 shrink-0 text-clay" size={19} />
                        <div>
                          <p className="text-xs font-bold uppercase tracking-[0.13em] text-muted">
                            Recognizable symbol
                          </p>
                          <p className="mt-2 text-sm leading-6">{details.iconicSymbol}</p>
                        </div>
                      </div>
                    </article>
                  </div>
                ) : null}
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link href={readHref} className="btn-primary">
                    <BookOpen size={18} />
                    Read the story
                  </Link>
                  <DisplayFigureButton figureId={figure.id} displayed={unlocked.isDisplayed} />
                </div>
              </>
            ) : (
              <>
                <div className="mt-7 rounded-xl border border-line bg-parchment p-5">
                  <p className="text-xs font-bold uppercase tracking-[0.15em] text-muted">How this profile opens</p>
                  <p className="mt-2 font-semibold">{figure.unlockLabel}</p>
                </div>
                <p className="mt-5 text-sm leading-6 text-muted">
                  Your opened profiles remain yours even when a streak ends or your reading rhythm changes.
                </p>
                <Link href="/today" className="btn-primary mt-7 self-start">
                  Continue your journey <ArrowRight size={18} />
                </Link>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
