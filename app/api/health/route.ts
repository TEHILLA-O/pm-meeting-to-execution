import { integrationStatus } from "@/lib/adapters/status";
import { handle } from "@/lib/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET() {
  return handle(() => ({ ok: true, integrations: integrationStatus() }));
}
