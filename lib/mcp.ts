import { localDay, approveFollowUp, createMeeting, CreateMeetingSchema, meetingPayload, pushTasks, workspacePayload } from "./workflow";
import { PROJECTS } from "./studio";

type Rpc = {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: { name?: string; arguments?: Record<string, unknown> };
};

const tools = [
  {
    name: "list_meetings",
    description: "List studio meetings, tasks, and drafts. Nothing is sent.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "get_meeting",
    description: "Fetch one meeting, its extraction, tasks, and follow up drafts.",
    inputSchema: { type: "object", properties: { meetingId: { type: "string" } }, required: ["meetingId"] },
  },
  {
    name: "ingest_transcript",
    description: "Save a transcript and extract decisions, actions, owners, and dates. Does not create tasks and does not send email.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        projectId: { type: "string", enum: PROJECTS.map((project) => project.id) },
        heldOn: { type: "string", description: "YYYY-MM-DD" },
        transcript: { type: "string" },
        attendees: {
          type: "array",
          items: { type: "object", properties: { name: { type: "string" }, email: { type: "string" } }, required: ["name", "email"] },
        },
      },
      required: ["title", "projectId", "transcript", "attendees"],
    },
  },
  {
    name: "create_tasks",
    description: "Create tasks for selected actions. Requires confirm true. Refuses otherwise.",
    inputSchema: {
      type: "object",
      properties: {
        meetingId: { type: "string" },
        actionItemIds: { type: "array", items: { type: "string" } },
        confirm: { type: "boolean" },
      },
      required: ["meetingId", "actionItemIds", "confirm"],
    },
  },
  {
    name: "approve_followup",
    description: "File one follow up as a draft after a person sets confirm true. This never sends mail.",
    inputSchema: {
      type: "object",
      properties: {
        draftId: { type: "string" },
        confirm: { type: "boolean" },
      },
      required: ["draftId", "confirm"],
    },
  },
  {
    name: "list_tasks",
    description: "List tasks on the studio board.",
    inputSchema: { type: "object", properties: {} },
  },
];

function ok(id: Rpc["id"], result: unknown) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

function fail(id: Rpc["id"], message: string) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code: -32000, message } };
}

function toolText(payload: unknown, isError = false) {
  return { content: [{ type: "text", text: JSON.stringify(payload) }], isError };
}

export async function handleMcp(body: unknown) {
  const message = (body ?? {}) as Rpc;
  const id = message.id ?? null;
  if (message.method === "initialize") {
    return ok(id, {
      protocolVersion: "2024-11-05",
      capabilities: { tools: {} },
      serverInfo: { name: "meeting-to-execution", version: "1.0.0" },
    });
  }
  if (message.method === "tools/list") return ok(id, { tools });
  if (message.method !== "tools/call") return fail(id, "Method not found.");

  const name = message.params?.name;
  const args = message.params?.arguments ?? {};
  try {
    if (name === "list_meetings" || name === "list_tasks") {
      const workspace = await workspacePayload();
      const payload = name === "list_tasks" ? workspace.tasks : { meetings: workspace.meetings, drafts: workspace.drafts, tasks: workspace.tasks };
      return ok(id, toolText(payload));
    }
    if (name === "get_meeting") {
      const meetingId = typeof args.meetingId === "string" ? args.meetingId : "";
      return ok(id, toolText(await meetingPayload(meetingId)));
    }
    if (name === "ingest_transcript") {
      const parsed = CreateMeetingSchema.safeParse({
        title: args.title,
        projectId: args.projectId,
        heldOn: typeof args.heldOn === "string" ? args.heldOn : localDay(),
        transcript: args.transcript,
        attendees: args.attendees,
        source: "paste",
      });
      if (!parsed.success) return ok(id, toolText({ error: "Title, project, transcript, and attendees are required." }, true));
      const created = await createMeeting(parsed.data, true);
      return ok(id, toolText({ meetingId: created.meeting.id, provider: created.meeting.provider, extraction: created.meeting.extraction }));
    }
    if (name === "create_tasks") {
      if (args.confirm !== true) return ok(id, toolText({ error: "confirm must be true before tasks are created." }, true));
      const meetingId = typeof args.meetingId === "string" ? args.meetingId : "";
      const actionItemIds = Array.isArray(args.actionItemIds) ? args.actionItemIds.filter((item): item is string => typeof item === "string") : [];
      const result = await pushTasks(meetingId, actionItemIds, true);
      return ok(id, toolText({ tasks: result.tasks, failures: result.failures }));
    }
    if (name === "approve_followup") {
      if (args.confirm !== true) return ok(id, toolText({ error: "confirm must be true before a draft is filed. Mail is never sent." }, true));
      const draftId = typeof args.draftId === "string" ? args.draftId : "";
      const result = await approveFollowUp(draftId, true);
      return ok(id, toolText({ draftId: result.draft.id, status: result.draft.status, origin: result.filed }));
    }
    return fail(id, "Unknown tool.");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Tool failed.";
    return ok(id, toolText({ error: message }, true));
  }
}

export const MCP_TOOLS = tools;
