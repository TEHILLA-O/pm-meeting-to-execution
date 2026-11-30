import fs from "fs";
import path from "path";
import { buildSeed } from "./seed";
import type { Database } from "./types";

const FILE = path.join(process.cwd(), "data", "store.json");

type Slot = { db?: Database };

function slot(): Slot {
  const root = globalThis as typeof globalThis & { __marlowStore?: Slot };
  if (!root.__marlowStore) root.__marlowStore = {};
  return root.__marlowStore;
}

function readFile(): Database | null {
  try {
    const parsed = JSON.parse(fs.readFileSync(FILE, "utf8")) as Database;
    if (parsed && Array.isArray(parsed.meetings) && Array.isArray(parsed.tasks) && Array.isArray(parsed.drafts)) return parsed;
  } catch {
    return null;
  }
  return null;
}

function writeFile(db: Database) {
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(db));
  } catch {
    // A read only disk keeps the demo in memory for this process.
  }
}

export function getDb(): Database {
  const current = slot();
  if (!current.db) current.db = readFile() ?? buildSeed();
  return current.db;
}

export function updateDb(change: (db: Database) => void): Database {
  const db = getDb();
  change(db);
  writeFile(db);
  return db;
}

export function resetDb(): Database {
  const next = buildSeed();
  slot().db = next;
  writeFile(next);
  return next;
}
