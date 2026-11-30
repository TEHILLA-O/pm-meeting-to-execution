import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg py-20">
      <p className="text-sm text-ink-soft">Missing page</p>
      <h1 className="mt-2 font-display text-4xl text-ink">That page is not on the board.</h1>
      <p className="mt-3 text-sm leading-6 text-ink-soft">The link may be old, or the meeting was never saved.</p>
      <Link href="/" className="press mt-6 inline-flex h-10 items-center rounded-full bg-indigo px-4 text-sm font-semibold text-white">
        Back to the studio
      </Link>
    </div>
  );
}
