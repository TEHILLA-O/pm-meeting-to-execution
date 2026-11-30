import { afterEach, describe, expect, it } from "vitest";
import { identify, passwordMatches, readSession, signSession } from "@/lib/auth";
import { originAllowed } from "@/lib/cors";
import { handle } from "@/lib/http";
import { parseId } from "@/lib/ids";
import { resetLimitsForTests, takeToken } from "@/lib/rate-limit";
import { ConfirmSchema, PushTasksSchema, RpcSchema } from "@/lib/schemas";
import { createMemoryStore } from "@/lib/storage/memory";
import type { Database } from "@/lib/types";

const envKeys = ["ADMIN_PASSWORD", "API_KEY", "DATABASE_URL", "SENTRY_DSN"] as const;

afterEach(() => {
  for (const key of envKeys) delete process.env[key];
  resetLimitsForTests();
});

function tinySeed(): Database {
  return { meetings: [], tasks: [], drafts: [], slack: [], notion: [], sheets: [] };
}

describe("storage", () => {
  it("keeps edits in the studio record and refuses a stale revision", async () => {
    const store = createMemoryStore(tinySeed);
    const first = await store.load();
    expect(first.revision).toBe(1);
    expect(first.db.meetings).toEqual([]);
    const next = structuredClone(first.db);
    next.meetings.push({
      id: "mtg_test",
      title: "Test",
      projectId: "solace",
      heldOn: "2026-11-30",
      source: "paste",
      transcript: "Amara Okonkwo: I will send the notes by Friday.",
      attendees: [],
      extraction: null,
      provider: null,
      providerNote: null,
      createdAt: "2026-11-30T00:00:00.000Z",
    });
    expect(await store.save(next, first.revision)).toBe(true);
    expect(await store.save(next, first.revision)).toBe(false);
    const saved = await store.load();
    expect(saved.revision).toBe(2);
    expect(saved.db.meetings[0]?.title).toBe("Test");
    await store.appendAudit({
      id: "audit_1",
      at: "2026-11-30T00:00:00.000Z",
      actor: "admin",
      role: "admin",
      action: "meeting.created",
      target: "mtg_test",
      detail: null,
    });
    const events = await store.listAudit(10);
    expect(events[0]).toMatchObject({ action: "meeting.created", actor: "admin" });
  });
});

describe("auth", () => {
  it("signs a cookie and rejects tampering, expiry, and a short password", () => {
    const env = { ADMIN_PASSWORD: "studio-pass" };
    expect(passwordMatches("studio-pass", env)).toBe(true);
    expect(passwordMatches("nope", env)).toBe(false);
    expect(passwordMatches("short", { ADMIN_PASSWORD: "short" })).toBe(false);
    const token = signSession(env, 1_000);
    expect(readSession(token, env, 1_000).role).toBe("admin");
    expect(readSession(token, env, 1_000 + 8 * 24 * 60 * 60 * 1000).role).toBe("viewer");
    expect(readSession(`${token}x`, env, 1_000).role).toBe("viewer");
    process.env.ADMIN_PASSWORD = "studio-pass";
    const live = signSession(env);
    const request = new Request("http://localhost/api/meetings", { headers: { cookie: `marlow_session=${encodeURIComponent(live)}` } });
    expect(identify(request).writer).toBe(true);
    process.env.API_KEY = "1234567890abcdef";
    const keyed = new Request("http://localhost/api/mcp", { headers: { "x-api-key": "1234567890abcdef" } });
    expect(identify(keyed)).toMatchObject({ actor: "api", writer: true });
    expect(identify(new Request("http://localhost/api/mcp", { headers: { "x-api-key": "wrong-key-value" } })).writer).toBe(false);
  });
});

describe("validation and guards", () => {
  it("rejects a bad id, a task push without confirm, and a foreign origin", () => {
    expect(() => parseId("../etc")).toThrow(/not valid/);
    expect(parseId("mtg_solace")).toBe("mtg_solace");
    expect(PushTasksSchema.safeParse({ confirm: false, actionItemIds: ["a"] }).success).toBe(false);
    expect(ConfirmSchema.safeParse({ confirm: true }).success).toBe(true);
    expect(RpcSchema.safeParse({ method: "tools/list" }).success).toBe(true);
    expect(originAllowed("https://evil.example", "studio.example", {})).toBe(false);
    expect(originAllowed("https://studio.example", "studio.example", {})).toBe(true);
    expect(originAllowed("https://notes.example", "studio.example", { CORS_ORIGINS: "https://notes.example" })).toBe(true);
  });

  it("keeps write routes read only until an admin password or API key is set", async () => {
    const denied = await handle(new Request("http://localhost/api/meetings"), () => ({ ok: true }), { write: true });
    const body = await denied.json();
    expect(denied.status).toBe(403);
    expect(body.error).toMatch(/read only/);
    expect(JSON.stringify(body)).not.toContain("stack");

    process.env.ADMIN_PASSWORD = "studio-pass";
    const token = signSession();
    const allowed = await handle(
      new Request("http://localhost/api/meetings", { headers: { cookie: `marlow_session=${encodeURIComponent(token)}` } }),
      () => ({ ok: true }),
      { write: true },
    );
    expect(allowed.status).toBe(200);

    delete process.env.ADMIN_PASSWORD;
    process.env.API_KEY = "1234567890abcdef";
    const keyed = await handle(
      new Request("http://localhost/api/pipeline", { headers: { "x-api-key": "1234567890abcdef" } }),
      () => ({ ok: true }),
      { write: true },
    );
    expect(keyed.status).toBe(200);
  });

  it("hides unexpected failures and slows repeated calls", async () => {
    const failed = await handle(new Request("http://localhost/api/health"), () => {
      throw new Error("disk path /secret/store.json");
    });
    const body = await failed.json();
    expect(failed.status).toBe(500);
    expect(body).toEqual({ error: "Something went wrong on our side." });
    expect(takeToken("burst", 2, 60_000).ok).toBe(true);
    expect(takeToken("burst", 2, 60_000).ok).toBe(true);
    expect(takeToken("burst", 2, 60_000).ok).toBe(false);
  });
});
