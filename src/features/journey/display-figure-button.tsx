"use client";
import { useRouter } from "next/navigation";
import { Check, LoaderCircle } from "lucide-react";
import { useState } from "react";
export function DisplayFigureButton({ figureId, displayed }: { figureId: string; displayed: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  async function select() {
    setLoading(true);
    await fetch("/api/figures/display", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ figureId }),
    });
    setLoading(false);
    router.refresh();
  }
  return (
    <button className={displayed ? "btn-secondary" : "btn-primary"} disabled={displayed || loading} onClick={select}>
      {loading ? <LoaderCircle className="animate-spin" size={17} /> : <Check size={17} />}{" "}
      {displayed ? "Displayed on profile" : "Display this figure"}
    </button>
  );
}
