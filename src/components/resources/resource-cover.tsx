"use client";

import { BookOpenText, Headphones, Newspaper, PlayCircle } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { normalizeResourceThumbnailUrl } from "@/lib/resources";

const icons = { BOOK: BookOpenText, VIDEO: PlayCircle, PODCAST: Headphones, ARTICLE: Newspaper };
const surfaces = {
  BOOK: "bg-claySoft text-clay",
  VIDEO: "bg-brandSoft text-brand",
  PODCAST: "bg-purpleSoft text-purple",
  ARTICLE: "bg-blueSoft text-blue",
};

type ResourceCoverProps = {
  id: string;
  type: string;
  title: string;
  hasCover: boolean;
  thumbnailUrl?: string | null;
  className?: string;
};

export function ResourceCover({ id, type, title, hasCover, thumbnailUrl, className }: ResourceCoverProps) {
  const [remoteFailed, setRemoteFailed] = useState(false);
  const Icon = icons[type as keyof typeof icons] || BookOpenText;
  const surface = surfaces[type as keyof typeof surfaces] || surfaces.BOOK;
  const remoteUrl = normalizeResourceThumbnailUrl(thumbnailUrl);
  const imageUrl = !remoteFailed && remoteUrl ? remoteUrl : hasCover ? `/api/discover/resources/${id}/cover` : "";
  const isBook = type === "BOOK";

  return (
    <div className={cn("relative grid min-h-48 place-items-center overflow-hidden", surface, className)}>
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={`${title} thumbnail`}
          className={cn("absolute inset-0 h-full w-full", isBook ? "object-contain p-5" : "object-cover")}
          loading="lazy"
          onError={() => {
            if (thumbnailUrl && !remoteFailed) setRemoteFailed(true);
          }}
        />
      ) : (
        <div className="text-center">
          <Icon className="mx-auto" size={38} />
          <p className="mt-3 text-xs font-bold uppercase tracking-[0.16em]">{type.replace(/_/g, " ")}</p>
        </div>
      )}
    </div>
  );
}
