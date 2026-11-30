import { handle } from "@/lib/http";
import { workspacePayload } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET() {
  return handle(() => workspacePayload());
}
