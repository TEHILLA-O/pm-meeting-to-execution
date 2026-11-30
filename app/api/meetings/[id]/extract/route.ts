import { parseId } from "@/lib/ids";
import { handle } from "@/lib/http";
import { extractStoredMeeting } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export function POST(request: Request, context: Ctx) {
  return handle(request, async () => extractStoredMeeting(parseId((await context.params).id)), { write: true });
}
