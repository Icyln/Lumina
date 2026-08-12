"use client";

import { Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function PersistentAudioPlayer({
  audioBibleId,
  book,
  chapter,
}: {
  audioBibleId: string;
  book: string;
  chapter: number;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [unavailable, setUnavailable] = useState(false);
  const sourceKey = `${audioBibleId}:${book}:${chapter}`;
  const source = `/api/bible/audio?audioBibleId=${encodeURIComponent(audioBibleId)}&book=${encodeURIComponent(book)}&chapter=${chapter}`;

  useEffect(() => {
    setUnavailable(false);
    const player = audio.current;
    if (!player) return;
    player.pause();
    player.currentTime = 0;
    player.load();
  }, [sourceKey]);

  return (
    <div className="mx-auto mt-5 max-w-lg rounded-xl border border-line bg-parchment p-3 text-left">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-navigation text-white">
          <Volume2 size={19} />
        </span>
        {unavailable ? (
          <p className="flex-1 text-sm font-medium text-muted">Audio is not available for this book or chapter.</p>
        ) : (
          <audio
            ref={audio}
            key={sourceKey}
            controls
            preload="metadata"
            className="h-10 min-w-0 flex-1"
            aria-label={`Listen to ${book} ${chapter}`}
            onLoadedMetadata={(event) => {
              event.currentTarget.currentTime = 0;
            }}
            onError={() => setUnavailable(true)}
          >
            <source src={source} />
          </audio>
        )}
      </div>
      <p className="mt-2 pl-[52px] text-xs leading-5 text-muted">
        Audio availability varies by Bible version, book, and chapter. Some editions support only part of Scripture.
        Lumina will expand audio support as additional compatible licensed sources become available.
      </p>
    </div>
  );
}
