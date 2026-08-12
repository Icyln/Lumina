import Image from "next/image";
import Link from "next/link";
import { BookCheck, Brain, CalendarDays, Library, MessagesSquare, NotebookPen, Settings } from "lucide-react";
import { UserAvatar } from "@/components/layout/user-avatar";
import { figureBackgroundBySlug } from "@/config/figures";
import { ProfilePhotoEditor } from "@/features/profile/profile-photo-editor";
import { requireUser } from "@/lib/auth";
import { shortDate } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requireUser();
  const [progress, sessions, unlocked, displayed, notes, memory] = await Promise.all([
    prisma.readingProgress.findMany({ where: { userId: user.id }, orderBy: { completedAt: "desc" } }),
    prisma.readingSession.count({ where: { userId: user.id } }),
    prisma.userUnlockedFigure.count({ where: { userId: user.id } }),
    prisma.userUnlockedFigure.findFirst({ where: { userId: user.id, isDisplayed: true }, include: { figure: true } }),
    prisma.verseNote.count({ where: { userId: user.id } }),
    prisma.memoryVerse.count({ where: { userId: user.id, status: "REMEMBERED" } }),
  ]);
  const books = new Set(progress.map((item) => item.book)).size;

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-xl3 border border-line bg-paper shadow-card">
        <div className="grid lg:grid-cols-[1fr_360px]">
          <div className="p-7 sm:p-10">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-center gap-4">
                <UserAvatar name={user.name} avatarUrl={user.avatarUrl} className="size-20 text-xl" />
                <div>
                  <p className="eyebrow">Your reading story</p>
                  <h1 className="mt-2 text-4xl font-semibold">{user.name}</h1>
                  <p className="mt-2 text-sm text-muted">Private profile · Member since {shortDate(user.createdAt)}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`/community/people/${user.id}`} className="btn-secondary">
                  <MessagesSquare size={17} />
                  My Community
                </Link>
                <Link href="/settings" className="btn-secondary">
                  <Settings size={17} />
                  Edit
                </Link>
              </div>
            </div>
            <p className="mt-6 max-w-2xl text-base leading-7 text-muted">
              {user.bio || "Add a short bio about the reading rhythm you are building."}
            </p>
            {user.favoriteVerse ? (
              <div className="mt-7 border-l-4 border-gold pl-5">
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-muted">Favorite verse</p>
                <p className="mt-2 text-xl">{user.favoriteVerse}</p>
              </div>
            ) : null}
          </div>
          <div
            className="relative min-h-[400px]"
            style={{
              backgroundColor: displayed ? figureBackgroundBySlug[displayed.figure.slug] || "#E8F4EC" : "#F5F0E6",
            }}
          >
            {displayed ? (
              <Image
                src={displayed.figure.imagePath}
                alt={`${displayed.figure.name} illustration`}
                fill
                priority
                className="object-contain object-bottom"
                sizes="360px"
              />
            ) : (
              <div className="grid h-full place-items-center p-8 text-center">
                <div>
                  <Library className="mx-auto text-brand" size={32} />
                  <p className="mt-3 text-sm text-muted">Select an opened Journey Figure to display here.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <ProfilePhotoEditor name={user.name} avatarUrl={user.avatarUrl} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-5">
          <CalendarDays className="text-clay" />
          <p className="mt-3 text-3xl font-bold">{user.streak?.current || 0}</p>
          <p className="text-sm text-muted">Current reading days</p>
        </div>
        <div className="card p-5">
          <BookCheck className="text-brand" />
          <p className="mt-3 text-3xl font-bold">{progress.length}</p>
          <p className="text-sm text-muted">Chapters completed</p>
        </div>
        <div className="card p-5">
          <Library className="text-blue" />
          <p className="mt-3 text-3xl font-bold">{books}</p>
          <p className="text-sm text-muted">Books explored</p>
        </div>
        <div className="card p-5">
          <Brain className="text-gold" />
          <p className="mt-3 text-3xl font-bold">{unlocked}</p>
          <p className="text-sm text-muted">Journey profiles opened</p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card p-6">
          <p className="eyebrow">Reading practice</p>
          <h2 className="mt-2 text-2xl font-semibold">A private record of consistency</h2>
          <div className="mt-6 grid grid-cols-3 gap-4">
            <div>
              <p className="text-2xl font-bold">{sessions}</p>
              <p className="text-xs text-muted">Sessions</p>
            </div>
            <div>
              <p className="text-2xl font-bold">{notes}</p>
              <p className="text-xs text-muted">Notes</p>
            </div>
            <div>
              <p className="text-2xl font-bold">{memory}</p>
              <p className="text-xs text-muted">Verses remembered</p>
            </div>
          </div>
        </section>
        <section className="card p-6">
          <p className="eyebrow">Recent chapters</p>
          <div className="mt-4 space-y-3">
            {progress.slice(0, 4).map((item) => (
              <Link
                key={item.id}
                href={`/bible?book=${encodeURIComponent(item.book)}&chapter=${item.chapter}`}
                className="flex items-center justify-between rounded-xl bg-parchment px-4 py-3"
              >
                <span className="font-semibold">
                  {item.book} {item.chapter}
                </span>
                <span className="text-xs text-muted">{shortDate(item.completedAt)}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {displayed ? (
        <section className="card p-6 sm:p-8">
          <div className="flex items-start gap-5">
            <span className="grid size-12 place-items-center rounded-xl bg-parchment text-brand">
              <NotebookPen size={22} />
            </span>
            <div>
              <p className="eyebrow">Displayed Journey Figure</p>
              <h2 className="mt-2 text-3xl font-semibold">
                {displayed.figure.name} · {displayed.figure.characterQuality}
              </h2>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-muted">{displayed.figure.description}</p>
              <Link
                href={`/journey/${displayed.figure.slug}`}
                className="mt-5 inline-flex text-sm font-semibold text-brand"
              >
                Open profile →
              </Link>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
