const RETRY_STATUS = new Set([408, 429, 500, 502, 503, 504]);

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function safeError(error: unknown): Error {
  const message = error instanceof Error ? error.message : "The outbound request did not finish.";
  const cleaned = message
    .replace(/key=[^&\s]+/gi, "key=redacted")
    .replace(/token=[^&\s]+/gi, "token=redacted")
    .replace(/Bearer\s+\S+/gi, "Bearer redacted")
    .slice(0, 300);
  return new Error(cleaned || "The outbound request did not finish.");
}

export async function outbound(
  fetchImpl: typeof fetch,
  input: RequestInfo | URL,
  init: RequestInit = {},
  options?: { retries?: number; timeoutMs?: number },
): Promise<Response> {
  const retries = options?.retries ?? 1;
  const timeoutMs = options?.timeoutMs ?? 15000;
  let last: Error = new Error("The outbound request did not finish.");
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(input, { ...init, signal: controller.signal });
      if (response.ok || !RETRY_STATUS.has(response.status) || attempt === retries) return response;
      await response.arrayBuffer().catch(() => undefined);
    } catch (error) {
      last = safeError(error);
      if (attempt === retries) throw last;
    } finally {
      clearTimeout(timer);
    }
    await wait(200 * (attempt + 1));
  }
  throw last;
}
