import { authConfigured, identify } from "@/lib/auth";
import { handle } from "@/lib/http";
import { storageMode } from "@/lib/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET(request: Request) {
  return handle(request, () => {
    const actor = identify(request);
    return {
      role: actor.role,
      canWrite: actor.writer,
      authConfigured: authConfigured(),
      storage: storageMode(),
    };
  });
}
