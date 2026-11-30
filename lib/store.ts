import { HttpError } from "./http";
import { buildSeed } from "./seed";
import { createMemoryStore } from "./storage/memory";
import type { AuditEvent, Snapshot, Store } from "./storage/types";
import type { Database } from "./types";

const memory = createMemoryStore();
let postgres: { url: string; store: Store } | null = null;
let cache: Snapshot | null = null;
let loading: Promise<void> | null = null;
let chain: Promise<void> = Promise.resolve();

export function storageMode(env: NodeJS.ProcessEnv = process.env): "memory" | "postgres" {
  return env.DATABASE_URL?.trim() ? "postgres" : "memory";
}

async function engine(): Promise<Store> {
  const url = process.env.DATABASE_URL?.trim() ?? "";
  if (!url) return memory;
  if (!postgres || postgres.url !== url) {
    const { createPostgresStore } = await import("./storage/postgres");
    postgres = { url, store: createPostgresStore(url) };
    cache = null;
  }
  return postgres.store;
}

async function ensure() {
  if (cache) return;
  if (!loading) {
    loading = (async () => {
      cache = await (await engine()).load();
    })().finally(() => {
      loading = null;
    });
  }
  await loading;
  if (!cache) throw new HttpError(503, "The studio database is not reachable.");
}

function enqueue<T>(work: () => Promise<T>): Promise<T> {
  const run = chain.then(work);
  chain = run.then(() => undefined, () => undefined);
  return run;
}

export async function getDb(): Promise<Database> {
  await ensure();
  if (!cache) throw new HttpError(503, "The studio database is not reachable.");
  return cache.db;
}

export async function updateDb(change: (db: Database) => void): Promise<Database> {
  return enqueue(async () => {
    const store = await engine();
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const snapshot = await store.load();
      const next = structuredClone(snapshot.db);
      change(next);
      const saved = await store.save(next, snapshot.revision);
      if (saved) {
        cache = { revision: snapshot.revision + 1, db: next };
        return next;
      }
    }
    throw new HttpError(409, "Someone else saved first. Refresh and try again.");
  });
}

export async function resetDb(): Promise<Database> {
  return enqueue(async () => {
    const store = await engine();
    const next = buildSeed();
    const snapshot = await store.load();
    const saved = await store.save(next, snapshot.revision);
    if (!saved) {
      const fresh = await store.load();
      const retried = await store.save(next, fresh.revision);
      if (!retried) throw new HttpError(409, "The sample could not be restored. Try again.");
      cache = { revision: fresh.revision + 1, db: next };
      return next;
    }
    cache = { revision: snapshot.revision + 1, db: next };
    return next;
  });
}

export async function appendAudit(event: AuditEvent): Promise<void> {
  await (await engine()).appendAudit(event);
}

export async function listAudit(limit = 50): Promise<AuditEvent[]> {
  return (await engine()).listAudit(limit);
}

export async function pingStorage(): Promise<"memory" | "ready" | "missing" | "down"> {
  if (storageMode() === "memory") return "memory";
  try {
    return await (await engine()).ping();
  } catch {
    return "down";
  }
}
