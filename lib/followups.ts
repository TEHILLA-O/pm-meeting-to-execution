import { formatDayLong } from "./format";
import { seqId } from "./ids";
import type { Attendee, Extraction, FollowUpDraft } from "./types";

export type DraftInput = {
  meetingId: string;
  meetingTitle: string;
  projectName: string;
  heldOn: string;
  attendees: Attendee[];
  extraction: Extraction;
  fromName?: string;
};

function samePerson(left: string | null, right: string): boolean {
  if (!left) return false;
  const a = left.trim().toLowerCase();
  const b = right.trim().toLowerCase();
  if (a === b) return true;
  const first = b.split(/\s+/)[0];
  return a === first || a.startsWith(`${first} `) || b.startsWith(`${a} `);
}

function mentionsName(text: string, name: string): boolean {
  const first = name.trim().split(/\s+/)[0];
  if (!first || first.length < 3) return false;
  return new RegExp(`\\b${first.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(text);
}

function dueClause(dueOn: string | null): string {
  if (!dueOn) return "Date not set.";
  return `Due ${formatDayLong(dueOn)}.`;
}

function lines(items: string[]): string {
  return items.map((item, index) => `${index + 1}. ${item}`).join("\n");
}

export function buildDrafts(input: DraftInput): FollowUpDraft[] {
  const fromName = input.fromName ?? "Amara Okonkwo";
  const actions = input.extraction.actionItems.filter((item) => !item.dismissed);
  const drafts: FollowUpDraft[] = [];

  input.attendees.forEach((attendee) => {
    const mine = actions.filter((item) => samePerson(item.ownerName, attendee.name));
    const questions = input.extraction.openQuestions.filter(
      (question) => samePerson(question.raisedBy, attendee.name) || mentionsName(question.text, attendee.name),
    );
    if (mine.length === 0 && questions.length === 0) return;

    const blocks: string[] = [
      `Hello ${attendee.name.split(/\s+/)[0]},`,
      "",
      `Thank you for the time on ${input.meetingTitle} (${formatDayLong(input.heldOn)}).`,
    ];

    if (mine.length > 0) {
      blocks.push("", "Here is what you own:", lines(mine.map((item) => `${item.title}. ${dueClause(item.dueOn)}`)));
    }
    if (input.extraction.decisions.length > 0 && mine.length > 0) {
      blocks.push("", "Decisions from the room:", lines(input.extraction.decisions.map((item) => item.text)));
    }
    if (questions.length > 0) {
      blocks.push("", "Still open:", lines(questions.map((item) => item.text)));
    }
    blocks.push("", "Reply if a date needs to move.", "", fromName, "Marlow Studio");

    drafts.push({
      id: seqId(`${input.meetingId}_f`, drafts.length),
      meetingId: input.meetingId,
      toName: attendee.name,
      toEmail: attendee.email,
      subject: mine.length > 0 ? `Next steps from ${input.meetingTitle}` : `A question from ${input.meetingTitle}`,
      body: blocks.join("\n"),
      status: "draft",
      origin: "mock",
      externalId: null,
      approvedAt: null,
    });
  });

  return drafts;
}

export function buildSlackNote(input: Omit<DraftInput, "fromName" | "attendees"> & { attendees?: Attendee[] }): string {
  const actions = input.extraction.actionItems.filter((item) => !item.dismissed);
  const blocks = [
    `${input.meetingTitle} · ${input.projectName} · ${formatDayLong(input.heldOn)}`,
    "",
    input.extraction.summary,
  ];
  if (input.extraction.decisions.length > 0) {
    blocks.push("", "Decisions", ...input.extraction.decisions.map((item) => `· ${item.text}`));
  }
  if (actions.length > 0) {
    blocks.push(
      "",
      "Actions",
      ...actions.map((item) => `· ${item.ownerName ?? "Unassigned"} · ${item.title} · ${formatDayLong(item.dueOn)}`),
    );
  }
  if (input.extraction.openQuestions.length > 0) {
    blocks.push(
      "",
      "Open",
      ...input.extraction.openQuestions.map((item) => `· ${item.raisedBy ?? "Unassigned"} · ${item.text}`),
    );
  }
  return blocks.join("\n");
}
