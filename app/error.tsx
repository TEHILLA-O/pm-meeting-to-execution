"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-lg py-16">
      <p className="text-sm text-ink-soft">Something went wrong</p>
      <h1 className="mt-2 font-display text-4xl text-ink">The studio hit a snag.</h1>
      <p className="mt-3 text-sm leading-6 text-ink-soft">The page did not finish loading. Your notes are still where you left them.</p>
      <button type="button" onClick={reset} className="press mt-6 inline-flex h-10 items-center rounded-full bg-indigo px-4 text-sm font-semibold text-white">
        Try again
      </button>
    </div>
  );
}
