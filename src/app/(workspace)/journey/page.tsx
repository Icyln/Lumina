import Image from "next/image";
import Link from "next/link";
import { LockKeyhole, Unlock } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { figureBackgroundBySlug } from "@/config/figures";
export const metadata = { title: "Journey Figures" };
export default async function JourneyPage() {
  const user = await requireUser();
  const [figures, unlocked] = await Promise.all([
    prisma.biblicalFigure.findMany({ orderBy: { displayOrder: "asc" } }),
    prisma.userUnlockedFigure.findMany({ where: { userId: user.id } }),
  ]);
  const unlockedMap = new Map(unlocked.map((item) => [item.figureId, item]));
  return (
    <div className="space-y-8">
      <header className="max-w-3xl">
        <p className="eyebrow">A visual journey through biblical people</p>
        <h1 className="page-title mt-3">Journey Figures</h1>
        <p className="mt-4 text-lg leading-8 text-muted">
          Profiles open through reading, reflection, exploration, and remembrance. They are never lost, ranked, or
          treated as power levels.
        </p>
      </header>
      <section className="card p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-scripture text-2xl font-semibold">
              {unlocked.length} of {figures.length} profiles opened
            </p>
            <p className="mt-1 text-sm text-muted">
              Keep reading widely and consistently. Different profiles open in different ways.
            </p>
          </div>
          <span className="chip">
            <Unlock size={15} />
            {figures.length - unlocked.length} stories ahead
          </span>
        </div>
      </section>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {figures.map((figure) => {
          const record = unlockedMap.get(figure.id);
          const open = Boolean(record);
          return (
            <Link
              key={figure.id}
              href={`/journey/${figure.slug}`}
              className="group overflow-hidden rounded-xl3 border border-line bg-paper shadow-card transition hover:-translate-y-1 hover:shadow-lift"
            >
              <div
                className="relative h-[360px] overflow-hidden"
                style={{
                  borderTop: `6px solid ${figure.accentColor}`,
                  backgroundColor: figureBackgroundBySlug[figure.slug] || "#E8F4EC",
                }}
              >
                <Image
                  src={figure.imagePath}
                  alt={`${figure.name} illustration`}
                  fill
                  className={`object-contain object-bottom transition duration-300 group-hover:scale-[1.02] ${open ? "" : "grayscale opacity-45"}`}
                  sizes="(max-width:640px) 100vw,(max-width:1280px) 50vw,33vw"
                />
                {!open ? (
                  <span className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-navigation text-white">
                    <LockKeyhole size={18} />
                  </span>
                ) : null}
              </div>
              <div className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-scripture text-2xl font-semibold">{figure.name}</h2>
                    <p className="mt-1 text-sm font-semibold" style={{ color: figure.accentColor }}>
                      {figure.characterQuality}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-muted">{open ? "Opened" : "Locked"}</span>
                </div>
                <p className="mt-4 line-clamp-3 text-sm leading-6 text-muted">
                  {open ? figure.description : figure.unlockLabel}
                </p>
                <p className="mt-5 text-xs font-semibold text-brand">
                  {open ? figure.relatedPassage : "See profile requirement"}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
