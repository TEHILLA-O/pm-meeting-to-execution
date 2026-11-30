import { outbound } from "../outbound";

export type GmailDraftInput = {
  toEmail: string;
  toName: string;
  subject: string;
  body: string;
};

export function gmailReady(env: { GMAIL_ACCESS_TOKEN?: string; [key: string]: string | undefined }): boolean {
  return Boolean(env.GMAIL_ACCESS_TOKEN);
}

export function gmailRaw(input: GmailDraftInput): string {
  const message = [
    `To: ${input.toName} <${input.toEmail}>`,
    `Subject: ${input.subject}`,
    "Content-Type: text/plain; charset=utf-8",
    "",
    input.body,
  ].join("\r\n");
  return Buffer.from(message).toString("base64url");
}

const DRAFTS_URL = "https://gmail.googleapis.com/gmail/v1/users/me/drafts";

export async function fileGmailDraft(
  input: GmailDraftInput,
  env: { GMAIL_ACCESS_TOKEN?: string; [key: string]: string | undefined },
  fetchImpl: typeof fetch = fetch,
): Promise<{ origin: "mock" | "gmail"; externalId: string | null; error?: string }> {
  if (!gmailReady(env)) return { origin: "mock", externalId: null };
  const response = await outbound(fetchImpl, DRAFTS_URL, {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.GMAIL_ACCESS_TOKEN}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ message: { raw: gmailRaw(input) } }),
  });
  if (!response.ok) return { origin: "gmail", externalId: null, error: `Gmail returned ${response.status}` };
  const body = (await response.json()) as { id?: string };
  return { origin: "gmail", externalId: body.id ?? null };
}

export const GMAIL_DRAFTS_URL = DRAFTS_URL;
