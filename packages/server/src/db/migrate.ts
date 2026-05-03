import { readFileSync, readdirSync } from 'fs'
import { join } from 'path'
import type { Pool } from 'pg'

export async function runMigrations(pool: Pool): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename VARCHAR(256) PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  const migrationsDir = join(__dirname, 'migrations')
  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort()

  for (const file of files) {
    const { rows } = await pool.query(
      'SELECT filename FROM schema_migrations WHERE filename = $1',
      [file],
    )
    if (rows.length > 0) continue

    const sql = readFileSync(join(migrationsDir, file), 'utf-8')
    await pool.query('BEGIN')
    try {
      await pool.query(sql)
      await pool.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [file])
      await pool.query('COMMIT')
      console.log(`Applied migration: ${file}`)
    } catch (err) {
      await pool.query('ROLLBACK')
      throw err
    }
  }
}
