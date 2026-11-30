import { HttpError, handle } from "@/lib/http";
import { createMeeting, CreateMeetingSchema, workspacePayload } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET(request: Request) {
  return handle(request, () => workspacePayload());
}

export function POST(request: Request) {
  return handle(
    request,
    async () => {
      const parsed = CreateMeetingSchema.safeParse(await request.json().catch(() => null));
      if (!parsed.success) throw new HttpError(400, "Title, project, date, attendees, and transcript are required.");
      return createMeeting(parsed.data, false);
    },
    { write: true },
  );
}
