import { addDays } from "./dates";
import { extractWithRules } from "./extract";
import { buildDrafts, buildSlackNote } from "./followups";
import { ATLAS_TRANSCRIPT, HALCYON_TRANSCRIPT, KITE_TRANSCRIPT, SOLACE_TRANSCRIPT } from "./samples";
import { PEOPLE, projectById } from "./studio";
import type { Attendee, Database, Meeting, SheetRow, Task, TaskColumn } from "./types";

function people(ids: string[]): Attendee[] {
  return ids.map((id) => {
    const person = PEOPLE.find((item) => item.id === id);
    if (!person) throw new Error(`Unknown person ${id}`);
    return { name: person.name, email: person.email, role: person.role, kind: person.kind };
  });
}

function localToday(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function makeMeeting(input: {
  id: string;
  title: string;
  projectId: string;
  heldOn: string;
  transcript: string;
  attendeeIds: string[];
  read: boolean;
}): Meeting {
  const base: Meeting = {
    id: input.id,
    title: input.title,
    projectId: input.projectId,
    heldOn: input.heldOn,
    source: "seed",
    transcript: input.transcript,
    attendees: people(input.attendeeIds),
    extraction: null,
    provider: null,
    providerNote: null,
    createdAt: `${input.heldOn}T15:00:00.000Z`,
  };
  if (!input.read) return base;
  const project = projectById(input.projectId);
  return {
    ...base,
    provider: "rules",
    extraction: extractWithRules({
      transcript: input.transcript,
      attendees: base.attendees,
      heldOn: input.heldOn,
      projectName: project?.name ?? "Project",
      idPrefix: input.id,
    }),
  };
}

function makeTasks(meeting: Meeting, columns: TaskColumn[]): Task[] {
  const actions = meeting.extraction?.actionItems.filter((item) => !item.dismissed) ?? [];
  return actions.map((action, index) => {
    const owner = meeting.attendees.find((person) => person.name === action.ownerName);
    return {
      id: `${meeting.id}_t_${index + 1}`,
      meetingId: meeting.id,
      actionItemId: action.id,
      projectId: meeting.projectId,
      title: action.title,
      detail: action.detail,
      ownerName: action.ownerName ?? "Unassigned",
      ownerEmail: owner?.email ?? "",
      dueOn: action.dueOn,
      column: columns[index] ?? "todo",
      origin: "mock" as const,
      externalId: `mock_${meeting.id}_t_${index + 1}`,
      externalUrl: null,
      createdAt: meeting.createdAt,
    };
  });
}

function sheetRows(meeting: Meeting): SheetRow[] {
  const project = projectById(meeting.projectId)?.name ?? meeting.projectId;
  return (meeting.extraction?.actionItems ?? [])
    .filter((item) => !item.dismissed)
    .map((item, index) => ({
      id: `${meeting.id}_row_${index + 1}`,
      meetingId: meeting.id,
      project,
      meeting: meeting.title,
      action: item.title,
      owner: item.ownerName ?? "Unassigned",
      dueOn: item.dueOn ?? "",
      priority: item.priority,
      savedAt: meeting.createdAt,
      origin: "mock" as const,
    }));
}

export function buildSeed(today = localToday()): Database {
  const solace = makeMeeting({
    id: "mtg_solace",
    title: "Solace weekly",
    projectId: "solace",
    heldOn: today,
    transcript: SOLACE_TRANSCRIPT,
    attendeeIds: ["amara", "jonah", "priya", "leo", "sable", "mateo", "hana", "ezra", "ife"],
    read: true,
  });
  const kite = makeMeeting({
    id: "mtg_kite",
    title: "Kite launch check",
    projectId: "kite",
    heldOn: addDays(today, -6),
    transcript: KITE_TRANSCRIPT,
    attendeeIds: ["sable", "naomi", "jonah", "priya", "leo"],
    read: true,
  });
  const halcyon = makeMeeting({
    id: "mtg_halcyon",
    title: "Halcyon readout",
    projectId: "halcyon",
    heldOn: addDays(today, -12),
    transcript: HALCYON_TRANSCRIPT,
    attendeeIds: ["amara", "hana", "ezra", "mateo", "lina"],
    read: true,
  });
  const atlas = makeMeeting({
    id: "mtg_atlas",
    title: "Atlas risk standup",
    projectId: "atlas",
    heldOn: addDays(today, -1),
    transcript: ATLAS_TRANSCRIPT,
    attendeeIds: ["leo", "amara", "ezra", "jonah", "priya", "mara"],
    read: false,
  });

  const meetings = [solace, kite, halcyon, atlas];
  const drafts = [solace, kite, halcyon].flatMap((meeting) => {
    const project = projectById(meeting.projectId);
    const built = buildDrafts({
      meetingId: meeting.id,
      meetingTitle: meeting.title,
      projectName: project?.name ?? "Project",
      heldOn: meeting.heldOn,
      attendees: meeting.attendees,
      extraction: meeting.extraction!,
    });
    if (meeting.id !== "mtg_halcyon") return built;
    return built.map((draft) => ({ ...draft, status: "approved" as const, approvedAt: meeting.createdAt }));
  });

  const slack = [solace, kite, halcyon].map((meeting) => {
    const project = projectById(meeting.projectId);
    return {
      id: `${meeting.id}_slack`,
      meetingId: meeting.id,
      channel: "Studio channel",
      body: buildSlackNote({
        meetingId: meeting.id,
        meetingTitle: meeting.title,
        projectName: project?.name ?? "Project",
        heldOn: meeting.heldOn,
        extraction: meeting.extraction!,
      }),
      status: meeting.id === "mtg_halcyon" ? ("approved" as const) : ("draft" as const),
      origin: "mock" as const,
      approvedAt: meeting.id === "mtg_halcyon" ? meeting.createdAt : null,
    };
  });

  return {
    meetings,
    tasks: [...makeTasks(kite, ["doing", "todo", "todo"]), ...makeTasks(halcyon, ["done", "review", "done"])],
    drafts,
    slack,
    notion: [
      {
        id: "note_halcyon",
        meetingId: halcyon.id,
        title: halcyon.title,
        body: slack.find((note) => note.meetingId === halcyon.id)?.body ?? "",
        origin: "mock",
        externalId: null,
        savedAt: halcyon.createdAt,
      },
    ],
    sheets: sheetRows(halcyon),
  };
}
