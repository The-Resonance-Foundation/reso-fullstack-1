/**
 * Applies the migrations in supabase/migrations that the database has not
 * recorded yet, in order, stopping at the first failure.
 *
 * Usage: PGSSLROOTCERT=path/to/supabase-ca.crt npm run db:migrate
 */
import {
  appliedMigrations,
  applyMigration,
  createDbClient,
  explainError,
  migrationFiles,
} from "./db.mjs"

/** Run by hand before schema_migrations existed, so only recorded if the schema is there. */
const HAND_APPLIED = [
  "20250622000001_phase1_schema.sql",
  "20250622000002_phase1_rls.sql",
  "20250622000003_seed_chapters.sql",
  "20250622000004_applicant_rejected_stage.sql",
]

const client = createDbClient()

try {
  await client.connect()
  const applied = await appliedMigrations(client)

  const { rowCount } = await client.query("SELECT 1 FROM pg_type WHERE typname = 'app_role'")
  if (rowCount) {
    for (const file of HAND_APPLIED.filter((file) => !applied.has(file))) {
      await client.query("INSERT INTO public.schema_migrations (filename) VALUES ($1)", [file])
      applied.add(file)
    }
  }

  const pending = migrationFiles().filter((file) => !applied.has(file))
  console.log(
    pending.length
      ? `${pending.length} migration(s) to apply:\n  ${pending.join("\n  ")}`
      : "Nothing to apply. The database is up to date."
  )
  for (const file of pending) {
    await applyMigration(client, file)
    console.log(`Applied ${file}`)
  }
} catch (error) {
  explainError(error)
} finally {
  await client.end()
}
