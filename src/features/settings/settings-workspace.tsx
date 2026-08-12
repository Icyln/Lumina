"use client";
import { useRouter } from "next/navigation";
import { Check, LoaderCircle, Plus, Save, Trash2 } from "lucide-react";
import { useState } from "react";
import { titleCase } from "@/lib/utils";

type Settings = {
  theme: "SYSTEM" | "LIGHT" | "DARK";
  fontSize: number;
  lineWidth: "NARROW" | "COMFORTABLE" | "WIDE";
  showVerseNumbers: boolean;
  weeklyReadingGoal: number;
  dailyVerseNotices: boolean;
  readingReminders: boolean;
  figureNotices: boolean;
  milestoneNotices: boolean;
  weeklyReview: boolean;
  showCurrentlyReading: boolean;
};
type Goal = { id: string; type: string; label: string; target: number; current: number; active: boolean };
export function SettingsWorkspace({
  user,
  settings,
  goals,
}: {
  user: { name: string; email: string; bio: string | null; favoriteVerse: string | null };
  settings: Settings;
  goals: Goal[];
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState("");
  async function submit(endpoint: string, form: HTMLFormElement, key: string) {
    setLoading(key);
    setMessage("");
    const data = Object.fromEntries(new FormData(form).entries());
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await response.json().catch(() => ({}));
    setLoading("");
    setMessage(response.ok ? "Changes saved." : json.message || "Changes could not be saved.");
    if (response.ok) router.refresh();
  }
  function applyTheme(value: string) {
    localStorage.setItem("lumina-theme", value.toLowerCase());
    const dark = value === "DARK" || (value === "SYSTEM" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
  }
  async function removeGoal(id: string) {
    await fetch("/api/goals", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    router.refresh();
  }
  return (
    <div className="space-y-6">
      {message ? (
        <div className="rounded-xl border border-brand bg-paper px-4 py-3 text-sm font-semibold text-brand">
          {message}
        </div>
      ) : null}
      <section className="card p-6 sm:p-8">
        <p className="eyebrow">Profile</p>
        <h2 className="mt-2 font-scripture text-3xl font-semibold">Personal details</h2>
        <form
          className="mt-6 grid gap-5 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            void submit("/api/settings/profile", e.currentTarget, "profile");
          }}
        >
          <div>
            <label className="label" htmlFor="settings-name">
              Name
            </label>
            <input id="settings-name" className="field" name="name" defaultValue={user.name} required />
          </div>
          <div>
            <label className="label" htmlFor="settings-email">
              Email
            </label>
            <input id="settings-email" className="field" value={user.email} disabled />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="settings-bio">
              Short bio
            </label>
            <textarea
              id="settings-bio"
              className="field min-h-28"
              name="bio"
              defaultValue={user.bio || ""}
              placeholder="Describe the Scripture rhythm you are building."
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="settings-favorite-verse">
              Favorite Bible verse
            </label>
            <input
              id="settings-favorite-verse"
              className="field"
              name="favoriteVerse"
              defaultValue={user.favoriteVerse || ""}
              placeholder="John 14:27"
            />
          </div>
          <button className="btn-primary sm:col-span-2 sm:justify-self-start" disabled={loading === "profile"}>
            {loading === "profile" ? <LoaderCircle className="animate-spin" size={17} /> : <Save size={17} />}Save
            profile
          </button>
        </form>
      </section>
      <section className="card p-6 sm:p-8">
        <p className="eyebrow">Reading experience</p>
        <h2 className="mt-2 font-scripture text-3xl font-semibold">Make the reader comfortable</h2>
        <form
          className="mt-6 grid gap-5 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            void submit("/api/settings/preferences", e.currentTarget, "preferences");
          }}
        >
          <div>
            <label className="label" htmlFor="settings-theme">
              Appearance
            </label>
            <select
              id="settings-theme"
              name="theme"
              className="field"
              defaultValue={settings.theme}
              onChange={(e) => applyTheme(e.target.value)}
            >
              <option value="SYSTEM">Follow device</option>
              <option value="LIGHT">Light</option>
              <option value="DARK">Dark</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="settings-font-size">
              Bible text size
            </label>
            <input
              id="settings-font-size"
              name="fontSize"
              className="field"
              type="number"
              min="15"
              max="28"
              defaultValue={settings.fontSize}
            />
          </div>
          <div>
            <label className="label" htmlFor="settings-line-width">
              Reading column width
            </label>
            <select id="settings-line-width" name="lineWidth" className="field" defaultValue={settings.lineWidth}>
              <option value="NARROW">Narrow</option>
              <option value="COMFORTABLE">Comfortable</option>
              <option value="WIDE">Wide</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="settings-weekly-goal">
              Weekly reading goal
            </label>
            <input
              id="settings-weekly-goal"
              name="weeklyReadingGoal"
              className="field"
              type="number"
              min="1"
              max="7"
              defaultValue={settings.weeklyReadingGoal}
            />
          </div>
          <label className="flex items-center gap-3 text-sm text-muted">
            <input
              type="checkbox"
              name="showVerseNumbers"
              value="true"
              defaultChecked={settings.showVerseNumbers}
              className="size-4 accent-[var(--brand)]"
            />
            Show verse numbers
          </label>
          <div className="sm:col-span-2 grid gap-3 md:grid-cols-2">
            {[
              ["dailyVerseNotices", "Daily verse notices", settings.dailyVerseNotices],
              ["readingReminders", "Reading reminders", settings.readingReminders],
              ["figureNotices", "Journey Figure notices", settings.figureNotices],
              ["milestoneNotices", "Reading milestone notices", settings.milestoneNotices],
              ["weeklyReview", "Weekly reading review", settings.weeklyReview],
              [
                "showCurrentlyReading",
                "Show my current Bible chapter on my Community profile",
                settings.showCurrentlyReading,
              ],
            ].map(([name, label, checked]) => (
              <label
                key={String(name)}
                className="flex items-center justify-between rounded-xl border border-line bg-paper px-4 py-3 text-sm font-semibold"
              >
                <span>{String(label)}</span>
                <input
                  type="checkbox"
                  name={String(name)}
                  value="true"
                  defaultChecked={Boolean(checked)}
                  className="size-4 accent-[var(--brand)]"
                />
              </label>
            ))}
          </div>
          <button className="btn-primary sm:col-span-2 sm:justify-self-start" disabled={loading === "preferences"}>
            {loading === "preferences" ? <LoaderCircle className="animate-spin" size={17} /> : <Save size={17} />}Save
            preferences
          </button>
        </form>
      </section>
      <section className="card p-6 sm:p-8">
        <p className="eyebrow">Reading goals</p>
        <h2 className="mt-2 font-scripture text-3xl font-semibold">Keep only a few active goals</h2>
        <div className="mt-6 grid gap-3">
          {goals.map((goal) => (
            <div
              key={goal.id}
              className="flex flex-col gap-3 rounded-xl border border-line bg-paper p-4 sm:flex-row sm:items-center"
            >
              <span className="grid size-9 place-items-center rounded-lg bg-parchment text-brand">
                <Check size={17} />
              </span>
              <div className="flex-1">
                <p className="font-semibold">{goal.label}</p>
                <p className="mt-1 text-xs text-muted">
                  {titleCase(goal.type)} · {goal.current} of {goal.target}
                </p>
              </div>
              <button className="btn-quiet text-danger" onClick={() => removeGoal(goal.id)}>
                <Trash2 size={16} />
                Remove
              </button>
            </div>
          ))}
        </div>
        <form
          className="mt-5 grid gap-4 rounded-xl border border-dashed border-line p-5 sm:grid-cols-[180px_1fr_110px_auto] sm:items-end"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading("goal");
            const data = Object.fromEntries(new FormData(e.currentTarget).entries());
            const response = await fetch("/api/goals", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(data),
            });
            setLoading("");
            if (response.ok) {
              e.currentTarget.reset();
              router.refresh();
            }
          }}
        >
          <div>
            <label className="label" htmlFor="goal-type">
              Goal type
            </label>
            <select id="goal-type" name="type" className="field">
              <option value="READING_DAYS">Reading days</option>
              <option value="CHAPTERS">Chapters</option>
              <option value="MINUTES">Reading minutes</option>
              <option value="MEMORY_REVIEWS">Verse reviews</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="goal-label">
              Goal wording
            </label>
            <input id="goal-label" name="label" className="field" required placeholder="Read five days this week" />
          </div>
          <div>
            <label className="label" htmlFor="goal-target">
              Target
            </label>
            <input id="goal-target" name="target" type="number" min="1" max="500" className="field" required />
          </div>
          <button className="btn-secondary" disabled={loading === "goal"}>
            {loading === "goal" ? <LoaderCircle className="animate-spin" size={17} /> : <Plus size={17} />}Add
          </button>
        </form>
      </section>
      <section className="card p-6 sm:p-8">
        <p className="eyebrow">Security</p>
        <h2 className="mt-2 font-scripture text-3xl font-semibold">Change password</h2>
        <form
          className="mt-6 grid gap-5 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            void submit("/api/settings/password", e.currentTarget, "password");
          }}
        >
          <div>
            <label className="label" htmlFor="current-password">
              Current password
            </label>
            <input id="current-password" type="password" name="currentPassword" className="field" required />
          </div>
          <div></div>
          <div>
            <label className="label" htmlFor="new-password">
              New password
            </label>
            <input id="new-password" type="password" name="newPassword" className="field" minLength={8} required />
          </div>
          <div>
            <label className="label" htmlFor="confirm-new-password">
              Confirm new password
            </label>
            <input
              id="confirm-new-password"
              type="password"
              name="confirmPassword"
              className="field"
              minLength={8}
              required
            />
          </div>
          <button className="btn-primary sm:col-span-2 sm:justify-self-start" disabled={loading === "password"}>
            {loading === "password" ? <LoaderCircle className="animate-spin" size={17} /> : <Save size={17} />}Change
            password
          </button>
        </form>
      </section>
    </div>
  );
}
