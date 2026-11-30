import { buildSeed } from "../seed";
import type { Database } from "../types";
import { insertAudit, loadSnapshot, saveSnapshot, selectAudit } from "./document";
import type { AuditEvent, QueryFn, Snapshot, Store } from "./types";

export function createMemoryStore(seed: () => Database = () => buildSeed()): Store {
  let snapshot: Snapshot | null = null;
  const audits: AuditEvent[] = [];

  const query: QueryFn = async (sql, params = []) => {
    if (sql.startsWith("SELECT revision, payload")) {
      if (!snapshot) return { rows: [], rowCount: 0 };
      return { rows: [{ revision: snapshot.revision, payload: snapshot.db }], rowCount: 1 };
    }
    if (sql.startsWith("INSERT INTO studio_state")) {
      snapshot = { revision: 1, db: JSON.parse(String(params[2])) as Database };
      return { rows: [], rowCount: 1 };
    }
    if (sql.startsWith("UPDATE studio_state")) {
      const revision = Number(params[2]);
      if (!snapshot || snapshot.revision !== revision) return { rows: [], rowCount: 0 };
      snapshot = { revision: revision + 1, db: JSON.parse(String(params[0])) as Database };
      return { rows: [{ revision: snapshot.revision }], rowCount: 1 };
    }
    if (sql.startsWith("INSERT INTO audit_events")) {
      audits.push({
        id: String(params[0]),
        at: String(params[1]),
        actor: String(params[2]),
        role: String(params[3]),
        action: String(params[4]),
        target: params[5] == null ? null : String(params[5]),
        detail: params[6] == null ? null : String(params[6]),
      });
      return { rows: [], rowCount: 1 };
    }
    if (sql.startsWith("SELECT id, at, actor")) {
      const limit = Number(params[0]);
      const rows = [...audits].reverse().slice(0, limit);
      return { rows, rowCount: rows.length };
    }
    throw new Error("Unknown memory query.");
  };

  return {
    load: () => loadSnapshot(query, seed),
    save: (db, revision) => saveSnapshot(query, db, revision),
    appendAudit: (event) => insertAudit(query, event).then(() => {
      if (audits.length > 500) audits.splice(0, audits.length - 500);
    }),
    listAudit: (limit) => selectAudit(query, limit),
    async ping() {
      return "ready";
    },
  };
}
