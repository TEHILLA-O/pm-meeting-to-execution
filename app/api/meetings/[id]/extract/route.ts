import { handle } from "@/lib/http";
import { extractStoredMeeting } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export function POST(_request: Request, context: Ctx) {
  return handle(async () => extractStoredMeeting((await context.params).id));
}
