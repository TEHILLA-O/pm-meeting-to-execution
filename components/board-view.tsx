"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { columnLabel, formatDay } from "@/lib/format";
import type { Task, TaskColumn } from "@/lib/types";
import { api, type WorkspaceData } from "@/lib/view";
import { useAccess } from "./access";
import { Avatar } from "./avatar";
import { MoveMenu } from "./ui/menu";

const columns: TaskColumn[] = ["todo", "doing", "review", "done"];

const columnTone: Record<TaskColumn, string> = {
  todo: "bg-[#f7f3ec]",
  doing: "bg-indigo-mist",
  review: "bg-clay-soft",
  done: "bg-pine-soft",
};

export function BoardView() {
  const [data, setData] = useState<WorkspaceData | null>(null);
  const [projectId, setProjectId] = useState("all");
  const [error, setError] = useState<string | null>(null);
  const access = useAccess();

  useEffect(() => {
    api<WorkspaceData>("/api/workspace")
      .then(setData)
      .catch((reason: Error) => setError(reason.message));
  }, []);

  const tasks = useMemo(() => {
    if (!data) return [];
    return data.tasks.filter((task) => projectId === "all" || task.projectId === projectId);
  }, [data, projectId]);

  async function move(task: Task, column: string) {
    if (!data) return;
    const previous = data;
    setData({ ...data, tasks: data.tasks.map((item) => (item.id === task.id ? { ...item, column: column as TaskColumn } : item)) });
    try {
      await api(`/api/tasks/${task.id}`, { method: "PATCH", body: JSON.stringify({ column }) });
    } catch (reason) {
      setData(previous);
      setError(reason instanceof Error ? reason.message : "The card did not move.");
    }
  }

  if (error && !data) return <p className="text-sm text-rose">{error}</p>;
  if (!data) return <div className="h-64 rounded-card bg-paper-sunken" aria-busy="true" />;

  const projects = data.projects.filter((project) => data.tasks.some((task) => task.projectId === project.id));
  const mode = data.integrations.trello === "live" ? "Trello is connected. New cards are created there after review." : "This is the sample board. Cards stay here until Trello keys are set.";

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl leading-none">Task board</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-ink-soft">{mode}</p>
        </div>
      </div>
      {error ? <p role="alert" className="mt-4 text-sm text-rose">{error}</p> : null}
      <div className="mt-5 flex gap-2 overflow-x-auto">
        <FilterChip on={projectId === "all"} onClick={() => setProjectId("all")} label="All projects" />
        {projects.map((project) => (
          <FilterChip key={project.id} on={projectId === project.id} onClick={() => setProjectId(project.id)} label={project.name} />
        ))}
      </div>
      <div className="mt-5 grid gap-3 lg:grid-cols-4">
        {columns.map((column) => {
          const cards = tasks.filter((task) => task.column === column);
          return (
            <section key={column} className={`rounded-card p-3 ${columnTone[column]}`} aria-label={columnLabel(column)}>
              <header className="mb-3 flex items-center justify-between px-1">
                <h2 className="text-sm font-semibold">{columnLabel(column)}</h2>
                <span className="text-xs text-ink-faint">{cards.length}</span>
              </header>
              <ul className="space-y-2">
                {cards.map((task) => {
                  const project = data.projects.find((item) => item.id === task.projectId);
                  return (
                    <li key={task.id} className="rounded-2xl border border-white/80 bg-paper-raised p-3 shadow-card">
                      <p className="text-sm font-semibold leading-5">{task.title}</p>
                      <p className="mt-1 text-xs text-ink-faint">{project?.name}</p>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-xs text-ink-soft">
                          <Avatar name={task.ownerName} />
                          <span>
                            {task.ownerName}
                            <span className="block text-ink-faint">{formatDay(task.dueOn)}</span>
                          </span>
                        </span>
                        {access.canWrite ? (
                          <MoveMenu
                            label="Move"
                            options={columns.filter((item) => item !== task.column).map((item) => ({ value: item, label: columnLabel(item) }))}
                            onPick={(value) => move(task, value)}
                          />
                        ) : (
                          <span className="text-xs text-ink-faint">View only</span>
                        )}
                      </div>
                      <Link href={`/meetings/${task.meetingId}`} className="mt-3 inline-block text-xs font-semibold text-indigo">
                        Open meeting
                      </Link>
                    </li>
                  );
                })}
                {cards.length === 0 ? <li className="rounded-2xl border border-dashed border-line px-3 py-6 text-center text-xs text-ink-faint">Nothing here</li> : null}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function FilterChip({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} className={`press whitespace-nowrap rounded-full px-3 py-1.5 text-sm ${on ? "bg-indigo text-white" : "border border-line bg-paper-raised text-ink"}`} aria-pressed={on}>
      {label}
    </button>
  );
}
