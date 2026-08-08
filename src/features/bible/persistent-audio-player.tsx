"use client";

import { Volume2 } from "lucide-react";
import { useRef } from "react";

export function PersistentAudioPlayer({ audioBibleId, book, chapter }: { audioBibleId: string; book: string; chapter: number }) {
  const audio = useRef<HTMLAudioElement>(null);
  const key = `lumina-audio:${audioBibleId}:${book}:${chapter}`;
  const lastSaved = useRef(-1);

  function restore() {
    const player = audio.current;
    if (!player) return;
    const saved = Number(window.localStorage.getItem(key));
    if (Number.isFinite(saved) && saved > 0 && (!Number.isFinite(player.duration) || saved < player.duration - 5)) player.currentTime = saved;
  }

  function save() {
    const player = audio.current;
    if (!player) return;
    const second = Math.floor(player.currentTime);
    if (second !== lastSaved.current && second % 3 === 0) { lastSaved.current = second; window.localStorage.setItem(key, String(player.currentTime)); }
  }

  return <div className="mx-auto mt-5 max-w-lg rounded-xl border border-line bg-parchment p-3 text-left">
    <div className="flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-navigation text-white"><Volume2 size={19}/></span><audio ref={audio} key={key} controls preload="metadata" className="h-10 min-w-0 flex-1" aria-label={`Listen to ${book} ${chapter}`} onLoadedMetadata={restore} onTimeUpdate={save} onPause={save} onEnded={() => window.localStorage.removeItem(key)}><source src={`/api/bible/audio?audioBibleId=${encodeURIComponent(audioBibleId)}&book=${encodeURIComponent(book)}&chapter=${chapter}`} /></audio></div>
    <p className="mt-2 pl-[52px] text-xs text-muted">Your listening position resumes automatically on this device.</p>
  </div>;
}
