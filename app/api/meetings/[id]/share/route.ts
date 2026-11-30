import { parseId } from "@/lib/ids";
import { HttpError, handle } from "@/lib/http";
import { ShareSchema } from "@/lib/schemas";
import { shareMeeting } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export function POST(request: Request, context: Ctx) {
  return handle(
    request,
    async () => {
      const parsed = ShareSchema.safeParse(await request.json().catch(() => null));
      if (!parsed.success) {
        throw new HttpError(400, "Choose Slack, Notion, or Sheets, and confirm before anything is shared.");
      }
      return shareMeeting(parseId((await context.params).id), parsed.data.target, true);
    },
    { write: true },
  );
}
