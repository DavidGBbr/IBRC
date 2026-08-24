import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";

import * as schema from "./schema";

type Database = ReturnType<typeof drizzle>;

let database: Database | undefined;
let pool: Pool | undefined;

export function getDb(): Database {
  if (database) {
    return database;
  }

  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL não está configurada.");
  }

  pool = new Pool({ connectionString: databaseUrl });
  database = drizzle(pool, { schema });

  return database;
}
