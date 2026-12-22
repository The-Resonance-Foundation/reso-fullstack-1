/**
 * Applies one migration file, even if it is already recorded.
 *
 * Usage: node scripts/apply-one-migration.mjs <filename.sql>
 */
import { applyMigration, appliedMigrations, createDbClient, explainError, migrationFiles } from "./db.mjs"

const file = process.argv[2]
if (!migrationFiles().includes(file)) {
  console.error("Usage: node scripts/apply-one-migration.mjs <filename.sql in supabase/migrations>")
  process.exit(1)
}

const client = createDbClient()

try {
  await client.connect()
  await appliedMigrations(client)
  await applyMigration(client, file)
  console.log(`Applied ${file}`)
} catch (error) {
  explainError(error)
} finally {
  await client.end()
}
