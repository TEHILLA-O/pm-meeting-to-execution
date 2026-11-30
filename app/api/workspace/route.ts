import { handle } from "@/lib/http";
import { workspacePayload } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET(request: Request) {
  return handle(request, () => workspacePayload());
}
