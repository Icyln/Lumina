import Image from "next/image";
import { cn } from "@/lib/utils";

export function FigureArt({
  name,
  imagePath,
  className,
  priority = false,
}: {
  name: string;
  imagePath: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <div className={cn("relative min-h-[320px] overflow-hidden", className)}>
      <Image
        src={imagePath}
        alt={`${name}, a stylized biblical figure illustration`}
        fill
        sizes="(max-width: 768px) 70vw, 420px"
        className="object-contain object-bottom"
        priority={priority}
      />
    </div>
  );
}
