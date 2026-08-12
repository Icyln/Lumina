"use client";
import { useRouter } from "next/navigation";
import { LoaderCircle, Play } from "lucide-react";
import { useState } from "react";

export function StartPlanButton({ planId, active = false }: { planId: string; active?: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  async function start() {
    setLoading(true);
    const response = await fetch("/api/plans/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planId }),
    });
    setLoading(false);
    if (response.ok) {
      router.refresh();
      router.push("/today");
    }
  }
  return (
    <button onClick={start} disabled={loading || active} className={active ? "btn-secondary" : "btn-primary"}>
      {loading ? <LoaderCircle size={18} className="animate-spin" /> : <Play size={17} />}{" "}
      {active ? "Current plan" : "Start plan"}
    </button>
  );
}
