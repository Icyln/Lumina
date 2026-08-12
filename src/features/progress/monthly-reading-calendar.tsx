"use client";

import { addMonths, format, isSameDay, isSameMonth, startOfMonth } from "date-fns";
import { ChevronLeft, ChevronRight, Circle, LoaderCircle } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

type Reading = { id: string; book: string; chapter: number; completedAt: string };
type Note = { id: string; title: string; book: string; chapter: number; verse: number | null; createdAt: string };
type Memory = { id: string; reference: string; createdAt: string };
type Plan = {
  id: string;
  completedAt: string;
  planDay: { title: string; book: string; chapterStart: number; chapterEnd: number };
};
type Payload = { readings: Reading[]; notes: Note[]; memory: Memory[]; plans: Plan[] };
type DayActivity = { readings: Reading[]; notes: Note[]; memory: Memory[]; plans: Plan[] };

const empty: DayActivity = { readings: [], notes: [], memory: [], plans: [] };
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const localKey = (value: Date | string) => {
  const date = typeof value === "string" ? new Date(value) : value;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

export function MonthlyReadingCalendar() {
  const [visibleMonth, setVisibleMonth] = useState(() => startOfMonth(new Date()));
  const [today, setToday] = useState(() => new Date());
  const [selected, setSelected] = useState(() => new Date());
  const [payload, setPayload] = useState<Payload>({ readings: [], notes: [], memory: [], plans: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/progress/calendar?month=${format(visibleMonth, "yyyy-MM")}`);
      const json = await response.json();
      if (!response.ok) throw new Error(json.message || "The calendar could not be loaded.");
      setPayload(json);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The calendar could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [visibleMonth]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);
  useEffect(() => {
    const now = new Date();
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
    const timer = window.setTimeout(
      () => {
        const next = new Date();
        setToday(next);
        if (isSameMonth(visibleMonth, now)) {
          setVisibleMonth(startOfMonth(next));
          setSelected(next);
        }
      },
      Math.max(1000, nextMidnight - now.getTime() + 250),
    );
    return () => window.clearTimeout(timer);
  }, [today, visibleMonth]);

  const activity = useMemo(() => {
    const map = new Map<string, DayActivity>();
    const get = (key: string) => map.get(key) || { readings: [], notes: [], memory: [], plans: [] };
    payload.readings.forEach((item) => {
      const key = localKey(item.completedAt);
      const day = get(key);
      day.readings.push(item);
      map.set(key, day);
    });
    payload.notes.forEach((item) => {
      const key = localKey(item.createdAt);
      const day = get(key);
      day.notes.push(item);
      map.set(key, day);
    });
    payload.memory.forEach((item) => {
      const key = localKey(item.createdAt);
      const day = get(key);
      day.memory.push(item);
      map.set(key, day);
    });
    payload.plans.forEach((item) => {
      if (!item.completedAt) return;
      const key = localKey(item.completedAt);
      const day = get(key);
      day.plans.push(item);
      map.set(key, day);
    });
    return map;
  }, [payload]);

  const days = useMemo(() => {
    const first = startOfMonth(visibleMonth);
    const leading = (first.getDay() + 6) % 7;
    const start = new Date(first.getFullYear(), first.getMonth(), 1 - leading);
    return Array.from(
      { length: 42 },
      (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index),
    );
  }, [visibleMonth]);
  const selectedActivity = activity.get(localKey(selected)) || empty;
  const monthReadings = payload.readings.filter((item) => isSameMonth(new Date(item.completedAt), visibleMonth)).length;

  return (
    <section className="card overflow-hidden" aria-labelledby="reading-calendar-title">
      <div className="flex flex-col gap-4 border-b border-line p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <div>
          <p className="eyebrow">Reading rhythm</p>
          <h2 id="reading-calendar-title" className="mt-2 text-2xl font-semibold sm:text-3xl">
            {format(visibleMonth, "MMMM yyyy")}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="btn-secondary !px-3"
            aria-label="Previous month"
            onClick={() => {
              const value = addMonths(visibleMonth, -1);
              setVisibleMonth(value);
              setSelected(value);
            }}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            className="btn-secondary !px-4"
            onClick={() => {
              const value = new Date();
              setToday(value);
              setVisibleMonth(startOfMonth(value));
              setSelected(value);
            }}
          >
            Today
          </button>
          <button
            className="btn-secondary !px-3"
            aria-label="Next month"
            onClick={() => {
              const value = addMonths(visibleMonth, 1);
              setVisibleMonth(value);
              setSelected(value);
            }}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      <div className="p-3 sm:p-7">
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold uppercase tracking-wide text-muted sm:gap-2 sm:text-xs">
          {weekdays.map((day) => (
            <span key={day} className="py-2">
              {day}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1 sm:gap-2" role="grid" aria-label={format(visibleMonth, "MMMM yyyy")}>
          {days.map((date) => {
            const day = activity.get(localKey(date)) || empty;
            const readingCount = day.readings.length;
            const active = isSameDay(date, selected);
            return (
              <button
                key={localKey(date)}
                role="gridcell"
                aria-selected={active}
                aria-label={`${format(date, "EEEE, MMMM d")}${readingCount ? `, ${readingCount} completed chapter${readingCount === 1 ? "" : "s"}` : ", no reading recorded"}`}
                onClick={() => setSelected(date)}
                className={cn(
                  "relative min-h-14 rounded-lg border p-1.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:min-h-20 sm:p-2",
                  !isSameMonth(date, visibleMonth) && "opacity-35",
                  readingCount === 1
                    ? "border-[#cfe3d6] bg-brandSoft"
                    : readingCount > 1
                      ? "border-brand bg-brand text-white"
                      : "border-line bg-paper",
                  isSameDay(date, today) && "ring-2 ring-brand ring-offset-1",
                  active && "outline outline-2 outline-gold outline-offset-1",
                )}
              >
                <span className="text-xs font-semibold sm:text-sm">{date.getDate()}</span>
                <span className="absolute bottom-1.5 left-1.5 flex gap-0.5 sm:bottom-2 sm:left-2" aria-hidden="true">
                  {day.notes.length ? <Circle size={6} fill="currentColor" className="text-blue" /> : null}
                  {day.memory.length ? <Circle size={6} fill="currentColor" className="text-purple" /> : null}
                  {day.plans.length ? <Circle size={6} fill="currentColor" className="text-gold" /> : null}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted">
          <span>
            <i className="mr-2 inline-block size-3 rounded border border-line bg-paper" />
            No reading
          </span>
          <span>
            <i className="mr-2 inline-block size-3 rounded bg-brandSoft" />
            Read
          </span>
          <span>
            <i className="mr-2 inline-block size-3 rounded bg-brand" />
            Multiple chapters
          </span>
          <span className="text-blue">● Note</span>
          <span className="text-purple">● Memory</span>
          <span className="text-gold">● Plan</span>
        </div>
        {loading ? (
          <div className="mt-6 flex items-center gap-2 text-sm text-muted" aria-live="polite">
            <LoaderCircle className="animate-spin" size={17} /> Loading calendar…
          </div>
        ) : error ? (
          <div className="mt-6 rounded-xl border border-danger p-4 text-sm text-danger">
            {error}{" "}
            <button className="ml-2 font-semibold underline" onClick={() => void load()}>
              Retry
            </button>
          </div>
        ) : (
          <div className="mt-6 border-t border-line pt-5" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold">{format(selected, "EEEE, MMMM d")}</h3>
              <span className="text-xs text-muted">
                {monthReadings} chapter{monthReadings === 1 ? "" : "s"} this month
              </span>
            </div>
            {selectedActivity.readings.length +
              selectedActivity.notes.length +
              selectedActivity.memory.length +
              selectedActivity.plans.length ===
            0 ? (
              <p className="mt-2 text-sm text-muted">
                Nothing is recorded for this day. Empty days are simply open space.
              </p>
            ) : (
              <ul className="mt-3 grid gap-2 text-sm">
                {selectedActivity.readings.map((item) => (
                  <li key={item.id} className="rounded-lg bg-brandSoft px-3 py-2 text-brand">
                    Read {item.book} {item.chapter}
                  </li>
                ))}
                {selectedActivity.notes.map((item) => (
                  <li key={item.id} className="rounded-lg bg-blueSoft px-3 py-2 text-blue">
                    Note: {item.title} · {item.book} {item.chapter}
                    {item.verse ? `:${item.verse}` : ""}
                  </li>
                ))}
                {selectedActivity.memory.map((item) => (
                  <li key={item.id} className="rounded-lg bg-purpleSoft px-3 py-2 text-purple">
                    Memory: {item.reference}
                  </li>
                ))}
                {selectedActivity.plans.map((item) => (
                  <li key={item.id} className="rounded-lg bg-goldSoft px-3 py-2 text-ink">
                    Plan: {item.planDay.title}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
