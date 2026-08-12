import { SettingsWorkspace } from "@/features/settings/settings-workspace";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Settings" };

const readOnlyDefaults = {
  theme: "DARK" as const,
  fontSize: 19,
  lineWidth: "COMFORTABLE" as const,
  showVerseNumbers: true,
  weeklyReadingGoal: 5,
  dailyVerseNotices: true,
  readingReminders: true,
  figureNotices: true,
  milestoneNotices: true,
  weeklyReview: true,
  showCurrentlyReading: false,
};

export default async function SettingsPage() {
  const user = await requireUser();
  const settings =
    user.settings ||
    (user.isDemo
      ? readOnlyDefaults
      : await prisma.userSettings.create({ data: { userId: user.id } }));
  const goals = await prisma.readingGoal.findMany({
    where: { userId: user.id, active: true },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header>
        <p className="eyebrow">Your preferences</p>
        <h1 className="page-title mt-3">Settings</h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
          Adjust your profile, reading comfort, reminders, goals, and password.
        </p>
      </header>
      <SettingsWorkspace
        user={{
          name: user.name,
          email: user.email,
          bio: user.bio,
          favoriteVerse: user.favoriteVerse,
        }}
        settings={settings}
        goals={goals}
      />
    </div>
  );
}
