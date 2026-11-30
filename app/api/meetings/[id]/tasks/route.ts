import { parseId } from "@/lib/ids";
import { HttpError, handle } from "@/lib/http";
import { PushTasksSchema } from "@/lib/schemas";
import { pushTasks } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export function POST(request: Request, context: Ctx) {
  return handle(
    request,
    async () => {
      const body = await request.json().catch(() => null);
      const parsed = PushTasksSchema.safeParse(body);
      if (!parsed.success) {
        const confirm = body && typeof body === "object" && "confirm" in body ? body.confirm : false;
        if (confirm !== true) throw new HttpError(400, "Confirm on the review screen before tasks are created.");
        throw new HttpError(400, "Choose at least one new action.");
      }
      return pushTasks(parseId((await context.params).id), parsed.data.actionItemIds, true);
    },
    { write: true },
  );
}
