import { parseId } from "@/lib/ids";
import { HttpError, handle } from "@/lib/http";
import { ExtractionPatchSchema } from "@/lib/schemas";
import { meetingPayload, saveExtraction } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export function GET(request: Request, context: Ctx) {
  return handle(request, async () => meetingPayload(parseId((await context.params).id)));
}

export function PATCH(request: Request, context: Ctx) {
  return handle(
    request,
    async () => {
      const body = await request.json().catch(() => null);
      const parsed = ExtractionPatchSchema.safeParse(body && typeof body === "object" && "extraction" in body ? body.extraction : null);
      if (!parsed.success) throw new HttpError(400, "The action list needs a title on every item.");
      return saveExtraction(parseId((await context.params).id), parsed.data);
    },
    { write: true },
  );
}
