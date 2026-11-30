import type { FollowUpDraft, Meeting, Task } from "./types";

export type PipelineStep = {
  id: "transcript" | "extract" | "actions" | "tasks" | "followup";
  label: string;
  done: boolean;
};

export function pipelineFor(meeting: Pick<Meeting, "transcript" | "extraction">, tasks: Task[], drafts: FollowUpDraft[]) {
  const hasTasks = tasks.length > 0;
  const followDone = drafts.length === 0 ? hasTasks : drafts.some((draft) => draft.status === "approved");
  const steps: PipelineStep[] = [
    { id: "transcript", label: "Meeting transcript", done: meeting.transcript.trim().length > 0 },
    { id: "extract", label: "AI extraction", done: Boolean(meeting.extraction) },
    { id: "actions", label: "Action items", done: hasTasks },
    { id: "tasks", label: "Task creation", done: hasTasks },
    { id: "followup", label: "Follow up", done: Boolean(meeting.extraction) && followDone },
  ];
  const currentIndex = steps.findIndex((step) => !step.done);
  return {
    steps,
    current: currentIndex === -1 ? steps.length - 1 : currentIndex,
  };
}
