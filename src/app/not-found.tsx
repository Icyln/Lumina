import Link from "next/link";
export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-parchment px-4">
      <div className="paper-card max-w-lg p-9 text-center">
        <p className="eyebrow">Page not found</p>
        <h1 className="mt-3 font-scripture text-4xl font-semibold">That path is not part of this journey</h1>
        <p className="mt-4 text-sm leading-6 text-muted">The page may have moved, or the address may be incomplete.</p>
        <Link href="/today" className="btn-primary mt-6">
          Return to Today
        </Link>
      </div>
    </div>
  );
}
