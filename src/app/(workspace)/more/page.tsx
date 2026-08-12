import Link from "next/link";
import { accountNavigation, primaryNavigation } from "@/config/navigation";
export const metadata = { title: "More" };
export default function MorePage() {
  const items = [primaryNavigation[3], ...primaryNavigation.slice(5), ...accountNavigation];
  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">More of your workspace</p>
        <h1 className="page-title mt-3">More</h1>
        <p className="mt-3 text-base leading-7 text-muted">
          Open Community, journal, memory review, Journey Figures, progress, your library, notifications, profile, or
          settings.
        </p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        {items.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="card flex items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-lift"
          >
            <span className="grid size-12 place-items-center rounded-xl bg-navigation text-white">
              <Icon size={21} />
            </span>
            <div>
              <h2 className="text-xl font-semibold">{label}</h2>
              <p className="mt-1 text-sm text-muted">Open {label.toLowerCase()}</p>
            </div>
            <span className="ml-auto text-brand">→</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
