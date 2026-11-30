import { parseId } from "@/lib/ids";
import { HttpError, handle } from "@/lib/http";
import { ApproveSchema } from "@/lib/schemas";
import { approveFollowUp } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export function POST(request: Request, context: Ctx) {
  return handle(
    request,
    async () => {
      const body = await request.json().catch(() => null);
      const parsed = ApproveSchema.safeParse(body);
      if (!parsed.success) {
        const confirm = body && typeof body === "object" && "confirm" in body ? body.confirm : false;
        if (confirm !== true) throw new HttpError(400, "Approve the draft before it is filed. Nothing is sent on its own.");
        throw new HttpError(400, "The draft needs a shorter subject and message.");
      }
      return approveFollowUp(parseId((await context.params).id), true, { subject: parsed.data.subject, body: parsed.data.body });
    },
    { write: true },
  );
}
