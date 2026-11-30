import { HttpError, handle } from "@/lib/http";
import { restoreSample } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function POST(request: Request) {
  return handle(async () => {
    const body = (await request.json().catch(() => null)) as { confirm?: boolean } | null;
    if (body?.confirm !== true) throw new HttpError(400, "Confirm before the sample studio is restored.");
    return restoreSample();
  });
}
