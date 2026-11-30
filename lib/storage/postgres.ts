import { Pool, type QueryResult } from "pg";
import { buildSeed } from "../seed";
import { HttpError } from "../http";
import type { Database } from "../types";
import { insertAudit, loadSnapshot, saveSnapshot, selectAudit } from "./document";
import type { AuditEvent, QueryFn, Store } from "./types";

function asHttp(error: unknown): HttpError {
  const code = typeof error === "object" && error && "code" in error ? String(error.code) : "";
  if (error instanceof HttpError) return error;
  if (code === "42P01") return new HttpError(503, "The database is missing its tables. Run the migrate script.");
  return new HttpError(503, "The studio database is not reachable.");
}

export function createPostgresStore(url: string): Store {
  const pool = new Pool({
    connectionString: url,
    max: 1,
    connectionTimeoutMillis: 8000,
    idleTimeoutMillis: 10000,
    query_timeout: 8000,
  });

  const query: QueryFn = async (sql, params = []) => {
    try {
      const result: QueryResult = await pool.query(sql, params);
      return { rows: result.rows as Array<Record<string, unknown>>, rowCount: result.rowCount ?? 0 };
    } catch (error) {
      const code = typeof error === "object" && error && "code" in error ? String(error.code) : "";
      if (code === "23505") throw error;
      throw asHttp(error);
    }
  };

  return {
    load: () => loadSnapshot(query, () => buildSeed()).catch((error: unknown) => {
      throw asHttp(error);
    }),
    save: (db: Database, revision: number) => saveSnapshot(query, db, revision),
    appendAudit: (event: AuditEvent) => insertAudit(query, event),
    listAudit: (limit: number) => selectAudit(query, limit),
    async ping() {
      try {
        await pool.query("SELECT 1");
        await pool.query("SELECT revision FROM studio_state LIMIT 1");
        return "ready";
      } catch (error) {
        const http = asHttp(error);
        if (http.message.includes("missing its tables")) return "missing";
        throw http;
      }
    },
  };
}
