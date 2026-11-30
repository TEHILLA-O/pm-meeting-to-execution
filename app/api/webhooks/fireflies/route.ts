import { z } from "zod";
import { runWithActor } from "@/lib/actor";
import { recordAudit } from "@/lib/audit";
import { verifyFirefliesSignature } from "@/lib/adapters/fireflies";
import { apiKeyConfigured, authConfigured, identify } from "@/lib/auth";
import { HttpError, handle } from "@/lib/http";
import { ingestFireflies, localDay } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const BodySchema = z.record(z.string(), z.unknown());

export function POST(request: Request) {
  return handle(request, async () => {
    const raw = await request.text();
    if (raw.length > 1_000_000) throw new HttpError(413, "That request is too large.");
    const check = verifyFirefliesSignature(raw, request.headers.get("x-fireflies-signature"), process.env.FIREFLIES_WEBHOOK_SECRET);
    if (!check.ok) throw new HttpError(401, "The webhook signature does not match.");
    const actor = check.demo ? identify(request) : { actor: "fireflies", role: "admin" as const, writer: true };
    if (!actor.writer) {
      if (!authConfigured() && !apiKeyConfigured()) {
        throw new HttpError(403, "Set a webhook secret before accepting deliveries.");
      }
      throw new HttpError(401, "Sign in to change the studio.");
    }
    let body: unknown = null;
    try {
      body = JSON.parse(raw);
    } catch {
      throw new HttpError(400, "The webhook body needs to be JSON.");
    }
    if (!BodySchema.safeParse(body).success) throw new HttpError(400, "The webhook body needs to be a JSON object.");
    return runWithActor(actor, async () => {
      const result = await ingestFireflies(body, localDay());
      await recordAudit({ action: "fireflies.received", target: result.meeting.id, detail: check.demo ? "demo" : "signed" });
      return {
        ...result,
        reviewPath: `/meetings/${result.meeting.id}`,
        demo: check.demo,
        note: "The transcript is extracted and waiting for review. Tasks are not created and mail is not sent.",
      };
    });
  });
}
