import { migrate } from "../lib/storage/migrate";

const url = process.env.DATABASE_URL?.trim();
if (!url) {
  console.error("Set DATABASE_URL to a Neon or Supabase Postgres connection string, then run this again.");
  process.exit(1);
}

const applied = await migrate(url);
if (applied.length === 0) console.log("Migrations already applied.");
else console.log(`Applied ${applied.join(", ")}`);
