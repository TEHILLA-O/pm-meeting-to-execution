import { verifyFirefliesSignature } from "@/lib/adapters/fireflies";
import { HttpError, handle } from "@/lib/http";
import { ingestFireflies, localDay } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function POST(request: Request) {
  return handle(async () => {
    const raw = await request.text();
    const check = verifyFirefliesSignature(raw, request.headers.get("x-fireflies-signature"), process.env.FIREFLIES_WEBHOOK_SECRET);
    if (!check.ok) throw new HttpError(401, "The webhook signature does not match.");
    let body: unknown = null;
    try {
      body = JSON.parse(raw);
    } catch {
      throw new HttpError(400, "The webhook body needs to be JSON.");
    }
    const result = await ingestFireflies(body, localDay());
    return {
      ...result,
      reviewPath: `/meetings/${result.meeting.id}`,
      demo: check.demo,
      note: "The transcript is extracted and waiting for review. Tasks are not created and mail is not sent.",
    };
  });
}
