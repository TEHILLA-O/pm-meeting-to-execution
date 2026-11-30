import { HttpError, handle } from "@/lib/http";
import { moveTask } from "@/lib/workflow";
import type { TaskColumn } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export function PATCH(request: Request, context: Ctx) {
  return handle(async () => {
    const body = (await request.json().catch(() => null)) as { column?: TaskColumn } | null;
    if (!body?.column) throw new HttpError(400, "Choose a column.");
    return moveTask((await context.params).id, body.column);
  });
}
