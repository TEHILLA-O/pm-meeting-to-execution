import { HttpError, handle } from "@/lib/http";
import { meetingPayload, saveExtraction } from "@/lib/workflow";
import type { Extraction } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export function GET(_request: Request, context: Ctx) {
  return handle(async () => meetingPayload((await context.params).id));
}

export function PATCH(request: Request, context: Ctx) {
  return handle(async () => {
    const body = (await request.json().catch(() => null)) as { extraction?: Extraction } | null;
    if (!body?.extraction) throw new HttpError(400, "Send the edited action list.");
    return saveExtraction((await context.params).id, body.extraction);
  });
}
