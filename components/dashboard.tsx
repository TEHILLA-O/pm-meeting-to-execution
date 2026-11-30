"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { pipelineFor } from "@/lib/stage";
import { formatDay, plural, providerLabel, sourceLabel } from "@/lib/format";
import type { Meeting, Task } from "@/lib/types";
import { api, type WorkspaceData } from "@/lib/view";
import { Pipeline } from "./pipeline";
import { Button } from "./ui/button";

function openActions(meetings: Meeting[], tasks: Task[]) {
  const tasked = new Set(tasks.map((task) => task.actionItemId));
  return meetings.reduce((count, meeting) => {
    const items = meeting.extraction?.actionItems.filter((item) => !item.dismissed && !tasked.has(item.id)) ?? [];
    return count + items.length;
  }, 0);
}

export function Dashboard() {
  const [data, setData] = useState<WorkspaceData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<WorkspaceData>("/api/workspace")
      .then(setData)
      .catch((reason: Error) => setError(reason.message));
  }, []);

  if (error) return <p className="text-sm text-rose">{error}</p>;
  if (!data) return <DashboardSkeleton />;

  const waiting = data.drafts.filter((draft) => draft.status === "draft").length;
  const moving = data.tasks.filter((task) => task.column !== "done").length;
  const stats = [
    { label: "Meetings", value: data.meetings.length, note: "On the studio calendar" },
    { label: "Open actions", value: openActions(data.meetings, data.tasks), note: "Not on the board yet" },
    { label: "Tasks in motion", value: moving, note: "To do, in progress, or review" },
    { label: "Drafts waiting", value: waiting, note: "Follow up still needs approval" },
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-display text-4xl leading-none text-ink sm:text-5xl">Meeting to Execution</h1>
          <p className="mt-3 max-w-xl text-base leading-7 text-ink-soft">
            A transcript comes in. Owners, dates, and follow up drafts come out. You approve every task and every note before it leaves the studio.
          </p>
        </div>
        <Button asChild>
          <Link href="/meetings/new">New meeting</Link>
        </Button>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((stat) => (
          <article key={stat.label} className="rise rounded-card border border-line bg-paper-raised p-4 shadow-card">
            <p className="text-sm text-ink-soft">{stat.label}</p>
            <p className="mt-2 font-display text-4xl leading-none">{stat.value}</p>
            <p className="mt-2 text-xs text-ink-faint">{stat.note}</p>
          </article>
        ))}
      </div>

      <section className="mt-8 rounded-card border border-line bg-paper-raised p-4 shadow-card sm:p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl">Recent meetings</h2>
          <p className="text-xs text-ink-faint">{providerLabel(data.integrations.reader)}</p>
        </div>
        {data.meetings.length === 0 ? <p className="text-sm text-ink-soft">No meetings yet. A new one appears here after it is saved.</p> : null}
        <ul className="divide-y divide-line">
          {data.meetings.map((meeting) => {
            const tasks = data.tasks.filter((task) => task.meetingId === meeting.id);
            const drafts = data.drafts.filter((draft) => draft.meetingId === meeting.id);
            const flow = pipelineFor(meeting, tasks, drafts);
            const project = data.projects.find((item) => item.id === meeting.projectId);
            return (
              <li key={meeting.id}>
                <Link href={`/meetings/${meeting.id}`} className="row-link block rounded-2xl px-2 py-4 transition-colors">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <p className="font-semibold">{meeting.title}</p>
                      <p className="mt-1 text-sm text-ink-soft">
                        {project?.name} · {formatDay(meeting.heldOn, true)} · {sourceLabel(meeting.source)}
                      </p>
                    </div>
                    <p className="text-xs text-ink-faint">{flow.steps[flow.current]?.label}</p>
                  </div>
                  <div className="mt-3">
                    <Pipeline steps={flow.steps} current={flow.current} />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-6">
        <h2 className="font-display text-2xl">Projects</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {data.projects.map((project) => {
            const tasks = data.tasks.filter((task) => task.projectId === project.id && task.column !== "done");
            const next = tasks.map((task) => task.dueOn).filter((due): due is string => Boolean(due)).sort()[0];
            return (
              <li key={project.id} className="rounded-card border border-line bg-paper-raised p-4 shadow-card">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{project.name}</p>
                    <p className="mt-1 text-sm leading-6 text-ink-soft">{project.summary}</p>
                  </div>
                  <span className="rounded-full bg-indigo-soft px-2.5 py-1 text-xs font-semibold text-indigo">{project.phase}</span>
                </div>
                <p className="mt-3 text-xs text-ink-faint">
                  {plural(tasks.length, "open task", "open tasks")}
                  {next ? ` · next due ${formatDay(next)}` : ""}
                </p>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="mx-auto max-w-6xl" aria-busy="true" aria-live="polite">
      <div className="h-12 w-72 rounded-2xl bg-paper-sunken" />
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-28 rounded-card bg-paper-sunken" />
        ))}
      </div>
    </div>
  );
}
