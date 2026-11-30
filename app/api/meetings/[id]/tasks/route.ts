import { HttpError, handle } from "@/lib/http";
import { pushTasks } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export function POST(request: Request, context: Ctx) {
  return handle(async () => {
    const body = (await request.json().catch(() => null)) as { confirm?: boolean; actionItemIds?: string[] } | null;
    if (!body) throw new HttpError(400, "Choose the actions to create.");
    return pushTasks((await context.params).id, body.actionItemIds ?? [], body.confirm === true);
  });
}
