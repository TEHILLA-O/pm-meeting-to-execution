import { parseId } from "@/lib/ids";
import { HttpError, handle } from "@/lib/http";
import { MoveTaskSchema } from "@/lib/schemas";
import { moveTask } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export function PATCH(request: Request, context: Ctx) {
  return handle(
    request,
    async () => {
      const parsed = MoveTaskSchema.safeParse(await request.json().catch(() => null));
      if (!parsed.success) throw new HttpError(400, "Choose a column.");
      return moveTask(parseId((await context.params).id), parsed.data.column);
    },
    { write: true },
  );
}
