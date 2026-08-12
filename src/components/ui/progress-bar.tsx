import { clamp } from "@/lib/utils";

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const safe = clamp(value, 0, 100);
  return (
    <div>
      {label ? (
        <div className="mb-2 flex justify-between text-xs font-semibold text-muted">
          <span>{label}</span>
          <span>{safe}%</span>
        </div>
      ) : null}
      <div className="h-2 overflow-hidden rounded-full bg-parchment">
        <div className="h-full rounded-full bg-brand" style={{ width: `${safe}%` }} />
      </div>
    </div>
  );
}
