import { HttpError, handle } from "@/lib/http";
import { shareMeeting } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export function POST(request: Request, context: Ctx) {
  return handle(async () => {
    const body = (await request.json().catch(() => null)) as { confirm?: boolean; target?: string } | null;
    if (body?.target !== "slack" && body?.target !== "notion" && body?.target !== "sheets") {
      throw new HttpError(400, "Choose Slack, Notion, or Sheets.");
    }
    return shareMeeting((await context.params).id, body.target, body.confirm === true);
  });
}
