"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { columnLabel, formatDay, formatDayLong, priorityLabel, providerLabel, readingMinutes, sourceLabel } from "@/lib/format";
import { pipelineFor } from "@/lib/stage";
import type { ActionItem, Extraction, FollowUpDraft, Priority } from "@/lib/types";
import { api, type MeetingData } from "@/lib/view";
import { useAccess } from "./access";
import { Avatar } from "./avatar";
import { Pipeline } from "./pipeline";
import { Button } from "./ui/button";
import { ConfirmDialog } from "./ui/dialog";
import { Choice } from "./ui/select";

export function MeetingWorkspace({ id }: { id: string }) {
  const [data, setData] = useState<MeetingData | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [activeDraft, setActiveDraft] = useState<string | null>(null);
  const [edits, setEdits] = useState<Record<string, { subject: string; body: string }>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const extractionRef = useRef<Extraction | null>(null);
  const access = useAccess();
  const locked = !access.canWrite;

  useEffect(() => {
    api<MeetingData>(`/api/meetings/${id}`)
      .then((payload) => {
        extractionRef.current = payload.meeting.extraction;
        setData(payload);
        const items = payload.meeting.extraction?.actionItems.filter((item) => !item.dismissed) ?? [];
        setSelected(items.map((item) => item.id));
        setActiveDraft(payload.drafts[0]?.id ?? null);
      })
      .catch((reason: Error) => setError(reason.message));
  }, [id]);

  const flow = useMemo(() => {
    if (!data) return null;
    return pipelineFor(data.meeting, data.tasks, data.drafts);
  }, [data]);

  async function save(next: Extraction, payload = data) {
    if (!payload || !access.canWrite) return;
    setBusy("save");
    setError(null);
    try {
      const saved = await api<MeetingData>(`/api/meetings/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ extraction: next }),
      });
        extractionRef.current = saved.meeting.extraction;
        setData(saved);
        if (!activeDraft || !saved.drafts.some((draft) => draft.id === activeDraft)) {
        setActiveDraft(saved.drafts[0]?.id ?? null);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The edit did not save.");
    } finally {
      setBusy(null);
    }
  }

  function updateItem(itemId: string, patch: Partial<ActionItem>) {
    const current = extractionRef.current ?? data?.meeting.extraction;
    if (!current || !data) return;
    const next: Extraction = {
      ...current,
      actionItems: current.actionItems.map((item) => (item.id === itemId ? { ...item, ...patch } : item)),
    };
    extractionRef.current = next;
    setData({ ...data, meeting: { ...data.meeting, extraction: next } });
    return next;
  }

  async function readAgain() {
    if (!access.canWrite) return;
    setBusy("read");
    setError(null);
    setNotice(null);
    try {
      const saved = await api<MeetingData>(`/api/meetings/${id}/extract`, { method: "POST" });
      extractionRef.current = saved.meeting.extraction;
      setData(saved);
      setSelected(saved.meeting.extraction?.actionItems.filter((item) => !item.dismissed).map((item) => item.id) ?? []);
      setActiveDraft(saved.drafts[0]?.id ?? null);
      setEdits({});
      setNotice(saved.meeting.providerNote);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The transcript could not be read.");
    } finally {
      setBusy(null);
    }
  }

  async function createTasks() {
    if (!access.canWrite || !data?.meeting.extraction) return;
    const taken = new Set(data.tasks.map((task) => task.actionItemId));
    const actionItemIds = selected.filter((itemId) => {
      const item = data.meeting.extraction?.actionItems.find((action) => action.id === itemId);
      return item && !item.dismissed && !taken.has(item.id);
    });
    setBusy("tasks");
    setError(null);
    try {
      const saved = await api<MeetingData>(`/api/meetings/${id}/tasks`, {
        method: "POST",
        body: JSON.stringify({ confirm: true, actionItemIds }),
      });
      extractionRef.current = saved.meeting.extraction;
      setData(saved);
      const failed = saved.failures?.length ? ` Some cards did not land: ${saved.failures.join(" ")}` : "";
      const where = saved.integrations.trello === "live" ? "Trello" : "the board";
      setNotice(`Tasks are on ${where}.${failed}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Tasks were not created.");
    } finally {
      setBusy(null);
    }
  }

  async function approve(draft: FollowUpDraft) {
    if (!access.canWrite) return;
    const view = edits[draft.id] ?? { subject: draft.subject, body: draft.body };
    setBusy(`mail-${draft.id}`);
    setError(null);
    try {
      await api(`/api/followups/${draft.id}/approve`, {
        method: "POST",
        body: JSON.stringify({ confirm: true, subject: view.subject, body: view.body }),
      });
      const saved = await api<MeetingData>(`/api/meetings/${id}`);
      extractionRef.current = saved.meeting.extraction;
      setData(saved);
      setNotice(saved.integrations.gmail === "live" ? "Filed in Gmail as a draft. Nothing was sent." : "Held in the outbox. Nothing was sent.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The draft was not filed.");
    } finally {
      setBusy(null);
    }
  }

  async function share(target: "slack" | "notion" | "sheets") {
    if (!access.canWrite) return;
    setBusy(target);
    setError(null);
    try {
      const saved = await api<MeetingData>(`/api/meetings/${id}/share`, {
        method: "POST",
        body: JSON.stringify({ confirm: true, target }),
      });
      extractionRef.current = saved.meeting.extraction;
      setData(saved);
      setNotice(target === "slack" ? "The team note is approved." : target === "notion" ? "The note is saved." : "The actions are logged.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "That share did not go through.");
    } finally {
      setBusy(null);
    }
  }

  if (error && !data) {
    return (
      <div className="mx-auto max-w-lg py-16">
        <h1 className="font-display text-4xl">That meeting is not on the board.</h1>
        <Link href="/" className="mt-4 inline-block text-sm font-semibold text-indigo">Back to the studio</Link>
      </div>
    );
  }
  if (!data || !flow) return <div className="h-80 rounded-card bg-paper-sunken" aria-busy="true" />;

  const extraction = data.meeting.extraction;
  const draft = data.drafts.find((item) => item.id === activeDraft) ?? data.drafts[0] ?? null;
  const draftView = draft ? edits[draft.id] ?? { subject: draft.subject, body: draft.body } : null;
  const taken = new Set(data.tasks.map((task) => task.actionItemId));
  const readyCount = selected.filter((itemId) => {
    const item = extraction?.actionItems.find((action) => action.id === itemId);
    return item && !item.dismissed && !taken.has(item.id);
  }).length;
  const peopleOptions = [
    { value: "none", label: "Unassigned" },
    ...data.meeting.attendees.map((person) => ({ value: person.name, label: person.name })),
  ];

  return (
    <div className="mx-auto min-w-0 max-w-[1400px]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-ink-soft">
            {data.project?.name} · {formatDayLong(data.meeting.heldOn)} · {sourceLabel(data.meeting.source)}
          </p>
          <h1 className="mt-1 font-display text-4xl leading-none">{data.meeting.title}</h1>
        </div>
        <span className="rounded-full bg-indigo-soft px-3 py-1 text-xs font-semibold text-indigo">{providerLabel(data.meeting.provider)}</span>
      </div>

      <div className="mt-5">
        <Pipeline
          steps={flow.steps}
          current={flow.current}
          onJump={(step) => document.getElementById(step === "extract" || step === "actions" ? "actions" : step)?.scrollIntoView({ behavior: "smooth", block: "start" })}
        />
      </div>

      {data.meeting.providerNote ? <p className="mt-4 rounded-2xl bg-[#fbf6ea] px-4 py-3 text-sm text-[#7a5b16]">{data.meeting.providerNote}</p> : null}
      {notice ? <p className="mt-4 rounded-2xl bg-pine-soft px-4 py-3 text-sm text-pine">{notice}</p> : null}
      {error ? <p role="alert" className="mt-4 rounded-2xl bg-rose-soft px-4 py-3 text-sm text-rose">{error}</p> : null}

      <div className="mt-5 grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.2fr)_minmax(280px,0.85fr)]">
        <section id="transcript" className="min-w-0 rounded-card border border-line bg-paper-raised p-4 shadow-card">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-2xl">Meeting transcript</h2>
            <span className="text-xs text-ink-faint">About {readingMinutes(data.meeting.transcript)} min</span>
          </div>
          <Waveform />
          <pre className="mt-4 max-h-[640px] overflow-auto whitespace-pre-wrap font-sans text-sm leading-6 text-ink">{data.meeting.transcript}</pre>
          <div className="mt-4">
            {extraction ? (
              <ConfirmDialog
                title="Read the transcript again?"
                body="This replaces the action list and drafts that are not approved yet. Tasks already on the board stay put."
                confirmLabel="Read again"
                onConfirm={readAgain}
              >
                <Button variant="quiet" type="button" disabled={locked || busy !== null}>{busy === "read" ? "Reading" : "Read again"}</Button>
              </ConfirmDialog>
            ) : (
              <Button type="button" onClick={readAgain} disabled={locked || busy !== null}>{busy === "read" ? "Reading" : "Read the transcript"}</Button>
            )}
          </div>
        </section>

        <section id="actions" className="min-w-0 rounded-card border border-line bg-paper-raised p-4 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl">Action items</h2>
            {extraction ? (
              <Button type="button" onClick={createTasks} disabled={locked || busy !== null || readyCount === 0}>
                {busy === "tasks" ? "Creating" : data.integrations.trello === "live" ? `Create ${readyCount} in Trello` : `Create ${readyCount} on the board`}
              </Button>
            ) : null}
          </div>
          {extraction ? <p className="mt-2 text-sm leading-6 text-ink-soft">{extraction.summary}</p> : <p className="mt-2 text-sm text-ink-soft">Read the transcript to pull decisions, owners, and dates.</p>}

          {extraction ? (
            <div className="mt-4 space-y-5">
              <Block title="Decisions">
                {extraction.decisions.length === 0 ? <Empty>No decision was captured.</Empty> : extraction.decisions.map((decision) => (
                  <article key={decision.id} className="rounded-2xl bg-paper px-3 py-3 text-sm leading-6">
                    <p>{decision.text}</p>
                    <p className="mt-1 text-xs text-ink-faint">{decision.ownerName ?? "Unassigned"}</p>
                  </article>
                ))}
              </Block>
              <Block title="Actions">
                {extraction.actionItems.map((item) => (
                  <article key={item.id} className={`rounded-2xl border px-3 py-3 ${item.dismissed ? "border-dashed border-line opacity-60" : "border-line bg-white"}`}>
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        className="mt-1"
                        aria-label={`Include ${item.title}`}
                        checked={!item.dismissed && selected.includes(item.id)}
                        disabled={item.dismissed || taken.has(item.id)}
                        onChange={() => setSelected((current) => (current.includes(item.id) ? current.filter((value) => value !== item.id) : [...current, item.id]))}
                      />
                      <div className="min-w-0 flex-1">
                        <input
                          className="field"
                          aria-label="Action title"
                          value={item.title}
                          readOnly={locked}
                          onChange={(event) => updateItem(item.id, { title: event.target.value })}
                          onBlur={() => extractionRef.current && save(extractionRef.current)}
                        />
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          <Choice
                            label={`Owner for ${item.title}`}
                            disabled={locked}
                            value={item.ownerName && peopleOptions.some((option) => option.value === item.ownerName) ? item.ownerName : "none"}
                            options={peopleOptions}
                            onChange={(value) => {
                              const next = updateItem(item.id, { ownerName: value === "none" ? null : value });
                              if (next) void save(next);
                            }}
                          />
                          <input
                            className="field"
                            type="date"
                            aria-label={`Due date for ${item.title}`}
                            disabled={locked}
                            value={item.dueOn ?? ""}
                            onChange={(event) => {
                              const next = updateItem(item.id, { dueOn: event.target.value || null, duePhrase: null });
                              if (next) void save(next);
                            }}
                          />
                        </div>
                        <div className="mt-2 max-w-[11rem]">
                          <Choice
                            label={`Priority for ${item.title}`}
                            disabled={locked}
                            value={item.priority}
                            options={[
                              { value: "high", label: "High" },
                              { value: "medium", label: "Medium" },
                              { value: "low", label: "Low" },
                            ]}
                            onChange={(value) => {
                              const next = updateItem(item.id, { priority: value as Priority });
                              if (next) void save(next);
                            }}
                          />
                        </div>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-faint">
                          <span>{item.ownerName ?? "Unassigned"} · {formatDay(item.dueOn)} · {priorityLabel(item.priority)} · {item.confidence >= 0.85 ? "Clear" : item.confidence >= 0.8 ? "Likely" : "Check this"}</span>
                          {taken.has(item.id) ? <span className="font-semibold text-pine">On the board</span> : (
                            <button
                              type="button"
                              className="font-semibold text-ink-soft disabled:opacity-40"
                              disabled={locked}
                              onClick={() => {
                                const next = updateItem(item.id, { dismissed: !item.dismissed });
                                if (next) void save(next);
                              }}
                            >
                              {item.dismissed ? "Restore" : "Dismiss"}
                            </button>
                          )}
                        </div>
                        {item.sourceQuote ? <p className="mt-2 text-xs leading-5 text-ink-soft">“{item.sourceQuote}”</p> : null}
                      </div>
                    </div>
                  </article>
                ))}
                <Button
                  type="button"
                  variant="quiet"
                  disabled={locked}
                  onClick={() => {
                    if (!extraction) return;
                    const added: ActionItem = {
                      id: `local_${Math.random().toString(36).slice(2, 8)}`,
                      title: "New action",
                      detail: "",
                      ownerName: null,
                      dueOn: null,
                      duePhrase: null,
                      priority: "medium",
                      sourceQuote: "",
                      confidence: 1,
                      dismissed: false,
                    };
                    const next = { ...extraction, actionItems: [...extraction.actionItems, added] };
                    extractionRef.current = next;
                    setSelected((current) => [...current, added.id]);
                    setData({ ...data, meeting: { ...data.meeting, extraction: next } });
                    void save(next);
                  }}
                >
                  Add an action
                </Button>
              </Block>
              <Block title="Open questions">
                {extraction.openQuestions.length === 0 ? <Empty>No open question was captured.</Empty> : extraction.openQuestions.map((question) => (
                  <article key={question.id} className="rounded-2xl bg-[#fbf6ea] px-3 py-3 text-sm leading-6">
                    <p>{question.text}</p>
                    <p className="mt-1 text-xs text-[#7a5b16]">{question.raisedBy ?? "Unassigned"}</p>
                  </article>
                ))}
              </Block>
            </div>
          ) : null}
        </section>

        <section id="followup" className="min-w-0 rounded-card border border-line bg-paper-raised p-4 shadow-card">
          <h2 className="font-display text-2xl">Follow up</h2>
          {data.drafts.length === 0 ? <p className="mt-3 text-sm text-ink-soft">Drafts appear after the transcript is read, one for each person who owns work or raised a question.</p> : null}
          <div className="mt-3 flex min-w-0 gap-2 overflow-x-auto">
            {data.drafts.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveDraft(item.id)}
                className={`press flex items-center gap-2 rounded-full border px-2 py-1 text-xs ${item.id === draft?.id ? "border-indigo bg-indigo-soft text-indigo" : "border-line bg-white text-ink"}`}
              >
                <Avatar name={item.toName} className="h-6 w-6" />
                {item.toName.split(" ")[0]}
                <span className="text-[10px] font-semibold">{item.status === "approved" ? "Approved" : "Draft"}</span>
              </button>
            ))}
          </div>
          {draft && draftView ? (
            <div className="mt-4 space-y-3">
              <label className="block text-sm">
                <span className="mb-1 block text-xs text-ink-faint">To</span>
                <input className="field" readOnly value={`${draft.toName} · ${draft.toEmail}`} />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block text-xs text-ink-faint">Subject</span>
                <input
                  className="field"
                  value={draftView.subject}
                  disabled={locked || draft.status === "approved"}
                  onChange={(event) => setEdits((current) => ({ ...current, [draft.id]: { ...draftView, subject: event.target.value } }))}
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block text-xs text-ink-faint">Message</span>
                <textarea
                  className="field min-h-64 leading-6"
                  value={draftView.body}
                  disabled={locked || draft.status === "approved"}
                  onChange={(event) => setEdits((current) => ({ ...current, [draft.id]: { subject: draftView.subject, body: event.target.value } }))}
                />
              </label>
              <div className="flex flex-wrap gap-2">
                {draft.status === "approved" ? (
                  <p className="text-sm text-pine">{draft.origin === "gmail" ? "Filed in Gmail as a draft. Nothing was sent." : "Held in the outbox. Nothing was sent."}</p>
                ) : (
                  <Button type="button" onClick={() => approve(draft)} disabled={locked || busy !== null}>
                    {busy === `mail-${draft.id}` ? "Filing" : "Approve follow up"}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="quiet"
                  onClick={() => navigator.clipboard?.writeText(`To: ${draft.toEmail}\nSubject: ${draftView.subject}\n\n${draftView.body}`)}
                >
                  Copy
                </Button>
              </div>
            </div>
          ) : null}

          <div className="mt-5 space-y-2 border-t border-line pt-4">
            <p className="text-xs text-ink-faint">Also share after you confirm. Nothing posts on its own.</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="quiet" disabled={locked || !extraction || busy !== null || data.slack?.status === "approved"} onClick={() => share("slack")}>
                {data.slack?.status === "approved" ? "Team note approved" : busy === "slack" ? "Posting" : "Approve team note"}
              </Button>
              <Button type="button" size="sm" variant="quiet" disabled={locked || !extraction || busy !== null} onClick={() => share("notion")}>
                {busy === "notion" ? "Saving" : "Save to Notion"}
              </Button>
              <Button type="button" size="sm" variant="quiet" disabled={locked || !extraction || busy !== null} onClick={() => share("sheets")}>
                {busy === "sheets" ? "Logging" : "Log to the sheet"}
              </Button>
            </div>
          </div>
        </section>
      </div>

      <section id="tasks" className="mt-4 rounded-card border border-line bg-paper-raised p-4 shadow-card">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl">Tasks</h2>
          <Link href="/board" className="text-sm font-semibold text-indigo">Open the board</Link>
        </div>
        {data.tasks.length === 0 ? <p className="mt-3 text-sm text-ink-soft">Tasks show up here after you create them from the action list.</p> : (
          <div className="mt-4 grid gap-3 md:grid-cols-4">
            {(["todo", "doing", "review", "done"] as const).map((column) => (
              <div key={column}>
                <h3 className="text-xs font-semibold text-ink-soft">{columnLabel(column)}</h3>
                <ul className="mt-2 space-y-2">
                  {data.tasks.filter((task) => task.column === column).map((task) => (
                    <li key={task.id} className="rounded-2xl bg-paper px-3 py-2 text-sm">
                      <p className="font-medium">{task.title}</p>
                      <p className="mt-1 text-xs text-ink-faint">{task.ownerName} · {formatDay(task.dueOn)}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-ink-faint">{children}</p>;
}

function Waveform() {
  const bars = [8, 14, 10, 18, 12, 20, 9, 16, 11, 18, 8, 15, 12, 19, 10, 14];
  return (
    <div className="mt-3 flex h-7 items-end gap-1" aria-hidden>
      {bars.map((height, index) => (
        <span key={index} className="w-1 rounded-full bg-indigo/70" style={{ height }} />
      ))}
    </div>
  );
}
