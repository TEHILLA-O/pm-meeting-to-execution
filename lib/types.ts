export type PersonKind = "studio" | "client";

export type Person = {
  id: string;
  name: string;
  email: string;
  role: string;
  kind: PersonKind;
  projectId?: string;
};

export type Project = {
  id: string;
  name: string;
  client: string;
  phase: "Discovery" | "Build" | "Launch";
  summary: string;
};

export type Attendee = {
  name: string;
  email: string;
  role?: string;
  kind?: PersonKind;
};

export type Priority = "low" | "medium" | "high";

export type Decision = {
  id: string;
  text: string;
  ownerName: string | null;
};

export type ActionItem = {
  id: string;
  title: string;
  detail: string;
  ownerName: string | null;
  dueOn: string | null;
  duePhrase: string | null;
  priority: Priority;
  sourceQuote: string;
  confidence: number;
  dismissed: boolean;
};

export type OpenQuestion = {
  id: string;
  text: string;
  raisedBy: string | null;
};

export type Extraction = {
  summary: string;
  decisions: Decision[];
  actionItems: ActionItem[];
  openQuestions: OpenQuestion[];
};

export type ProviderName = "gemini" | "groq" | "openai" | "rules";

export type MeetingSource = "paste" | "upload" | "fireflies" | "seed";

export type Meeting = {
  id: string;
  title: string;
  projectId: string;
  heldOn: string;
  source: MeetingSource;
  transcript: string;
  attendees: Attendee[];
  extraction: Extraction | null;
  provider: ProviderName | null;
  providerNote: string | null;
  createdAt: string;
};

export type TaskColumn = "todo" | "doing" | "review" | "done";

export type Task = {
  id: string;
  meetingId: string;
  actionItemId: string;
  projectId: string;
  title: string;
  detail: string;
  ownerName: string;
  ownerEmail: string;
  dueOn: string | null;
  column: TaskColumn;
  origin: "mock" | "trello";
  externalId: string | null;
  externalUrl: string | null;
  createdAt: string;
};

export type DraftStatus = "draft" | "approved";

export type FollowUpDraft = {
  id: string;
  meetingId: string;
  toName: string;
  toEmail: string;
  subject: string;
  body: string;
  status: DraftStatus;
  origin: "mock" | "gmail";
  externalId: string | null;
  approvedAt: string | null;
};

export type SlackNote = {
  id: string;
  meetingId: string;
  channel: string;
  body: string;
  status: DraftStatus;
  origin: "mock" | "slack";
  approvedAt: string | null;
};

export type NotionNote = {
  id: string;
  meetingId: string;
  title: string;
  body: string;
  origin: "mock" | "notion";
  externalId: string | null;
  savedAt: string;
};

export type SheetRow = {
  id: string;
  meetingId: string;
  project: string;
  meeting: string;
  action: string;
  owner: string;
  dueOn: string;
  priority: string;
  savedAt: string;
  origin: "mock" | "sheets";
};

export type Database = {
  meetings: Meeting[];
  tasks: Task[];
  drafts: FollowUpDraft[];
  slack: SlackNote[];
  notion: NotionNote[];
  sheets: SheetRow[];
};
