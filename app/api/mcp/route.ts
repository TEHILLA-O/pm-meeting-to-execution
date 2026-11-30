import { handleMcp, MCP_TOOLS } from "@/lib/mcp";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET() {
  return json({
    name: "meeting-to-execution",
    transport: "POST JSON-RPC tools/call",
    tools: MCP_TOOLS.map((tool) => ({ name: tool.name, description: tool.description })),
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const result = await handleMcp(body);
  return json(result);
}
