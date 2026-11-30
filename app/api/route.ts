import { handle } from "@/lib/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const endpoints = [
  { method: "GET", path: "/api/health", purpose: "Storage, auth, and which integrations are live or demo." },
  { method: "GET", path: "/api/auth/session", purpose: "Whether this browser can change the studio." },
  { method: "POST", path: "/api/auth/login", purpose: "Start an admin session. Sets an httpOnly cookie." },
  { method: "POST", path: "/api/auth/logout", purpose: "End the admin session." },
  { method: "GET", path: "/api/audit", purpose: "Recent sensitive actions. Admin only." },
  { method: "GET", path: "/api/workspace", purpose: "Meetings, tasks, drafts, and projects." },
  { method: "POST", path: "/api/meetings", purpose: "Save a pasted transcript." },
  { method: "POST", path: "/api/meetings/upload", purpose: "Upload a txt, vtt, or srt file." },
  { method: "GET", path: "/api/meetings/:id", purpose: "One meeting with extraction, tasks, and drafts." },
  { method: "PATCH", path: "/api/meetings/:id", purpose: "Save edits from the review screen." },
  { method: "POST", path: "/api/meetings/:id/extract", purpose: "Run extraction. Does not create tasks." },
  { method: "POST", path: "/api/meetings/:id/tasks", purpose: "Create tasks after confirm is true." },
  { method: "POST", path: "/api/meetings/:id/share", purpose: "Approve a Slack note, Notion page, or sheet log." },
  { method: "PATCH", path: "/api/tasks/:id", purpose: "Move a task between columns." },
  { method: "POST", path: "/api/followups/:id/approve", purpose: "File a follow up draft. Never sends." },
  { method: "POST", path: "/api/pipeline", purpose: "Save a transcript and extract it. Stops before tasks and mail." },
  { method: "POST", path: "/api/webhooks/fireflies", purpose: "Fireflies adapter. Extracts and waits for review." },
  { method: "POST", path: "/api/demo/fireflies", purpose: "Studio simulator for a Fireflies delivery." },
  { method: "POST", path: "/api/demo/reset", purpose: "Restore the sample studio. Confirm must be true." },
  { method: "POST", path: "/api/mcp", purpose: "Stateless MCP endpoint for the same actions." },
];

export function GET(request: Request) {
  return handle(request, () => ({
    name: "Meeting to Execution",
    studio: "Marlow Studio",
    note: "Drafts and tasks wait for a person to confirm. Nothing is sent on its own. Writes need an admin session, or an API key when that key is set.",
    endpoints,
  }));
}
