import { HttpError, handle } from "@/lib/http";
import { createMeeting, CreateMeetingSchema } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function POST(request: Request) {
  return handle(
    request,
    async () => {
      const parsed = CreateMeetingSchema.safeParse(await request.json().catch(() => null));
      if (!parsed.success) throw new HttpError(400, "Title, project, date, attendees, and transcript are required.");
      const result = await createMeeting(parsed.data, true);
      return {
        ...result,
        reviewPath: `/meetings/${result.meeting.id}`,
        note: "Extraction is ready for review. Tasks are not created and mail is not sent.",
      };
    },
    { write: true },
  );
}
