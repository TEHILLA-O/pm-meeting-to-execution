"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#f3efe6", color: "#1c1915", fontFamily: "Figtree, Segoe UI, sans-serif" }}>
        <main style={{ maxWidth: 520, margin: "0 auto", padding: "4rem 1.5rem" }}>
          <h1 style={{ fontSize: "2.4rem", lineHeight: 1 }}>The studio hit a snag.</h1>
          <p style={{ lineHeight: 1.6 }}>The page did not finish loading. Try again in a moment.</p>
          <button type="button" onClick={reset} style={{ marginTop: "1.5rem", background: "#3c3680", color: "white", border: 0, borderRadius: 999, padding: "0.6rem 1rem", fontWeight: 600 }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
