export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl" aria-busy="true" aria-live="polite">
      <div className="h-12 w-64 max-w-full rounded-2xl bg-paper-sunken" />
      <div className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-28 rounded-card bg-paper-sunken" />
        ))}
      </div>
    </div>
  );
}
