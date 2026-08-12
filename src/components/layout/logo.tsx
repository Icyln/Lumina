import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({
  href = "/",
  compact = false,
  className,
}: {
  href?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link href={href} className={cn("inline-flex items-center", className)} aria-label="Lumina home">
      <Image
        src={compact ? "/brand/lumina-mark.svg" : "/brand/lumina-logo.svg"}
        alt="Lumina"
        width={compact ? 48 : 190}
        height={compact ? 48 : 65}
        priority
      />
    </Link>
  );
}
