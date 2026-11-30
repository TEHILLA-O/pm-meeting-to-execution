import { runWithActor, type Actor } from "./actor";
import { apiKeyConfigured, authConfigured, identify } from "./auth";
import { log } from "./log";
import { clientAddress, takeToken } from "./rate-limit";
import { captureException } from "./sentry";

const marker = Symbol.for("marlow.envelope");

type Envelope = {
  [marker]: true;
  body: unknown;
  status: number;
  headers: Record<string, string>;
};

export class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function withHeaders(body: unknown, headers: Record<string, string>, status = 200): Envelope {
  return { [marker]: true, body, status, headers };
}

function isEnvelope(value: unknown): value is Envelope {
  return Boolean(value && typeof value === "object" && marker in value);
}

export function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

function refuse(actor: Actor) {
  if (actor.writer) return;
  if (apiKeyConfigured() && !authConfigured()) throw new HttpError(401, "This request needs an API key.");
  if (apiKeyConfigured()) throw new HttpError(401, "This request needs an API key or an admin session.");
  if (!authConfigured()) throw new HttpError(403, "This demo is read only. Set an admin password to make changes.");
  throw new HttpError(401, "Sign in to change the studio.");
}

export async function handle(
  request: Request,
  work: () => Promise<unknown> | unknown,
  options?: { write?: boolean; limit?: number; windowMs?: number; bucket?: string },
) {
  const started = Date.now();
  const path = new URL(request.url).pathname;
  try {
    const length = Number(request.headers.get("content-length") ?? "0");
    if (Number.isFinite(length) && length > 2_000_000) throw new HttpError(413, "That request is too large.");
    const gate = takeToken(
      `${options?.bucket ?? "api"}:${clientAddress(request)}`,
      options?.limit ?? 120,
      options?.windowMs ?? 60_000,
    );
    if (!gate.ok) {
      const response = json({ error: "Too many requests. Wait a moment and try again." }, 429);
      response.headers.set("retry-after", String(gate.retryAfter));
      log("warn", "request", { method: request.method, path, status: 429, ms: Date.now() - started });
      return response;
    }
    const actor = identify(request);
    if (options?.write) refuse(actor);
    const result = await runWithActor(actor, () => work());
    const status = isEnvelope(result) ? result.status : 200;
    const body = isEnvelope(result) ? result.body : result;
    const response = json(body, status);
    if (isEnvelope(result)) {
      for (const [key, value] of Object.entries(result.headers)) response.headers.set(key, value);
    }
    log("info", "request", { method: request.method, path, status, ms: Date.now() - started });
    return response;
  } catch (error) {
    if (error instanceof HttpError) {
      log("warn", "request", { method: request.method, path, status: error.status, ms: Date.now() - started });
      return json({ error: error.message }, error.status);
    }
    log("error", "request", {
      method: request.method,
      path,
      status: 500,
      ms: Date.now() - started,
      message: error instanceof Error ? error.message : "failed",
    });
    await captureException(error);
    return json({ error: "Something went wrong on our side." }, 500);
  }
}
