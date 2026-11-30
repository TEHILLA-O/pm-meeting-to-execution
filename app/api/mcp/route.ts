import { handleMcp, MCP_TOOLS } from "@/lib/mcp";
import { apiKeyConfigured, apiKeyMatches, authConfigured, identify, presentedApiKey } from "@/lib/auth";
import { HttpError, handle } from "@/lib/http";
import { RpcSchema } from "@/lib/schemas";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const WRITE_TOOLS = new Set(["ingest_transcript", "create_tasks", "approve_followup"]);

export function GET(request: Request) {
  return handle(request, () => ({
    name: "meeting-to-execution",
    transport: "POST JSON-RPC tools/call",
    auth: apiKeyConfigured() ? "api key" : authConfigured() ? "session for writes" : "read only",
    tools: MCP_TOOLS.map((tool) => ({ name: tool.name, description: tool.description })),
  }));
}

export function POST(request: Request) {
  return handle(request, async () => {
    const parsed = RpcSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new HttpError(400, "The MCP request needs a method.");
    const writing = parsed.data.method === "tools/call" && WRITE_TOOLS.has(parsed.data.params?.name ?? "");
    if (apiKeyConfigured()) {
      if (!apiKeyMatches(presentedApiKey(request))) throw new HttpError(401, "This endpoint needs an API key.");
    } else if (writing && !identify(request).writer) {
      if (!authConfigured()) throw new HttpError(403, "This demo is read only. Set an admin password to make changes.");
      throw new HttpError(401, "Sign in to change the studio.");
    }
    return handleMcp(parsed.data);
  });
}
