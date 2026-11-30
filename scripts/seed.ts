import { migrate } from "../lib/storage/migrate";
import { resetDb } from "../lib/store";

const url = process.env.DATABASE_URL?.trim();
if (!url) {
  console.error("Set DATABASE_URL to a Neon or Supabase Postgres connection string, then run this again.");
  process.exit(1);
}

await migrate(url);
await resetDb();
console.log("Sample studio saved.");
