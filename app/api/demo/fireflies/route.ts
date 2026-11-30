import { handle } from "@/lib/http";
import { PEOPLE } from "@/lib/studio";
import { ingestFireflies, localDay } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function POST(request: Request) {
  return handle(
    request,
    async () => {
      const day = localDay();
      const pick = (id: string) => {
        const person = PEOPLE.find((item) => item.id === id);
        return { name: person?.name ?? id, email: person?.email ?? "" };
      };
      const result = await ingestFireflies(
        {
          meetingId: `ff_${day.replaceAll("-", "")}`,
          projectId: "vesper",
          title: "Vesper discovery",
          date: day,
          attendees: [pick("amara"), pick("jonah"), pick("elias")],
          sentences: [
            { speaker_name: "Amara Okonkwo", text: "Decision: the site leads with the city hotels, not the offers." },
            { speaker_name: "Jonah Ellis", text: "I will draft the sitemap by Friday." },
            { speaker_name: "Elias Voss", text: "I will send the photo list tomorrow." },
            { speaker_name: "Amara Okonkwo", text: "Open question: do we include the rooftop bar on the first screen?" },
          ],
        },
        day,
      );
      return { ...result, reviewPath: `/meetings/${result.meeting.id}`, demo: true };
    },
    { write: true },
  );
}
