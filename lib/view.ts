import type { FollowUpDraft, Meeting, NotionNote, Person, Project, SheetRow, SlackNote, Task } from "./types";

export type IntegrationModes = {
  reader: string;
  fireflies: "live" | "mock";
  trello: "live" | "mock";
  gmail: "live" | "mock";
  slack: "live" | "mock";
  notion: "live" | "mock";
  sheets: "live" | "mock";
};

export type WorkspaceData = {
  studio: string;
  projects: Project[];
  people: Person[];
  meetings: Meeting[];
  tasks: Task[];
  drafts: FollowUpDraft[];
  slack: SlackNote[];
  notion: NotionNote[];
  sheets: SheetRow[];
  integrations: IntegrationModes;
};

export type MeetingData = {
  meeting: Meeting;
  project: Project | null;
  tasks: Task[];
  drafts: FollowUpDraft[];
  slack: SlackNote | null;
  people: Person[];
  projects: Project[];
  integrations: IntegrationModes;
  failures?: string[];
};

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { "content-type": "application/json" }),
      ...(init?.headers ?? {}),
    },
  });
  const body = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(body.error || "The request did not go through.");
  return body;
}
