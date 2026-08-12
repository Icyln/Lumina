import Link from "next/link";
import { BookOpen, Brain, CheckCircle2, Circle, NotebookPen } from "lucide-react";

export function TodaysJourney({
  readDone,
  reflectDone,
  rememberDone,
  readingHref,
  reflectionHref = "/journal",
  memoryHref = "/memory",
}: {
  readDone: boolean;
  reflectDone: boolean;
  rememberDone: boolean;
  readingHref: string;
  reflectionHref?: string;
  memoryHref?: string;
}) {
  const tasks = [
    {
      label: "Read today’s passage",
      detail: "Continue your active plan or current chapter",
      done: readDone,
      href: readingHref,
      icon: BookOpen,
      iconClass: "bg-brandSoft text-brand",
    },
    {
      label: "Reflect on one idea",
      detail: "Write a short response, prayer, or question",
      done: reflectDone,
      href: reflectionHref,
      icon: NotebookPen,
      iconClass: "bg-blueSoft text-blue",
    },
    {
      label: "Review saved Scripture",
      detail: "Return to the verses you want to carry",
      done: rememberDone,
      href: memoryHref,
      icon: Brain,
      iconClass: "bg-purpleSoft text-purple",
    },
  ];
  const complete = tasks.filter((task) => task.done).length;
  return (
    <section className="overflow-hidden rounded-xl2 border border-[#D6E6DB] bg-paper shadow-card">
      <div className="flex flex-col gap-4 border-b border-[#D6E6DB] px-6 py-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="eyebrow">Today’s journey</p>
          <h2 className="mt-2 font-scripture text-3xl font-semibold text-ink">Read · Reflect · Remember</h2>
        </div>
        <div className="rounded-xl bg-brandSoft px-4 py-2 text-sm font-semibold text-brandDark">
          {complete} of 3 complete
        </div>
      </div>
      <div className="divide-y divide-line bg-paper">
        {tasks.map(({ label, detail, done, href, icon: Icon, iconClass }) => (
          <Link
            key={label}
            href={href}
            className="flex items-center gap-4 px-5 py-5 transition hover:bg-parchment sm:px-6"
          >
            <span className={done ? "text-success" : "text-muted"}>
              {done ? <CheckCircle2 size={24} /> : <Circle size={24} />}
            </span>
            <span className={`grid size-10 place-items-center rounded-xl ${iconClass}`}>
              <Icon size={19} />
            </span>
            <span className="min-w-0 flex-1">
              <strong className="block text-sm">{label}</strong>
              <span className="mt-1 block text-xs leading-5 text-muted">{detail}</span>
            </span>
            <span className="text-sm font-semibold text-brand">Open</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
