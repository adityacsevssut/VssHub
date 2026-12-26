import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeDatabasePool, getPool, isDatabaseConfigured } from '../config/db.js';
import { logger } from '../config/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MIGRATIONS_DIR = path.join(__dirname, 'migrations');

async function ensureMigrationsTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

async function runMigrations() {
  if (!isDatabaseConfigured()) {
    throw new Error('DATABASE_URL is missing. Set it in backend/.env before running migrations.');
  }

  const client = await getPool().connect();
  try {
    await ensureMigrationsTable(client);

    const files = (await fs.readdir(MIGRATIONS_DIR))
      .filter((f) => f.endsWith('.sql'))
      .sort();

    const { rows: appliedRows } = await client.query('SELECT version FROM schema_migrations');
    const appliedSet = new Set(appliedRows.map((row) => row.version));

    let appliedCount = 0;
    for (const file of files) {
      if (appliedSet.has(file)) {
        logger.info({ migration: file }, 'Skipping already applied migration');
        continue;
      }

      const sql = await fs.readFile(path.join(MIGRATIONS_DIR, file), 'utf8');
      logger.info({ migration: file }, 'Applying migration');

      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [file]);
        await client.query('COMMIT');
        appliedCount += 1;
        logger.info({ migration: file }, 'Migration applied successfully');
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }
    }

    logger.info({ appliedCount, totalFiles: files.length }, 'Migration run complete');
  } finally {
    client.release();
    await closeDatabasePool();
  }
}

runMigrations().catch((err) => {
  logger.error({ err }, 'Database migration failed');
  process.exit(1);
});
