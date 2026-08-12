"use client";
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="grid min-h-[60vh] place-items-center px-4">
      <div className="paper-card max-w-lg p-8 text-center">
        <h1 className="font-scripture text-3xl font-semibold">This page needs another moment</h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          The workspace could not finish loading. Your saved information has not been removed.
        </p>
        <button className="btn-primary mt-6" onClick={reset}>
          Try again
        </button>
      </div>
    </div>
  );
}
