export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || "Reader";
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function formatMinutes(seconds: number) {
  const minutes = Math.max(1, Math.round(seconds / 60));
  return `${minutes} min`;
}

export function titleCase(value: string) {
  return value
    .toLowerCase()
    .replace(/(^|\s|_)(\w)/g, (_, prefix, letter) => `${prefix === "_" ? " " : prefix}${letter.toUpperCase()}`);
}

export function safeJson<T>(value: unknown, fallback: T): T {
  return value && typeof value === "object" ? (value as T) : fallback;
}
