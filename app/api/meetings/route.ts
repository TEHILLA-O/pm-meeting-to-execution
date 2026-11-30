import { HttpError, handle } from "@/lib/http";
import { createMeeting, CreateMeetingSchema, workspacePayload } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET() {
  return handle(() => workspacePayload());
}

export function POST(request: Request) {
  return handle(async () => {
    const body = await request.json().catch(() => null);
    const parsed = CreateMeetingSchema.safeParse(body);
    if (!parsed.success) throw new HttpError(400, "Title, project, date, attendees, and transcript are required.");
    return createMeeting(parsed.data, false);
  });
}
