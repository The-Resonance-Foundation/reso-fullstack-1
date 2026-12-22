/** Database connection and migration bookkeeping shared by the scripts. */
import { readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import pg from "pg"

const root = fileURLToPath(new URL("..", import.meta.url))
export const migrationsDir = join(root, "supabase", "migrations")

/** Values already in the shell win over .env.local. */
function loadEnvLocal() {
  let raw
  try {
    raw = readFileSync(join(root, ".env.local"), "utf8")
  } catch {
    return
  }
  for (const line of raw.split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/)
    if (match) process.env[match[1]] ||= match[2].trim().replace(/^(["'])(.*)\1$/, "$2")
  }
}

/**
 * A client for SUPABASE_DB_URL. The server certificate is always checked,
 * except on a local database, which has no TLS. Supabase signs with its own
 * authority: point PGSSLROOTCERT at the certificate downloaded from
 * Dashboard > Project Settings > Database > SSL configuration.
 */
export function createDbClient() {
  loadEnvLocal()
  if (!process.env.SUPABASE_DB_URL) {
    console.error("Missing SUPABASE_DB_URL. Set it in the shell or in .env.local.")
    process.exit(1)
  }

  const url = new URL(process.env.SUPABASE_DB_URL)
  // pg lets these URL settings override the `ssl` option below.
  for (const key of ["ssl", "sslmode", "sslrootcert"]) url.searchParams.delete(key)

  const local = ["localhost", "127.0.0.1"].includes(url.hostname)
  const caFile = process.env.PGSSLROOTCERT
  const ssl = local ? false : caFile ? { ca: readFileSync(caFile, "utf8") } : true
  console.log(`Database: ${url.hostname}`)
  return new pg.Client({ connectionString: url.toString(), ssl })
}

export function migrationFiles() {
  return readdirSync(migrationsDir)
    .filter((file) => file.endsWith(".sql"))
    .sort()
}

export async function appliedMigrations(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS public.schema_migrations (
      filename text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `)
  const { rows } = await client.query("SELECT filename FROM public.schema_migrations")
  return new Set(rows.map((row) => row.filename))
}

/** Runs one file and records it, all or nothing. */
export async function applyMigration(client, file) {
  const sql = readFileSync(join(migrationsDir, file), "utf8")
  await client.query("BEGIN")
  try {
    await client.query(sql)
    await client.query(
      "INSERT INTO public.schema_migrations (filename) VALUES ($1) ON CONFLICT DO NOTHING",
      [file]
    )
    await client.query("COMMIT")
  } catch (error) {
    await client.query("ROLLBACK")
    throw new Error(`${file}: ${error.message}`)
  }
}

export function explainError(error) {
  console.error("Failed:", error.message)
  if (/certificate/i.test(error.message)) {
    console.error("Set PGSSLROOTCERT to the CA certificate from the Supabase dashboard.")
  }
  process.exitCode = 1
}
