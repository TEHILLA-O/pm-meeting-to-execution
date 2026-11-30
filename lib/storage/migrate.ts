import { readdir, readFile } from "fs/promises";
import path from "path";
import { Pool } from "pg";

const MIGRATION_TABLE = `
CREATE TABLE IF NOT EXISTS schema_migrations (
  id text PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
);
`;

export async function migrate(databaseUrl: string, directory = path.join(process.cwd(), "db", "migrations")) {
  const pool = new Pool({ connectionString: databaseUrl, max: 1, connectionTimeoutMillis: 8000 });
  try {
    await pool.query(MIGRATION_TABLE);
    const files = (await readdir(directory)).filter((file) => file.endsWith(".sql")).sort();
    const applied: string[] = [];
    for (const file of files) {
      const existing = await pool.query("SELECT id FROM schema_migrations WHERE id = $1", [file]);
      if ((existing.rowCount ?? 0) > 0) continue;
      const sql = await readFile(path.join(directory, file), "utf8");
      await pool.query(sql);
      await pool.query("INSERT INTO schema_migrations (id) VALUES ($1)", [file]);
      applied.push(file);
    }
    return applied;
  } finally {
    await pool.end();
  }
}
