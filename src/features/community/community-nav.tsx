"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Heart, Home, MessageCircleMore, MessagesSquare, ShieldCheck, UserRoundSearch } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/community", label: "Home", icon: Home },
  { href: "/community?view=prayers", label: "Prayer requests", icon: Heart },
  { href: "/community/forums", label: "Discussions", icon: MessagesSquare },
  { href: "/community/people", label: "Find people", icon: UserRoundSearch },
  { href: "/community/messages", label: "Messages", icon: MessageCircleMore },
  { href: "/community/guidelines", label: "Safety", icon: ShieldCheck },
];

export function CommunityNav({ unreadMessages = 0 }: { unreadMessages?: number }) {
  const pathname = usePathname();
  const search = useSearchParams();
  return (
    <div className="sticky top-16 z-20 rounded-xl2 border border-line bg-paper p-1.5 shadow-card">
      <nav className="flex items-center gap-1 overflow-x-auto" aria-label="Community">
        {items.map(({ href, label, icon: Icon }) => {
          const base = href.split("?")[0];
          const active =
            href === "/community"
              ? pathname === "/community" && search.get("view") !== "prayers"
              : href.includes("view=prayers")
                ? pathname === "/community" && search.get("view") === "prayers"
                : pathname === base || pathname.startsWith(`${base}/`);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "relative inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition sm:flex-1",
                active ? "bg-brandSoft text-brandDark" : "text-muted hover:bg-parchment hover:text-ink",
              )}
            >
              <Icon size={18} />
              <span>{label}</span>
              {label === "Messages" && unreadMessages ? (
                <span className="rounded-full bg-clay px-1.5 py-0.5 text-[10px] leading-none text-white">
                  {unreadMessages}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
