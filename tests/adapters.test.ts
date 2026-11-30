import { createHmac } from "crypto";
import { describe, expect, it } from "vitest";
import { extractMeetingContent } from "@/lib/ai/provider";
import { verifyFirefliesSignature, parseFirefliesPayload } from "@/lib/adapters/fireflies";
import { fileGmailDraft, GMAIL_DRAFTS_URL } from "@/lib/adapters/gmail";
import { createTrelloCards } from "@/lib/adapters/trello";
import { handleMcp } from "@/lib/mcp";
import { buildSeed } from "@/lib/seed";
import { SOLACE_TRANSCRIPT } from "@/lib/samples";
import { PEOPLE } from "@/lib/studio";

describe("seed studio", () => {
  it("opens with a reviewable meeting, a board, and an unread transcript", () => {
    const db = buildSeed("2026-11-30");
    const solace = db.meetings.find((meeting) => meeting.id === "mtg_solace");
    expect(solace?.extraction?.actionItems).toHaveLength(6);
    expect(db.meetings.find((meeting) => meeting.id === "mtg_atlas")?.extraction).toBeNull();
    expect(db.tasks).toHaveLength(6);
    expect(db.drafts.filter((draft) => draft.meetingId === "mtg_solace").every((draft) => draft.status === "draft")).toBe(true);
    expect(db.drafts.some((draft) => draft.status === "approved")).toBe(true);
    expect(db.notion).toHaveLength(1);
    expect(db.sheets.length).toBeGreaterThan(0);
  });
});

describe("gmail adapter", () => {
  it("creates a draft and does not call the send endpoint", async () => {
    const calls: string[] = [];
    const fetchImpl = (async (input: RequestInfo | URL) => {
      calls.push(String(input));
      return new Response(JSON.stringify({ id: "draft_1" }), { status: 200 });
    }) as typeof fetch;
    const result = await fileGmailDraft(
      { toEmail: "priya@marlow.studio", toName: "Priya Shah", subject: "Next steps", body: "Hello Priya" },
      { GMAIL_ACCESS_TOKEN: "token" },
      fetchImpl,
    );
    expect(result).toMatchObject({ origin: "gmail", externalId: "draft_1" });
    expect(calls).toEqual([GMAIL_DRAFTS_URL]);
    expect(calls[0]).not.toContain("messages/send");
  });
});

describe("trello adapter", () => {
  it("stays on the mock board when keys are absent", async () => {
    const cards = await createTrelloCards([{ localId: "task_1", name: "Send the timeline", desc: "Notes", due: "2026-12-04" }], {});
    expect(cards[0]).toMatchObject({ origin: "mock", externalId: "mock_task_1", externalUrl: null });
  });
});

describe("fireflies adapter", () => {
  it("checks the signature and reads a transcript payload", () => {
    const raw = JSON.stringify({ ok: true });
    const secret = "studio-secret";
    const signature = createHmac("sha256", secret).update(raw).digest("hex");
    expect(verifyFirefliesSignature(raw, `sha256=${signature}`, secret).ok).toBe(true);
    expect(verifyFirefliesSignature(raw, "sha256=deadbeef", secret).ok).toBe(false);
    expect(verifyFirefliesSignature(raw, null, undefined)).toEqual({ ok: true, demo: true });

    const parsed = parseFirefliesPayload(
      {
        projectId: "solace",
        title: "Solace weekly",
        date: "2026-11-30T15:00:00.000Z",
        sentences: [{ speaker_name: "Jonah Ellis", text: "I will send the revised timeline by Friday." }],
      },
      "2026-11-30",
    );
    expect("error" in parsed).toBe(false);
    if ("error" in parsed) return;
    expect(parsed.transcript).toContain("Jonah Ellis: I will send the revised timeline by Friday.");
    expect(parsed.heldOn).toBe("2026-11-30");
    expect(parsed.projectId).toBe("solace");
  });
});

describe("reader", () => {
  const attendees = PEOPLE.filter((person) => person.id === "jonah" || person.id === "amara").map(({ name, email }) => ({ name, email }));
  const input = {
    transcript: SOLACE_TRANSCRIPT,
    attendees,
    heldOn: "2026-11-30",
    projectName: "Solace Health",
    idPrefix: "ai",
  };

  it("uses the studio reader when no key is set", async () => {
    const result = await extractMeetingContent(input, { env: {} });
    expect(result.provider).toBe("rules");
    expect(result.extraction.actionItems.some((item) => item.ownerName === "Jonah Ellis")).toBe(true);
  });

  it("accepts model JSON and still parses relative dates locally", async () => {
    const fetchImpl = (async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  summary: "Jonah owns the timeline.",
                  decisions: [],
                  actionItems: [{ title: "Send the timeline", owner: "Jonah", duePhrase: "by Friday", priority: "medium", sourceQuote: "I will send it by Friday." }],
                  openQuestions: [],
                }),
              },
            },
          ],
        }),
        { status: 200 },
      )) as typeof fetch;
    const result = await extractMeetingContent(input, { env: { OPENAI_API_KEY: "test" }, fetch: fetchImpl });
    expect(result.provider).toBe("openai");
    expect(result.extraction.actionItems[0]).toMatchObject({ ownerName: "Jonah Ellis", dueOn: "2026-12-04" });
  });

  it("falls back when the model request fails", async () => {
    const fetchImpl = (async () => new Response("nope", { status: 500 })) as typeof fetch;
    const result = await extractMeetingContent(input, { env: { GEMINI_API_KEY: "test" }, fetch: fetchImpl });
    expect(result.provider).toBe("rules");
    expect(result.note).toMatch(/studio reader/i);
  });
});

describe("mcp gate", () => {
  it("refuses to create tasks without confirm", async () => {
    const result = await handleMcp({
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: { name: "create_tasks", arguments: { meetingId: "mtg_solace", actionItemIds: ["mtg_solace_a_1"], confirm: false } },
    });
    expect(JSON.stringify(result)).toContain("confirm must be true");
  });
});
