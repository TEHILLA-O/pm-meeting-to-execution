import { runWithActor } from "@/lib/actor";
import { recordAudit } from "@/lib/audit";
import { authConfigured, passwordMatches, sessionCookie, signSession } from "@/lib/auth";
import { HttpError, handle, withHeaders } from "@/lib/http";
import { LoginSchema } from "@/lib/schemas";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function POST(request: Request) {
  return handle(
    request,
    async () => {
      if (!authConfigured()) throw new HttpError(403, "No admin password is set. This studio is read only.");
      const parsed = LoginSchema.safeParse(await request.json().catch(() => null));
      if (!parsed.success) throw new HttpError(400, "Enter the admin password.");
      if (!passwordMatches(parsed.data.password)) {
        await recordAudit({ action: "auth.signin_failed" });
        throw new HttpError(401, "That password does not match.");
      }
      await runWithActor({ actor: "admin", role: "admin", writer: true }, () => recordAudit({ action: "auth.signin" }));
      return withHeaders({ role: "admin", canWrite: true }, { "set-cookie": sessionCookie(signSession(), request) });
    },
    { limit: 8, windowMs: 10 * 60 * 1000, bucket: "login" },
  );
}
