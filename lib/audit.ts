import { currentActor } from "./actor";
import { nid } from "./ids";
import { log } from "./log";
import { appendAudit } from "./store";

export async function recordAudit(input: { action: string; target?: string | null; detail?: string | null }) {
  const actor = currentActor();
  const event = {
    id: nid("audit"),
    at: new Date().toISOString(),
    actor: actor.actor,
    role: actor.role,
    action: input.action,
    target: input.target ?? null,
    detail: input.detail ? input.detail.slice(0, 240) : null,
  };
  log("info", "audit", { action: event.action, actor: event.actor, target: event.target });
  try {
    await appendAudit(event);
  } catch (error) {
    log("error", "audit_failed", { message: error instanceof Error ? error.message : "failed" });
  }
}
