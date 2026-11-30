import { outbound } from "../outbound";

export async function postSlackMessage(
  text: string,
  env: { SLACK_BOT_TOKEN?: string; SLACK_CHANNEL_ID?: string; [key: string]: string | undefined },
  fetchImpl: typeof fetch = fetch,
): Promise<{ origin: "mock" | "slack"; error?: string }> {
  if (!env.SLACK_BOT_TOKEN || !env.SLACK_CHANNEL_ID) return { origin: "mock" };
  const response = await outbound(fetchImpl, "https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.SLACK_BOT_TOKEN}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ channel: env.SLACK_CHANNEL_ID, text }),
  });
  if (!response.ok) return { origin: "slack", error: `Slack returned ${response.status}` };
  const body = (await response.json()) as { ok?: boolean; error?: string };
  if (!body.ok) return { origin: "slack", error: body.error ?? "Slack rejected the note" };
  return { origin: "slack" };
}
