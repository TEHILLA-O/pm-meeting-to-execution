import { log } from "./log";
import { outbound } from "./outbound";

function parseDsn(dsn: string) {
  const match = /^https:\/\/([^@]+)@([^/]+)\/(\d+)\/?$/.exec(dsn.trim());
  if (!match) return null;
  return { key: match[1], host: match[2], project: match[3] };
}

export function sentryEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(parseDsn(env.SENTRY_DSN ?? ""));
}

export async function captureException(error: unknown, env: NodeJS.ProcessEnv = process.env): Promise<void> {
  const parsed = parseDsn(env.SENTRY_DSN ?? "");
  if (!parsed) return;
  const message = error instanceof Error ? error.message : "Server error";
  const eventId = crypto.randomUUID().replace(/-/g, "");
  const body = {
    event_id: eventId,
    timestamp: new Date().toISOString(),
    platform: "node",
    level: "error",
    message,
    exception: { values: [{ type: error instanceof Error ? error.name : "Error", value: message.slice(0, 400) }] },
  };
  try {
    await outbound(
      fetch,
      `https://${parsed.host}/api/${parsed.project}/store/`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-sentry-auth": `Sentry sentry_version=7, sentry_key=${parsed.key}, sentry_client=meeting-to-execution/1.0`,
        },
        body: JSON.stringify(body),
      },
      { retries: 0, timeoutMs: 2000 },
    );
  } catch (sendError) {
    log("warn", "sentry_failed", { message: sendError instanceof Error ? sendError.message : "send failed" });
  }
}
