"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, FileStack, LayoutDashboard, LogOut, Menu, ShieldCheck, Users, X } from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/layout/logo";
import { UserAvatar } from "@/components/layout/user-avatar";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { cn } from "@/lib/utils";

const navigation = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/notifications", label: "Notifications", icon: Bell },
  { href: "/admin/users", label: "User management", icon: Users },
  { href: "/admin/resources", label: "Content management", icon: FileStack },
];

export function AdminShell({
  children,
  userName,
  unread,
}: {
  children: React.ReactNode;
  userName: string;
  unread: number;
}) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const sidebar = (
    <>
      <div className="border-b border-white/10 px-5 py-5">
        <Logo href="/admin" />
        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-[#DCE7E0]">
          <ShieldCheck size={14} />
          Administration
        </div>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {navigation.map(({ href, label, icon: Icon }) => {
          const active = href === "/admin" ? path === href : path.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition",
                active ? "bg-white text-navigation" : "text-[#DCE7E0] hover:bg-white/10 hover:text-white",
              )}
            >
              <Icon size={18} />
              <span>{label}</span>
              {label === "Notifications" && unread > 0 ? (
                <span className="ml-auto rounded-full bg-clay px-2 py-0.5 text-[11px] text-white">
                  {unread > 99 ? "99+" : unread}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-white/10 p-3">
        <div className="mb-2 flex items-center gap-3 rounded-xl bg-white/10 px-3 py-3">
          <UserAvatar name={userName} />
          <div className="min-w-0">
            <p className="text-xs text-[#B9CCC2]">Administrator</p>
            <p className="truncate text-sm font-semibold text-white">{userName}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#DCE7E0] hover:bg-white/10"
        >
          <LogOut size={18} />
          Sign out
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-parchment">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-navigation lg:flex">{sidebar}</aside>
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-black/50"
            aria-label="Close admin navigation"
            onClick={() => setOpen(false)}
          />
          <aside className="relative flex h-full w-[84vw] max-w-72 flex-col bg-navigation shadow-lift">
            <button
              className="absolute right-3 top-3 grid size-10 place-items-center rounded-xl text-white hover:bg-white/10"
              aria-label="Close navigation"
              onClick={() => setOpen(false)}
            >
              <X />
            </button>
            {sidebar}
          </aside>
        </div>
      ) : null}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-line bg-paper">
          <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 sm:px-7 lg:px-8">
            <button
              className="grid size-10 place-items-center rounded-xl border border-line lg:hidden"
              aria-label="Open admin navigation"
              onClick={() => setOpen(true)}
            >
              <Menu size={20} />
            </button>
            <p className="text-sm font-semibold text-muted">Lumina administration</p>
            <Link
              href="/admin/notifications"
              aria-label={unread ? `${unread} unread admin notifications` : "Admin notifications"}
              className="ml-auto relative grid size-10 place-items-center rounded-xl border border-line text-muted transition hover:bg-parchment hover:text-ink"
            >
              <Bell size={18} />
              {unread > 0 ? (
                <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-clay px-1 text-[10px] font-bold leading-5 text-white">
                  {unread > 99 ? "99+" : unread}
                </span>
              ) : null}
            </Link>
            <span className="rounded-full bg-claySoft px-3 py-1.5 text-xs font-bold text-clay">Admin only</span>
            <ThemeToggle />
          </div>
        </header>
        <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-7 lg:px-8 lg:py-9">{children}</main>
      </div>
    </div>
  );
}
