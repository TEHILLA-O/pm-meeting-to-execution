import { HttpError, handle } from "@/lib/http";
import { ConfirmSchema } from "@/lib/schemas";
import { restoreSample } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function POST(request: Request) {
  return handle(
    request,
    async () => {
      const parsed = ConfirmSchema.safeParse(await request.json().catch(() => null));
      if (!parsed.success) throw new HttpError(400, "Confirm before the sample studio is restored.");
      return restoreSample();
    },
    { write: true },
  );
}
