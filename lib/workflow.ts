import { z } from "zod";
import { extractMeetingContent } from "./ai/provider";
import { fileGmailDraft } from "./adapters/gmail";
import { parseFirefliesPayload } from "./adapters/fireflies";
import { saveNotionNote } from "./adapters/notion";
import { appendSheetRows } from "./adapters/sheets";
import { postSlackMessage } from "./adapters/slack";
import { integrationStatus } from "./adapters/status";
import { createTrelloCards } from "./adapters/trello";
import { buildDrafts, buildSlackNote } from "./followups";
import { recordAudit } from "./audit";
import { HttpError } from "./http";
import { nid } from "./ids";
import { ExtractionPatchSchema } from "./schemas";
import { getDb, resetDb, updateDb } from "./store";
import { PEOPLE, PROJECTS, projectById } from "./studio";
import type { Attendee, Database, Extraction, FollowUpDraft, Meeting, MeetingSource, Task, TaskColumn } from "./types";

const ColumnSchema = z.enum(["todo", "doing", "review", "done"]);

export const CreateMeetingSchema = z.object({
  title: z.string().trim().min(2).max(140),
  projectId: z.string().trim().min(1),
  heldOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  transcript: z.string().trim().min(10).max(80000),
  attendees: z.array(z.object({
    name: z.string().trim().min(1).max(80),
    email: z.string().trim().email().max(160),
    role: z.string().trim().max(80).optional(),
    kind: z.enum(["studio", "client"]).optional(),
  })).min(1).max(24),
  source: z.enum(["paste", "upload", "fireflies", "seed"]).optional(),
});

function requireMeeting(db: Database, id: string): Meeting {
  const meeting = db.meetings.find((item) => item.id === id);
  if (!meeting) throw new HttpError(404, "That meeting is not on the board.");
  return meeting;
}

function projectName(projectId: string): string {
  return projectById(projectId)?.name ?? "Project";
}

function syncNotes(db: Database, meeting: Meeting) {
  if (!meeting.extraction) return;
  const approved = db.drafts.filter((draft) => draft.meetingId === meeting.id && draft.status === "approved");
  const fresh = buildDrafts({
    meetingId: meeting.id,
    meetingTitle: meeting.title,
    projectName: projectName(meeting.projectId),
    heldOn: meeting.heldOn,
    attendees: meeting.attendees,
    extraction: meeting.extraction,
  }).filter((draft) => !approved.some((kept) => kept.toEmail.toLowerCase() === draft.toEmail.toLowerCase()));
  db.drafts = [...db.drafts.filter((draft) => draft.meetingId !== meeting.id || draft.status === "approved"), ...fresh];

  const existing = db.slack.find((note) => note.meetingId === meeting.id);
  if (existing?.status === "approved") return;
  db.slack = db.slack.filter((note) => note.meetingId !== meeting.id);
  db.slack.push({
    id: `${meeting.id}_slack`,
    meetingId: meeting.id,
    channel: "Studio channel",
    body: buildSlackNote({
      meetingId: meeting.id,
      meetingTitle: meeting.title,
      projectName: projectName(meeting.projectId),
      heldOn: meeting.heldOn,
      extraction: meeting.extraction,
    }),
    status: "draft",
    origin: "mock",
    approvedAt: null,
  });
}

export async function workspacePayload() {
  const db = (await getDb());
  return {
    studio: "Marlow Studio",
    projects: PROJECTS,
    people: PEOPLE,
    meetings: db.meetings.map((meeting) => ({
      ...meeting,
      transcript: meeting.transcript.slice(0, 220),
    })),
    tasks: db.tasks,
    drafts: db.drafts,
    slack: db.slack,
    notion: db.notion,
    sheets: db.sheets,
    integrations: integrationStatus(),
  };
}

export async function meetingPayload(id: string) {
  const db = (await getDb());
  const meeting = requireMeeting(db, id);
  return {
    meeting,
    project: projectById(meeting.projectId) ?? null,
    tasks: db.tasks.filter((task) => task.meetingId === id),
    drafts: db.drafts.filter((draft) => draft.meetingId === id),
    slack: db.slack.find((note) => note.meetingId === id) ?? null,
    people: PEOPLE,
    projects: PROJECTS,
    integrations: integrationStatus(),
  };
}

async function readInto(meeting: Meeting) {
  const result = await extractMeetingContent({
    transcript: meeting.transcript,
    attendees: meeting.attendees,
    heldOn: meeting.heldOn,
    projectName: projectName(meeting.projectId),
    idPrefix: meeting.id,
  });
  meeting.extraction = result.extraction;
  meeting.provider = result.provider;
  meeting.providerNote = result.note;
}

export async function createMeeting(input: z.infer<typeof CreateMeetingSchema>, extract: boolean) {
  if (!projectById(input.projectId)) throw new HttpError(400, "Choose a project from the studio list.");
  const meeting: Meeting = {
    id: nid("mtg"),
    title: input.title,
    projectId: input.projectId,
    heldOn: input.heldOn,
    source: (input.source ?? "paste") as MeetingSource,
    transcript: input.transcript,
    attendees: input.attendees,
    extraction: null,
    provider: null,
    providerNote: null,
    createdAt: new Date().toISOString(),
  };
  if (extract) await readInto(meeting);
  await updateDb((db) => {
    db.meetings.unshift(meeting);
    if (meeting.extraction) syncNotes(db, meeting);
  });
  await recordAudit({ action: "meeting.created", target: meeting.id, detail: meeting.source });
  return meetingPayload(meeting.id);
}

export async function extractStoredMeeting(id: string) {
  const existing = requireMeeting((await getDb()), id);
  if (!existing.transcript.trim()) throw new HttpError(400, "Add a transcript first.");
  const meeting: Meeting = { ...existing, attendees: existing.attendees.map((person) => ({ ...person })) };
  await readInto(meeting);
  await updateDb((db) => {
    const index = db.meetings.findIndex((item) => item.id === id);
    db.meetings[index] = meeting;
    syncNotes(db, meeting);
  });
  await recordAudit({ action: "meeting.extracted", target: id, detail: meeting.provider });
  return meetingPayload(id);
}

export async function saveExtraction(id: string, extraction: Extraction) {
  const parsed = ExtractionPatchSchema.safeParse(extraction);
  if (!parsed.success) throw new HttpError(400, "The action list needs a title on every item.");
  await updateDb((db) => {
    const meeting = requireMeeting(db, id);
    meeting.extraction = parsed.data;
    syncNotes(db, meeting);
  });
  await recordAudit({ action: "meeting.edited", target: id });
  return meetingPayload(id);
}

export async function pushTasks(id: string, actionItemIds: string[], confirm: boolean) {
  if (confirm !== true) throw new HttpError(400, "Confirm on the review screen before tasks are created.");
  const meeting = requireMeeting((await getDb()), id);
  if (!meeting.extraction) throw new HttpError(400, "Read the transcript before creating tasks.");
  const wanted = new Set(actionItemIds);
  const existing = new Set((await getDb()).tasks.filter((task) => task.meetingId === id).map((task) => task.actionItemId));
  const chosen = meeting.extraction.actionItems.filter((item) => wanted.has(item.id) && !item.dismissed && !existing.has(item.id));
  if (chosen.length === 0) throw new HttpError(400, "Choose at least one new action.");

  const prepared = chosen.map((item) => {
    const owner = meeting.attendees.find((person) => person.name === item.ownerName);
    const task: Task = {
      id: nid("task"),
      meetingId: meeting.id,
      actionItemId: item.id,
      projectId: meeting.projectId,
      title: item.title,
      detail: item.detail,
      ownerName: item.ownerName ?? "Unassigned",
      ownerEmail: owner?.email ?? "",
      dueOn: item.dueOn,
      column: "todo",
      origin: "mock",
      externalId: null,
      externalUrl: null,
      createdAt: new Date().toISOString(),
    };
    return { item, task };
  });

  const remote = await createTrelloCards(
    prepared.map(({ task, item }) => ({
      localId: task.id,
      name: task.title,
      desc: `${projectName(meeting.projectId)} · ${meeting.title}\n${item.detail}\nOwner: ${task.ownerName}`,
      due: task.dueOn,
    })),
    process.env,
  );

  const failures: string[] = [];
  await updateDb((db) => {
    for (const { task } of prepared) {
      const card = remote.find((result) => result.localId === task.id);
      if (card?.error) {
        failures.push(`${task.title}: ${card.error}`);
        continue;
      }
      task.origin = card?.origin ?? "mock";
      task.externalId = card?.externalId ?? null;
      task.externalUrl = card?.externalUrl ?? null;
      db.tasks.unshift(task);
    }
  });
  if (failures.length === prepared.length) throw new HttpError(502, failures[0] ?? "The task board did not accept the cards.");
  await recordAudit({ action: "tasks.created", target: id, detail: String(prepared.length - failures.length) });

  return { ...(await meetingPayload(id)), failures };
}

export async function moveTask(id: string, column: TaskColumn) {
  const parsed = ColumnSchema.safeParse(column);
  if (!parsed.success) throw new HttpError(400, "That column is not on the board.");
  await updateDb((db) => {
    const task = db.tasks.find((item) => item.id === id);
    if (!task) throw new HttpError(404, "That task is not on the board.");
    task.column = parsed.data;
  });
  await recordAudit({ action: "task.moved", target: id, detail: parsed.data });
  const task = (await getDb()).tasks.find((item) => item.id === id);
  return { task };
}

export async function approveFollowUp(id: string, confirm: boolean, edits?: { subject?: string; body?: string }) {
  if (confirm !== true) throw new HttpError(400, "Approve the draft before it is filed. Nothing is sent on its own.");
  const current = (await getDb()).drafts.find((draft) => draft.id === id);
  if (!current) throw new HttpError(404, "That draft is not on the board.");
  if (edits?.subject?.trim()) current.subject = edits.subject.trim().slice(0, 180);
  if (typeof edits?.body === "string" && edits.body.trim()) current.body = edits.body.trim().slice(0, 8000);
  if (!current.toEmail) throw new HttpError(400, "Add an email address before filing this draft.");

  const filed = await fileGmailDraft(
    { toEmail: current.toEmail, toName: current.toName, subject: current.subject, body: current.body },
    process.env,
  );
  if (filed.error) throw new HttpError(502, filed.error);

  await updateDb((db) => {
    const draft = db.drafts.find((item) => item.id === id);
    if (!draft) return;
    draft.subject = current.subject;
    draft.body = current.body;
    draft.status = "approved";
    draft.origin = filed.origin;
    draft.externalId = filed.externalId;
    draft.approvedAt = new Date().toISOString();
  });
  const draft = (await getDb()).drafts.find((item) => item.id === id) as FollowUpDraft;
  await recordAudit({ action: "followup.approved", target: id, detail: filed.origin });
  return { draft, filed: filed.origin };
}

export async function shareMeeting(id: string, target: "slack" | "notion" | "sheets", confirm: boolean) {
  if (confirm !== true) throw new HttpError(400, "Confirm before anything is shared.");
  const meeting = requireMeeting((await getDb()), id);
  if (!meeting.extraction) throw new HttpError(400, "Read the transcript before sharing notes.");
  const note = buildSlackNote({
    meetingId: meeting.id,
    meetingTitle: meeting.title,
    projectName: projectName(meeting.projectId),
    heldOn: meeting.heldOn,
    extraction: meeting.extraction,
  });

  if (target === "slack") {
    const existing = (await getDb()).slack.find((item) => item.meetingId === id);
    if (existing?.status === "approved") return meetingPayload(id);
    const posted = await postSlackMessage(note, process.env);
    if (posted.error) throw new HttpError(502, posted.error);
    await updateDb((db) => {
      db.slack = db.slack.filter((item) => item.meetingId !== id);
      db.slack.push({
        id: `${id}_slack`,
        meetingId: id,
        channel: "Studio channel",
        body: note,
        status: "approved",
        origin: posted.origin,
        approvedAt: new Date().toISOString(),
      });
    });
    await recordAudit({ action: "meeting.shared", target: id, detail: "slack" });
    return meetingPayload(id);
  }

  if (target === "notion") {
    const saved = await saveNotionNote({ title: meeting.title, body: note }, process.env);
    if (saved.error) throw new HttpError(502, saved.error);
    await updateDb((db) => {
      db.notion.unshift({
        id: nid("note"),
        meetingId: id,
        title: meeting.title,
        body: note,
        origin: saved.origin,
        externalId: saved.externalId,
        savedAt: new Date().toISOString(),
      });
    });
    await recordAudit({ action: "meeting.shared", target: id, detail: "notion" });
    return meetingPayload(id);
  }

  const rows = meeting.extraction.actionItems
    .filter((item) => !item.dismissed)
    .map((item) => [projectName(meeting.projectId), meeting.title, item.title, item.ownerName ?? "Unassigned", item.dueOn ?? "", item.priority, item.sourceQuote]);
  const appended = await appendSheetRows(rows, process.env);
  if (appended.error) throw new HttpError(502, appended.error);
  await updateDb((db) => {
    const when = new Date().toISOString();
    for (const row of rows) {
      db.sheets.unshift({
        id: nid("row"),
        meetingId: id,
        project: row[0] ?? "",
        meeting: row[1] ?? "",
        action: row[2] ?? "",
        owner: row[3] ?? "",
        dueOn: row[4] ?? "",
        priority: row[5] ?? "",
        savedAt: when,
        origin: appended.origin,
      });
    }
  });
  await recordAudit({ action: "meeting.shared", target: id, detail: "sheets" });
  return meetingPayload(id);
}

export async function ingestFireflies(body: unknown, sourceDay: string) {
  const parsed = parseFirefliesPayload(body, sourceDay);
  if ("error" in parsed) throw new HttpError(400, parsed.error);
  const projectId = parsed.projectId && projectById(parsed.projectId) ? parsed.projectId : null;
  if (!projectId) throw new HttpError(400, "Add a projectId the studio already uses.");
  const attendees = hydrateAttendees(parsed.attendees, parsed.transcript);
  if (attendees.length === 0) throw new HttpError(400, "Name at least one attendee.");
  return createMeeting(
    {
      title: parsed.title,
      projectId,
      heldOn: parsed.heldOn ?? sourceDay,
      transcript: parsed.transcript,
      attendees,
      source: "fireflies",
    },
    true,
  );
}

function hydrateAttendees(raw: Attendee[], transcript: string): Attendee[] {
  const seeded = raw.length > 0 ? raw : speakersFrom(transcript);
  const hydrated = seeded.map((person) => {
    const known = PEOPLE.find((item) => item.name.toLowerCase() === person.name.toLowerCase() || (person.email && item.email.toLowerCase() === person.email.toLowerCase()));
    if (known) return { name: known.name, email: known.email, role: known.role, kind: known.kind };
    const email = person.email && person.email.includes("@") ? person.email : `${person.name.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@guest.marlow.studio`;
    return { name: person.name, email, role: person.role ?? "Guest", kind: person.kind };
  });
  const unique = new Map<string, Attendee>();
  for (const person of hydrated) unique.set(person.email.toLowerCase(), person);
  return [...unique.values()];
}

function speakersFrom(transcript: string): Attendee[] {
  const names = new Set<string>();
  for (const line of transcript.split("\n")) {
    const match = /^([A-Z][\p{L}' .-]{1,60}):\s+/u.exec(line.trim());
    if (match) names.add(match[1].trim());
  }
  return [...names].map((name) => ({ name, email: "" }));
}

export async function restoreSample() {
  await resetDb();
  await recordAudit({ action: "sample.restored", target: "studio" });
  return workspacePayload();
}

export function localDay(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}
