import { handle } from "@/lib/http";
import { SAMPLES } from "@/lib/samples";
import { PEOPLE } from "@/lib/studio";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET(request: Request) {
  return handle(request, () => ({
    samples: SAMPLES.map((sample) => ({
      ...sample,
      attendees: sample.attendeeIds.map((id) => {
        const person = PEOPLE.find((item) => item.id === id);
        return { name: person?.name ?? id, email: person?.email ?? "", role: person?.role, kind: person?.kind };
      }),
    })),
  }));
}
