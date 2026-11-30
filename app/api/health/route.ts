import { integrationStatus } from "@/lib/adapters/status";
import { apiKeyState, authState } from "@/lib/auth";
import { handle, withHeaders } from "@/lib/http";
import { sentryEnabled } from "@/lib/sentry";
import { pingStorage, storageMode } from "@/lib/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET(request: Request) {
  return handle(request, async () => {
    const database = await pingStorage();
    const integrations = integrationStatus();
    const report = {
      ok: database === "memory" || database === "ready",
      storage: storageMode(),
      database,
      auth: authState(),
      apiKey: apiKeyState(),
      sentry: sentryEnabled() ? "on" : "off",
      integrations: {
        reader: integrations.reader,
        readerMode: integrations.reader === "rules" ? "demo" : "live",
        fireflies: integrations.fireflies === "live" ? "live" : "demo",
        trello: integrations.trello === "live" ? "live" : "demo",
        gmail: integrations.gmail === "live" ? "live" : "demo",
        slack: integrations.slack === "live" ? "live" : "demo",
        notion: integrations.notion === "live" ? "live" : "demo",
        sheets: integrations.sheets === "live" ? "live" : "demo",
      },
    };
    if (!report.ok) return withHeaders(report, {}, 503);
    return report;
  });
}
