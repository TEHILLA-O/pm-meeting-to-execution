import { handle } from "@/lib/http";
import { approveFollowUp } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export function POST(request: Request, context: Ctx) {
  return handle(async () => {
    const body = (await request.json().catch(() => null)) as { confirm?: boolean; subject?: string; body?: string } | null;
    return approveFollowUp((await context.params).id, body?.confirm === true, { subject: body?.subject, body: body?.body });
  });
}
