type Env = { CORS_ORIGINS?: string; [key: string]: string | undefined };

export function allowedOrigins(env: Env = process.env): string[] {
  return (env.CORS_ORIGINS ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function originAllowed(origin: string | null, host: string | null, env: Env = process.env): boolean {
  if (!origin) return true;
  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }
  if (host && parsed.host === host) return true;
  return allowedOrigins(env).includes(origin);
}

export function corsHeaders(origin: string | null, host: string | null, env: Env = process.env): Headers {
  const headers = new Headers();
  if (!origin || !originAllowed(origin, host, env)) return headers;
  headers.set("access-control-allow-origin", origin);
  headers.set("access-control-allow-credentials", "true");
  headers.set("access-control-allow-headers", "content-type, authorization, x-api-key, x-fireflies-signature");
  headers.set("access-control-allow-methods", "GET, POST, PATCH, DELETE, OPTIONS");
  headers.set("vary", "origin");
  return headers;
}
