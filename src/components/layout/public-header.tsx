import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export function PublicHeader() {
  return (
    <header className="border-b border-line bg-paper">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Logo />
        <nav className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/login" className="btn-quiet">
            Sign in
          </Link>
          <Link href="/register" className="btn-primary">
            Create account
          </Link>
        </nav>
      </div>
    </header>
  );
}
