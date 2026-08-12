"use client";

import { useState } from "react";
import { X, ZoomIn } from "lucide-react";

type Media = { id: string; kind: string; width: number | null; height: number | null };

export function CommunityMediaViewer({ media }: { media: Media[] }) {
  const [active, setActive] = useState<Media | null>(null);
  if (!media.length) return null;
  return (
    <>
      <div
        className={`mt-5 grid overflow-hidden rounded-xl border border-line bg-parchment ${media.length > 1 ? "grid-cols-2 gap-px" : "grid-cols-1"}`}
      >
        {media.map((item) =>
          item.kind === "VIDEO" ? (
            <video
              key={item.id}
              src={`/api/community/media/${item.id}`}
              controls
              preload="metadata"
              className="max-h-[520px] w-full bg-black object-contain"
            />
          ) : (
            <button
              key={item.id}
              type="button"
              className="group relative overflow-hidden bg-parchment"
              onClick={() => setActive(item)}
              aria-label="Open image"
            >
              <img
                src={`/api/community/media/${item.id}`}
                alt="Shared with this community post"
                className="h-full max-h-[520px] w-full object-cover transition group-hover:scale-[1.01]"
              />
              <span className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-black/65 text-white opacity-0 transition group-hover:opacity-100">
                <ZoomIn size={17} />
              </span>
            </button>
          ),
        )}
      </div>
      {active ? (
        <div
          className="fixed inset-0 z-[70] grid place-items-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Community image viewer"
          onClick={() => setActive(null)}
        >
          <button
            className="absolute right-5 top-5 grid size-11 place-items-center rounded-full bg-white/15 text-white"
            onClick={() => setActive(null)}
            aria-label="Close image viewer"
          >
            <X size={22} />
          </button>
          <img
            src={`/api/community/media/${active.id}`}
            alt="Expanded community post image"
            className="max-h-[90vh] max-w-[94vw] object-contain"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      ) : null}
    </>
  );
}
