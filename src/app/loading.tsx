import { LoaderCircle } from "lucide-react";
export default function Loading() {
  return (
    <div className="grid min-h-[50vh] place-items-center text-muted">
      <div className="text-center">
        <LoaderCircle className="mx-auto animate-spin text-brand" size={30} />
        <p className="mt-3 text-sm">Preparing your workspace…</p>
      </div>
    </div>
  );
}
