import { parseTranscriptFile } from "@/lib/transcript";
import { HttpError, handle } from "@/lib/http";
import { createMeeting, CreateMeetingSchema } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BYTES = 1_000_000;

export function POST(request: Request) {
  return handle(
    request,
    async () => {
      const form = await request.formData();
      const file = form.get("file");
      if (!(file instanceof File)) throw new HttpError(400, "Choose a txt, vtt, or srt file.");
      const name = file.name.toLowerCase();
      if (!name.endsWith(".txt") && !name.endsWith(".vtt") && !name.endsWith(".srt")) {
        throw new HttpError(400, "This file needs to be a txt, vtt, or srt.");
      }
      if (file.size > MAX_BYTES) throw new HttpError(413, "That file is too large.");
      const transcript = parseTranscriptFile(file.name, await file.text());
      if (transcript.includes("\u0000")) throw new HttpError(400, "That file is not a plain transcript.");
      let attendees: unknown = [];
      try {
        attendees = JSON.parse(String(form.get("attendees") ?? "[]"));
      } catch {
        throw new HttpError(400, "Attendees need to be a list of names and emails.");
      }
      const parsed = CreateMeetingSchema.safeParse({
        title: String(form.get("title") ?? ""),
        projectId: String(form.get("projectId") ?? ""),
        heldOn: String(form.get("heldOn") ?? ""),
        transcript,
        attendees,
        source: "upload",
      });
      if (!parsed.success) throw new HttpError(400, "Title, project, date, attendees, and a readable transcript are required.");
      const result = await createMeeting(parsed.data, true);
      return { ...result, reviewPath: `/meetings/${result.meeting.id}` };
    },
    { write: true },
  );
}
