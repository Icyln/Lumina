"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, Search, X } from "lucide-react";
import { useState } from "react";
import { accountNavigation, mobileNavigation, primaryNavigation } from "@/config/navigation";
import { Logo } from "@/components/layout/logo";
import { UserAvatar } from "@/components/layout/user-avatar";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { cn } from "@/lib/utils";

export function AppShell({
  children,
  userName,
  userAvatarUrl,
  unread,
  isDemo = false,
}: {
  children: React.ReactNode;
  userName: string;
  userAvatarUrl?: string | null;
  unread: number;
  isDemo?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const navItem = ({ href, label, icon: Icon }: (typeof primaryNavigation)[number]) => {
    const active = pathname === href || pathname.startsWith(`${href}/`);
    return (
      <Link
        key={href}
        href={href}
        onClick={() => setOpen(false)}
        className={cn(
          "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition",
          active ? "bg-brandSoft text-brandDark" : "text-muted hover:bg-parchment hover:text-ink",
        )}
      >
        <Icon size={18} />
        <span>{label}</span>
        {label === "Notifications" && unread > 0 ? (
          <span className="ml-auto rounded-full bg-clay px-2 py-0.5 text-[11px] text-white">{unread}</span>
        ) : null}
      </Link>
    );
  };

  const desktopNavigation = (
    <>
      <div className="px-5 pb-4 pt-5">
        <Logo href="/today" />
      </div>
      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        <p className="px-3 pb-2 pt-3 text-[10px] font-bold uppercase tracking-[0.18em] text-subtle">Workspace</p>
        <div className="space-y-1">{primaryNavigation.map(navItem)}</div>
        <p className="px-3 pb-2 pt-7 text-[10px] font-bold uppercase tracking-[0.18em] text-subtle">Your space</p>
        <div className="space-y-1">{accountNavigation.map(navItem)}</div>
      </nav>
      <div className="border-t border-line p-3">
        <div className="mb-2 flex items-center gap-3 rounded-xl bg-parchment px-3 py-3">
          <UserAvatar name={userName} avatarUrl={userAvatarUrl ? "/api/profile/photo" : null} />
          <div className="min-w-0">
            <p className="text-xs text-subtle">{isDemo ? "Read-only demo" : "Signed in as"}</p>
            <p className="mt-1 truncate text-sm font-semibold text-ink">{userName}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-muted transition hover:bg-parchment hover:text-ink"
        >
          <LogOut size={18} /> Sign out
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-parchment">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-line bg-paper lg:flex">
        {desktopNavigation}
      </aside>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Close navigation"
            className="absolute inset-0 bg-black/45"
            onClick={() => setOpen(false)}
          />
          <aside className="relative flex h-full w-[82vw] max-w-72 flex-col border-r border-line bg-paper shadow-lift">
            <button
              aria-label="Close navigation"
              className="absolute right-3 top-3 grid size-10 place-items-center rounded-xl text-ink hover:bg-parchment"
              onClick={() => setOpen(false)}
            >
              <X />
            </button>
            {desktopNavigation}
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-line bg-paper">
          <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              className="grid size-10 place-items-center rounded-xl border border-line bg-paper lg:hidden"
              aria-label="Open navigation"
              onClick={() => setOpen(true)}
            >
              <Menu size={20} />
            </button>
            <div className="lg:hidden">
              <Logo compact href="/today" />
            </div>
            <form
              action="/search"
              className="ml-auto flex w-full max-w-md items-center rounded-xl border border-line bg-paper px-3"
            >
              <Search size={17} className="text-muted" />
              <input
                name="q"
                aria-label="Search Lumina"
                placeholder="Search verses, notes, figures, plans…"
                className="h-10 w-full bg-transparent px-3 text-sm outline-none placeholder:text-muted"
              />
            </form>
            <ThemeToggle />
          </div>
        </header>
        <main>
          <div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
            {isDemo ? (
              <div
                role="status"
                className="mb-6 flex flex-col gap-2 rounded-xl border border-gold/40 bg-goldSoft px-4 py-3 text-sm text-ink sm:flex-row sm:items-center sm:justify-between"
              >
                <span>
                  <strong>Portfolio demo:</strong> browsing is enabled, but changes are intentionally disabled.
                </span>
                <Link className="font-semibold text-brand underline-offset-4 hover:underline" href="/register">
                  Create your own account
                </Link>
              </div>
            ) : null}
            {children}
          </div>
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-paper lg:hidden">
        {mobileNavigation.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex min-h-[68px] flex-col items-center justify-center gap-1 text-[11px] font-semibold",
                active ? "bg-brandSoft text-brandDark" : "text-muted",
              )}
            >
              <Icon size={20} />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
