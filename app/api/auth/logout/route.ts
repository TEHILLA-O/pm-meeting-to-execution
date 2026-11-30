import { recordAudit } from "@/lib/audit";
import { clearSessionCookie, identify } from "@/lib/auth";
import { handle, withHeaders } from "@/lib/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function POST(request: Request) {
  return handle(request, async () => {
    if (identify(request).writer) await recordAudit({ action: "auth.signout" });
    return withHeaders({ role: "viewer", canWrite: false }, { "set-cookie": clearSessionCookie(request) });
  });
}
