"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatDay } from "@/lib/format";
import { api, type WorkspaceData } from "@/lib/view";
import { useAccess } from "./access";
import { Button } from "./ui/button";
import { ConfirmDialog } from "./ui/dialog";

const cards = [
  { key: "reader", title: "Reader", body: "Gemini, Groq, or ChatGPT when a key is set. Otherwise the studio reader extracts the transcript." },
  { key: "fireflies", title: "Fireflies", body: "Webhook at /api/webhooks/fireflies. A secret checks the signature. Without that secret the public webhook stays closed." },
  { key: "trello", title: "Trello", body: "Cards are created only after you confirm on the review screen." },
  { key: "gmail", title: "Gmail", body: "Approve files a draft. The send endpoint is never called." },
  { key: "slack", title: "Slack", body: "The team note posts only after you approve it." },
  { key: "notion", title: "Notion", body: "Save note creates a page when a token and database are set." },
  { key: "sheets", title: "Google Sheets", body: "Log actions appends rows when a token and sheet are set." },
] as const;

export function IntegrationsView() {
  const router = useRouter();
  const [data, setData] = useState<WorkspaceData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [audit, setAudit] = useState<Array<{ id: string; at: string; action: string; actor: string }>>([]);
  const access = useAccess();

  useEffect(() => {
    api<WorkspaceData>("/api/workspace")
      .then(setData)
      .catch((reason: Error) => setError(reason.message));
  }, []);

  useEffect(() => {
    if (!access.canWrite) return;
    api<{ id: string; at: string; action: string; actor: string }[]>("/api/audit")
      .then(setAudit)
      .catch(() => setAudit([]));
  }, [access.canWrite]);

  async function restore() {
    try {
      await api("/api/demo/reset", { method: "POST", body: JSON.stringify({ confirm: true }) });
      router.push("/");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The sample could not be restored.");
    }
  }

  if (!data && !error) return <div className="h-64 rounded-card bg-paper-sunken" aria-busy="true" />;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-4xl leading-none">Connections</h1>
      <p className="mt-3 text-sm leading-6 text-ink-soft">
        Every adapter stays in demo mode until its keys are present. Outgoing notes stay drafts until you approve them. Storage is {access.storage === "postgres" ? "Postgres" : "demo memory"}.
      </p>
      {error ? <p role="alert" className="mt-4 text-sm text-rose">{error}</p> : null}
      <ul className="mt-6 space-y-3">
        {cards.map((card) => {
          const mode = data?.integrations[card.key];
          const live = mode === "live" || (card.key === "reader" && mode && mode !== "rules");
          const label = card.key === "reader" ? (mode === "rules" ? "Studio reader" : mode === "openai" ? "ChatGPT" : mode === "gemini" ? "Gemini" : mode === "groq" ? "Groq" : "Studio reader") : live ? "Live" : "Demo";
          return (
            <li key={card.key} className="rounded-card border border-line bg-paper-raised p-4 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-semibold">{card.title}</h2>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${live ? "bg-pine-soft text-pine" : "bg-paper-sunken text-ink-soft"}`}>{label}</span>
              </div>
              <p className="mt-2 text-sm leading-6 text-ink-soft">{card.body}</p>
            </li>
          );
        })}
      </ul>

      {data && data.sheets.length > 0 ? (
        <section className="mt-6 rounded-card border border-line bg-paper-raised p-4 shadow-card">
          <h2 className="font-display text-2xl">Latest sheet rows</h2>
          <ul className="mt-3 divide-y divide-line text-sm">
            {data.sheets.slice(0, 6).map((row) => (
              <li key={row.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>{row.action}</span>
                <span className="text-ink-faint">{row.owner} · {row.dueOn ? formatDay(row.dueOn) : "No date"} · {row.origin === "sheets" ? "Live" : "Demo"}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mt-6">
        {access.canWrite ? (
          <ConfirmDialog
            title="Restore the sample?"
            body="This clears meetings you added and brings back the studio sample. Cards already created in a live Trello board are not removed."
            confirmLabel="Restore sample"
            onConfirm={restore}
          >
            <Button variant="quiet" type="button">Restore sample</Button>
          </ConfirmDialog>
        ) : (
          <p className="text-sm text-ink-soft">Only an admin can restore the sample.</p>
        )}
      </div>

      {access.canWrite ? (
        <section className="mt-6 rounded-card border border-line bg-paper-raised p-4 shadow-card">
          <h2 className="font-display text-2xl">Audit log</h2>
          {audit.length === 0 ? <p className="mt-3 text-sm text-ink-soft">No sensitive actions yet.</p> : (
            <ul className="mt-3 divide-y divide-line text-sm">
              {audit.slice(0, 8).map((event) => (
                <li key={event.id} className="flex flex-wrap justify-between gap-2 py-2">
                  <span>{event.action}</span>
                  <span className="text-ink-faint">{event.actor}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  );
}
