import { handle } from "@/lib/http";
import { listAudit } from "@/lib/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET(request: Request) {
  return handle(request, () => listAudit(50), { write: true });
}
