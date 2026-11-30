import type { Database } from "../types";
import type { AuditEvent, QueryFn, Snapshot } from "./types";

export async function loadSnapshot(query: QueryFn, seed: () => Database): Promise<Snapshot> {
  const found = await query("SELECT revision, payload FROM studio_state WHERE id = $1", ["studio"]);
  if (found.rowCount > 0) {
    const row = found.rows[0] ?? {};
    return { revision: Number(row.revision), db: row.payload as Database };
  }
  const db = seed();
  try {
    await query("INSERT INTO studio_state (id, revision, payload) VALUES ($1, $2, $3::jsonb)", ["studio", 1, JSON.stringify(db)]);
  } catch (error) {
    const code = typeof error === "object" && error && "code" in error ? String(error.code) : "";
    if (code === "23505") return loadSnapshot(query, seed);
    throw error;
  }
  return { revision: 1, db };
}

export async function saveSnapshot(query: QueryFn, db: Database, revision: number): Promise<boolean> {
  const result = await query(
    "UPDATE studio_state SET payload = $1::jsonb, revision = revision + 1, updated_at = now() WHERE id = $2 AND revision = $3",
    [JSON.stringify(db), "studio", revision],
  );
  return result.rowCount === 1;
}

export async function insertAudit(query: QueryFn, event: AuditEvent): Promise<void> {
  await query(
    "INSERT INTO audit_events (id, at, actor, role, action, target, detail) VALUES ($1, $2, $3, $4, $5, $6, $7)",
    [event.id, event.at, event.actor, event.role, event.action, event.target, event.detail],
  );
}

export async function selectAudit(query: QueryFn, limit: number): Promise<AuditEvent[]> {
  const result = await query(
    "SELECT id, at, actor, role, action, target, detail FROM audit_events ORDER BY at DESC LIMIT $1",
    [limit],
  );
  return result.rows.map((row) => ({
    id: String(row.id),
    at: row.at instanceof Date ? row.at.toISOString() : String(row.at),
    actor: String(row.actor),
    role: String(row.role),
    action: String(row.action),
    target: row.target == null ? null : String(row.target),
    detail: row.detail == null ? null : String(row.detail),
  }));
}
