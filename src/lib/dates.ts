import { differenceInCalendarDays, endOfWeek, format, startOfDay, startOfWeek, subDays } from "date-fns";

export const dateLabel = (date = new Date()) => format(date, "EEEE, MMMM d");
export const shortDate = (date: Date) => format(date, "MMM d, yyyy");
export const dayKey = (date: Date) => format(date, "yyyy-MM-dd");

export function weekDays(reference = new Date()) {
  const start = startOfWeek(reference, { weekStartsOn: 1 });
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
}

export function daysSince(date?: Date | null) {
  if (!date) return Number.POSITIVE_INFINITY;
  return differenceInCalendarDays(startOfDay(new Date()), startOfDay(date));
}

export function recentWindow(days: number) {
  return { gte: subDays(startOfDay(new Date()), days - 1), lte: endOfWeek(new Date(), { weekStartsOn: 1 }) };
}
