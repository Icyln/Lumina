"use client";
import { useRouter } from "next/navigation";
import { CheckCircle2, LoaderCircle } from "lucide-react";
import { useState } from "react";
export function CompletePlanDayButton({ userPlanDayId, completed }: { userPlanDayId: string; completed: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  async function toggle() {
    setLoading(true);
    await fetch("/api/plans/day", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userPlanDayId, completed: !completed }),
    });
    setLoading(false);
    router.refresh();
  }
  return (
    <button className={completed ? "btn-secondary" : "btn-primary"} onClick={toggle} disabled={loading}>
      {loading ? <LoaderCircle className="animate-spin" size={17} /> : <CheckCircle2 size={17} />}{" "}
      {completed ? "Mark unfinished" : "Mark day complete"}
    </button>
  );
}
