import type { Database } from "../types";

export type Snapshot = {
  revision: number;
  db: Database;
};

export type AuditEvent = {
  id: string;
  at: string;
  actor: string;
  role: string;
  action: string;
  target: string | null;
  detail: string | null;
};

export type QueryResult = {
  rows: Array<Record<string, unknown>>;
  rowCount: number;
};

export type QueryFn = (sql: string, params?: unknown[]) => Promise<QueryResult>;

export interface Store {
  load(): Promise<Snapshot>;
  save(db: Database, revision: number): Promise<boolean>;
  appendAudit(event: AuditEvent): Promise<void>;
  listAudit(limit: number): Promise<AuditEvent[]>;
  ping(): Promise<"ready" | "missing">;
}
